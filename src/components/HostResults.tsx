'use client';

import React from 'react';
import { Check, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Question } from '../types';
import { KeyTile } from './KeyTile';
import { CORRECT_COLOR, MUTED_COLOR, optionColor, RATING_FILL } from './optionColors';
import { ResultRow } from './ResultRow';
import { secondaryText } from './ui';
import { WordCloudVisualizer } from './WordCloudVisualizer';

export const HostResults: React.FC<{
  question: Question;
  data: any;
  totalVotes: number;
  // Only after voting closed, because hosts sometimes share this page with their audience
  showCorrect: boolean;
}> = ({ question, data, totalVotes, showCorrect }) => {
  const t = useTranslations('host');
  const resultOf = (key: string | number) => {
    const count: number = data?.results?.[key] || 0;
    return { count, percent: totalVotes > 0 ? (count / totalVotes) * 100 : 0 };
  };

  if (question.type === 'open_text') {
    return <WordCloudVisualizer words={data?.words || []} responses={data?.responses || []} totalVotes={totalVotes} />;
  }

  if (question.type === 'rating') {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
        <div className="shrink-0">
          <p className="text-6xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {data?.average_rating || 0}
          </p>
          <p className={`mt-2 text-sm ${secondaryText}`}>{t('average')}</p>
        </div>
        <ul className="flex-1 grid gap-2 text-slate-900 dark:text-white">
          {[5, 4, 3, 2, 1].map((value) => (
            <ResultRow
              key={value}
              tile={<KeyTile>{value}</KeyTile>}
              label={<Star size={16} fill="currentColor" className="text-amber-500" aria-hidden="true" />}
              fill={RATING_FILL}
              result={resultOf(value)}
            />
          ))}
        </ul>
      </div>
    );
  }

  const correctKeys = showCorrect && question.correct_answer?.length ? question.correct_answer : null;
  return (
    <ul className="grid gap-2 text-slate-900 dark:text-white">
      {Object.entries(question.options || {}).map(([key, label]) => {
        const correct = !!correctKeys?.includes(key);
        const color = correct ? CORRECT_COLOR : correctKeys ? MUTED_COLOR : optionColor(key);
        return (
          <ResultRow
            key={key}
            tile={<KeyTile color={color.tile}>{key.toUpperCase()}</KeyTile>}
            label={
              <>
                {label}
                {correct && (
                  <span className="flex items-center gap-1 text-sm font-medium text-emerald-800 dark:text-emerald-300">
                    <Check size={16} strokeWidth={2} aria-hidden="true" /> {t('correctOption')}
                  </span>
                )}
              </>
            }
            fill={color.fill}
            result={resultOf(key)}
            highlight={correct}
          />
        );
      })}
    </ul>
  );
};
