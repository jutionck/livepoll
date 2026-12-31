import type { ParticipantAnswer, Question, Session, VoteValue } from '../types';
import { presentationView } from './presentation';

// question: can be answered now
// sent: answered, and the answer can still be changed
// timeUp: the time limit passed, but the host has not closed voting yet
// closed: voting closed and more questions follow
export type ParticipantView = 'waiting' | 'selfPaced' | 'question' | 'sent' | 'timeUp' | 'closed' | 'ended';

export const participantView = (
  session: Pick<Session, 'status' | 'pace_mode' | 'active_question_id' | 'active_question_activated_at' | 'questions'>,
  { timeLeft, answered }: { timeLeft: number | null; answered: boolean },
): ParticipantView => {
  const screen = presentationView(session);
  if (screen === 'waiting' || screen === 'ended') return screen;
  if (screen === 'overview') return 'selfPaced';
  if (session.status === 'closed') return 'closed';
  if (timeLeft === 0) return 'timeUp';
  return answered ? 'sent' : 'question';
};

export const isEmptyVote = (vote: VoteValue | null | undefined): boolean =>
  vote === null ||
  vote === undefined ||
  (typeof vote === 'string' && !vote.trim()) ||
  (Array.isArray(vote) && vote.length === 0);

export const quizScore = (
  questions: Pick<Question, 'id' | 'has_answer'>[],
  answers: Record<string, ParticipantAnswer>,
): { correct: number; total: number; points: number } => {
  const quizQuestions = questions.filter((q) => q.has_answer);
  return {
    total: quizQuestions.length,
    correct: quizQuestions.filter((q) => answers[q.id]?.is_correct).length,
    points: quizQuestions.reduce((sum, q) => sum + (answers[q.id]?.points ?? 0), 0),
  };
};

// The name used in one session: null until the participant was asked, and empty
// when they chose to stay anonymous.
export const loadName = (code: string): string | null => localStorage.getItem(`name_${code}`);

export const saveName = (code: string, name: string) => {
  localStorage.setItem(`name_${code}`, name);
  // Fills in the name field the next time they join a session
  if (name) localStorage.setItem('participant_name', name);
};

// Identifies this browser to the API. It authorizes changing a vote, so it never leaves in an address.
export const getParticipantId = (): string => {
  let id = localStorage.getItem('participant_id');
  if (!id) {
    id = `p-${Math.random().toString(36).substring(2, 15)}-${Date.now()}`;
    localStorage.setItem('participant_id', id);
  }
  return id;
};
