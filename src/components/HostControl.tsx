'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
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
  SlidersHorizontal,
  Trash2,
  Trophy,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { API_BASE_URL, apiFetch, getJoinUrl, getHostId, getAuthToken } from '../config';
import {
  hostActions,
  type HostAction,
  isAccessError,
  isFinished,
  isSelfPaced,
  nextQuestion,
  secondsLeft,
} from '@/lib/host-panel';
import type { QuestionType, Session } from '../types';

import { CopyButton } from './CopyButton';
import { HostAccess } from './HostAccess';
import { HostActionBar, type BarAction } from './HostActionBar';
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
const container = 'max-w-[90rem] mx-auto w-full px-4 sm:px-6';
const toolButton = `w-full flex items-center gap-3 min-h-11 px-3 rounded-lg text-sm font-medium text-left text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 ${focusRing}`;
const dangerButton = `inline-flex items-center justify-center h-11 px-5 rounded-lg text-sm font-semibold bg-red-700 hover:bg-red-800 text-white transition-colors ${focusRing}`;

export const HostControl: React.FC<HostControlProps> = ({ code, navigate, theme, toggleTheme }) => {
  const locale = useLocale();
  const t = useTranslations('host');
  const tp = useTranslations('presentation');
  const th = useTranslations('hostNew');
  const queryClient = useQueryClient();

  const [hostToken, setHostToken] = useState<string | null>(null);
  // Whether the server refused access. Kept while it retries, otherwise the token input would reset.
  const [denied, setDenied] = useState(false);
  const [accountToken, setAccountToken] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [autoNext, setAutoNext] = useState<{ id: string; title: string; count: number } | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [modal, setModal] = useState<'exit' | 'reset' | 'access' | 'pace' | 'leaderboard' | 'testimonial' | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [testimonialDone, setTestimonialDone] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem(`testimonial_done_${code}`) === '1' : false,
  );
  const autoNextRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const toastRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closingRef = useRef(false);
  const questionRef = useRef<HTMLElement>(null);
  const questionListRef = useRef<HTMLOListElement>(null);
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

  const joinedQuery = useQuery<{ count: number; participants: { participant_id: string; name: string }[] }>({
    queryKey: ['joined', code],
    queryFn: async () => {
      const res = await apiFetch(`${API_BASE_URL}/joined-participants?code=${code}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    refetchInterval: 4000,
    enabled: !!session,
  });

  // Answer counts for the question list. The selected question has its own query, so these only
  // need polling while another question can receive answers.
  const othersTakeAnswers =
    session?.status === 'active' && (isSelfPaced(session) || selectedId !== session.active_question_id);
  const statsQuery = useQuery<{ question_stats: { question_id: string; total_answers: number }[] }>({
    queryKey: ['question-stats', code, session?.version],
    queryFn: async () => {
      const res = await apiFetch(`${API_BASE_URL}/quiz-scores-public?code=${code}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    placeholderData: (previous) => previous,
    refetchInterval: othersTakeAnswers ? 5000 : false,
    enabled: !!session,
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
    });
  };

  const closeVoting = () => {
    cancelAutoNext();
    return run(async () => {
      await apiPost('close-session', { code, status: 'closed' });
    });
  };

  // Short countdown before the next question opens. It follows the clock because
  // browsers slow down timers while the panel is in the background.
  const scheduleAutoNext = (next: { id: string; title: string }, seconds: number) => {
    if (autoNextRef.current) return;
    const opensAt = Date.now() + seconds * 1000;
    setAutoNext({ ...next, count: seconds });
    autoNextRef.current = setInterval(() => {
      const count = Math.round((opensAt - Date.now()) / 1000);
      if (count > 0) setAutoNext({ ...next, count });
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
      if (closed && next)
        scheduleAutoNext(
          { id: next.id, title: next.title },
          isQuizQuestion ? AUTO_NEXT_QUIZ_SECONDS : AUTO_NEXT_SECONDS,
        );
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

  // Keep the selected question visible when the list scrolls on its own. Moves only the list,
  // because scrollIntoView would also move the page on phones.
  useEffect(() => {
    const list = questionListRef.current;
    const item = list?.querySelector('[aria-current="true"]');
    if (!list || !item) return;
    const listBox = list.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();
    if (itemBox.top < listBox.top) list.scrollTop -= listBox.top - itemBox.top;
    else if (itemBox.bottom > listBox.bottom) list.scrollTop += itemBox.bottom - listBox.bottom;
  }, [selectedId]);

  // On small screens the question sits above the list, out of view
  const selectQuestion = (questionId: string) => {
    setSelectedId(questionId);
    const top = questionRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) questionRef.current?.scrollIntoView();
  };

  const changePaceMode = (mode: PaceMode) => {
    setModal(null);
    if (!session || mode === (session.pace_mode || 'presenter')) return;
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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['results', code, selectedId] }),
        queryClient.invalidateQueries({ queryKey: ['question-stats', code] }),
      ]);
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
  const refused = isAccessError(sessionQuery.error);
  useEffect(() => {
    if (refused) setDenied(true);
    else if (session) setDenied(false);
  }, [refused, session]);
  // A dropped connection keeps the panel open, or keeps it loading, see the notices below
  const needsAccess = !hasCredentials || refused || (denied && !session);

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
          {sessionQuery.errorUpdateCount > 0 ? t('connectionLost') : t('loading')}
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
  const totalVotes: number = resultsQuery.data?.total_votes || 0;
  const answersTo = (id: string) =>
    id === selectedId && resultsQuery.data
      ? totalVotes
      : (statsQuery.data?.question_stats.find((q) => q.question_id === id)?.total_answers ?? 0);
  const joinedCount = joinedQuery.data?.count ?? 0;
  const hostLink = `${window.location.origin}/${locale}/host/${code}?token=${hostTokenSafe}`;

  const barActions: Record<HostAction, BarAction> = {
    open: {
      label: t('openVoting'),
      icon: <Play size={16} strokeWidth={1.5} />,
      onClick: () => openQuestion(selectedId),
    },
    openThis: {
      label: t('openThisQuestion'),
      icon: <Play size={16} strokeWidth={1.5} />,
      onClick: () => openQuestion(selectedId),
    },
    reopen: {
      label: t('reopenVoting'),
      icon: <RotateCcw size={16} strokeWidth={1.5} />,
      onClick: () => openQuestion(selectedId),
    },
    close: { label: t('closeVoting'), icon: <Lock size={16} strokeWidth={1.5} />, onClick: closeVoting },
    next: {
      label: t('next'),
      icon: <SkipForward size={16} strokeWidth={1.5} />,
      onClick: () => next && openQuestion(next.id),
    },
    finish: isQuiz
      ? { label: t('leaderboard'), icon: <Trophy size={16} strokeWidth={1.5} />, onClick: openLeaderboard }
      : {
          label: t('exportResults'),
          icon: <Download size={16} strokeWidth={1.5} />,
          onClick: () => download(`export-results?code=${code}`),
        },
  };

  const started = !!session.active_question_activated_at;
  const barStatus = autoNext
    ? t('autoNext', { n: autoNext.count })
    : isOpen
      ? t('votingOpen')
      : finished && started
        ? t('sessionEnded')
        : started
          ? t('votingClosed')
          : t('notStarted');
  const answeredText =
    joinedCount >= totalVotes && joinedCount > 0
      ? t('answeredOf', { n: totalVotes, total: joinedCount })
      : t('responses', { n: totalVotes });
  const barDetail = autoNext
    ? autoNext.title
    : viewingOther
      ? t('viewingOther', { n: numberOf(activeId) })
      : isOpen && !selfPaced
        ? answeredText
        : !isOpen && started && !selfPaced && next && selectedId === activeId
          ? t('upNext', { title: next.title })
          : t('joinedCount', { n: joinedCount });

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col font-sans">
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
            <h1 className="truncate text-base font-semibold">{session.title}</h1>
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

      <main
        className={`${container} flex-1 py-6 grid gap-6 items-start lg:grid-cols-12 lg:grid-rows-[auto_1fr] xl:grid-rows-1`}
      >
        {/* The selected question with its results, in the colors of the presentation screen */}
        <div className="min-w-0 grid gap-6 lg:col-start-5 lg:col-span-8 lg:row-start-1 lg:row-span-2 xl:col-start-4 xl:col-span-6 xl:row-span-1">
          {sessionQuery.isError && (
            <p role="status" className={`${card} flex items-center gap-3 px-4 min-h-14 text-sm`}>
              <WifiOff size={16} strokeWidth={1.5} className="shrink-0 text-red-700 dark:text-red-400" />
              {t('connectionLost')}
            </p>
          )}

          {question && (
            <section ref={questionRef} className={`${card} scroll-mt-20 p-4 sm:p-6`}>
              <div className={`flex items-center justify-between gap-4 min-h-9 text-sm ${secondaryText}`}>
                <p>
                  {t('questionNumber', { current: numberOf(question.id), total: questions.length })},{' '}
                  {t(TYPE_LABELS[question.type])}
                  {question.timer && !selfPaced ? `, ${t('timeLimit', { n: question.timer })}` : ''},{' '}
                  {t('responses', { n: totalVotes })}
                </p>
                {totalVotes > 0 && (
                  <button
                    type="button"
                    onClick={() => setModal('reset')}
                    disabled={busy}
                    aria-label={t('reset')}
                    title={t('reset')}
                    className={`${iconButton} -mr-2`}
                  >
                    <Trash2 size={16} strokeWidth={1.5} />
                  </button>
                )}
              </div>
              <h2 className="mt-1 mb-6 text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-pretty break-words">
                {question.title}
              </h2>
              <HostResults
                question={question}
                data={resultsQuery.data}
                totalVotes={totalVotes}
                showCorrect={totalVotes > 0 && (!isOpen || viewingOther)}
              />
            </section>
          )}
        </div>

        <section
          className={`${card} min-w-0 p-3 lg:flex lg:flex-col lg:max-h-[50dvh] lg:col-start-1 lg:col-span-4 lg:row-start-1 xl:col-span-3 xl:sticky xl:top-22 xl:max-h-[calc(100dvh-12.25rem)]`}
          aria-label={t('questionsList')}
        >
          <h2 className="px-2 py-2 text-sm font-semibold">{t('questionsList')}</h2>
          {/* A long list scrolls on its own on wide screens, so the results and the join code stay in view */}
          <ol
            ref={questionListRef}
            className="grid gap-1 -mx-1 -mb-1 p-1 lg:min-h-0 lg:overflow-y-auto [scrollbar-width:thin]"
          >
            {questions.map((q, index) => {
              const onScreen = activeId === q.id && !selfPaced && started;
              return (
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
                    <KeyTile tone={onScreen ? 'selected' : 'default'}>{index + 1}</KeyTile>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm leading-6">{q.title}</span>
                      <span className={`flex items-center gap-2 text-xs leading-5 tabular-nums ${secondaryText}`}>
                        {onScreen && isOpen && (
                          <span className="w-2 h-2 rounded-full shrink-0 bg-emerald-600 dark:bg-emerald-400" />
                        )}
                        {t('responses', { n: answersTo(q.id) })}
                        {onScreen && `, ${t('onScreen')}`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <aside className="min-w-0 grid gap-6 lg:col-start-1 lg:col-span-4 lg:row-start-2 xl:col-start-10 xl:col-span-3 xl:row-start-1">
          <section className={`${card} p-4 sm:p-5`}>
            <h2 className="text-sm font-semibold">{t('joinTitle')}</h2>
            <div className="mt-4 flex items-center gap-4">
              <div className="shrink-0 bg-white p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                <QRCodeSVG value={joinUrl} size={96} title={t('joinTitle')} />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-semibold tracking-wider">{code}</p>
                <p className={`mt-1 text-sm leading-snug break-words ${secondaryText}`}>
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
            <details className="group mt-4 pt-2 -mb-2 border-t border-slate-200 dark:border-slate-800">
              <summary
                className={`flex items-center gap-3 min-h-11 cursor-pointer list-none [&::-webkit-details-marker]:hidden rounded-lg text-sm font-medium tabular-nums ${focusRing}`}
              >
                <Users size={16} strokeWidth={1.5} className="shrink-0" />
                <span className="flex-1">{t('joinedCount', { n: joinedCount })}</span>
                <ChevronDown
                  size={16}
                  strokeWidth={1.5}
                  className="shrink-0 text-slate-500 transition-transform group-open:rotate-180"
                />
              </summary>
              <ul className={`max-h-48 overflow-y-auto pl-7 pb-2 text-sm leading-7 ${secondaryText}`}>
                {joinedQuery.data?.participants.map((p) => (
                  <li key={p.participant_id} className="truncate">
                    {p.name}
                  </li>
                ))}
              </ul>
            </details>
          </section>

          <section className={`${card} p-3`}>
            <h2 className="px-2 pt-2 pb-2 text-sm font-semibold">{t('manageTitle')}</h2>
            {isQuiz && (
              <button type="button" onClick={openLeaderboard} className={toolButton}>
                <Trophy size={16} strokeWidth={1.5} className="shrink-0" /> {t('leaderboard')}
              </button>
            )}
            <button type="button" onClick={() => setModal('pace')} disabled={busy} className={toolButton}>
              <SlidersHorizontal size={16} strokeWidth={1.5} className="shrink-0" />
              <span className="flex-1">{t('paceMode')}</span>
              <span className={`font-normal ${secondaryText}`}>
                {selfPaced ? th('paceModeSelfPaced') : th('paceModePresenter')}
              </span>
            </button>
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

      {question && (
        <HostActionBar
          isOpen={isOpen}
          status={barStatus}
          detail={barDetail}
          timeLeft={isOpen ? timeLeft : null}
          actions={
            autoNext
              ? [
                  {
                    label: t('openNow'),
                    icon: <SkipForward size={16} strokeWidth={1.5} />,
                    onClick: () => openQuestion(autoNext.id),
                  },
                  { label: t('cancel'), icon: <X size={16} strokeWidth={1.5} />, onClick: cancelAutoNext },
                ]
              : hostActions(session, selectedId).map((action) => barActions[action])
          }
          busy={busy}
        />
      )}

      {/* Messages, above the action bar */}
      <div
        aria-live="polite"
        className="fixed inset-x-4 bottom-36 sm:bottom-24 z-30 flex justify-center pointer-events-none"
      >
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

      {modal === 'pace' && (
        <Modal title={t('paceMode')} onClose={() => setModal(null)}>
          <PaceModeField value={session.pace_mode || 'presenter'} onChange={changePaceMode} disabled={busy} />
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
