import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getLang, msg, err } from '@/lib/api-errors';
import { publicParticipantId } from '@/lib/questions';

export async function GET(request: Request) {
  const lang = getLang(request);
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code')?.toUpperCase();

    if (!code) {
      return err('CODE_REQUIRED', 400, lang);
    }

    const [count, latest] = await Promise.all([
      prisma.joinedParticipant.count({ where: { sessionCode: code } }),
      prisma.joinedParticipant.findMany({
        where: { sessionCode: code },
        orderBy: { createdAt: 'desc' },
        take: 300,
        select: { participantId: true, participantName: true, createdAt: true },
      }),
    ]);
    const joined = latest.reverse();

    return NextResponse.json({
      count,
      participants: joined.map((j) => ({
        participant_id: publicParticipantId(code, j.participantId),
        name: j.participantName || 'Tanpa Nama',
        joined_at: j.createdAt,
      })),
    });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || msg('SERVER_ERROR', lang) }, { status: 500 });
  }
}
