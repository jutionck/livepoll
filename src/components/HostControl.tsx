'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  Link2,
  Loader2,
  Lock,
  MonitorSmartphone,
  Play,
  Presentation as PresentationIcon,
  RotateCcw,
  SkipForward,
  Trophy,
  WifiOff,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { API_BASE_URL, apiFetch, getJoinUrl, getHostId, getAuthToken } from '../config';
import { isAccessError, isFinished, isSelfPaced, nextQuestion, secondsLeft } from '@/lib/host-panel';
import type { QuestionType, Session } from '../types';

import { CopyButton } from './CopyButton';
import { HostAccess } from './HostAccess';
import { HostLeaderboard, type LeaderboardEntry } from './HostLeaderboard';
import { HostResults } from './HostResults';
import { HostTestimonial } from './HostTestimonial';
import { KeyTile } from './KeyTile';
import { LanguageToggle } from './LanguageToggle';
import { Modal } from './Modal';
import { PaceModeField, type PaceMode } from './PaceModeField';
import { ThemeToggle } from './ThemeToggle';
import {
  btnPrimary,
  btnSecondary,
  btnSecondarySmall,
  card,
  container,
  field,
  focusRing,
  iconButton,
  secondaryButton,
  secondaryText,
} from './ui';

interface HostControlProps {
  code: string;
  navigate: (path: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

interface Toast {
  type: 'error' | 'success';
  message: string;
  action?: { label: string; onClick: () => void };
}

const AUTO_NEXT_SECONDS = 3;
// The presentation screen shows the correct answer after a quiz question, so leave time to read it
const AUTO_NEXT_QUIZ_SECONDS = 8;
const TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'typeSingle',
  multiple_selection: 'typeMultiple',
  rating: 'typeRating',
  open_text: 'typeOpenText',
};
const toolButton = `w-full flex items-center gap-3 min-h-11 px-3 rounded-lg text-sm font-medium text-left text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 ${focusRing}`;
const dangerButton = `inline-flex items-center justify-center h-11 px-5 rounded-lg text-sm font-semibold bg-red-700 hover:bg-red-800 text-white transition-colors ${focusRing}`;

export const HostControl: React.FC<HostControlProps> = ({ code, navigate, theme, toggleTheme }) => {
  const locale = useLocale();
  const t = useTranslations('host');
  const tp = useTranslations('presentation');
  const queryClient = useQueryClient();

  const [hostToken, setHostToken] = useState<string | null>(null);
  const [accountToken, setAccountToken] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [autoNext, setAutoNext] = useState<{ title: string; count: number } | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [modal, setModal] = useState<'exit' | 'reset' | 'access' | 'leaderboard' | 'testimonial' | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [testimonialDone, setTestimonialDone] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem(`testimonial_done_${code}`) === '1' : false,
  );
  const autoNextRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const toastRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closingRef = useRef(false);
  const questionRef = useRef<HTMLElement>(null);
  const wasActiveRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setAccountToken(getAuthToken());
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token') || params.get('host_token');
    if (urlToken) {
      localStorage.setItem(`host_token_${code}`, urlToken);
      setHostToken(urlToken);
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, '', cleanUrl);
    } else {
      setHostToken(localStorage.getItem(`host_token_${code}`) || '');
    }
  }, [code]);

  const hostTokenSafe = hostToken || '';

  // A host is authorized by the session token, or by the account that owns the session
  const hostHeaders = (): Record<string, string> => ({
    ...(hostTokenSafe && { 'X-Host-Token': hostTokenSafe }),
    ...(accountToken && { 'X-Host-Account-Token': accountToken }),
  });

  const notify = (next: Toast) => {
    if (toastRef.current) clearTimeout(toastRef.current);
    setToast(next);
    toastRef.current = setTimeout(() => setToast(null), next.action ? 10_000 : 3000);
  };

  // fetch() rejects with a TypeError when the server cannot be reached
  const errorText = (err: unknown): string =>
    err instanceof TypeError ? t('connectionError') : (err instanceof Error && err.message) || t('genericError');
  const notifyError = (err: unknown) => notify({ type: 'error', message: errorText(err) });

  // Session query with 2s polling
  const fetchSession = async (): Promise<Session> => {
    const res = await apiFetch(`${API_BASE_URL}/get-session?code=${code}`, {
      headers: { 'X-Require-Host': '1', ...hostHeaders() },
    });
    const data = await res.json();
    if (!res.ok || !data.is_host) {
      throw Object.assign(new Error(data.error || t('accessDenied')), { status: res.ok ? 403 : res.status });
    }
    if (data.title) {
      document.title = `LivePoll Host | ${data.title} (${code})`;
    }
    return data;
  };

  const sessionQuery = useQuery({
    queryKey: ['session', code, hostTokenSafe, accountToken],
    queryFn: fetchSession,
    // Retrying a rejected token is pointless, wait for a new token or login instead
    refetchInterval: (query) => (isAccessError(query.state.error) ? false : 2000),
    enabled: !!hostTokenSafe || !!accountToken,
    retry: false,
  });

  const session = sessionQuery.data ?? null;
  const activeId = session?.active_question_id;

  // Show the question on screen whenever it changes, also when another device changed it
  useEffect(() => {
    if (!session) return;
    setSelectedId(activeId || Object.values(session.questions)[0]?.id || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!session, activeId]);

  // Results query with 1s polling
  const resultsQuery = useQuery({
    queryKey: ['results', code, selectedId],
    queryFn: async () => {
      const res = await apiFetch(`${API_BASE_URL}/results?code=${code}&q=${selectedId}&t=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-store' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    refetchInterval: 1000,
    enabled: !!session && !!selectedId,
  });

  const apiPost = async (endpoint: string, body: Record<string, unknown>) => {
    const res = await apiFetch(`${API_BASE_URL}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...hostHeaders() },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  };

  // Runs one change at a time and reports whether it succeeded
  const run = async (action: () => Promise<void>): Promise<boolean> => {
    setBusy(true);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: ['session', code] });
      return true;
    } catch (err) {
      notifyError(err);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const cancelAutoNext = () => {
    if (autoNextRef.current) clearInterval(autoNextRef.current);
    autoNextRef.current = null;
    setAutoNext(null);
  };

  // Also restarts the time limit, so a question whose time ran out can be opened again
  const openQuestion = (questionId: string) => {
    cancelAutoNext();
    setSelectedId(questionId);
    return run(async () => {
      await apiPost('set-active-question', { code, question_id: questionId });
      notify({ type: 'success', message: t('notifVotingOpen') });
    });
  };

  const closeVoting = () => {
    cancelAutoNext();
    return run(async () => {
      await apiPost('close-session', { code, status: 'closed' });
      notify({ type: 'success', message: t('notifVotingClosed') });
    });
  };

  // Short countdown before the next question opens. It follows the clock because
  // browsers slow down timers while the panel is in the background.
  const scheduleAutoNext = (next: { id: string; title: string }, seconds: number) => {
    if (autoNextRef.current) return;
    const opensAt = Date.now() + seconds * 1000;
    setAutoNext({ title: next.title, count: seconds });
    autoNextRef.current = setInterval(() => {
      const count = Math.round((opensAt - Date.now()) / 1000);
      if (count > 0) setAutoNext({ title: next.title, count });
      else openQuestion(next.id);
    }, 1000);
  };

  // Count down, then close voting and move on when the time is up
  useEffect(() => {
    if (!session || secondsLeft(session) === null) {
      setTimeLeft(null);
      return;
    }
    const tick = async () => {
      const left = secondsLeft(session);
      setTimeLeft(left);
      if (left !== 0 || session.status !== 'active' || closingRef.current) return;
      closingRef.current = true;
      const closed = await closeVoting();
      closingRef.current = false;
      const next = nextQuestion(session, session.active_question_id);
      const isQuizQuestion = !!session.questions[session.active_question_id]?.correct_answer?.length;
      if (closed && next) scheduleAutoNext(next, isQuizQuestion ? AUTO_NEXT_QUIZ_SECONDS : AUTO_NEXT_SECONDS);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, session?.active_question_activated_at, session?.status, session?.pace_mode]);

  useEffect(
    () => () => {
      if (autoNextRef.current) clearInterval(autoNextRef.current);
      if (toastRef.current) clearTimeout(toastRef.current);
    },
    [],
  );

  // Ask for a testimonial once, after a session that was used here has ended
  const finished = !!session && isFinished(session);
  useEffect(() => {
    if (session?.status === 'active') wasActiveRef.current = true;
    if (finished && wasActiveRef.current && !testimonialDone && modal === null) setModal('testimonial');
  }, [session?.status, finished, testimonialDone, modal]);

  // On small screens the question sits above the list, out of view
  const selectQuestion = (questionId: string) => {
    setSelectedId(questionId);
    const top = questionRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) questionRef.current?.scrollIntoView();
  };

  const changePaceMode = (mode: PaceMode) => {
    if (!session) return;
    cancelAutoNext();
    run(async () => {
      // A time limit that was ignored in self-paced mode would have run out by
      // now and close voting at once, so it starts over.
      if (mode === 'presenter' && session.status === 'active' && session.questions[session.active_question_id]?.timer) {
        await apiPost('set-active-question', { code, question_id: session.active_question_id });
      }
      await apiPost('set-pace-mode', { code, pace_mode: mode });
      notify({ type: 'success', message: t('notifPaceModeChanged') });
    });
  };

  const resetVotes = () => {
    setModal(null);
    run(async () => {
      await apiPost('reset-votes', { code, question_id: selectedId });
      await queryClient.invalidateQueries({ queryKey: ['results', code, selectedId] });
      notify({ type: 'success', message: t('notifReset') });
    });
  };

  const cloneSession = () =>
    run(async () => {
      const data = await apiPost('clone-session', {
        code,
        host_id: getHostId(),
        auth_token: accountToken || undefined,
      });
      localStorage.setItem(`host_token_${data.code}`, data.host_token);
      notify({
        type: 'success',
        message: t('cloneMessage', { code: data.code }),
        action: { label: t('openSession'), onClick: () => navigate(`/host/${data.code}`) },
      });
    });

  const openLeaderboard = async () => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/quiz-scores?code=${code}`, { headers: hostHeaders() });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setLeaderboard(data.leaderboard || []);
      setModal('leaderboard');
    } catch (err) {
      notifyError(err);
    }
  };

  const download = async (path: string, suffix = '') => {
    try {
      const res = await apiFetch(`${API_BASE_URL}/${path}`, { headers: hostHeaders() });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error);
      const slug = (session?.title || '')
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .trim()
        .replace(/[\s_-]+/g, '-');
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug || `session-${code.toLowerCase()}`}${suffix}.xls`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      notifyError(err);
    }
  };

  const finishTestimonial = () => {
    localStorage.setItem(`testimonial_done_${code}`, '1');
    setTestimonialDone(true);
    setModal(null);
  };

  const submitTestimonial = async (rating: number, message: string, name: string) => {
    await apiPost('testimonial-public', {
      name: session?.host_name || name,
      role: session?.host_org || '',
      message,
      rating,
      code,
    });
    finishTestimonial();
    notify({ type: 'success', message: tp('testimonialSent') });
  };

  const hasCredentials = !!hostTokenSafe || !!accountToken;
  // Keep the gate mounted while it retries, otherwise the token input and login form
  // would reset. A dropped connection keeps the panel open, see the notice below.
  const needsAccess =
    !hasCredentials || isAccessError(sessionQuery.error) || (!session && sessionQuery.errorUpdateCount > 0);

  if (hostToken !== null && needsAccess) {
    return (
      <HostAccess
        code={code}
        error={hasCredentials && sessionQuery.error ? errorText(sessionQuery.error) : undefined}
        onToken={(token) => {
          localStorage.setItem(`host_token_${code}`, token);
          setHostToken(token);
        }}
        onAuthChange={() => {
          setAccountToken(getAuthToken());
          queryClient.invalidateQueries({ queryKey: ['session', code] });
        }}
        onBack={() => navigate('/')}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <p role="status" className={`flex items-center gap-3 text-sm ${secondaryText}`}>
          <Loader2 size={18} strokeWidth={1.5} className="animate-spin" />
          {t('loading')}
        </p>
      </div>
    );
  }

  const questions = Object.values(session.questions);
  const question = session.questions[selectedId];
  const isOpen = session.status === 'active';
  const selfPaced = isSelfPaced(session);
  const isQuiz = questions.some((q) => q.correct_answer?.length);
  const next = nextQuestion(session, selectedId);
  const numberOf = (id: string) => questions.findIndex((q) => q.id === id) + 1;
  // In a host-led session only one question takes answers. The host may be looking at another one.
  const viewingOther = isOpen && !selfPaced && !!activeId && selectedId !== activeId;
  const joinUrl = getJoinUrl(code, locale);
  const totalVotes = resultsQuery.data?.total_votes || 0;
  const hostLink = `${window.location.origin}/${locale}/host/${code}?token=${hostTokenSafe}`;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans">
      <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20">
        <div className={`${container} h-16 flex items-center justify-between gap-3 sm:gap-4`}>
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setModal('exit')}
              aria-label={t('exit')}
              title={t('exit')}
              className={`${iconButton} -ml-2`}
            >
              <ArrowLeft size={18} strokeWidth={1.5} />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-white">{session.title}</h1>
              <p className={`flex items-center gap-2 text-xs ${secondaryText}`}>
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'}`}
                />
                <span className="truncate">{isOpen ? t('votingOpen') : t('votingClosed')}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <a
              href={`/${locale}/present/${code}`}
              target="_blank"
              rel="noopener"
              aria-label={t('presentation')}
              title={t('presentation')}
              className={`${secondaryButton} h-9 w-9 md:w-auto md:px-4`}
            >
              <PresentationIcon size={16} strokeWidth={1.5} />
              <span className="hidden md:inline">{t('presentation')}</span>
            </a>
            <LanguageToggle />
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
        </div>
      </nav>

      <main className={`${container} py-6 lg:py-8 grid lg:grid-cols-12 gap-6 items-start`}>
        {/* Question on screen and its results */}
        <div className="lg:col-span-8 lg:order-2 min-w-0 space-y-6">
          {sessionQuery.isError && (
            <p
              role="status"
              className={`${card} flex items-center gap-3 px-4 min-h-14 text-sm text-slate-900 dark:text-white`}
            >
              <WifiOff size={16} strokeWidth={1.5} className="shrink-0 text-red-700 dark:text-red-400" />
              {t('connectionLost')}
            </p>
          )}

          {question && (
            <>
              <section ref={questionRef} className={`${card} scroll-mt-20 p-4 sm:p-6`}>
                <div className="flex items-start justify-between gap-4 sm:gap-8">
                  <div className="min-w-0">
                    <p className={`flex items-center gap-3 text-sm ${secondaryText}`}>
                      <KeyTile>{numberOf(question.id)}</KeyTile>
                      <span>
                        {t(TYPE_LABELS[question.type])}
                        {question.timer && !selfPaced ? `, ${t('timeLimit', { n: question.timer })}` : ''}
                      </span>
                    </p>
                    <h2 className="mt-3 text-xl sm:text-2xl font-semibold tracking-tight leading-snug break-words text-slate-900 dark:text-white">
                      {question.title}
                    </h2>
                  </div>
                  {selectedId === activeId && timeLeft !== null && (isOpen || timeLeft === 0) && (
                    <p className="shrink-0 text-right">
                      <span
                        className={`block text-3xl font-semibold leading-none tabular-nums ${timeLeft <= 5 ? 'text-red-700 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}
                      >
                        {timeLeft}
                      </span>
                      <span className={`block mt-1 text-xs ${secondaryText}`}>
                        {timeLeft > 0 ? t('secondsLeft') : t('timeUp')}
                      </span>
                    </p>
                  )}
                </div>

                {viewingOther && (
                  <p className={`mt-4 text-sm ${secondaryText}`}>{t('viewingOther', { n: numberOf(activeId) })}</p>
                )}

                <div className="mt-6 flex flex-col sm:flex-row gap-3">
                  {(!isOpen || viewingOther) && (
                    <button
                      type="button"
                      onClick={() => openQuestion(question.id)}
                      disabled={busy}
                      className={btnPrimary}
                    >
                      <Play size={16} strokeWidth={1.5} />
                      {viewingOther ? t('openThisQuestion') : t('openVoting')}
                    </button>
                  )}
                  {isOpen && (
                    <button
                      type="button"
                      onClick={closeVoting}
                      disabled={busy}
                      className={viewingOther ? btnSecondary : btnPrimary}
                    >
                      <Lock size={16} strokeWidth={1.5} /> {t('closeVoting')}
                    </button>
                  )}
                  {next && !selfPaced && !viewingOther && (
                    <button
                      type="button"
                      onClick={() => openQuestion(next.id)}
                      disabled={busy}
                      className={btnSecondary}
                    >
                      <SkipForward size={16} strokeWidth={1.5} /> {t('next')}
                    </button>
                  )}
                </div>
              </section>

              <section className={`${card} p-4 sm:p-6`}>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {t('responses', { n: totalVotes })}
                  </h2>
                  {isQuiz && (
                    <button type="button" onClick={openLeaderboard} className={btnSecondarySmall}>
                      <Trophy size={16} strokeWidth={1.5} /> {t('leaderboard')}
                    </button>
                  )}
                </div>
                <HostResults question={question} data={resultsQuery.data} totalVotes={totalVotes} />
                {totalVotes > 0 && (
                  <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setModal('reset')}
                      disabled={busy}
                      className={btnSecondarySmall}
                    >
                      <RotateCcw size={16} strokeWidth={1.5} /> {t('reset')}
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
        </div>

        {/* Questions, join details, and session settings */}
        <aside className="lg:col-span-4 lg:order-1 min-w-0 space-y-6">
          <section className={`${card} p-3`}>
            <h2 className="px-2 pt-2 pb-3 text-sm font-medium text-slate-900 dark:text-white">{t('questionsList')}</h2>
            <ol className="space-y-1">
              {questions.map((q, index) => (
                <li key={q.id}>
                  <button
                    type="button"
                    onClick={() => selectQuestion(q.id)}
                    aria-current={selectedId === q.id}
                    className={`w-full flex items-start gap-3 p-2 rounded-lg text-left transition-colors ${focusRing} ${
                      selectedId === q.id
                        ? 'bg-slate-100 dark:bg-slate-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <KeyTile>{index + 1}</KeyTile>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm leading-6 text-slate-900 dark:text-white">{q.title}</span>
                      {activeId === q.id && !selfPaced && (
                        <span className={`flex items-center gap-2 mt-1 text-xs ${secondaryText}`}>
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-slate-400 dark:bg-slate-500'}`}
                          />
                          {isOpen ? t('onScreenOpen') : t('onScreen')}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>

          <section className={`${card} p-4 sm:p-5`}>
            <h2 className="text-sm font-medium text-slate-900 dark:text-white">{t('joinTitle')}</h2>
            <div className="mt-4 flex items-center gap-4">
              <div className="shrink-0 bg-white p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                <QRCodeSVG value={joinUrl} size={104} title={t('joinTitle')} />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-semibold tracking-wider text-slate-900 dark:text-white">{code}</p>
                <p className={`mt-1 text-sm leading-snug ${secondaryText}`}>
                  {t('joinHint', { site: window.location.host })}
                </p>
              </div>
            </div>
            <CopyButton
              text={joinUrl}
              label={t('copyJoinLink')}
              copiedLabel={t('copied')}
              icon={<Link2 size={16} strokeWidth={1.5} />}
              className={`${btnSecondarySmall} w-full mt-4`}
            />
          </section>

          <section className={`${card} p-4 sm:p-5`}>
            <PaceModeField value={session.pace_mode || 'presenter'} onChange={changePaceMode} disabled={busy} />
          </section>

          <section className={`${card} p-3`}>
            <h2 className="px-2 pt-2 pb-2 text-sm font-medium text-slate-900 dark:text-white">{t('manageTitle')}</h2>
            <button type="button" onClick={() => download(`export-results?code=${code}`)} className={toolButton}>
              <Download size={16} strokeWidth={1.5} className="shrink-0" /> {t('exportResults')}
            </button>
            <button type="button" onClick={cloneSession} disabled={busy} className={toolButton}>
              <Copy size={16} strokeWidth={1.5} className="shrink-0" /> {t('cloneSession')}
            </button>
            {hostTokenSafe && (
              <button type="button" onClick={() => setModal('access')} className={toolButton}>
                <MonitorSmartphone size={16} strokeWidth={1.5} className="shrink-0" /> {t('otherDevice')}
              </button>
            )}
          </section>
        </aside>
      </main>

      {/* Messages */}
      <div
        aria-live="polite"
        className="fixed inset-x-4 bottom-6 z-30 flex flex-col items-center gap-2 pointer-events-none"
      >
        {autoNext && (
          <div className="pointer-events-auto max-w-full flex items-center gap-4 pl-4 pr-2 py-2 rounded-xl shadow-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 animate-fade-in">
            <span className="min-w-0 text-sm">
              <span className="block font-medium tabular-nums">{t('autoNext', { n: autoNext.count })}</span>
              <span className="block truncate text-slate-300 dark:text-slate-600">{autoNext.title}</span>
            </span>
            <button
              type="button"
              onClick={cancelAutoNext}
              className="shrink-0 h-9 px-3 rounded-lg text-sm font-semibold hover:bg-white/10 dark:hover:bg-slate-900/10 transition-colors focus-visible:outline-2 focus-visible:outline-current"
            >
              {t('cancel')}
            </button>
          </div>
        )}
        {toast && (
          <div
            className={`pointer-events-auto max-w-full flex items-center gap-3 px-4 min-h-11 py-2 rounded-xl shadow-lg text-sm font-medium animate-fade-in ${
              toast.type === 'error'
                ? 'bg-red-700 text-white'
                : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle size={16} strokeWidth={1.5} className="shrink-0" />
            ) : (
              <Check size={16} strokeWidth={1.5} className="shrink-0" />
            )}
            <span className="min-w-0">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={toast.action.onClick}
                className="shrink-0 underline underline-offset-4 rounded focus-visible:outline-2 focus-visible:outline-current"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>

      {modal === 'exit' && (
        <Modal title={t('exitTitle')} onClose={() => setModal(null)}>
          <p className={`text-sm leading-relaxed ${secondaryText}`}>{t('exitDesc')}</p>
          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={() => setModal(null)} className={btnSecondary}>
              {t('cancel')}
            </button>
            <button type="button" onClick={() => navigate('/')} className={btnPrimary}>
              {t('exit')}
            </button>
          </div>
        </Modal>
      )}

      {modal === 'reset' && (
        <Modal title={t('resetTitle')} onClose={() => setModal(null)}>
          <p className={`text-sm leading-relaxed ${secondaryText}`}>
            {t('resetDesc', { responses: totalVotes, n: numberOf(selectedId) })}
          </p>
          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={() => setModal(null)} className={btnSecondary}>
              {t('cancel')}
            </button>
            <button type="button" onClick={resetVotes} className={dangerButton}>
              {t('reset')}
            </button>
          </div>
        </Modal>
      )}

      {modal === 'access' && (
        <Modal title={t('otherDevice')} onClose={() => setModal(null)}>
          <p className={`text-sm leading-relaxed ${secondaryText}`}>{t('otherDeviceDesc')}</p>
          <CopyButton
            text={hostLink}
            label={t('copyHostLink')}
            copiedLabel={t('copied')}
            icon={<Link2 size={16} strokeWidth={1.5} />}
            className={`${btnPrimary} w-full mt-5`}
          />
          <p className={`mt-5 mb-2 text-sm ${secondaryText}`}>{t('tokenHint')}</p>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={hostTokenSafe}
              aria-label={t('tokenLabel')}
              onFocus={(e) => e.target.select()}
              className={`${field} min-w-0 truncate`}
            />
            <CopyButton
              text={hostTokenSafe}
              label={t('copyToken')}
              copiedLabel={t('copied')}
              iconOnly
              className={`${secondaryButton} w-11 h-11 shrink-0`}
            />
          </div>
        </Modal>
      )}

      {modal === 'leaderboard' && (
        <HostLeaderboard
          code={code}
          entries={leaderboard}
          onDownload={() => download(`quiz-scores?code=${code}&format=xls`, '-leaderboard')}
          onClose={() => setModal(null)}
        />
      )}

      {modal === 'testimonial' && (
        <HostTestimonial askName={!session.host_name} onSubmit={submitTestimonial} onSkip={finishTestimonial} />
      )}
    </div>
  );
};
