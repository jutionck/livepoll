'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { QRCodeSVG } from 'qrcode.react';
import { SITE_URL } from '../config';
import { KeyTile } from './KeyTile';
import { optionColor } from './optionColors';
import { ResultRow } from './ResultRow';
import { secondaryText } from './ui';

// The previews copy the real pages. They share their colors, rows, and copy where possible, so
// they do not fall behind when those pages change.
const SAMPLE_CODE = '7XK9B2';
const SAMPLE_COUNTS = [21, 14, 8, 5];
const SAMPLE_TOTAL = SAMPLE_COUNTS.reduce((sum, n) => sum + n, 0);
const SAMPLE_JOINED = 52;
const SAMPLE_POINTS = [2840, 2615, 2390];
const OPTION_KEYS = ['a', 'b', 'c', 'd'];

const siteHost = SITE_URL.replace(/^https?:\/\//, '');

// Hero visual: the presentation screen while votes are coming in
export const ScreenPreview: React.FC = () => {
  const t = useTranslations('landing');
  const tp = useTranslations('presentation');
  const locale = useLocale();
  const options = t.raw('previewOptions') as string[];

  return (
    <div
      role="img"
      aria-label={t('previewAlt')}
      className="grid sm:grid-cols-[minmax(0,1fr)_11.5rem] bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] overflow-hidden"
    >
      <div className="min-w-0 flex flex-col p-4 sm:p-6">
        <p className="truncate text-sm font-medium">{t('previewSession')}</p>
        <p className={`mt-4 sm:mt-6 text-sm ${secondaryText}`}>
          {tp('questionNumber', { current: 2, total: 5 })}, {tp('typeSingle')}
        </p>
        <p className="mt-1 mb-5 sm:mb-6 text-xl sm:text-2xl font-semibold leading-snug tracking-tight text-pretty">
          {t('previewQuestion')}
        </p>
        <ul className="flex-1 grid gap-2 sm:gap-3">
          {options.map((label, i) => {
            const color = optionColor(OPTION_KEYS[i]);
            return (
              <ResultRow
                key={label}
                tile={<KeyTile color={color.tile}>{OPTION_KEYS[i].toUpperCase()}</KeyTile>}
                label={label}
                fill={`${color.fill} animate-row-fill`}
                result={{ count: SAMPLE_COUNTS[i], percent: (SAMPLE_COUNTS[i] / SAMPLE_TOTAL) * 100 }}
              />
            );
          })}
        </ul>
      </div>

      <div className="bg-slate-900 text-white p-4 sm:p-5 sm:border-l sm:border-slate-800 flex flex-col justify-between gap-6">
        <div>
          <p className="flex items-center gap-2 text-sm">
            <span className="w-2 h-2 rounded-full shrink-0 bg-emerald-400" />
            {tp('votingOpen')}
          </p>
          <p className="mt-4 flex sm:block items-end gap-3">
            <span className="block text-5xl font-semibold leading-none tabular-nums">{SAMPLE_TOTAL}</span>
            <span className="block sm:mt-2 text-sm leading-snug text-slate-300">
              {tp('answeredOfLabel', { total: SAMPLE_JOINED })}
            </span>
          </p>
          <div className="mt-3 h-1 rounded-full bg-slate-700 overflow-hidden">
            <div className="h-full bg-emerald-400" style={{ width: `${(SAMPLE_TOTAL / SAMPLE_JOINED) * 100}%` }} />
          </div>
        </div>
        <div className="hidden sm:block">
          <div className="bg-white p-3 rounded-xl">
            <QRCodeSVG value={`${SITE_URL}/${locale}`} size={120} className="block w-full h-auto" />
          </div>
          <p className="mt-3 text-xs leading-snug text-slate-300">{tp('joinHint', { site: siteHost })}</p>
          <p className="mt-1 text-2xl font-semibold tracking-wider">{SAMPLE_CODE}</p>
        </div>
      </div>
    </div>
  );
};

const StepFrame: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = 'p-6 flex flex-col justify-center bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800',
}) => (
  <div aria-hidden="true" className={`h-60 md:h-64 border rounded-2xl overflow-hidden ${className}`}>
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
            <KeyTile color={optionColor(OPTION_KEYS[i]).tile}>{OPTION_KEYS[i].toUpperCase()}</KeyTile>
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

// The screen with the code, and the phone of a participant with the same option colors
export const JoinPreview: React.FC = () => {
  const t = useTranslations('landing');
  const locale = useLocale();
  const options = t.raw('previewOptions') as string[];
  const picked = 1;

  return (
    <StepFrame className="flex bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800">
      <div className="flex-1 lg:flex-none lg:w-[44%] flex flex-col items-center justify-center bg-slate-900 text-white">
        <div className="bg-white p-2.5 rounded-xl">
          <QRCodeSVG value={`${SITE_URL}/${locale}`} size={92} />
        </div>
        <p className="mt-3 text-xl font-semibold tracking-wider">{SAMPLE_CODE}</p>
      </div>
      {/* Three columns on a tablet leave no room for the phone */}
      <ul className="flex-1 min-w-0 grid md:hidden lg:grid content-center gap-2 p-3 text-slate-900 dark:text-white">
        {options.map((label, i) => {
          const color = optionColor(OPTION_KEYS[i]);
          return (
            <li
              key={label}
              className={`flex items-center gap-2 min-h-10 px-2 py-1 rounded-lg border text-xs leading-tight ${
                i === picked
                  ? `border-slate-900 dark:border-white ring-1 ring-slate-900 dark:ring-white ${color.fill}`
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <KeyTile color={color.tile}>{OPTION_KEYS[i].toUpperCase()}</KeyTile>
              <span className="flex-1 min-w-0">{label}</span>
              {i === picked && <Check size={16} strokeWidth={2} className="shrink-0" />}
            </li>
          );
        })}
      </ul>
    </StepFrame>
  );
};

// In screen order, with the colors of the podium on the presentation screen
const PLACES = [
  { rank: 2, step: 'h-16 bg-slate-300' },
  { rank: 1, step: 'h-24 bg-amber-400' },
  { rank: 3, step: 'h-11 bg-orange-400' },
];

export const PodiumPreview: React.FC = () => {
  const t = useTranslations('landing');
  const tp = useTranslations('presentation');
  const locale = useLocale();
  const names = t.raw('previewNames') as string[];

  return (
    <StepFrame className="px-6 pt-5 flex flex-col justify-between bg-slate-950 border-slate-800 text-white">
      <p className="text-center text-lg font-semibold tracking-tight">{tp('finalResult')}</p>
      <div className="flex items-end justify-center gap-2">
        {PLACES.map(({ rank, step }) => (
          <div key={rank} className="flex-1 min-w-0 max-w-24 text-center">
            <p className="text-sm font-semibold truncate">{names[rank - 1]}</p>
            <p className="mb-2 text-xs text-slate-300 tabular-nums">
              {tp('points', { n: SAMPLE_POINTS[rank - 1].toLocaleString(locale) })}
            </p>
            <div className={`${step} rounded-t-lg pt-2 text-2xl font-semibold leading-none text-slate-950`}>{rank}</div>
          </div>
        ))}
      </div>
    </StepFrame>
  );
};
