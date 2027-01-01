'use client';

import React from 'react';
import { Check, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { Question, VoteValue } from '../types';
import { KeyTile } from './KeyTile';
import { optionColor } from './optionColors';
import { field, secondaryText } from './ui';

const choiceFocus =
  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 outline-slate-900 dark:outline-white';

// One question as a form. The buttons differ between host-led and self-paced sessions.
export const ParticipantQuestion: React.FC<{
  question: Question;
  number: number;
  total: number;
  value: VoteValue | null;
  onChange: (value: VoteValue) => void;
  onSubmit: () => void;
  error: string;
  // How much of the time or of the questions is left or done, from 0 to 1
  progress?: number;
  timeLeft?: number | null;
  actions: React.ReactNode;
}> = ({ question, number, total, value, onChange, onSubmit, error, progress, timeLeft = null, actions }) => {
  const t = useTranslations('participant');
  const multiple = question.type === 'multiple_selection';
  const picked = Array.isArray(value) ? value : [];
  const hurry = timeLeft !== null && timeLeft <= 5;

  const toggle = (key: string) => {
    if (!multiple) onChange(key);
    else onChange(picked.includes(key) ? picked.filter((k) => k !== key) : [...picked, key]);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="flex-1 flex flex-col animate-fade-in"
    >
      <div className="flex items-baseline justify-between gap-4 text-sm tabular-nums">
        <p className={secondaryText}>{t('questionNumber', { current: number, total })}</p>
        {timeLeft !== null && (
          <p role="timer" className={`font-semibold ${hurry ? 'text-red-700 dark:text-red-400' : ''}`}>
            {t('secondsLeft', { n: timeLeft })}
          </p>
        )}
      </div>
      {progress !== undefined && (
        <div className="mt-3 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden" aria-hidden="true">
          <div
            className={`h-full rounded-full origin-left transition-transform duration-300 ${hurry ? 'bg-red-700 dark:bg-red-400' : 'bg-slate-900 dark:bg-slate-100'}`}
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      )}

      <fieldset className="mt-6 min-w-0">
        <legend className="w-full">
          <h1 className="text-2xl font-semibold leading-snug tracking-tight break-words">{question.title}</h1>
        </legend>
        {multiple && <p className={`mt-2 text-base ${secondaryText}`}>{t('multipleHint')}</p>}

        <div className="mt-6">
          {question.type === 'open_text' ? (
            <textarea
              value={typeof value === 'string' ? value : ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder={t('openTextPlaceholder')}
              aria-label={t('yourAnswer')}
              rows={4}
              className={`${field} py-3 resize-none`}
            />
          ) : question.type === 'rating' ? (
            <div className="flex -mx-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className={`relative p-1.5 rounded-lg cursor-pointer ${choiceFocus}`}>
                  <input
                    type="radio"
                    name={question.id}
                    checked={value === n}
                    onChange={() => onChange(n)}
                    aria-label={t('stars', { n })}
                    className="sr-only"
                  />
                  <Star
                    size={44}
                    strokeWidth={1.25}
                    aria-hidden="true"
                    className={`transition-colors ${typeof value === 'number' && n <= value ? 'fill-amber-400 text-amber-500' : 'text-slate-400 dark:text-slate-600'}`}
                  />
                </label>
              ))}
            </div>
          ) : (
            <div className="grid gap-3">
              {Object.entries(question.options).map(([key, label]) => {
                const selected = multiple ? picked.includes(key) : value === key;
                const color = optionColor(key);
                return (
                  <label
                    key={key}
                    className={`relative flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${choiceFocus} ${
                      selected
                        ? `border-slate-900 dark:border-white ring-1 ring-slate-900 dark:ring-white ${color.fill}`
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <input
                      type={multiple ? 'checkbox' : 'radio'}
                      name={question.id}
                      checked={selected}
                      onChange={() => toggle(key)}
                      className="sr-only"
                    />
                    <KeyTile color={color.tile}>{key.toUpperCase()}</KeyTile>
                    <span className="flex-1 min-w-0 break-words text-base leading-6">{label}</span>
                    {/* Keeps its space while hidden, so the label does not wrap differently once picked */}
                    <Check
                      size={20}
                      strokeWidth={2}
                      aria-hidden="true"
                      className={`shrink-0 my-0.5 ${selected ? '' : 'invisible'}`}
                    />
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </fieldset>

      <div className="sticky bottom-0 mt-auto sm:static sm:mt-0 -mx-4 px-4 pt-6 pb-4 bg-linear-to-t from-slate-50 from-80% dark:from-slate-950 to-transparent">
        {error && (
          <p role="alert" className="mb-3 text-sm leading-relaxed text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
        <div className="flex gap-3">{actions}</div>
      </div>
    </form>
  );
};
