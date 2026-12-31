import React from 'react';

const TONES = {
  default: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200',
  onScreen: 'bg-slate-800 border-slate-700 text-white',
  correct: 'bg-emerald-700 border-emerald-700 text-white',
};

// The lettered tile participants see next to every answer option
export const KeyTile: React.FC<{ children: React.ReactNode; tone?: keyof typeof TONES }> = ({
  children,
  tone = 'default',
}) => (
  <span
    className={`inline-flex w-6 h-6 rounded-md border text-xs font-semibold items-center justify-center shrink-0 tabular-nums transition-colors ${TONES[tone]}`}
  >
    {children}
  </span>
);
