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
import { optionColor } from './optionColors';
import { RowFill } from './ResultRow';
import { ThemeToggle } from './ThemeToggle';
import { btnPrimary, btnSecondarySmall, focusRing, iconButton, screenBody, screenSmall, secondaryText } from './ui';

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
// The audience sees this screen too, so the presenter's buttons disappear while the mouse rests
const CONTROLS_DELAY_MS = 3000;

const RailBar: React.FC<{ percent: number; color: string }> = ({ percent, color }) => (
  <div className="mt-[2vh] h-2 lg:h-[1vh] rounded-full bg-slate-700 overflow-hidden">
    <div
      className={`h-full rounded-full transition-transform duration-500 ease-out motion-reduce:transition-none ${color}`}
      style={{ transform: `translateX(${Math.min(percent, 100) - 100}%)` }}
    />
  </div>
);

export const Presentation: React.FC<PresentationProps> = ({ code, navigate, theme, toggleTheme }) => {
  const locale = useLocale();
  const t = useTranslations('presentation');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [podium, setPodium] = useState(false);
  const [showRanking, setShowRanking] = useState(false);
  const [idle, setIdle] = useState(false);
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

  const joinedQuery = useQuery<{ count: number; participants: { participant_id: string; name: string }[] }>({
    queryKey: ['joined', code],
    queryFn: () => getJson(`joined-participants?code=${code}`),
    refetchInterval: view === 'waiting' ? 2000 : 4000,
    enabled: view !== null,
  });
  const joinedCount = joinedQuery.data?.count ?? 0;
  // Only quiz participants are told that their name appears on this screen
  const joined = isQuiz ? (joinedQuery.data?.participants ?? []) : [];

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
    let timer: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), CONTROLS_DELAY_MS);
    };
    wake();
    const events = ['pointermove', 'pointerdown', 'keydown'] as const;
    events.forEach((event) => window.addEventListener(event, wake));
    return () => {
      clearTimeout(timer);
      events.forEach((event) => window.removeEventListener(event, wake));
    };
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
    setShowRanking(false);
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

  const totalVotes: number = resultsQuery.data?.total_votes || 0;
  // People can answer without being counted as joined, for example in sessions from before joins were recorded
  const knowsTotal = joinedCount >= totalVotes && joinedCount > 0;
  const ranking = statsQuery.data?.leaderboard ?? [];
  const waiting = view === 'waiting';

  const controls = (
    <div
      className={`flex items-center gap-2 shrink-0 transition-opacity duration-300 has-focus-visible:opacity-100 ${idle ? 'lg:opacity-0' : ''}`}
    >
      {podium ? (
        <>
          <button type="button" onClick={() => switchPodium(false)} className={btnSecondarySmall}>
            <ArrowLeft size={16} strokeWidth={1.5} />
            <span className="hidden sm:inline">{selfPaced ? t('allQuestions') : t('showResult')}</span>
          </button>
          {ranking.length > 3 && (
            <button type="button" onClick={() => setShowRanking(!showRanking)} className={btnSecondarySmall}>
              {showRanking ? t('showPodium') : t('seeAll')}
            </button>
          )}
        </>
      ) : (
        <>
          {selfPaced && question && (
            <button type="button" onClick={() => setPickedId(null)} className={btnSecondarySmall}>
              <ArrowLeft size={16} strokeWidth={1.5} />
              <span className="hidden sm:inline">{t('allQuestions')}</span>
            </button>
          )}
          {quizEnded && (
            <button type="button" onClick={() => switchPodium(true)} className={btnSecondarySmall}>
              <Trophy size={16} strokeWidth={1.5} /> {t('showPodium')}
            </button>
          )}
        </>
      )}
      <LanguageToggle />
      {!podium && <ThemeToggle theme={theme} toggleTheme={toggleTheme} />}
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
  );

  const header = (
    <header className="min-h-9 mb-[clamp(1rem,2.5vh,2.5rem)] flex items-center justify-between gap-4">
      <div className="min-w-0 flex items-center gap-4">
        {!waiting && <p className="min-w-0 truncate text-[clamp(1rem,1.3vw,1.75rem)] font-medium">{session.title}</p>}
        {offlineNotice}
      </div>
      {controls}
    </header>
  );

  if (podium) {
    return (
      <div
        ref={containerRef}
        className={`dark min-h-dvh overflow-y-auto bg-slate-950 text-white flex flex-col font-sans px-4 sm:px-6 lg:px-[2.5vw] pt-5 lg:pt-[3vh] ${idle && isFullscreen ? 'cursor-none' : ''}`}
      >
        {header}
        <PresentationPodium ranking={ranking} loading={statsQuery.isPending} showRanking={showRanking} />
      </div>
    );
  }

  const joinDetails = (
    <div className={waiting ? 'lg:text-center' : 'grid grid-cols-[minmax(0,9rem)_1fr] gap-x-5 items-center lg:block'}>
      <div
        className={`bg-white p-3 lg:p-[clamp(0.75rem,1vw,1.5rem)] rounded-2xl ${waiting ? 'w-full max-w-[min(100%,56vh)] mx-auto' : 'w-full max-w-[min(100%,36vh)]'}`}
      >
        <QRCodeSVG value={joinUrl} size={512} title={t('qrLabel')} className="block w-full h-auto" />
      </div>
      <div>
        <p
          className={`lg:mt-[2vh] leading-snug text-pretty text-slate-300 ${waiting ? `mt-5 ${screenSmall}` : 'text-[clamp(0.9375rem,1.15vw,1.625rem)]'}`}
        >
          {t('joinHint', { site })}
        </p>
        <p
          className={`font-semibold leading-tight tracking-wider ${waiting ? 'mt-1 text-[clamp(3rem,min(7vw,13vh),9rem)]' : 'mt-1 text-[clamp(1.75rem,3.4vw,4.5rem)]'}`}
        >
          {code}
        </p>
      </div>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={`min-h-dvh lg:h-dvh flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-sans ${isFullscreen ? 'overflow-y-auto lg:overflow-hidden' : ''} ${idle && isFullscreen ? 'cursor-none' : ''}`}
    >
      <main className="flex-1 min-w-0 flex flex-col lg:overflow-y-auto px-4 sm:px-6 lg:px-[2.5vw] py-5 lg:py-[3vh]">
        {header}
        {waiting ? (
          <div className="flex-1 flex flex-col justify-between gap-10">
            <h1 className="text-[clamp(2rem,min(4.6vw,9vh),6.5rem)] font-semibold leading-[1.1] tracking-tight text-pretty break-words">
              {session.title}
            </h1>
            <div>
              {joinedCount > 0 ? (
                <p className="flex items-end gap-[1vw]">
                  <span className="text-[clamp(3rem,min(7vw,13vh),9rem)] font-semibold leading-[0.85] tabular-nums">
                    {joinedCount}
                  </span>
                  <span className={`${screenBody} leading-tight ${secondaryText}`}>
                    {t('joinedLabel', { n: joinedCount })}
                  </span>
                </p>
              ) : (
                <p className={`${screenBody} ${secondaryText}`}>{t('joinedEmpty')}</p>
              )}
              {joined.length > 0 && (
                <ul className="mt-[3vh] flex flex-wrap gap-2 lg:gap-[0.6vw]">
                  {joined.slice(-30).map((p) => (
                    <li
                      key={p.participant_id}
                      className={`max-w-[24ch] truncate px-3 lg:px-[1vw] py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${screenSmall} animate-fade-in`}
                    >
                      {p.name}
                    </li>
                  ))}
                  {joinedCount > 30 && (
                    <li className={`px-1 py-1.5 ${screenSmall} tabular-nums ${secondaryText}`}>
                      {t('moreNames', { n: joinedCount - 30 })}
                    </li>
                  )}
                </ul>
              )}
            </div>
          </div>
        ) : question ? (
          <PresentationQuestion
            key={questionId}
            question={question}
            number={questions.findIndex((q) => q.id === questionId) + 1}
            total={questions.length}
            data={resultsQuery.data}
            hideResults={hideResults}
            correctAnswers={statsOf(questionId)?.correct_answer ?? null}
          />
        ) : selfPaced ? (
          <section className="flex-1 flex flex-col">
            <h1 className="text-[clamp(1.75rem,min(4vw,7vh),5.5rem)] font-semibold leading-[1.15] tracking-tight">
              {t('allQuestions')}
            </h1>
            <p className={`mt-2 mb-6 lg:mb-[4vh] ${screenSmall} ${secondaryText}`}>{t('overviewHint')}</p>
            <ol className="grid gap-3 lg:gap-[1.6vh]">
              {questions.map((q, index) => {
                const answers = statsOf(q.id)?.total_answers ?? 0;
                return (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => setPickedId(q.id)}
                      className={`relative isolate overflow-hidden w-full min-h-[10vh] flex items-center gap-4 lg:gap-[1.25vw] px-4 lg:px-[1.25vw] py-3 text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-600 transition-colors ${screenBody} leading-snug ${focusRing}`}
                    >
                      {joinedCount > 0 && (
                        <RowFill percent={(answers / joinedCount) * 100} className={optionColor('a').fill} />
                      )}
                      <KeyTile large>{index + 1}</KeyTile>
                      <span className="flex-1 min-w-0 break-words">{q.title}</span>
                      <span className={`shrink-0 tabular-nums ${screenSmall}`}>{t('answered', { n: answers })}</span>
                      <ChevronRight size={20} strokeWidth={1.5} className="shrink-0" />
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        ) : null}
      </main>

      {/* Always dark, so the QR code and the numbers stand out next to the question */}
      <aside
        className={`dark shrink-0 bg-slate-900 text-white lg:border-l lg:border-slate-800 flex flex-col gap-8 px-4 sm:px-6 lg:px-[1.75vw] py-6 lg:py-[3vh] lg:overflow-y-auto ${
          waiting ? 'lg:w-[42vw] justify-center' : 'lg:w-[clamp(15rem,23vw,32rem)] justify-between'
        }`}
      >
        {!waiting && (
          <div>
            <p role="status" className={`flex items-center gap-2 lg:gap-[0.6vw] ${screenSmall}`}>
              <span
                className={`w-[0.6em] h-[0.6em] rounded-full shrink-0 ${isOpen ? 'bg-emerald-400' : 'bg-slate-500'}`}
              />
              {timeLeft === 0 ? t('timeUp') : isOpen ? t('votingOpen') : t('votingClosed')}
            </p>

            {timeLeft !== null && timeLeft > 0 && question?.timer && (
              <div className="mt-[3vh]">
                <p className="flex items-end gap-3">
                  <span
                    className={`text-[clamp(3rem,min(7vw,13vh),10rem)] font-semibold leading-[0.85] tabular-nums ${timeLeft <= 5 ? 'text-red-400' : ''}`}
                  >
                    {timeLeft}
                  </span>
                  <span className="text-[clamp(0.9375rem,1.15vw,1.625rem)] leading-tight text-slate-300">
                    {t('secondsLeft')}
                  </span>
                </p>
                <RailBar
                  percent={(timeLeft / question.timer) * 100}
                  color={timeLeft <= 5 ? 'bg-red-400' : 'bg-white'}
                />
              </div>
            )}

            {(question || joinedCount > 0) && (
              <div className="mt-[3vh]">
                <p className="flex items-end gap-3">
                  <span
                    className={`font-semibold leading-[0.85] tabular-nums ${timeLeft ? 'text-[clamp(2rem,min(3.4vw,7vh),5rem)]' : 'text-[clamp(3rem,min(7vw,13vh),10rem)]'}`}
                  >
                    {question ? totalVotes : joinedCount}
                  </span>
                  <span className="text-[clamp(0.9375rem,1.15vw,1.625rem)] leading-tight text-slate-300">
                    {!question
                      ? t('joinedLabel', { n: joinedCount })
                      : knowsTotal
                        ? t('answeredOfLabel', { total: joinedCount })
                        : t('answeredLabel', { n: totalVotes })}
                  </span>
                </p>
                {question && knowsTotal && (
                  <RailBar percent={(totalVotes / joinedCount) * 100} color="bg-emerald-400" />
                )}
              </div>
            )}
          </div>
        )}
        {joinDetails}
      </aside>
    </div>
  );
};
