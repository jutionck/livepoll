'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Modal } from './Modal';
import { TestimonialForm } from './TestimonialForm';

export const HostTestimonial: React.FC<{
  askName: boolean;
  onSubmit: (rating: number, message: string, name: string) => Promise<void>;
  onSkip: () => void;
}> = ({ askName, onSubmit, onSkip }) => {
  const t = useTranslations('host');
  const tp = useTranslations('presentation');

  return (
    <Modal title={tp('testimonialPrompt')} onClose={onSkip}>
      <TestimonialForm
        description={askName ? t('testimonialDescNoName') : tp('testimonialDesc')}
        askName={askName}
        onSubmit={onSubmit}
        onSkip={onSkip}
      />
    </Modal>
  );
};
