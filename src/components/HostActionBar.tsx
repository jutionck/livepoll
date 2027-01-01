'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { btnPrimary, btnSecondary, secondaryText } from './ui';

export interface BarAction {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

// Stays at the bottom of the window, so the next step is always within reach of the thumb or mouse
export const HostActionBar: React.FC<{
  isOpen: boolean;
  status: string;
  detail: string;
  timeLeft: number | null;
  // The most likely step first
  actions: BarAction[];
  busy: boolean;
}> = ({ isOpen, status, detail, timeLeft, actions, busy }) => {
  const t = useTranslations('host');

  return (
    <div className="sticky bottom-0 z-20 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-[90rem] mx-auto w-full px-4 sm:px-6 py-3 sm:min-h-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6">
        <div className="min-w-0 flex items-center gap-4">
          {timeLeft !== null && (
            <p className="shrink-0 min-w-12 text-center">
              <span
                className={`block text-3xl font-semibold leading-none tabular-nums ${timeLeft <= 5 ? 'text-red-700 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}
              >
                {timeLeft}
              </span>
              <span className={`block mt-1 text-xs ${secondaryText}`}>{t('secondsShort', { n: timeLeft })}</span>
            </p>
          )}
          <div className="min-w-0">
            <p
              role="status"
              className="flex items-center gap-2 text-base font-semibold leading-6 text-slate-900 dark:text-white"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full shrink-0 ${isOpen ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-slate-400 dark:bg-slate-500'}`}
              />
              {status}
            </p>
            <p className={`truncate text-sm tabular-nums ${secondaryText}`}>{detail}</p>
          </div>
        </div>
        {/* The main step sits on the right, also in the order of the keyboard */}
        <div className="shrink-0 flex gap-3">
          {[...actions].reverse().map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              disabled={busy}
              className={`${action === actions[0] ? `${btnPrimary} flex-[2]` : `${btnSecondary} flex-1`} h-12! max-sm:px-3! whitespace-nowrap sm:flex-none`}
            >
              {action.icon}
              {action.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
