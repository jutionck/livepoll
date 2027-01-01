import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { secondaryText } from './ui';

const TONES = {
  neutral: secondaryText,
  good: 'text-emerald-700 dark:text-emerald-400',
  bad: 'text-red-700 dark:text-red-400',
};

// A message that fills the page while there is nothing to answer
export const ParticipantStatus: React.FC<{
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  title: string;
  description?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ icon: Icon, tone = 'neutral', title, description, children }) => (
  <section className="my-auto py-6 animate-fade-in">
    <div role="status">
      <Icon size={32} strokeWidth={1.5} className={TONES[tone]} aria-hidden="true" />
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-balance">{title}</h1>
      {description && <p className={`mt-2 text-base leading-relaxed text-pretty ${secondaryText}`}>{description}</p>}
    </div>
    {children}
  </section>
);
