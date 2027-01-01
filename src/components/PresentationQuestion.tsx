'use client';

import React from 'react';
import { Check, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Question, QuestionType } from '../types';
import { KeyTile } from './KeyTile';
import { screenBody, screenSmall, secondaryText } from './ui';
import { WordCloudVisualizer } from './WordCloudVisualizer';

const TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'typeSingle',
  multiple_selection: 'typeMultiple',
  rating: 'typeRating',
  open_text: 'typeOpenText',
};

// Text sizes on this screen follow the window width, so they stay readable on a projector
const titleSize = (title: string) =>
  title.length > 90 ? 'text-[clamp(1.375rem,2.5vw,3.25rem)]' : 'text-[clamp(1.75rem,3.8vw,5rem)]';

const Bar: React.FC<{ percent: number; className?: string }> = ({
  percent,
  className = 'bg-slate-900 dark:bg-white',
}) => (
  <div className="h-3 2xl:h-4 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
    <div
      className={`h-full w-full rounded-full origin-left transition-transform duration-500 ease-out motion-reduce:transition-none ${percent > 0 ? '' : 'invisible'} ${className}`}
      style={{ transform: `translateX(${percent - 100}%)` }}
    />
  </div>
);

export const PresentationQuestion: React.FC<{
  question: Pick<Question, 'type' | 'title' | 'options'>;
  number: number;
  total: number;
  data: any;
  // A quiz question that is still open. Seeing the votes would give the answer away.
  hideResults: boolean;
  correctAnswers: string[] | null;
  joinedCount: number;
  closed: boolean;
  timer: React.ReactNode;
}> = ({ question, number, total, data, hideResults, correctAnswers, joinedCount, closed, timer }) => {
  const t = useTranslations('presentation');
  const totalVotes: number = data?.total_votes || 0;
  const countOf = (key: string | number): number => data?.results?.[key] || 0;
  const percentOf = (key: string | number) => (totalVotes > 0 ? (countOf(key) / totalVotes) * 100 : 0);

  return (
    <section>
      <div className="flex items-start justify-between gap-6 lg:gap-12">
        <div className="min-w-0">
          <p className={`${screenSmall} ${secondaryText}`}>
            {t('questionNumber', { current: number, total })}, {t(TYPE_LABELS[question.type])}
          </p>
          <h1
            className={`mt-2 lg:mt-3 ${titleSize(question.title)} font-semibold leading-[1.15] tracking-tight text-balance break-words`}
          >
            {question.title}
          </h1>
          <p role="status" className={`mt-3 lg:mt-4 ${screenBody} tabular-nums ${secondaryText}`}>
            {closed
              ? t('answeredClosed', { n: totalVotes })
              : hideResults && joinedCount > 0 && joinedCount >= totalVotes
                ? t('answeredOf', { n: totalVotes, total: joinedCount })
                : t('answered', { n: totalVotes })}
          </p>
        </div>
        {timer}
      </div>

      <div className="mt-[clamp(1.25rem,4vh,3rem)]">
        {question.type === 'open_text' ? (
          <WordCloudVisualizer
            words={data?.words || []}
            responses={data?.responses || []}
            totalVotes={totalVotes}
            isPresentation
          />
        ) : question.type === 'rating' ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-8 lg:gap-16">
            <div className="shrink-0">
              <p className="text-[clamp(4rem,9vw,11rem)] font-semibold leading-none tracking-tight tabular-nums">
                {data?.average_rating || 0}
              </p>
              <p className={`mt-3 ${screenSmall} ${secondaryText}`}>{t('average')}</p>
            </div>
            <ul className="flex-1 space-y-4 lg:space-y-5">
              {[5, 4, 3, 2, 1].map((value) => (
                <li
                  key={value}
                  className={`grid grid-cols-[auto_1fr_auto] items-center gap-4 ${screenBody} tabular-nums`}
                >
                  <span className="flex items-center gap-2">
                    {value} <Star size={20} fill="currentColor" className="text-amber-500" aria-hidden="true" />
                  </span>
                  <Bar percent={percentOf(value)} />
                  <span className="min-w-[2ch] text-right">{countOf(value)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul
            className={
              hideResults ? 'grid gap-[clamp(0.625rem,1.8vh,1.25rem)]' : 'grid gap-[clamp(0.75rem,2.4vh,1.75rem)]'
            }
          >
            {Object.entries(question.options || {}).map(([key, label]) => {
              const correct = !!correctAnswers?.includes(label);
              if (hideResults) {
                return (
                  <li
                    key={key}
                    className="flex items-center gap-4 p-3 lg:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    <KeyTile large>{key.toUpperCase()}</KeyTile>
                    <span className={`min-w-0 break-words leading-snug ${screenBody}`}>{label}</span>
                  </li>
                );
              }
              return (
                <li key={key}>
                  <div className="flex items-center justify-between gap-6 mb-2">
                    <span className="flex items-center gap-4 min-w-0">
                      <KeyTile large tone={correct ? 'correct' : 'default'}>
                        {key.toUpperCase()}
                      </KeyTile>
                      <span className={`min-w-0 break-words leading-snug ${screenBody}`}>
                        {label}
                        {correct && (
                          <span
                            className={`inline-flex items-center gap-1 ml-4 ${screenSmall} font-medium text-emerald-700 dark:text-emerald-400`}
                          >
                            <Check size={20} strokeWidth={2} aria-hidden="true" /> {t('correctAnswer')}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className={`shrink-0 tabular-nums ${screenBody}`}>
                      <span className="font-semibold">{countOf(key)}</span>{' '}
                      <span className={secondaryText}>({Math.round(percentOf(key))}%)</span>
                    </span>
                  </div>
                  <Bar
                    percent={percentOf(key)}
                    className={
                      correct
                        ? 'bg-emerald-700 dark:bg-emerald-500'
                        : correctAnswers
                          ? 'bg-slate-400 dark:bg-slate-500'
                          : undefined
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
