'use client';

import React from 'react';
import { Link2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { CopyButton } from './CopyButton';
import { Modal } from './Modal';
import { btnSecondary, secondaryText } from './ui';

export const ShareDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const t = useTranslations('participant');
  const url = window.location.origin;
  const link = encodeURIComponent(url);
  const services = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`LivePoll ${url}`)}` },
    { label: 'Telegram', href: `https://t.me/share/url?url=${link}&text=LivePoll` },
    { label: 'X', href: `https://twitter.com/intent/tweet?text=LivePoll&url=${link}` },
  ];

  return (
    <Modal title={t('share')} onClose={onClose}>
      <p className={`mb-5 text-sm leading-relaxed ${secondaryText}`}>{t('shareDesc')}</p>
      <div className="grid gap-3">
        <CopyButton
          text={url}
          label={t('shareCopy')}
          copiedLabel={t('shareCopied')}
          className={btnSecondary}
          icon={<Link2 size={16} strokeWidth={1.5} />}
        />
        {services.map(({ label, href }) => (
          <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={btnSecondary}>
            {label}
          </a>
        ))}
      </div>
    </Modal>
  );
};
