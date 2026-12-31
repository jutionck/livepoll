'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { fieldLabel, secondaryText } from './ui';

export type PaceMode = 'presenter' | 'self_paced';

export const PaceModeField: React.FC<{
  value: PaceMode;
  onChange: (value: PaceMode) => void;
  disabled?: boolean;
}> = ({ value, onChange, disabled }) => {
  const t = useTranslations('hostNew');
  const choices = [
    { mode: 'presenter', label: t('paceModePresenter'), hint: t('paceModePresenterHint') },
    { mode: 'self_paced', label: t('paceModeSelfPaced'), hint: t('paceModeSelfPacedHint') },
  ] as const;

  return (
    <fieldset disabled={disabled}>
      <legend className={fieldLabel}>{t('paceModeLabel')}</legend>
      <div className="space-y-2">
        {choices.map(({ mode, label, hint }) => (
          <label
            key={mode}
            className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 has-checked:border-slate-900 dark:has-checked:border-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-slate-900 dark:has-focus-visible:outline-white"
          >
            <input
              type="radio"
              name="pace-mode"
              value={mode}
              checked={value === mode}
              onChange={() => onChange(mode)}
              className="mt-0.5 w-4 h-4 shrink-0 accent-slate-900 dark:accent-white dark:scheme-dark outline-none"
            />
            <span>
              <span className="block text-sm font-medium text-slate-900 dark:text-white">{label}</span>
              <span className={`block mt-1 text-sm leading-snug ${secondaryText}`}>{hint}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
};
