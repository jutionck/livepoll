import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { DEMO_SESSION_TITLE } from '@/config';

export async function GET() {
  try {
    const realSession = { title: { not: DEMO_SESSION_TITLE } };
    const [sessionCount, voteCount] = await Promise.all([
      prisma.session.count({ where: realSession }),
      prisma.vote.count({ where: { session: realSession } }),
    ]);

    return NextResponse.json({
      sessions: sessionCount,
      votes: voteCount,
    });
  } catch {
    return NextResponse.json({ sessions: 0, votes: 0 });
  }
}
