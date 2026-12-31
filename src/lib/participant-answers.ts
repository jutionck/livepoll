import type { ParticipantAnswer, VoteValue } from '../types';
import { isAnswerRevealed } from './questions';
import { scoreVote } from './quiz-scoring';

interface AnswerSession {
  status: string;
  paceMode: string;
  activeQuestionId: string | null;
  activeQuestionActivatedAt: number | null;
}

// One participant's own answers by question id. Whether an answer was right
// follows the same rule as the public results: only after the question closed.
export const participantAnswers = (
  session: AnswerSession,
  questions: { qId: string; timer: number | null; correctAnswer: unknown }[],
  votes: { questionId: string; vote: unknown; responseMs: number | null; updatedAt: Date }[],
): Record<string, ParticipantAnswer> => {
  const answers: Record<string, ParticipantAnswer> = {};
  for (const vote of votes) {
    const question = questions.find((q) => q.qId === vote.questionId);
    if (!question) continue;
    const revealed = !!question.correctAnswer && isAnswerRevealed(session, question.qId, 1);
    const score = revealed ? scoreVote(question, vote, session.activeQuestionActivatedAt) : null;
    answers[question.qId] = {
      vote: vote.vote as VoteValue,
      correct_answer: revealed ? (question.correctAnswer as string[]) : null,
      is_correct: score ? score.isCorrect : null,
      points: score ? score.points : null,
    };
  }
  return answers;
};
