import React from 'react';
import { secondaryText } from './ui';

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
    } ${large ? `gap-4 lg:gap-[1.25vw] px-4 lg:px-[1.25vw] py-3 rounded-2xl` : 'gap-3 px-3 py-3 rounded-lg text-base'}`}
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
