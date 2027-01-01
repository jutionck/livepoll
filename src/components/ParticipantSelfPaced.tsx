'use client';

import React, { useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { apiJson } from '../config';
import { isEmptyVote } from '../lib/participant';
import type { ParticipantAnswer, Question, Session, VoteValue } from '../types';
import { ParticipantQuestion } from './ParticipantQuestion';
import { ParticipantStatus } from './ParticipantStatus';
import { TestimonialForm } from './TestimonialForm';
import { btnPrimary, btnSecondary, card } from './ui';

// Participants move through the questions on their own and can change answers until the host closes the session
export const ParticipantSelfPaced: React.FC<{
  session: Session;
  name: string;
  answers: Record<string, ParticipantAnswer>;
  drafts: Record<string, VoteValue>;
  onDraft: (questionId: string, value: VoteValue | null) => void;
  onSend: (questionId: string, value: VoteValue) => Promise<boolean>;
  sending: boolean;
  error: string;
  shareButton: React.ReactNode;
}> = ({ session, name, answers, drafts, onDraft, onSend, sending, error, shareButton }) => {
  const t = useTranslations('participant');
  const questions: Question[] = Object.values(session.questions);
  const firstUnanswered = questions.findIndex((q) => !answers[q.id]);
  const doneKey = `self_paced_done_${session.code}`;
  const testimonialKey = `participant_testimonial_done_${session.code}`;

  // After a reload, continue where the participant left off
  const [index, setIndex] = useState(firstUnanswered === -1 ? questions.length - 1 : firstUnanswered);
  const [done, setDone] = useState(() => localStorage.getItem(doneKey) === '1');
  const [testimonial, setTestimonial] = useState<'open' | 'sent' | 'done'>(() =>
    localStorage.getItem(testimonialKey) === '1' ? 'done' : 'open',
  );

  const reopen = (at: number) => {
    localStorage.removeItem(doneKey);
    setIndex(at);
    setDone(false);
  };

  const finishTestimonial = (state: 'sent' | 'done') => {
    localStorage.setItem(testimonialKey, '1');
    setTestimonial(state);
  };

  if (done) {
    const count = questions.filter((q) => answers[q.id]).length;
    const complete = count === questions.length;
    return (
      <ParticipantStatus
        icon={CheckCircle}
        tone="good"
        title={t('doneTitle')}
        description={
          <>
            {complete ? t('doneAll') : t('doneSome', { n: count, total: questions.length })}
            {session.is_quiz && ` ${t('doneQuiz')}`}
          </>
        }
      >
        <div className="mt-6 flex flex-wrap gap-3">
          {complete ? (
            <button type="button" onClick={() => reopen(0)} className={btnSecondary}>
              {t('reviewAnswers')}
            </button>
          ) : (
            <button type="button" onClick={() => reopen(firstUnanswered)} className={btnPrimary}>
              {t('answerRest')}
            </button>
          )}
          {shareButton}
        </div>
        {testimonial === 'open' && (
          <div className={`${card} mt-8 p-4 sm:p-6`}>
            <h2 className="mb-2 text-lg font-semibold">{t('testimonialPrompt')}</h2>
            <TestimonialForm
              description={t('testimonialDesc')}
              askName={false}
              onSkip={() => finishTestimonial('done')}
              onSubmit={async (rating, message) => {
                await apiJson('/testimonial-public', {
                  name: name || t('anonymous'),
                  role: session.title,
                  message,
                  rating,
                });
                finishTestimonial('sent');
              }}
            />
          </div>
        )}
        {testimonial === 'sent' && (
          <p role="status" className="mt-8 text-sm text-emerald-700 dark:text-emerald-400">
            {t('testimonialSent')}
          </p>
        )}
      </ParticipantStatus>
    );
  }

  const question = questions[index];
  if (!question) return null;
  const isLast = index === questions.length - 1;
  const saved = answers[question.id]?.vote ?? null;
  const value = drafts[question.id] ?? saved;
  const skipping = isEmptyVote(value) && !isLast;

  const next = async () => {
    if (sending) return;
    if (isEmptyVote(value)) onDraft(question.id, null);
    else if (JSON.stringify(value) !== JSON.stringify(saved) && !(await onSend(question.id, value!))) return;

    if (isLast) {
      localStorage.setItem(doneKey, '1');
      setDone(true);
    } else {
      setIndex(index + 1);
    }
    window.scrollTo(0, 0);
  };

  return (
    <ParticipantQuestion
      key={question.id}
      question={question}
      number={index + 1}
      total={questions.length}
      progress={(index + 1) / questions.length}
      value={value}
      onChange={(vote) => onDraft(question.id, vote)}
      onSubmit={next}
      error={error}
      actions={
        <>
          {index > 0 && (
            <button type="button" onClick={() => setIndex(index - 1)} disabled={sending} className={btnSecondary}>
              {t('previous')}
            </button>
          )}
          <button type="submit" disabled={sending} className={`${skipping ? btnSecondary : btnPrimary} flex-1`}>
            {sending ? t('sending') : isLast ? t('finish') : skipping ? t('skipQuestion') : t('next')}
          </button>
        </>
      }
    />
  );
};
