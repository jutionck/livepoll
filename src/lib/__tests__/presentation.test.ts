import { describe, expect, it } from 'vitest';
import type { Question, Session } from '../../types';
import { presentationView } from '../presentation';

const question = (id: string): Question => ({ id, type: 'multiple_choice', title: id, options: {} });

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

describe('presentationView', () => {
  it('waits until the first question has been opened', () => {
    const notStarted: Session = { ...session, status: 'closed', active_question_activated_at: null };
    expect(presentationView(notStarted)).toBe('waiting');
    expect(presentationView({ ...notStarted, pace_mode: 'self_paced' })).toBe('waiting');
    expect(presentationView({ ...notStarted, questions: { q1: question('q1') } })).toBe('waiting');
  });

  it('stays on the question after it closes while more questions follow', () => {
    expect(presentationView(session)).toBe('question');
    expect(presentationView({ ...session, status: 'closed' })).toBe('question');
  });

  it('ends only when the last question is closed', () => {
    expect(presentationView({ ...session, active_question_id: 'q2' })).toBe('question');
    expect(presentationView({ ...session, active_question_id: 'q2', status: 'closed' })).toBe('ended');
  });

  it('shows all questions in a self-paced session until it is closed', () => {
    expect(presentationView({ ...session, pace_mode: 'self_paced' })).toBe('overview');
    expect(presentationView({ ...session, pace_mode: 'self_paced', status: 'closed' })).toBe('ended');
  });
});
