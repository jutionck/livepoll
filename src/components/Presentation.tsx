'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, ChevronRight, Loader2, Maximize, Minimize, Trophy, WifiOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { API_BASE_URL, apiFetch, getJoinUrl } from '../config';
import { isAccessError, isSelfPaced, secondsLeft } from '@/lib/host-panel';
import { presentationView } from '@/lib/presentation';
import type { Session } from '../types';

import { KeyTile } from './KeyTile';
import { LanguageToggle } from './LanguageToggle';
import { PresentationPodium, type RankingEntry } from './PresentationPodium';
import { PresentationQuestion } from './PresentationQuestion';
import { ThemeToggle } from './ThemeToggle';
import { btnPrimary, btnSecondary, focusRing, iconButton, screenBody, screenSmall, secondaryText } from './ui';

interface PresentationProps {
  code: string;
  navigate: (path: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

interface QuestionStats {
  question_id: string;
  correct_answer: string[] | null;
  total_answers: number;
}

// How long the last question stays on screen before the podium takes over
const PODIUM_DELAY_MS = 8000;

export const Presentation: React.FC<PresentationProps> = ({ code, navigate, theme, toggleTheme }) => {
  const locale = useLocale();
  const t = useTranslations('presentation');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [podium, setPodium] = useState(false);
  // The question picked from the list of a self-paced session
  const [pickedId, setPickedId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const podiumTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getJson = async (path: string) => {
    const res = await apiFetch(`${API_BASE_URL}/${path}`, { headers: { 'Cache-Control': 'no-store' } });
    const data = await res.json();
    if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status });
    return data;
  };

  // Session query with 2s polling
  const sessionQuery = useQuery<Session>({
    queryKey: ['session', code],
    queryFn: () => getJson(`get-session?code=${code}`),
    refetchInterval: (query) => (isAccessError(query.state.error) ? false : 2000),
    retry: (failures, error) => failures < 3 && !isAccessError(error),
  });

  const session = sessionQuery.data ?? null;
  const view = session ? presentationView(session) : null;
  const selfPaced = !!session && isSelfPaced(session);
  const isQuiz = !!session?.is_quiz;
  const isOpen = session?.status === 'active';
  const questionId = (selfPaced ? pickedId : session?.active_question_id) || '';

  // Results query with 1s polling
  const resultsQuery = useQuery({
    queryKey: ['results', code, questionId],
    queryFn: () => getJson(`results?code=${code}&q=${questionId}`),
    refetchInterval: 1000,
    enabled: !!questionId && view !== 'waiting',
  });

  // Answer counts per question, plus scores and correct answers once a question is closed.
  // The status is part of the key, so nothing from before the closing is shown.
  const statsQuery = useQuery<{ leaderboard: RankingEntry[]; question_stats: QuestionStats[] }>({
    queryKey: ['quiz-stats', code, session?.status, session?.active_question_id],
    queryFn: () => getJson(`quiz-scores-public?code=${code}`),
    refetchInterval: 3000,
    enabled: view !== null && view !== 'waiting' && (selfPaced || (isQuiz && !isOpen)),
  });

  // Quiz participants who joined
  const joinedQuery = useQuery<{ participants: { participant_id: string; name: string }[] }>({
    queryKey: ['joined', code],
    queryFn: () => getJson(`joined-participants?code=${code}`),
    refetchInterval: 2000,
    enabled: isQuiz && view !== 'ended',
  });
  const joined = joinedQuery.data?.participants ?? [];

  const title = session?.title;
  useEffect(() => {
    if (title) document.title = `${title} (${code}) | LivePoll`;
  }, [title, code]);

  useEffect(() => {
    const handleFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFs);
    return () => document.removeEventListener('fullscreenchange', handleFs);
  }, []);

  useEffect(() => {
    if (!session || !isOpen) {
      setTimeLeft(null);
      return;
    }
    const tick = () => setTimeLeft(secondsLeft(session));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.active_question_id, session?.active_question_activated_at, session?.status, session?.pace_mode]);

  // Quizzes end on the podium. In a host-led session the result of the last question comes first.
  const quizEnded = view === 'ended' && isQuiz;
  useEffect(() => {
    setPodium(quizEnded && selfPaced);
    if (!quizEnded || selfPaced) return;
    podiumTimer.current = setTimeout(() => setPodium(true), PODIUM_DELAY_MS);
    return () => {
      if (podiumTimer.current) clearTimeout(podiumTimer.current);
    };
  }, [quizEnded, selfPaced]);

  const switchPodium = (show: boolean) => {
    if (podiumTimer.current) clearTimeout(podiumTimer.current);
    setPodium(show);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) containerRef.current.requestFullscreen().catch(() => {});
    else document.exitFullscreen();
  };

  if (isAccessError(sessionQuery.error)) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex items-center justify-center p-6">
        <div className="max-w-md">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{t('notFoundTitle')}</h1>
          <p className={`mt-3 mb-6 text-base leading-relaxed ${secondaryText}`}>{t('notFoundDesc', { code })}</p>
          <button type="button" onClick={() => navigate('/')} className={btnPrimary}>
            {t('back')}
          </button>
        </div>
      </div>
    );
  }

  // A dropped connection keeps the last state on screen, because an audience is watching
  const offlineNotice = sessionQuery.isError && (
    <span role="status" className="flex items-center gap-2 text-sm text-red-700 dark:text-red-400">
      <WifiOff size={16} strokeWidth={1.5} className="shrink-0" />
      <span className="hidden sm:inline">{t('offline')}</span>
    </span>
  );

  if (!session || !view) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        {offlineNotice || (
          <p role="status" className={`flex items-center gap-3 text-sm ${secondaryText}`}>
            <Loader2 size={18} strokeWidth={1.5} className="animate-spin" />
            {t('loading')}
          </p>
        )}
      </div>
    );
  }

  const questions = Object.values(session.questions);
  const question = session.questions[questionId];
  const stats = statsQuery.data?.question_stats ?? [];
  const statsOf = (id: string) => stats.find((s) => s.question_id === id);
  const hideResults = isOpen && !!question?.has_answer;
  const joinUrl = getJoinUrl(code, locale);
  const site = typeof window === 'undefined' ? '' : window.location.host;

  const names = (limit: number) => (
    <ul className="flex flex-wrap gap-2">
      {joined.slice(-limit).map((p) => (
        <li
          key={p.participant_id}
          className={`max-w-[24ch] truncate px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${screenSmall} animate-fade-in`}
        >
          {p.name}
        </li>
      ))}
      {joined.length > limit && (
        <li className={`px-1 py-1.5 ${screenSmall} tabular-nums ${secondaryText}`}>
          {t('moreNames', { n: joined.length - limit })}
        </li>
      )}
    </ul>
  );

  const timer = timeLeft !== null && (
    <p className="shrink-0 text-right">
      <span
        className={`block text-[clamp(3rem,6.5vw,8rem)] font-semibold leading-none tabular-nums ${timeLeft <= 5 ? 'text-red-700 dark:text-red-400' : ''}`}
      >
        {timeLeft}
      </span>
      <span className={`block mt-2 ${screenSmall} ${secondaryText}`}>
        {timeLeft > 0 ? t('secondsLeft') : t('timeUp')}
      </span>
    </p>
  );

  return (
    <div
      ref={containerRef}
      className="min-h-screen overflow-y-auto bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col font-sans"
    >
      <header className="h-16 shrink-0 px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
        <p className="min-w-0 truncate text-[clamp(1rem,1.2vw,1.5rem)] font-medium">
          {view === 'waiting' ? '' : session.title}
        </p>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {offlineNotice}
          <LanguageToggle />
          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          <button
            type="button"
            onClick={toggleFullscreen}
            className={iconButton}
            aria-label={isFullscreen ? t('exitFullscreen') : t('enterFullscreen')}
            title={isFullscreen ? t('exitFullscreen') : t('enterFullscreen')}
          >
            {isFullscreen ? <Minimize size={18} strokeWidth={1.5} /> : <Maximize size={18} strokeWidth={1.5} />}
          </button>
        </div>
      </header>

      {view === 'waiting' ? (
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 pt-4 pb-10 flex flex-col justify-center">
          <div className="flex flex-col-reverse md:flex-row md:items-center gap-8 lg:gap-16">
            <div className="flex-1 min-w-0">
              <h1 className="text-[clamp(1.75rem,3.8vw,5rem)] font-semibold leading-[1.15] tracking-tight text-balance break-words">
                {session.title}
              </h1>
              <p className={`mt-6 lg:mt-10 ${screenBody} leading-snug ${secondaryText}`}>{t('joinHint', { site })}</p>
              <p className="mt-2 text-[clamp(3rem,8vw,10rem)] font-semibold leading-none tracking-wider">{code}</p>
            </div>
            <div className="w-full max-w-[min(38vw,60vh)] min-w-56 shrink-0 bg-white p-4 lg:p-6 rounded-2xl border border-slate-200">
              <QRCodeSVG value={joinUrl} size={512} title={t('qrLabel')} className="block w-full h-auto" />
            </div>
          </div>
          {joined.length > 0 && (
            <div className="mt-8 lg:mt-10">
              <p className={`mb-3 ${screenSmall} tabular-nums ${secondaryText}`}>
                {t('joinedCount', { n: joined.length })}
              </p>
              {names(40)}
            </div>
          )}
        </main>
      ) : podium ? (
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 pt-4 pb-10 flex flex-col justify-center">
          <PresentationPodium
            ranking={statsQuery.data?.leaderboard ?? []}
            loading={statsQuery.isPending}
            backLabel={selfPaced ? t('allQuestions') : t('showResult')}
            onBack={() => switchPodium(false)}
          />
        </main>
      ) : (
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 pt-4 lg:pt-[5vh] pb-10 flex flex-col lg:flex-row lg:items-start gap-10 lg:gap-16">
          <div className="flex-1 min-w-0">
            {question ? (
              <>
                {selfPaced && (
                  <button type="button" onClick={() => setPickedId(null)} className={`${btnSecondary} mb-6`}>
                    <ArrowLeft size={16} strokeWidth={1.5} /> {t('allQuestions')}
                  </button>
                )}
                <PresentationQuestion
                  key={questionId}
                  question={question}
                  number={questions.findIndex((q) => q.id === questionId) + 1}
                  total={questions.length}
                  data={resultsQuery.data}
                  hideResults={hideResults}
                  correctAnswers={statsOf(questionId)?.correct_answer ?? null}
                  joinedCount={joined.length}
                  closed={!isOpen}
                  timer={timer}
                />
                {isOpen && !selfPaced && joined.length > 0 && (
                  <div className="mt-[clamp(1.25rem,4vh,3rem)]">{names(12)}</div>
                )}
              </>
            ) : selfPaced ? (
              <section>
                <h1 className="text-[clamp(1.75rem,3.8vw,5rem)] font-semibold leading-[1.15] tracking-tight">
                  {t('allQuestions')}
                </h1>
                <p className={`mt-3 ${screenBody} ${secondaryText}`}>
                  {isOpen ? t('overviewHint') : t('votingClosed')}
                </p>
                <ol className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                  {questions.map((q, index) => (
                    <li key={q.id}>
                      <button
                        type="button"
                        onClick={() => setPickedId(q.id)}
                        className={`w-full flex items-center gap-4 py-4 text-left rounded-lg ${screenBody} leading-snug hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors ${focusRing}`}
                      >
                        <KeyTile large>{index + 1}</KeyTile>
                        <span className="flex-1 min-w-0 break-words">{q.title}</span>
                        <span className={`shrink-0 tabular-nums ${screenSmall} ${secondaryText}`}>
                          {t('answered', { n: statsOf(q.id)?.total_answers ?? 0 })}
                        </span>
                        <ChevronRight size={20} strokeWidth={1.5} className="shrink-0 text-slate-500" />
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
            {quizEnded && (
              <button type="button" onClick={() => switchPodium(true)} className={`${btnPrimary} mt-6`}>
                <Trophy size={16} strokeWidth={1.5} /> {t('showPodium')}
              </button>
            )}
          </div>

          <aside className="shrink-0 w-full max-w-56 lg:max-w-none lg:w-[clamp(13rem,19vw,24rem)]">
            <div className="bg-white p-3 lg:p-4 rounded-2xl border border-slate-200">
              <QRCodeSVG value={joinUrl} size={512} title={t('qrLabel')} className="block w-full h-auto" />
            </div>
            <p className={`mt-4 text-[clamp(1rem,1.3vw,1.75rem)] leading-snug text-pretty ${secondaryText}`}>
              {t('joinHint', { site })}
            </p>
            <p className="mt-1 text-[clamp(2rem,3.4vw,4.25rem)] font-semibold leading-tight tracking-wider">{code}</p>
          </aside>
        </main>
      )}
    </div>
  );
};
