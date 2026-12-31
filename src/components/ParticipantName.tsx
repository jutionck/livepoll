'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { btnPrimary, btnSecondary, field, fieldLabel, secondaryText } from './ui';

// Asks for a name once per session. An empty name means the participant stays anonymous.
export const ParticipantName: React.FC<{ isQuiz: boolean; onDone: (name: string) => void }> = ({ isQuiz, onDone }) => {
  const t = useTranslations('participant');
  const [name, setName] = useState(() => localStorage.getItem('participant_name') || '');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onDone(name.trim());
      }}
      className="my-auto py-6 animate-fade-in"
    >
      <h1 className="text-2xl font-semibold tracking-tight">{t('nameTitle')}</h1>
      <p className={`mt-2 mb-6 text-base leading-relaxed text-pretty ${secondaryText}`}>
        {isQuiz ? t('nameDescQuiz') : t('nameDesc')}
      </p>
      <label htmlFor="participant-name" className={fieldLabel}>
        {t('nameLabel')}
      </label>
      <input
        id="participant-name"
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={80}
        autoComplete="name"
        autoFocus
        className={field}
      />
      <div className="mt-4 flex gap-3">
        <button type="submit" disabled={!name.trim()} className={`${btnPrimary} flex-1`}>
          {t('nameStart')}
        </button>
        <button type="button" onClick={() => onDone('')} className={btnSecondary}>
          {t('nameSkip')}
        </button>
      </div>
    </form>
  );
};
