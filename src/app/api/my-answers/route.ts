import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getLang, msg, err } from '@/lib/api-errors';
import { participantAnswers } from '@/lib/participant-answers';

// What one participant answered, so their page can show it after a reload or once
// voting closes. This is a POST because the participant id is what authorizes
// changing a vote, and addresses end up in logs.
export async function POST(request: Request) {
  const lang = getLang(request);
  try {
    const { code, participant_id } = await request.json();
    const sessionCode = String(code || '').toUpperCase();
    const participantId = String(participant_id || '').slice(0, 100);
    if (!sessionCode || !participantId) {
      return err('DATA_INCOMPLETE', 400, lang);
    }

    const session = await prisma.session.findUnique({ where: { code: sessionCode } });
    if (!session) {
      return err('SESSION_NOT_FOUND', 404, lang);
    }

    const [questions, votes] = await Promise.all([
      prisma.question.findMany({ where: { sessionCode } }),
      prisma.vote.findMany({ where: { sessionCode, participantId } }),
    ]);

    return NextResponse.json({ answers: participantAnswers(session, questions, votes) });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: msg('SERVER_ERROR', lang) }, { status: 500 });
  }
}
