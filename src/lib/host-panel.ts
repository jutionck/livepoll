import type { Question, Session } from '../types';

type PanelSession = Pick<
  Session,
  'status' | 'pace_mode' | 'active_question_id' | 'active_question_activated_at' | 'questions'
>;

export const isSelfPaced = (session: Pick<Session, 'pace_mode'>): boolean => session.pace_mode === 'self_paced';

export const nextQuestion = (session: PanelSession, questionId: string): Question | null => {
  const questions = Object.values(session.questions);
  const index = questions.findIndex((q) => q.id === questionId);
  return index === -1 ? null : (questions[index + 1] ?? null);
};

// Seconds until the question on screen closes, or null when nothing is counting
// down. Participants in a self-paced session are on different questions, so its
// time limits never apply.
export const secondsLeft = (session: PanelSession, now: number = Date.now()): number | null => {
  const timer = session.questions[session.active_question_id]?.timer;
  if (isSelfPaced(session) || !timer || !session.active_question_activated_at) return null;
  return Math.max(0, timer - (Math.floor(now / 1000) - session.active_question_activated_at));
};

// Voting closes after every question, so a closed session has only ended when
// a question has been opened and none is left after it.
export const isFinished = (session: PanelSession): boolean =>
  session.status === 'closed' &&
  !!session.active_question_id &&
  (isSelfPaced(session) || !nextQuestion(session, session.active_question_id));

// Whether a failed request means this browser may not control the session. A
// dropped connection or a server error is temporary and must not lock the host out.
export const isAccessError = (error: unknown): boolean => {
  const status = (error as { status?: number } | null)?.status;
  return status === 403 || status === 404;
};

export type HostAction = 'open' | 'openThis' | 'reopen' | 'close' | 'next' | 'finish';

// The steps offered in the action bar, the most likely one first
export const hostActions = (session: PanelSession, selectedId: string): HostAction[] => {
  const selfPaced = isSelfPaced(session);
  const onScreen = selfPaced || selectedId === session.active_question_id;
  if (session.status === 'active') {
    // The host is looking at another question than the one participants are answering
    if (!onScreen) return ['openThis', 'close'];
    return !selfPaced && nextQuestion(session, selectedId) ? ['close', 'next'] : ['close'];
  }
  if (!onScreen || !session.active_question_activated_at) return ['open'];
  return [isFinished(session) ? 'finish' : 'next', 'reopen'];
};
