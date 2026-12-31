'use client';

import React from 'react';
import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Question } from '../types';
import { KeyTile } from './KeyTile';
import { secondaryText } from './ui';
import { WordCloudVisualizer } from './WordCloudVisualizer';

const Bar: React.FC<{ percent: number }> = ({ percent }) => (
  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
    <div className="h-full rounded-full bg-slate-900 dark:bg-white" style={{ width: `${percent}%` }} />
  </div>
);

export const HostResults: React.FC<{ question: Question; data: any; totalVotes: number }> = ({
  question,
  data,
  totalVotes,
}) => {
  const t = useTranslations('host');
  const countOf = (key: string | number): number => data?.results?.[key] || 0;
  const percentOf = (key: string | number) => (totalVotes > 0 ? (countOf(key) / totalVotes) * 100 : 0);

  if (question.type === 'open_text') {
    return <WordCloudVisualizer words={data?.words || []} responses={data?.responses || []} totalVotes={totalVotes} />;
  }

  if (question.type === 'rating') {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
        <div className="shrink-0">
          <p className="text-5xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {data?.average_rating || 0}
          </p>
          <p className={`mt-2 text-sm ${secondaryText}`}>{t('average')}</p>
        </div>
        <ul className="flex-1 space-y-3">
          {[5, 4, 3, 2, 1].map((value) => (
            <li key={value} className="grid grid-cols-[2.25rem_1fr_2.5rem] items-center gap-3 text-sm tabular-nums">
              <span className="flex items-center gap-1 text-slate-900 dark:text-white">
                {value} <Star size={14} fill="currentColor" className="text-amber-500" aria-hidden="true" />
              </span>
              <Bar percent={percentOf(value)} />
              <span className={`text-right ${secondaryText}`}>{countOf(value)}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <ul className="space-y-5">
      {Object.entries(question.options || {}).map(([key, label]) => (
        <li key={key}>
          <div className="flex items-start justify-between gap-4 mb-2">
            <span className="flex items-start gap-3 min-w-0">
              <KeyTile>{key.toUpperCase()}</KeyTile>
              <span className="min-w-0 break-words text-base leading-6 text-slate-900 dark:text-white">{label}</span>
            </span>
            <span className="shrink-0 text-sm leading-6 tabular-nums text-slate-900 dark:text-white">
              <span className="font-semibold">{countOf(key)}</span>{' '}
              <span className={secondaryText}>({Math.round(percentOf(key))}%)</span>
            </span>
          </div>
          <Bar percent={percentOf(key)} />
        </li>
      ))}
    </ul>
  );
};
