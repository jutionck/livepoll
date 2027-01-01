import React from 'react';
import { secondaryText } from './ui';

// Every answer option keeps one color on the presentation screen and the host panel. The order
// was checked for color blindness. Green is left out, because it marks the correct answer.
const OPTION_COLORS = [
  {
    tile: 'bg-blue-600 border-blue-600 text-white',
    fill: 'bg-blue-300 dark:bg-blue-800',
  },
  {
    tile: 'bg-amber-500 border-amber-500 text-slate-950',
    fill: 'bg-amber-300 dark:bg-amber-800',
  },
  {
    tile: 'bg-violet-600 border-violet-600 text-white',
    fill: 'bg-violet-300 dark:bg-violet-800',
  },
  {
    tile: 'bg-cyan-500 border-cyan-500 text-slate-950',
    fill: 'bg-cyan-300 dark:bg-cyan-800',
  },
  {
    tile: 'bg-pink-600 border-pink-600 text-white',
    fill: 'bg-pink-300 dark:bg-pink-800',
  },
  {
    tile: 'bg-orange-500 border-orange-500 text-slate-950',
    fill: 'bg-orange-300 dark:bg-orange-800',
  },
  {
    tile: 'bg-indigo-600 border-indigo-600 text-white',
    fill: 'bg-indigo-300 dark:bg-indigo-800',
  },
  {
    tile: 'bg-lime-500 border-lime-500 text-slate-950',
    fill: 'bg-lime-300 dark:bg-lime-800',
  },
];
export const RATING_FILL = OPTION_COLORS[1].fill;
export const CORRECT_COLOR = {
  tile: 'bg-emerald-700 border-emerald-700 text-white',
  fill: 'bg-emerald-300 dark:bg-emerald-800',
};
// Options next to the correct answer step back once it is shown
export const MUTED_COLOR = {
  tile: 'bg-slate-500 border-slate-500 text-white',
  fill: 'bg-slate-200 dark:bg-slate-700',
};

// Options have the keys a, b, c, and so on
export const optionColor = (key: string) =>
  OPTION_COLORS[(key.toLowerCase().charCodeAt(0) - 97) % OPTION_COLORS.length] ?? OPTION_COLORS[0];

// Colors the row behind its content, as wide as its share
export const RowFill: React.FC<{ percent: number; className: string }> = ({ percent, className }) => (
  <span
    aria-hidden="true"
    className={`absolute inset-0 -z-10 transition-transform duration-500 ease-out motion-reduce:transition-none ${className}`}
    style={{ transform: `translateX(${Math.min(percent, 100) - 100}%)` }}
  />
);

// The row is its own bar: an open quiz question looks the same, only without the fill and numbers
export const ResultRow: React.FC<{
  tile: React.ReactNode;
  label: React.ReactNode;
  fill: string;
  // Left out while the votes are hidden
  result?: { percent: number; count: number | string };
  highlight?: boolean;
  large?: boolean;
}> = ({ tile, label, fill, result, highlight = false, large = false }) => (
  <li
    className={`relative isolate overflow-hidden flex items-center border bg-white dark:bg-slate-900 ${
      highlight
        ? 'border-emerald-700 dark:border-emerald-400 ring-1 ring-emerald-700 dark:ring-emerald-400'
        : 'border-slate-200 dark:border-slate-800'
    } ${large ? `gap-4 lg:gap-[1.25vw] px-4 lg:px-[1.25vw] py-3 rounded-2xl text-[clamp(1.125rem,min(2.3vw,4.2vh),3.25rem)]` : 'gap-3 px-3 py-3 rounded-lg text-base'}`}
  >
    {result && <RowFill percent={result.percent} className={fill} />}
    {tile}
    <span className="flex-1 min-w-0 break-words leading-snug">{label}</span>
    {result && (
      <span className={`shrink-0 text-right tabular-nums ${large ? '' : 'flex items-baseline gap-3'}`}>
        <span
          className={`block font-semibold ${large ? 'text-[clamp(1.5rem,min(2.8vw,5vh),4rem)] leading-none' : 'text-base'}`}
        >
          {Math.round(result.percent)}%
        </span>
        <span
          className={`block ${large ? 'mt-1 text-[clamp(0.875rem,1.2vw,1.75rem)] text-slate-700 dark:text-slate-300' : `text-sm min-w-8 ${secondaryText}`}`}
        >
          {result.count}
        </span>
      </span>
    )}
  </li>
);
