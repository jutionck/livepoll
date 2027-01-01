'use client';

import React from 'react';
import { Check, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Question, QuestionType } from '../types';
import { KeyTile } from './KeyTile';
import { CORRECT_COLOR, MUTED_COLOR, optionColor, RATING_FILL } from './optionColors';
import { ResultRow } from './ResultRow';
import { screenSmall, secondaryText } from './ui';
import { WordCloudVisualizer } from './WordCloudVisualizer';

const TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'typeSingle',
  multiple_selection: 'typeMultiple',
  rating: 'typeRating',
  open_text: 'typeOpenText',
};

// Text sizes on this screen follow the window, so they stay readable on a projector
const titleSize = (title: string) => {
  if (title.length > 110) return 'text-[clamp(1.375rem,min(2.5vw,4.4vh),3.5rem)]';
  if (title.length > 55) return 'text-[clamp(1.5rem,min(3.1vw,5.5vh),4.25rem)]';
  return 'text-[clamp(1.75rem,min(4vw,7vh),5.5rem)]';
};

// Rows share the height that is left, up to a limit that keeps two options from becoming huge.
// Two columns leave half the width for a label, so the text is smaller to keep all rows on screen.
const Rows: React.FC<{ count: number; columns?: boolean; children: React.ReactNode }> = ({
  count,
  columns = false,
  children,
}) => (
  <ul
    className={`flex-1 grid gap-3 lg:gap-[1.6vh] lg:max-h-(--rows-height) ${
      columns
        ? 'lg:grid-cols-2 text-[clamp(1.125rem,min(1.7vw,3.1vh),2.5rem)]'
        : 'text-[clamp(1.125rem,min(2.3vw,4.2vh),3.25rem)]'
    }`}
    style={{ '--rows-height': `${(columns ? Math.ceil(count / 2) : count) * 20}vh` } as React.CSSProperties}
  >
    {children}
  </ul>
);

const Stars: React.FC<{ value: number }> = ({ value }) => (
  <span className="flex gap-[0.4vw]" aria-hidden="true">
    {[1, 2, 3, 4, 5].map((star) => (
      <span key={star} className="relative w-[clamp(1.25rem,2.2vw,3rem)]">
        <Star strokeWidth={1.5} className="w-full h-auto text-slate-400 dark:text-slate-500" />
        <span
          className="absolute inset-0 overflow-hidden"
          style={{ width: `${Math.min(Math.max(value - star + 1, 0), 1) * 100}%` }}
        >
          <Star
            strokeWidth={1.5}
            fill="currentColor"
            className="w-[clamp(1.25rem,2.2vw,3rem)] max-w-none h-auto text-amber-500"
          />
        </span>
      </span>
    ))}
  </span>
);

export const PresentationQuestion: React.FC<{
  question: Pick<Question, 'type' | 'title' | 'options'>;
  number: number;
  total: number;
  data: any;
  // A quiz question that is still open. Seeing the votes would give the answer away.
  hideResults: boolean;
  correctAnswers: string[] | null;
}> = ({ question, number, total, data, hideResults, correctAnswers }) => {
  const t = useTranslations('presentation');
  const totalVotes: number = data?.total_votes || 0;
  const options = Object.entries(question.options || {});
  const resultOf = (key: string | number) => {
    const count: number = data?.results?.[key] || 0;
    return { count: t('answered', { n: count }), percent: totalVotes > 0 ? (count / totalVotes) * 100 : 0 };
  };

  return (
    <section className="flex-1 flex flex-col">
      <p className={`${screenSmall} ${secondaryText}`}>
        {t('questionNumber', { current: number, total })}, {t(TYPE_LABELS[question.type])}
      </p>
      <h1
        className={`mt-2 mb-6 lg:mb-[4vh] ${titleSize(question.title)} font-semibold leading-[1.15] tracking-tight text-pretty break-words`}
      >
        {question.title}
      </h1>

      {question.type === 'open_text' ? (
        <WordCloudVisualizer
          words={data?.words || []}
          responses={data?.responses || []}
          totalVotes={totalVotes}
          isPresentation
        />
      ) : question.type === 'rating' ? (
        <div className="flex-1 flex flex-col lg:flex-row gap-8 lg:gap-[4vw]">
          <div className="shrink-0 lg:self-center">
            <p className="text-[clamp(4rem,min(11vw,20vh),15rem)] font-semibold leading-none tracking-tight tabular-nums">
              {data?.average_rating || 0}
            </p>
            <div className="mt-4">
              <Stars value={data?.average_rating || 0} />
            </div>
            <p className={`mt-3 ${screenSmall} ${secondaryText}`}>{t('average')}</p>
          </div>
          <Rows count={5}>
            {[5, 4, 3, 2, 1].map((value) => (
              <ResultRow
                key={value}
                large
                tile={<KeyTile large>{value}</KeyTile>}
                label={
                  <Star
                    fill="currentColor"
                    className="w-[clamp(1.25rem,1.8vw,2.5rem)] h-auto text-amber-500"
                    aria-hidden="true"
                  />
                }
                fill={RATING_FILL}
                result={resultOf(value)}
              />
            ))}
          </Rows>
        </div>
      ) : (
        <Rows count={options.length} columns={options.length > 5}>
          {options.map(([key, label]) => {
            const correct = !!correctAnswers?.includes(label);
            const color = correct ? CORRECT_COLOR : correctAnswers ? MUTED_COLOR : optionColor(key);
            return (
              <ResultRow
                key={key}
                large
                tile={
                  <KeyTile large color={color.tile}>
                    {key.toUpperCase()}
                  </KeyTile>
                }
                label={
                  <>
                    {label}
                    {correct && (
                      <span
                        className={`flex items-center gap-2 mt-1 ${screenSmall} font-medium text-emerald-800 dark:text-emerald-300`}
                      >
                        <Check size={20} strokeWidth={2} aria-hidden="true" /> {t('correctAnswer')}
                      </span>
                    )}
                  </>
                }
                fill={color.fill}
                result={hideResults ? undefined : resultOf(key)}
                highlight={correct}
              />
            );
          })}
        </Rows>
      )}
    </section>
  );
};
