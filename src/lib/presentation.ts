import type { Session } from '../types';
import { isFinished, isSelfPaced } from './host-panel';

// waiting: nothing has been opened yet
// question: the question on screen, open or closed
// overview: every question at once, because self-paced participants are on different ones
// ended: no question is left to open
export type PresentationView = 'waiting' | 'question' | 'overview' | 'ended';

export const presentationView = (
  session: Pick<Session, 'status' | 'pace_mode' | 'active_question_id' | 'active_question_activated_at' | 'questions'>,
): PresentationView => {
  // The public API names the first question as active even before the start,
  // so only the time it was opened tells whether the session has started.
  if (session.status === 'closed' && !session.active_question_activated_at) return 'waiting';
  if (isFinished(session)) return 'ended';
  return isSelfPaced(session) ? 'overview' : 'question';
};
