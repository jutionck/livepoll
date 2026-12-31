'use client';

import React from 'react';
import { Check, Star, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ParticipantAnswer, Question } from '../types';
import { KeyTile } from './KeyTile';
import { card, secondaryText } from './ui';

// What the participant answered, plus the correct answer once it may be shown
export const ParticipantAnswerSummary: React.FC<{ question: Question; answer?: ParticipantAnswer }> = ({
  question,
  answer,
}) => {
  const t = useTranslations('participant');

  const choices = (own: string[], correct: string[] | null) => (
    <ul className="space-y-3">
      {Object.entries(question.options)
        .filter(([key]) => own.includes(key) || correct?.includes(key))
        .map(([key, label]) => {
          const isCorrect = !!correct?.includes(key);
          const Icon = isCorrect ? Check : X;
          return (
            <li key={key} className="flex items-start gap-3">
              <KeyTile tone={isCorrect ? 'correct' : own.includes(key) ? 'selected' : 'default'}>
                {key.toUpperCase()}
              </KeyTile>
              <div className="min-w-0 text-base leading-6">
                <p className="break-words">{label}</p>
                {correct && (
                  <p
                    className={`flex items-center gap-1 text-sm ${isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}
                  >
                    <Icon size={16} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                    {!isCorrect ? t('ownWrong') : own.includes(key) ? t('ownCorrect') : t('correctAnswer')}
                  </p>
                )}
              </div>
            </li>
          );
        })}
    </ul>
  );

  const content = () => {
    if (!answer) return <p className={`text-base ${secondaryText}`}>{t('notAnswered')}</p>;
    const { vote, correct_answer } = answer;
    if (question.type === 'open_text') {
      return <p className="text-base leading-relaxed whitespace-pre-wrap break-words">{String(vote)}</p>;
    }
    if (question.type === 'rating') {
      return (
        <p className="flex items-center gap-2 text-base">
          <Star size={20} strokeWidth={1.5} className="fill-amber-400 text-amber-500" aria-hidden="true" />
          {t('stars', { n: Number(vote) })}
        </p>
      );
    }
    return choices(Array.isArray(vote) ? vote : [String(vote)], correct_answer);
  };

  return (
    <div className={`${card} p-4`}>
      <p className={`mb-3 text-sm leading-relaxed break-words ${secondaryText}`}>{question.title}</p>
      {content()}
    </div>
  );
};
