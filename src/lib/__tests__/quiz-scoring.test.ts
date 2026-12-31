import { describe, expect, it } from 'vitest';
import { getResponseMs, isCorrectVote, scoreVote } from '../quiz-scoring';

const question = { timer: 10, correctAnswer: ['a'] };
const vote = (responseMs: number | null, updatedAt = new Date(0)) => ({ vote: 'a', responseMs, updatedAt });

describe('isCorrectVote', () => {
  it('compares single and multiple answers as sets', () => {
    expect(isCorrectVote(['a'], 'a')).toBe(true);
    expect(isCorrectVote(['a', 'b'], ['b', 'a'])).toBe(true);
    expect(isCorrectVote(['a', 'b'], ['a'])).toBe(false);
    expect(isCorrectVote(['a'], 'b')).toBe(false);
  });
});

describe('getResponseMs', () => {
  const session = { paceMode: 'presenter', activeQuestionActivatedAt: 100 };

  it('measures time since the question was activated', () => {
    expect(getResponseMs(session, 10, 104_500)).toBe(4500);
  });

  it('is null without a timer', () => {
    expect(getResponseMs(session, null, 104_500)).toBeNull();
  });

  it('does not penalize speed in self-paced mode', () => {
    expect(getResponseMs({ ...session, paceMode: 'self_paced' }, 10, 999_000)).toBe(0);
  });
});

describe('scoreVote', () => {
  it('gives faster answers more points', () => {
    expect(scoreVote(question, vote(1000), 0).points).toBe(900);
    expect(scoreVote(question, vote(8000), 0).points).toBe(200);
  });

  it('keeps the score after the host activates another question', () => {
    const answered = vote(8000, new Date(108_000));
    expect(scoreVote(question, answered, 100)).toEqual(scoreVote(question, answered, 500));
  });

  it('never drops below 10% for a correct answer', () => {
    expect(scoreVote(question, vote(60_000), 0).points).toBe(100);
  });

  it('gives full points without a timer and none for a wrong answer', () => {
    expect(scoreVote({ ...question, timer: null }, vote(null), 0).points).toBe(1000);
    expect(scoreVote({ ...question, correctAnswer: ['b'] }, vote(0), 0)).toEqual({ isCorrect: false, points: 0 });
  });

  it('falls back to the activation time for votes without a stored response time', () => {
    expect(scoreVote(question, vote(null, new Date(105_000)), 100).points).toBe(500);
  });
});
