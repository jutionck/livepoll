'use client';

import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { HostAuth } from './HostAuth';
import { LanguageToggle } from './LanguageToggle';
import { ThemeToggle } from './ThemeToggle';
import { btnPrimary, card, container, field, fieldLabel, focusRing, secondaryText } from './ui';

// Shown when this browser has no token for the session, or the token was refused
export const HostAccess: React.FC<{
  code: string;
  error?: string;
  onToken: (token: string) => void;
  onAuthChange: () => void;
  onBack: () => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}> = ({ code, error, onToken, onAuthChange, onBack, theme, toggleTheme }) => {
  const t = useTranslations('host');
  const tn = useTranslations('nav');
  const [token, setToken] = useState('');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans">
      <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20">
        <div className={`${container} h-16 flex items-center justify-between gap-4`}>
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex items-center gap-2 h-9 -ml-2 px-2 rounded-lg text-sm font-medium ${secondaryText} hover:text-slate-900 dark:hover:text-white transition-colors ${focusRing}`}
          >
            <ArrowLeft size={18} strokeWidth={1.5} />
            {tn('back')}
          </button>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageToggle />
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
        </div>
      </nav>

      <main className="w-full max-w-md mx-auto px-4 py-8 sm:py-16">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {t('accessTitle')}
        </h1>
        <p className={`mt-3 mb-6 text-base leading-relaxed ${secondaryText}`}>{t('accessDesc', { code })}</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (token.trim()) onToken(token.trim());
          }}
          className={`${card} p-4 sm:p-5 mb-4`}
        >
          <label htmlFor="host-token" className={fieldLabel}>
            {t('tokenLabel')}
          </label>
          <input
            id="host-token"
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={t('tokenPlaceholder')}
            autoComplete="off"
            spellCheck={false}
            className={field}
          />
          {error && (
            <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
              {error}
            </p>
          )}
          <button type="submit" disabled={!token.trim()} className={`${btnPrimary} w-full mt-3`}>
            {t('submitToken')}
          </button>
        </form>

        <HostAuth onAuthChange={onAuthChange} />
      </main>
    </div>
  );
};
