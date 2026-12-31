'use client';

import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { iconButton } from './ui';

// The native dialog keeps keyboard focus inside and closes with Escape
export const Modal: React.FC<{
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ title, onClose, wide = false, children }) => {
  const t = useTranslations('host');
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] ${wide ? 'max-w-lg' : 'max-w-sm'} max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 text-slate-900 dark:text-white backdrop:bg-slate-950/50 animate-fade-in`}
    >
      <div className="flex items-start justify-between gap-4 mb-2">
        <h2 id={titleId} className="text-lg font-semibold leading-snug pt-1">
          {title}
        </h2>
        <button type="button" onClick={onClose} aria-label={t('close')} className={`${iconButton} -mr-2`}>
          <X size={18} strokeWidth={1.5} />
        </button>
      </div>
      {children}
    </dialog>
  );
};
