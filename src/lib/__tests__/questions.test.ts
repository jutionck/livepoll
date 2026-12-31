import { describe, expect, it } from 'vitest';
import { isAnswerRevealed, isQuestionOpen, publicParticipantId, sortQuestions } from '../questions';

const presenter = { status: 'active', paceMode: 'presenter', activeQuestionId: 'q2' };

describe('sortQuestions', () => {
  it('orders ids by number, not as text', () => {
    const shuffled = ['q1', 'q10', 'q11', 'q2', 'q3'].map((qId) => ({ qId }));
    expect(sortQuestions(shuffled).map((q) => q.qId)).toEqual(['q1', 'q2', 'q3', 'q10', 'q11']);
  });

  it('does not mutate the input', () => {
    const input = [{ qId: 'q2' }, { qId: 'q1' }];
    sortQuestions(input);
    expect(input[0].qId).toBe('q2');
  });
});

describe('isQuestionOpen', () => {
  it('only opens the active question in presenter mode', () => {
    expect(isQuestionOpen(presenter, 'q2')).toBe(true);
    expect(isQuestionOpen(presenter, 'q1')).toBe(false);
  });

  it('opens every question in self-paced mode', () => {
    expect(isQuestionOpen({ ...presenter, paceMode: 'self_paced' }, 'q1')).toBe(true);
  });

  it('opens nothing once the session is closed', () => {
    expect(isQuestionOpen({ ...presenter, status: 'closed' }, 'q2')).toBe(false);
  });
});

describe('isAnswerRevealed', () => {
  it('hides the key while the question is open', () => {
    expect(isAnswerRevealed(presenter, 'q2', 5)).toBe(false);
  });

  it('hides the key of upcoming questions, even between questions', () => {
    expect(isAnswerRevealed(presenter, 'q3', 0)).toBe(false);
    expect(isAnswerRevealed({ ...presenter, status: 'closed' }, 'q3', 0)).toBe(false);
  });

  it('reveals the key of played questions', () => {
    expect(isAnswerRevealed(presenter, 'q1', 5)).toBe(true);
    expect(isAnswerRevealed({ ...presenter, status: 'closed' }, 'q2', 5)).toBe(true);
  });
});

describe('publicParticipantId', () => {
  it('is stable, hides the raw id, and differs per session', () => {
    const id = publicParticipantId('ABC123', 'p-secret');
    expect(id).toBe(publicParticipantId('ABC123', 'p-secret'));
    expect(id).not.toContain('p-secret');
    expect(id).not.toBe(publicParticipantId('XYZ789', 'p-secret'));
  });
});
