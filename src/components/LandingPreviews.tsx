'use client';

import React from 'react';
import { Award, Layers, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { QRCodeSVG } from 'qrcode.react';
import { SITE_URL } from '../config';

const SAMPLE_CODE = '7XK9B2';
const SAMPLE_COUNTS = [21, 14, 8, 5];
const SAMPLE_TOTAL = SAMPLE_COUNTS.reduce((sum, n) => sum + n, 0);
const SAMPLE_POINTS = [2840, 2615, 2390];
const OPTION_KEYS = ['A', 'B', 'C', 'D'];

const siteHost = SITE_URL.replace(/^https?:\/\//, '');

// The lettered tile participants see next to every answer option
export const KeyTile: React.FC<{ children: React.ReactNode; onScreen?: boolean }> = ({ children, onScreen }) => (
  <span
    className={`inline-flex w-6 h-6 rounded-md border text-xs font-semibold items-center justify-center shrink-0 tabular-nums ${
      onScreen
        ? 'bg-slate-800 border-slate-700 text-white'
        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
    }`}
  >
    {children}
  </span>
);

// Hero visual: the presenter screen while votes are coming in
export const ScreenPreview: React.FC = () => {
  const t = useTranslations('landing');
  const locale = useLocale();
  const options = t.raw('previewOptions') as string[];

  return (
    <div
      role="img"
      aria-label={t('previewAlt')}
      className="bg-slate-900 text-white border border-slate-800 rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 h-12 border-b border-slate-800 text-sm">
        <span className="flex items-center gap-2 min-w-0 font-medium">
          <Layers size={16} strokeWidth={1.5} className="text-slate-400 shrink-0" />
          <span className="truncate">{t('previewSession')}</span>
        </span>
        <span className="flex items-center gap-2 text-slate-400 shrink-0 tabular-nums">
          <Users size={16} strokeWidth={1.5} />
          {t('previewResponses', { n: SAMPLE_TOTAL })}
        </span>
      </div>

      <div className="grid sm:grid-cols-[minmax(0,1fr)_168px]">
        <div className="p-4 sm:p-6 lg:p-8">
          <p className="text-lg sm:text-2xl font-semibold leading-snug mb-6">{t('previewQuestion')}</p>
          <div className="space-y-4">
            {options.map((label, i) => {
              const pct = Math.round((SAMPLE_COUNTS[i] / SAMPLE_TOTAL) * 100);
              return (
                <div key={label}>
                  <div className="flex items-center justify-between gap-3 mb-2 text-sm">
                    <span className="flex items-center gap-2 min-w-0">
                      <KeyTile onScreen>{OPTION_KEYS[i]}</KeyTile>
                      <span className="truncate font-medium">{label}</span>
                    </span>
                    <span className="tabular-nums shrink-0 font-medium">
                      {SAMPLE_COUNTS[i]} <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full" style={{ width: `${pct}%` }}>
                      <div
                        className="h-full bg-white rounded-full origin-left animate-bar-grow"
                        style={{ animationDelay: `${i * 60}ms` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="hidden sm:flex flex-col items-center justify-center gap-4 p-6 border-l border-slate-800 text-center">
          <div className="bg-white p-3 rounded-xl">
            <QRCodeSVG value={`${SITE_URL}/${locale}`} size={96} />
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-1">{t('previewCode')}</p>
            <p className="text-xl font-semibold tracking-widest">{SAMPLE_CODE}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const StepFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    aria-hidden="true"
    className="h-60 md:h-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-center"
  >
    {children}
  </div>
);

export const EditorPreview: React.FC = () => {
  const t = useTranslations('landing');
  const options = t.raw('previewOptions') as string[];
  const field = 'border border-slate-200 dark:border-slate-700 rounded-lg px-3 h-9 flex items-center text-sm';

  return (
    <StepFrame>
      <div className="space-y-2 text-slate-900 dark:text-white">
        <div className={`${field} font-medium`}>
          <span className="truncate">{t('previewQuestion')}</span>
        </div>
        {options.slice(0, 3).map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <KeyTile>{OPTION_KEYS[i]}</KeyTile>
            <div className={`${field} flex-1 min-w-0`}>
              <span className="truncate">{label}</span>
            </div>
          </div>
        ))}
        <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">{t('previewSettings')}</p>
      </div>
    </StepFrame>
  );
};

export const JoinPreview: React.FC = () => {
  const locale = useLocale();

  return (
    <StepFrame>
      <div className="flex flex-col items-center text-center">
        <div className="bg-white p-3 rounded-xl border border-slate-200 mb-4">
          <QRCodeSVG value={`${SITE_URL}/${locale}`} size={104} />
        </div>
        <p className="text-xl font-semibold tracking-widest text-slate-900 dark:text-white">{SAMPLE_CODE}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{siteHost}</p>
      </div>
    </StepFrame>
  );
};

export const PodiumPreview: React.FC = () => {
  const t = useTranslations('landing');
  const locale = useLocale();
  const names = t.raw('previewNames') as string[];
  const format = new Intl.NumberFormat(locale);

  // Same order and colors as the podium on the presenter screen: 2nd, 1st, 3rd
  const places = [
    {
      rank: 2,
      block: 'h-20 bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-200',
      icon: 'text-slate-400',
    },
    { rank: 1, block: 'h-28 bg-amber-400 dark:bg-amber-500 text-slate-900', icon: 'text-amber-500' },
    { rank: 3, block: 'h-14 bg-orange-400 dark:bg-orange-500 text-slate-900', icon: 'text-orange-500' },
  ];

  return (
    <StepFrame>
      <div className="flex items-end justify-center gap-3 mt-auto -mb-6">
        {places.map(({ rank, block, icon }) => (
          <div key={rank} className="flex-1 max-w-24 text-center">
            <Award size={18} strokeWidth={1.5} className={`mx-auto mb-1 ${icon}`} />
            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{names[rank - 1]}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mb-2">
              {format.format(SAMPLE_POINTS[rank - 1])}
            </p>
            <div className={`${block} rounded-t-lg flex items-start justify-center pt-2 text-2xl font-semibold`}>
              {rank}
            </div>
          </div>
        ))}
      </div>
    </StepFrame>
  );
};
