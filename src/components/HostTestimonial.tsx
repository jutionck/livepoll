'use client';

import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Modal } from './Modal';
import { btnPrimary, btnSecondary, field, focusRing, secondaryText } from './ui';

export const HostTestimonial: React.FC<{
  askName: boolean;
  onSubmit: (rating: number, message: string, name: string) => Promise<void>;
  onSkip: () => void;
}> = ({ askName, onSubmit, onSkip }) => {
  const t = useTranslations('host');
  const tp = useTranslations('presentation');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await onSubmit(rating, message, name.trim());
    } catch (err) {
      setError((err instanceof Error && err.message) || t('genericError'));
      setSending(false);
    }
  };

  return (
    <Modal title={tp('testimonialPrompt')} onClose={onSkip}>
      <form onSubmit={submit}>
        <p className={`text-sm leading-relaxed ${secondaryText}`}>
          {askName ? t('testimonialDescNoName') : tp('testimonialDesc')}
        </p>
        <div className="flex -ml-1.5 my-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={t('starLabel', { n })}
              aria-pressed={n === rating}
              className={`p-1.5 rounded-lg ${focusRing}`}
            >
              <Star
                size={24}
                strokeWidth={1.5}
                className={n <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-400 dark:text-slate-600'}
              />
            </button>
          ))}
        </div>
        {askName && (
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder={t('testimonialName')}
            aria-label={t('testimonialName')}
            className={`${field} mb-3`}
          />
        )}
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          placeholder={tp('testimonialPlaceholder')}
          aria-label={tp('testimonialPlaceholder')}
          className={`${field} py-2.5 resize-none`}
        />
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3 mt-4">
          <button type="button" onClick={onSkip} className={btnSecondary}>
            {tp('skip')}
          </button>
          <button
            type="submit"
            disabled={sending || !message.trim() || (askName && !name.trim())}
            className={btnPrimary}
          >
            {sending ? tp('testimonialSending') : tp('testimonialSend')}
          </button>
        </div>
      </form>
    </Modal>
  );
};
