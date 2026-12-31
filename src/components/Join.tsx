'use client';

import React, { useEffect, useState } from 'react';
import { ArrowLeft, Heart } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { saveName } from '../lib/participant';
import { LanguageToggle } from './LanguageToggle';
import { ThemeToggle } from './ThemeToggle';
import { btnPrimary, field, fieldLabel, focusRing, secondaryText } from './ui';

interface JoinProps {
  navigate: (path: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export const Join: React.FC<JoinProps> = ({ navigate, theme, toggleTheme }) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const t = useTranslations('join');
  const tn = useTranslations('nav');
  const tl = useTranslations('landing');

  useEffect(() => {
    const savedName = localStorage.getItem('participant_name');
    if (savedName) setName(savedName);
  }, []);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;
    // Without a name, the session page still asks for it
    if (name.trim()) saveName(code, name.trim());
    navigate(`/join/${code}`);
  };

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col font-sans">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-lg mx-auto h-16 px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/')}
            className={`inline-flex items-center gap-2 h-9 -ml-2 px-2 rounded-lg text-sm font-medium ${secondaryText} hover:text-slate-900 dark:hover:text-white transition-colors ${focusRing}`}
          >
            <ArrowLeft size={18} strokeWidth={1.5} />
            {tn('back')}
          </button>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 py-10 flex flex-col justify-center">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{t('title')}</h1>
        <p className={`mt-2 mb-8 text-base leading-relaxed text-pretty ${secondaryText}`}>{t('subtitle')}</p>

        <form onSubmit={handleJoin}>
          <label htmlFor="session-code" className={fieldLabel}>
            {t('codeLabel')}
          </label>
          <input
            id="session-code"
            type="text"
            value={code}
            onChange={(e) =>
              setCode(
                e.target.value
                  .replace(/[^a-z0-9]/gi, '')
                  .slice(0, 8)
                  .toUpperCase(),
              )
            }
            placeholder={t('placeholder')}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            required
            autoFocus
            className={`${field} h-14 text-xl! font-semibold tracking-wider placeholder:font-normal placeholder:tracking-normal`}
          />
          <label htmlFor="participant-name" className={`${fieldLabel} mt-5`}>
            {t('nameLabel')}
          </label>
          <input
            id="participant-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={80}
            autoComplete="name"
            className={field}
          />
          <button type="submit" className={`${btnPrimary} w-full mt-6`}>
            {t('button')}
          </button>
        </form>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800">
        <div className={`max-w-lg mx-auto px-4 py-5 flex items-center justify-between gap-4 text-sm ${secondaryText}`}>
          <span>
            &copy; {new Date().getFullYear()} {tn('brand')}
          </span>
          <a
            href="https://saweria.co/jutionck"
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-2 rounded hover:text-slate-900 dark:hover:text-white transition-colors ${focusRing}`}
          >
            <Heart size={16} strokeWidth={1.5} />
            {tl('footerSupport')}
          </a>
        </div>
      </footer>
    </div>
  );
};
