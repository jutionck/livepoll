'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Fireworks } from './Fireworks';
import { KeyTile } from './KeyTile';
import { btnSecondary, screenBody, screenSmall, secondaryText } from './ui';

export interface RankingEntry {
  participant_id: string;
  name: string;
  correct: number;
  total: number;
  points: number;
}

// In screen order: second, first, third. The last place is revealed first.
const PLACES = [
  { rank: 2, step: 2, height: 'h-[18vh]', color: 'bg-slate-300 dark:bg-slate-400' },
  { rank: 1, step: 3, height: 'h-[28vh]', color: 'bg-amber-400 dark:bg-amber-500' },
  { rank: 3, step: 1, height: 'h-[12vh]', color: 'bg-orange-400 dark:bg-orange-500' },
];

export const PresentationPodium: React.FC<{
  ranking: RankingEntry[];
  loading: boolean;
  backLabel: string;
  onBack: () => void;
}> = ({ ranking, loading, backLabel, onBack }) => {
  const t = useTranslations('presentation');
  const locale = useLocale();
  const [revealed, setRevealed] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const hasRanking = ranking.length > 0;
  const points = (n: number) => t('points', { n: Number(n || 0).toLocaleString(locale) });

  // Third, second, then first place
  useEffect(() => {
    if (!hasRanking) return;
    const timers = [300, 1300, 2300].map((delay, i) => setTimeout(() => setRevealed(i + 1), delay));
    return () => timers.forEach(clearTimeout);
  }, [hasRanking]);

  return (
    <section className="w-full">
      <h1 className="text-[clamp(2rem,4.5vw,6rem)] font-semibold leading-none tracking-tight text-center">
        {t('finalResult')}
      </h1>

      {!hasRanking ? (
        <p className={`mt-8 text-center ${screenBody} ${secondaryText}`}>
          {loading ? t('loading') : t('leaderboardEmpty')}
        </p>
      ) : (
        <>
          <ol className="mt-8 lg:mt-12 flex items-end justify-center gap-3 lg:gap-6">
            {PLACES.map(({ rank, step, height, color }) => {
              const entry = ranking[rank - 1];
              if (!entry) return null;
              return (
                <li
                  key={rank}
                  className={`flex-1 min-w-0 max-w-[22rem] text-center ${revealed >= step ? 'animate-podium-pop motion-reduce:animate-none' : 'invisible'}`}
                >
                  <p className="text-[clamp(1rem,2.2vw,3rem)] font-semibold leading-tight line-clamp-2 break-words">
                    {entry.name}
                  </p>
                  <p className={`mt-1 mb-3 text-[clamp(0.875rem,1.6vw,2rem)] tabular-nums ${secondaryText}`}>
                    {points(entry.points)}
                  </p>
                  <div className={`${height} ${color} rounded-t-2xl flex items-center justify-center`}>
                    <span className="text-[clamp(1.75rem,4vw,5rem)] font-semibold leading-none text-slate-900">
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

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onBack} className={btnSecondary}>
          <ArrowLeft size={16} strokeWidth={1.5} /> {backLabel}
        </button>
        {revealed === 3 && ranking.length > 3 && (
          <button
            type="button"
            onClick={() => setShowAll((open) => !open)}
            aria-expanded={showAll}
            className={btnSecondary}
          >
            {showAll ? t('hideAll') : t('seeAll')}
            <ChevronDown
              size={16}
              strokeWidth={1.5}
              className={`transition-transform ${showAll ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {showAll && ranking.length > 3 && (
        <ol
          start={4}
          className="mt-6 max-w-3xl mx-auto divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800"
        >
          {ranking.slice(3).map((entry, index) => (
            <li key={entry.participant_id} className={`flex items-center gap-4 py-3 ${screenBody}`}>
              <KeyTile large>{index + 4}</KeyTile>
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
      )}
    </section>
  );
};
