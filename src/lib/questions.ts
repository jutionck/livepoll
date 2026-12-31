import crypto from 'crypto';

interface SessionState {
  status: string;
  paceMode: string;
  activeQuestionId: string | null;
}

// Question ids are "q1", "q2", ... "q10". The database sorts them as text
// (q1, q10, q2), so order them by number here.
export const sortQuestions = <T extends { qId: string }>(questions: T[]): T[] =>
  [...questions].sort((a, b) => a.qId.localeCompare(b.qId, 'en', { numeric: true }));

// Whether participants can currently answer this question.
export const isQuestionOpen = (session: SessionState, qId: string): boolean =>
  session.status === 'active' && (session.paceMode === 'self_paced' || session.activeQuestionId === qId);

// The answer key may only be shown publicly once a question has been played:
// it is no longer open, and it has votes (otherwise it is still upcoming).
export const isAnswerRevealed = (session: SessionState, qId: string, voteCount: number): boolean =>
  voteCount > 0 && !isQuestionOpen(session, qId);

// The raw participant id is what authorizes changing a vote, so public endpoints
// return this one-way id instead. It is stable within a session.
export const publicParticipantId = (sessionCode: string, participantId: string): string =>
  crypto.createHash('sha256').update(`${sessionCode}:${participantId}`).digest('hex').slice(0, 16);
