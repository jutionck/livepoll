'use client';

import React, { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Fireworks } from './Fireworks';
import { KeyTile } from './KeyTile';
import { screenBody, screenSmall, secondaryText } from './ui';

export interface RankingEntry {
  participant_id: string;
  name: string;
  correct: number;
  total: number;
  points: number;
}

// In screen order: second, first, third. The last place is revealed first.
const PLACES = [
  { rank: 2, step: 2, height: 'h-[32vh]', color: 'bg-slate-300' },
  { rank: 1, step: 3, height: 'h-[46vh]', color: 'bg-amber-400' },
  { rank: 3, step: 1, height: 'h-[21vh]', color: 'bg-orange-400' },
];

// Fills the screen on a dark stage, with the steps standing on the bottom edge
export const PresentationPodium: React.FC<{
  ranking: RankingEntry[];
  loading: boolean;
  // The full list instead of the podium
  showRanking: boolean;
}> = ({ ranking, loading, showRanking }) => {
  const t = useTranslations('presentation');
  const locale = useLocale();
  const [revealed, setRevealed] = useState(0);
  const hasRanking = ranking.length > 0;
  const points = (n: number) => t('points', { n: Number(n || 0).toLocaleString(locale) });

  // Third, second, then first place
  useEffect(() => {
    if (!hasRanking) return;
    const timers = [300, 1300, 2300].map((delay, i) => setTimeout(() => setRevealed(i + 1), delay));
    return () => timers.forEach(clearTimeout);
  }, [hasRanking]);

  return (
    <main className="flex-1 flex flex-col">
      <h1 className="text-[clamp(2rem,min(5vw,9vh),7rem)] font-semibold leading-none tracking-tight text-center">
        {t('finalResult')}
      </h1>

      {!hasRanking ? (
        <p className={`mt-8 text-center ${screenBody} ${secondaryText}`}>
          {loading ? t('loading') : t('leaderboardEmpty')}
        </p>
      ) : showRanking ? (
        <ol className="w-full max-w-5xl mx-auto mt-[4vh] pb-10 divide-y divide-slate-800">
          {ranking.map((entry, index) => (
            <li key={entry.participant_id} className={`flex items-center gap-4 py-3 ${screenBody}`}>
              <KeyTile large>{index + 1}</KeyTile>
              <span className="min-w-0 flex-1">
                <span className="block truncate">{entry.name}</span>
                <span className={`block ${screenSmall} ${secondaryText}`}>
                  {t('correctCount', { correct: entry.correct, total: entry.total })}
                </span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{points(entry.points)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <>
          <ol className="mt-auto pt-8 flex items-end justify-center gap-2 lg:gap-[1vw]">
            {PLACES.map(({ rank, step, height, color }) => {
              const entry = ranking[rank - 1];
              if (!entry) return null;
              return (
                <li
                  key={rank}
                  className={`flex-1 min-w-0 max-w-[26vw] max-sm:max-w-none text-center ${revealed >= step ? 'animate-podium-pop motion-reduce:animate-none' : 'invisible'}`}
                >
                  <p className="text-[clamp(1rem,2.6vw,3.75rem)] font-semibold leading-tight line-clamp-2 break-words">
                    {entry.name}
                  </p>
                  <p className="mt-1 mb-[2vh] text-[clamp(0.875rem,1.6vw,2.25rem)] tabular-nums text-slate-300">
                    {points(entry.points)}
                  </p>
                  <div className={`${height} ${color} rounded-t-2xl flex justify-center pt-[3vh]`}>
                    <span className="text-[clamp(2.5rem,min(7vw,13vh),9rem)] font-semibold leading-none text-slate-950">
                      {rank}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* One burst per place, bigger for a higher place */}
          {revealed > 0 && <Fireworks key={revealed} size={revealed} />}
        </>
      )}
    </main>
  );
};
