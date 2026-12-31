import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getLang, msg, err } from '@/lib/api-errors';
import { isAnswerRevealed, isQuestionOpen, publicParticipantId, sortQuestions } from '@/lib/questions';
import { isCorrectVote, scoreVote } from '@/lib/quiz-scoring';

export async function GET(request: Request) {
  const lang = getLang(request);
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code')?.toUpperCase();

    if (!code) {
      return err('CODE_REQUIRED', 400, lang);
    }

    const session = await prisma.session.findUnique({ where: { code } });
    if (!session) {
      return err('SESSION_NOT_FOUND', 404, lang);
    }

    const questions = sortQuestions(await prisma.question.findMany({ where: { sessionCode: code } }));

    const votes = await prisma.vote.findMany({
      where: { sessionCode: code },
    });

    const isQuiz = questions.some((q) => q.correctAnswer);
    // Scores for a question that is still open would reveal its correct answer
    const scoresPending = questions.some((q) => q.correctAnswer && isQuestionOpen(session, q.qId));

    const participantMap = new Map<string, { name: string; correct: number; total: number; points: number }>();

    votes.forEach((v) => {
      const question = questions.find((q) => q.qId === v.questionId);
      if (question?.correctAnswer && isQuestionOpen(session, question.qId)) return;

      const entry = participantMap.get(v.participantId) || {
        name: v.participantName || 'Tanpa Nama',
        correct: 0,
        total: 0,
        points: 0,
      };

      if (question?.correctAnswer) {
        entry.total++;
        const { isCorrect, points } = scoreVote(question, v, session.activeQuestionActivatedAt);
        if (isCorrect) entry.correct++;
        entry.points += points;
      }

      participantMap.set(v.participantId, entry);
    });

    const leaderboard = [...participantMap.entries()]
      .map(([participantId, data]) => ({
        participant_id: publicParticipantId(code, participantId),
        name: data.name,
        correct: data.correct,
        total: data.total,
        points: data.points,
      }))
      .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));

    // Per-question breakdown for the public results page
    const questionStats = questions.map((q) => {
      const qVotes = votes.filter((v) => v.questionId === q.qId);
      const opts = (q.options as Record<string, string>) ?? {};
      const counts: Record<string, number> = {};
      Object.keys(opts).forEach((k) => {
        counts[k] = 0;
      });

      let correctArr: string[] | null = null;
      if (q.correctAnswer && isAnswerRevealed(session, q.qId, qVotes.length)) {
        correctArr = JSON.parse(JSON.stringify(q.correctAnswer)) as string[];
      }

      qVotes.forEach((v) => {
        const raw = JSON.parse(JSON.stringify(v.vote)) as string | string[];
        const arr = Array.isArray(raw) ? raw : [raw];
        arr.forEach((k) => {
          if (k in counts) counts[k]++;
        });
      });

      const labels = Object.fromEntries(Object.entries(opts).map(([k, v]) => [k, String(v)]));

      return {
        question_id: q.qId,
        title: q.title,
        type: q.type,
        has_answer: !!q.correctAnswer,
        correct_answer: correctArr ? correctArr.map((k) => labels[k] || k) : null,
        total_answers: qVotes.length,
        correct_count: correctArr ? qVotes.filter((v) => isCorrectVote(correctArr, v.vote)).length : null,
        options: Object.entries(opts).map(([k, label]) => ({
          key: k,
          label: String(label),
          count: counts[k] ?? 0,
        })),
      };
    });

    return NextResponse.json({
      code,
      title: session.title,
      is_quiz: isQuiz,
      scores_pending: scoresPending,
      leaderboard,
      question_stats: questionStats,
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || msg('SERVER_ERROR', lang) }, { status: 500 });
  }
}
