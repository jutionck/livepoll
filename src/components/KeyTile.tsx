import React from 'react';
import { screenSmall } from './ui';

const TONES = {
  default: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200',
  onScreen: 'bg-slate-800 border-slate-700 text-white',
  selected: 'bg-slate-900 dark:bg-slate-100 border-slate-900 dark:border-slate-100 text-white dark:text-slate-900',
  correct: 'bg-emerald-700 border-emerald-700 text-white',
};

// The lettered tile participants see next to every answer option
export const KeyTile: React.FC<{
  children: React.ReactNode;
  tone?: keyof typeof TONES;
  // Replaces the tone, for a tile in the color of its answer option
  color?: string;
  large?: boolean;
}> = ({ children, tone = 'default', color, large = false }) => (
  <span
    className={`inline-flex ${large ? `w-[clamp(2.5rem,3.1vw,4rem)] h-[clamp(2.5rem,3.1vw,4rem)] rounded-lg ${screenSmall}` : 'w-6 h-6 rounded-md text-xs'} border font-semibold items-center justify-center shrink-0 tabular-nums transition-colors ${color ?? TONES[tone]}`}
  >
    {children}
  </span>
);
