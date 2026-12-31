const MAX_POINTS = 1000;
const MIN_FACTOR = 0.1;

const toSet = (value: unknown): Set<string> => new Set((Array.isArray(value) ? value : [value]).map(String));

export const isCorrectVote = (correctAnswer: unknown, vote: unknown): boolean => {
  const correct = toSet(correctAnswer);
  const given = toSet(vote);
  return correct.size === given.size && [...correct].every((x) => given.has(x));
};

// Time taken to answer, stored with the vote so the score no longer depends on
// which question is active when the leaderboard is computed.
export const getResponseMs = (
  session: { paceMode: string; activeQuestionActivatedAt: number | null },
  timer: number | null,
  now: number = Date.now(),
): number | null => {
  if (!timer) return null;
  // Timers are not enforced in self-paced mode, so speed does not count there.
  if (session.paceMode === 'self_paced') return 0;
  if (!session.activeQuestionActivatedAt) return null;
  return Math.max(0, Math.round(now - session.activeQuestionActivatedAt * 1000));
};

// Kahoot-style: faster correct answers earn more points (up to 1000).
export const scoreVote = (
  question: { timer: number | null; correctAnswer: unknown },
  vote: { vote: unknown; responseMs: number | null; updatedAt: Date },
  activatedAt: number | null,
): { isCorrect: boolean; points: number } => {
  if (!isCorrectVote(question.correctAnswer, vote.vote)) return { isCorrect: false, points: 0 };

  const { timer } = question;
  if (!timer) return { isCorrect: true, points: MAX_POINTS };

  // Votes saved before response_ms existed fall back to the activation time.
  const elapsed =
    vote.responseMs !== null
      ? vote.responseMs / 1000
      : activatedAt
        ? Math.max(0, vote.updatedAt.getTime() / 1000 - activatedAt)
        : 0;
  const factor = Math.max(MIN_FACTOR, 1 - elapsed / timer);
  return { isCorrect: true, points: Math.round(MAX_POINTS * factor) };
};
