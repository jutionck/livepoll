'use client';

import React, { useState } from 'react';
import { ChevronDown, Download, Link2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { getResultsUrl } from '../config';
import { CopyButton } from './CopyButton';
import { KeyTile } from './KeyTile';
import { Modal } from './Modal';
import { btnSecondarySmall, focusRing, secondaryText } from './ui';

export interface LeaderboardEntry {
  participant_id: string;
  name: string;
  correct: number;
  total: number;
  points: number;
  answers?: { question_title: string; answer: string; correct_answer: string; is_correct: boolean }[];
}

export const HostLeaderboard: React.FC<{
  code: string;
  entries: LeaderboardEntry[];
  onDownload: () => void;
  onClose: () => void;
}> = ({ code, entries, onDownload, onClose }) => {
  const t = useTranslations('host');
  const locale = useLocale();
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <Modal title={t('leaderboard')} onClose={onClose} wide>
      {entries.length === 0 ? (
        <p className={`py-4 text-sm ${secondaryText}`}>{t('leaderboardEmpty')}</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 mb-4">
            <CopyButton
              text={getResultsUrl(code)}
              label={t('shareResults')}
              copiedLabel={t('copied')}
              icon={<Link2 size={16} strokeWidth={1.5} />}
              className={btnSecondarySmall}
            />
            <button type="button" onClick={onDownload} className={btnSecondarySmall}>
              <Download size={16} strokeWidth={1.5} /> {t('exportScores')}
            </button>
          </div>
          <ol className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {entries.map((entry, index) => {
              const open = openId === entry.participant_id;
              return (
                <li key={entry.participant_id}>
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : entry.participant_id)}
                    aria-expanded={open}
                    className={`w-full flex items-center gap-3 py-3 text-left rounded ${focusRing}`}
                  >
                    <KeyTile>{index + 1}</KeyTile>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{entry.name}</span>
                      <span className={`block text-xs ${secondaryText}`}>
                        {t('correctCount', { correct: entry.correct, total: entry.total })}
                      </span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">
                      {t('points', { n: Number(entry.points || 0).toLocaleString(locale) })}
                    </span>
                    <ChevronDown
                      size={16}
                      strokeWidth={1.5}
                      className={`shrink-0 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <ul className="pb-4 pl-9 space-y-3">
                      {entry.answers?.map((a, i) => (
                        <li key={i} className="text-sm">
                          <p className="font-medium">{a.question_title}</p>
                          <p className={secondaryText}>
                            <span
                              className={
                                a.is_correct
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-700 dark:text-red-400'
                              }
                            >
                              {a.is_correct ? t('correct') : t('wrong')}
                            </span>
                            : {a.answer}
                          </p>
                          {!a.is_correct && (
                            <p className={secondaryText}>{t('correctAnswer', { answer: a.correct_answer })}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Modal>
  );
};
