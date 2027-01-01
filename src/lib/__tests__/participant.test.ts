import { describe, expect, it } from 'vitest';
import type { ParticipantAnswer, Question, Session } from '../../types';
import { isEmptyVote, participantView, quizScore } from '../participant';
import { participantAnswers } from '../participant-answers';

const question = (id: string, has_answer = false): Question => ({
  id,
  type: 'multiple_choice',
  title: id,
  options: { a: 'A', b: 'B' },
  has_answer,
});

const session: Session = {
  code: 'ABC234',
  title: 'Kuis',
  status: 'active',
  pace_mode: 'presenter',
  active_question_id: 'q1',
  active_question_activated_at: 100,
  questions: { q1: question('q1'), q2: question('q2') },
  version: 1,
};

describe('participantView', () => {
  const none = { timeLeft: null, answered: false };

  it('waits when the session has not started, although the first question is named as active', () => {
    const notStarted: Session = { ...session, status: 'closed', active_question_activated_at: null };
    expect(participantView(notStarted, none)).toBe('waiting');
    expect(participantView({ ...notStarted, pace_mode: 'self_paced' }, none)).toBe('waiting');
  });

  it('follows the answer and the time limit while voting is open', () => {
    expect(participantView(session, none)).toBe('question');
    expect(participantView(session, { timeLeft: 5, answered: true })).toBe('sent');
    expect(participantView(session, { timeLeft: 0, answered: false })).toBe('timeUp');
    expect(participantView(session, { timeLeft: 0, answered: true })).toBe('timeUp');
  });

  it('ends only after the last question', () => {
    expect(participantView({ ...session, status: 'closed' }, none)).toBe('closed');
    expect(participantView({ ...session, status: 'closed', active_question_id: 'q2' }, none)).toBe('ended');
  });

  it('lets self-paced participants answer until the session closes', () => {
    const selfPaced: Session = { ...session, pace_mode: 'self_paced' };
    expect(participantView(selfPaced, none)).toBe('selfPaced');
    expect(participantView({ ...selfPaced, status: 'closed' }, none)).toBe('ended');
  });
});

describe('isEmptyVote', () => {
  it('treats blank text and an empty selection as no answer', () => {
    expect([null, undefined, '', '  ', []].every(isEmptyVote)).toBe(true);
    expect([0, 3, 'a', ['a']].some(isEmptyVote)).toBe(false);
  });
});

describe('quizScore', () => {
  it('counts quiz questions only, including the ones without an answer', () => {
    const answer = (is_correct: boolean, points: number): ParticipantAnswer => ({
      vote: 'a',
      correct_answer: ['a'],
      is_correct,
      points,
    });
    const questions = [question('q1', true), question('q2', true), question('q3', true), question('q4')];
    const answers = { q1: answer(true, 800), q2: answer(false, 0), q4: { ...answer(false, 0), is_correct: null } };
    expect(quizScore(questions, answers)).toEqual({ correct: 1, total: 3, points: 800 });
  });
});

describe('participantAnswers', () => {
  const dbSession = { status: 'active', paceMode: 'presenter', activeQuestionId: 'q2', activeQuestionActivatedAt: 100 };
  const questions = [
    { qId: 'q1', timer: 20, correctAnswer: ['b'] },
    { qId: 'q2', timer: null, correctAnswer: ['a'] },
    { qId: 'q3', timer: null, correctAnswer: null },
  ];
  const vote = (questionId: string, value: unknown, responseMs: number | null = null) => ({
    questionId,
    vote: value,
    responseMs,
    updatedAt: new Date(0),
  });

  it('reveals the result of a closed question, but not of the open one', () => {
    const answers = participantAnswers(dbSession, questions, [vote('q1', 'b', 5000), vote('q2', 'b')]);
    expect(answers.q1).toEqual({ vote: 'b', correct_answer: ['b'], is_correct: true, points: 750 });
    expect(answers.q2).toEqual({ vote: 'b', correct_answer: null, is_correct: null, points: null });
  });

  it('reveals nothing in a self-paced session until it closes', () => {
    const selfPaced = { ...dbSession, paceMode: 'self_paced' };
    expect(participantAnswers(selfPaced, questions, [vote('q1', 'a')]).q1.correct_answer).toBeNull();
    expect(participantAnswers({ ...selfPaced, status: 'closed' }, questions, [vote('q1', 'a')]).q1).toEqual({
      vote: 'a',
      correct_answer: ['b'],
      is_correct: false,
      points: 0,
    });
  });

  it('returns poll answers without a result and ignores unknown questions', () => {
    const answers = participantAnswers({ ...dbSession, status: 'closed' }, questions, [vote('q3', 4), vote('q9', 'a')]);
    expect(answers).toEqual({ q3: { vote: 4, correct_answer: null, is_correct: null, points: null } });
  });
});
