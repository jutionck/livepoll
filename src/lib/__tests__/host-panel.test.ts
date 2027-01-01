import { describe, expect, it } from 'vitest';
import type { Question, Session } from '../../types';
import { hostActions, isAccessError, isFinished, nextQuestion, secondsLeft } from '../host-panel';

const question = (id: string, timer: number | null = null): Question => ({
  id,
  type: 'multiple_choice',
  title: id,
  options: {},
  timer,
});

const session: Session = {
  code: 'ABC234',
  title: 'Kuis',
  status: 'active',
  pace_mode: 'presenter',
  active_question_id: 'q1',
  active_question_activated_at: 100,
  questions: { q1: question('q1', 30), q2: question('q2') },
  version: 1,
};

describe('secondsLeft', () => {
  it('counts down from when the question was opened and stops at zero', () => {
    expect(secondsLeft(session, 110_000)).toBe(20);
    expect(secondsLeft(session, 500_000)).toBe(0);
  });

  it('is null in self-paced mode, so the panel never closes voting on its own', () => {
    expect(secondsLeft({ ...session, pace_mode: 'self_paced' }, 500_000)).toBeNull();
  });

  it('is null without a time limit or before the question was opened', () => {
    expect(secondsLeft({ ...session, active_question_id: 'q2' }, 110_000)).toBeNull();
    expect(secondsLeft({ ...session, active_question_activated_at: null }, 110_000)).toBeNull();
  });
});

describe('nextQuestion', () => {
  it('returns the question after the given one', () => {
    expect(nextQuestion(session, 'q1')?.id).toBe('q2');
    expect(nextQuestion(session, 'q2')).toBeNull();
    expect(nextQuestion(session, 'unknown')).toBeNull();
  });
});

describe('isFinished', () => {
  it('is false between questions', () => {
    expect(isFinished({ ...session, status: 'closed' })).toBe(false);
  });

  it('is false for a session that has not started', () => {
    expect(isFinished({ ...session, active_question_id: '', status: 'closed' })).toBe(false);
  });

  it('is true once the last question is closed', () => {
    expect(isFinished({ ...session, active_question_id: 'q2' })).toBe(false);
    expect(isFinished({ ...session, active_question_id: 'q2', status: 'closed' })).toBe(true);
  });

  it('is true when a self-paced session is closed', () => {
    expect(isFinished({ ...session, pace_mode: 'self_paced', status: 'closed' })).toBe(true);
  });
});

describe('isAccessError', () => {
  it('only treats a refused or missing session as an access problem', () => {
    expect(isAccessError(Object.assign(new Error(), { status: 403 }))).toBe(true);
    expect(isAccessError(Object.assign(new Error(), { status: 404 }))).toBe(true);
    expect(isAccessError(Object.assign(new Error(), { status: 500 }))).toBe(false);
    expect(isAccessError(new TypeError('Failed to fetch'))).toBe(false);
    expect(isAccessError(null)).toBe(false);
  });
});

describe('hostActions', () => {
  const closed: Session = { ...session, status: 'closed' };

  it('offers to open a question that has not been opened yet', () => {
    expect(hostActions({ ...closed, active_question_activated_at: null }, 'q1')).toEqual(['open']);
    expect(hostActions(closed, 'q2')).toEqual(['open']);
  });

  it('offers to close voting first, then to move on', () => {
    expect(hostActions(session, 'q1')).toEqual(['close', 'next']);
    expect(hostActions(closed, 'q1')).toEqual(['next', 'reopen']);
  });

  it('offers to open the selected question while another one is open', () => {
    expect(hostActions(session, 'q2')).toEqual(['openThis', 'close']);
  });

  it('ends with the results after the last question', () => {
    expect(hostActions({ ...session, active_question_id: 'q2' }, 'q2')).toEqual(['close']);
    expect(hostActions({ ...closed, active_question_id: 'q2' }, 'q2')).toEqual(['finish', 'reopen']);
  });

  it('only opens and closes a self-paced session, whichever question is selected', () => {
    expect(hostActions({ ...session, pace_mode: 'self_paced' }, 'q2')).toEqual(['close']);
    expect(hostActions({ ...closed, pace_mode: 'self_paced' }, 'q2')).toEqual(['finish', 'reopen']);
  });
});
