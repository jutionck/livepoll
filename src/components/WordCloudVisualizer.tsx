'use client';

import React, { useMemo, useState } from 'react';
import { Cloud, List } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface WordCloudWord {
  text: string;
  count: number;
}

interface WordCloudResponse {
  text: string;
  participantName: string | null;
}

interface WordCloudVisualizerProps {
  words: WordCloudWord[];
  responses: WordCloudResponse[];
  totalVotes: number;
  isPresentation?: boolean;
}

const wordColors = [
  'text-blue-600 dark:text-blue-400',
  'text-violet-600 dark:text-violet-400',
  'text-emerald-600 dark:text-emerald-400',
  'text-amber-600 dark:text-amber-400',
  'text-rose-600 dark:text-rose-400',
  'text-cyan-600 dark:text-cyan-400',
];

export const WordCloudVisualizer: React.FC<WordCloudVisualizerProps> = ({
  words,
  responses,
  totalVotes,
  isPresentation = false,
}) => {
  const t = useTranslations('presentation');
  const [activeTab, setActiveTab] = useState<'cloud' | 'list'>('cloud');

  const normalizedWords = useMemo(
    () =>
      words
        .filter((word) => word.text.trim() && Number.isFinite(word.count) && word.count > 0)
        .sort((a, b) => b.count - a.count),
    [words],
  );

  const maxCount = normalizedWords[0]?.count ?? 1;

  return (
    <div className={isPresentation ? 'flex-1 flex flex-col gap-4' : 'space-y-4'}>
      <div className="flex w-fit gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'cloud'}
          onClick={() => setActiveTab('cloud')}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            activeTab === 'cloud'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Cloud size={14} aria-hidden="true" className="mr-1.5 inline-block" />
          {t('wordCloudTab')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'list'}
          onClick={() => setActiveTab('list')}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            activeTab === 'list'
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <List size={14} aria-hidden="true" className="mr-1.5 inline-block" />
          {t('listTab')}
        </button>
      </div>

      {totalVotes === 0 ? (
        <div
          className={`flex min-h-36 items-center justify-center rounded-xl border border-dashed border-slate-300 px-4 text-center text-slate-600 dark:border-slate-700 dark:text-slate-400 ${isPresentation ? 'flex-1 text-lg lg:text-2xl' : 'text-sm'}`}
        >
          {t('noWordsYet')}
        </div>
      ) : activeTab === 'cloud' ? (
        <div
          className={`flex flex-wrap items-center justify-center overflow-hidden rounded-xl ${
            isPresentation
              ? 'flex-1 content-center min-h-64 gap-x-[2.5vw] gap-y-[1vh]'
              : 'min-h-48 gap-x-5 gap-y-3 p-6 bg-slate-50 dark:bg-slate-950/60'
          }`}
          role="list"
          aria-label={t('wordCloudTab')}
        >
          {normalizedWords.map((word, index) => {
            const share = word.count / maxCount;
            const fontSize = isPresentation
              ? `clamp(1.5rem, ${(1.75 + share * 6).toFixed(2)}vw, ${(2.5 + share * 8).toFixed(2)}rem)`
              : `${14 + share * 24}px`;

            return (
              <span
                key={`${word.text.toLocaleLowerCase()}-${index}`}
                role="listitem"
                title={`${word.text} (${word.count})`}
                className={`inline-block max-w-full break-words text-center font-semibold leading-tight ${wordColors[index % wordColors.length]}`}
                style={{ fontSize }}
              >
                {word.text}
              </span>
            );
          })}
        </div>
      ) : (
        <div className={`space-y-2 overflow-y-auto pr-1 ${isPresentation ? 'max-h-[50vh]' : 'max-h-64'}`}>
          {responses.map((response, index) => (
            <div
              key={`${response.participantName ?? 'anonymous'}-${index}`}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
            >
              {response.participantName && (
                <p className="mb-1 text-xs text-slate-600 dark:text-slate-400">{response.participantName}</p>
              )}
              <p
                className={`${isPresentation ? 'text-lg lg:text-2xl' : 'text-sm'} break-words font-medium text-slate-700 dark:text-slate-200`}
              >
                {response.text}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
