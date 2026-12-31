'use client';

import React from 'react';
import { CheckCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { quizScore } from '../lib/participant';
import type { ParticipantAnswer, Session } from '../types';
import { ParticipantAnswerSummary } from './ParticipantAnswerSummary';
import { ParticipantStatus } from './ParticipantStatus';
import { secondaryText } from './ui';

export const ParticipantEnded: React.FC<{
  session: Session;
  answers: Record<string, ParticipantAnswer>;
  shareButton: React.ReactNode;
}> = ({ session, answers, shareButton }) => {
  const t = useTranslations('participant');
  const questions = Object.values(session.questions);
  const answeredAny = Object.keys(answers).length > 0;
  const score = quizScore(questions, answers);

  return (
    <ParticipantStatus icon={CheckCircle} tone="good" title={t('endedTitle')} description={t('endedDesc')}>
      {answeredAny && score.total > 0 && (
        <p className="mt-6 text-lg font-semibold tabular-nums">
          {t('score', { correct: score.correct, total: score.total })}
          <span className={`block text-base font-normal ${secondaryText}`}>{t('points', { n: score.points })}</span>
        </p>
      )}
      {answeredAny && (
        <>
          <h2 className="mt-8 mb-4 text-lg font-semibold">{t('yourAnswers')}</h2>
          <div className="grid gap-3">
            {questions.map((question) => (
              <ParticipantAnswerSummary key={question.id} question={question} answer={answers[question.id]} />
            ))}
          </div>
        </>
      )}
      <div className="mt-6">{shareButton}</div>
    </ParticipantStatus>
  );
};
