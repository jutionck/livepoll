'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle, CircleX, Clock, Hourglass, Loader2, Lock, Share2, WifiOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { apiJson } from '../config';
import { isAccessError, secondsLeft } from '../lib/host-panel';
import { getParticipantId, isEmptyVote, loadName, participantView, saveName } from '../lib/participant';
import type { ParticipantAnswer, Session, VoteValue } from '../types';
import { LanguageToggle } from './LanguageToggle';
import { Modal } from './Modal';
import { ParticipantAnswerSummary } from './ParticipantAnswerSummary';
import { ParticipantEnded } from './ParticipantEnded';
import { ParticipantName } from './ParticipantName';
import { ParticipantQuestion } from './ParticipantQuestion';
import { ParticipantSelfPaced } from './ParticipantSelfPaced';
import { ParticipantStatus } from './ParticipantStatus';
import { ShareDialog } from './ShareDialog';
import { ThemeToggle } from './ThemeToggle';
import { btnPrimary, btnSecondary, iconButton, secondaryText } from './ui';

interface JoinSessionProps {
  code: string;
  navigate: (path: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

type Answers = Record<string, ParticipantAnswer>;

export const JoinSession: React.FC<JoinSessionProps> = ({ code, navigate, theme, toggleTheme }) => {
  const t = useTranslations('participant');
  const queryClient = useQueryClient();
  // Read after mounting, because the server has no localStorage. The name is null until it was asked.
  const [me, setMe] = useState<{ id: string; name: string | null } | null>(null);
  // Answers that have not been sent yet, by question id
  const [drafts, setDrafts] = useState<Record<string, VoteValue>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  // Difference with the server clock, taken from the fastest response so far. Phones can
  // be off by more than a whole time limit, and the server decides when time is up.
  const [clock, setClock] = useState({ offset: 0, delay: Infinity });
  const [now, setNow] = useState(() => Date.now());
  const [dialog, setDialog] = useState<'share' | 'exit' | null>(null);
  const joined = useRef(false);
  const lastVersion = useRef<number | undefined>(undefined);

  const join = (id: string, name: string | null) => {
    apiJson('/join-session', { code, participant_id: id, participant_name: name || undefined }).catch(() => {});
  };

  useEffect(() => {
    if (joined.current) return;
    joined.current = true;
    const id = getParticipantId();
    const name = loadName(code);
    setMe({ id, name });
    join(id, name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // Session query with 2s polling
  const sessionQuery = useQuery<Session>({
    queryKey: ['session', code],
    queryFn: async () => {
      const sentAt = Date.now();
      const { server_time, ...data } = await apiJson<Session & { server_time: number }>(`/get-session?code=${code}`);
      const delay = Date.now() - sentAt;
      setClock((best) => (delay < best.delay ? { offset: server_time - sentAt - delay / 2, delay } : best));
      return data;
    },
    refetchInterval: (query) => (isAccessError(query.state.error) ? false : 2000),
    retry: (failures, error) => failures < 3 && !isAccessError(error),
  });
  const session = sessionQuery.data ?? null;

  // The server knows what was answered, so it survives a reload and disappears when the host deletes answers
  const answersKey = ['my-answers', code];
  const answersQuery = useQuery<{ answers: Answers }>({
    queryKey: answersKey,
    queryFn: () => apiJson('/my-answers', { code, participant_id: me?.id }),
    enabled: !!me && !!session,
    staleTime: Infinity,
    refetchInterval: (query) => (query.state.status === 'error' ? 5000 : false),
  });
  const answers = answersQuery.data?.answers ?? {};

  // The version changes whenever the host opens or closes a question or deletes answers
  const version = session?.version;
  useEffect(() => {
    if (lastVersion.current !== undefined && lastVersion.current !== version) {
      queryClient.invalidateQueries({ queryKey: ['my-answers', code] });
    }
    lastVersion.current = version;
  }, [version, code, queryClient]);

  const title = session?.title;
  useEffect(() => {
    if (title) document.title = `${title} (${code}) | LivePoll`;
  }, [title, code]);

  const questionId = session?.active_question_id ?? '';
  const question = session?.questions[questionId];
  const isTimed = !!session && session.status === 'active' && secondsLeft(session) !== null;
  useEffect(() => {
    if (!isTimed) return;
    const tick = () => setNow(Date.now());
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [isTimed, questionId, session?.active_question_activated_at]);

  // Between ticks the time can lag behind a question that has just been opened
  const timer = question?.timer ?? 0;
  const timeLeft = isTimed ? Math.min(timer, secondsLeft(session, now + clock.offset) ?? timer) : null;
  const answer = answers[questionId];
  const view = session ? participantView(session, { timeLeft, answered: !!answer && editingId !== questionId }) : null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, questionId]);

  const setDraft = (id: string, value: VoteValue | null) => {
    setSendError('');
    setDrafts((old) => {
      const next = { ...old };
      if (value === null) delete next[id];
      else next[id] = value;
      return next;
    });
  };

  const sendAnswer = async (id: string, vote: VoteValue): Promise<boolean> => {
    if (!me || sending) return false;
    setSending(true);
    setSendError('');
    try {
      await apiJson('/submit-vote', {
        code,
        question_id: id,
        participant_id: me.id,
        participant_name: me.name || undefined,
        vote,
      });
    } catch (error) {
      const { status, message } = error as Error & { status?: number };
      setSendError(status && message ? message : t('sendOffline'));
      return false;
    } finally {
      setSending(false);
    }
    // An older response must not overwrite the answer that was just saved
    await queryClient.cancelQueries({ queryKey: answersKey });
    queryClient.setQueryData<{ answers: Answers }>(answersKey, (old) => ({
      answers: { ...old?.answers, [id]: { vote, correct_answer: null, is_correct: null, points: null } },
    }));
    setDraft(id, null);
    setEditingId(null);
    return true;
  };

  const chooseName = (name: string) => {
    if (!me) return;
    saveName(code, name);
    setMe({ ...me, name });
    join(me.id, name);
  };

  if (isAccessError(sessionQuery.error)) {
    return (
      <div className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex items-center p-6">
        <div className="w-full max-w-lg mx-auto">
          <h1 className="text-2xl font-semibold tracking-tight">{t('notFoundTitle')}</h1>
          <p className={`mt-2 mb-6 text-base leading-relaxed ${secondaryText}`}>{t('notFoundDesc', { code })}</p>
          <button type="button" onClick={() => navigate('/join')} className={btnPrimary}>
            {t('otherCode')}
          </button>
        </div>
      </div>
    );
  }

  // Phones lose their connection often, so the page stays and the answer being written is kept
  const offlineNotice = sessionQuery.isError && (
    <p role="status" className="flex items-center gap-2 text-sm text-red-700 dark:text-red-400">
      <WifiOff size={16} strokeWidth={1.5} className="shrink-0" />
      {t('offline')}
    </p>
  );

  if (!session || !view || !me || answersQuery.isPending) {
    return (
      <div className="min-h-dvh bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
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
  const needsName = me.name === null && view !== 'ended' && Object.keys(answers).length === 0;
  const isOpen = view === 'question' || view === 'sent' || view === 'selfPaced';
  const statusText = isOpen
    ? t('statusOpen')
    : t(view === 'waiting' ? 'statusWaiting' : view === 'ended' ? 'statusEnded' : 'statusClosed');

  const shareButton = (
    <button type="button" onClick={() => setDialog('share')} className={btnSecondary}>
      <Share2 size={16} strokeWidth={1.5} />
      {t('share')}
    </button>
  );

  const content = () => {
    if (needsName) return <ParticipantName isQuiz={!!session.is_quiz} onDone={chooseName} />;
    if (view === 'ended') return <ParticipantEnded session={session} answers={answers} shareButton={shareButton} />;
    if (view === 'selfPaced') {
      return (
        <ParticipantSelfPaced
          session={session}
          name={me.name ?? ''}
          answers={answers}
          drafts={drafts}
          onDraft={setDraft}
          onSend={sendAnswer}
          sending={sending}
          error={sendError}
          shareButton={shareButton}
        />
      );
    }
    if (view === 'waiting' || !question) {
      return (
        <ParticipantStatus
          icon={Hourglass}
          title={t('waitingTitle')}
          description={
            <>
              {t('waitingDesc')}
              {me.name && ` ${t('joinedAs', { name: me.name })}`}
            </>
          }
        />
      );
    }

    if (view === 'question') {
      const value = drafts[questionId] ?? answer?.vote ?? null;
      return (
        <ParticipantQuestion
          key={questionId}
          question={question}
          number={questions.indexOf(question) + 1}
          total={questions.length}
          progress={timeLeft === null ? undefined : timeLeft / timer}
          timeLeft={timeLeft}
          value={value}
          onChange={(vote) => setDraft(questionId, vote)}
          onSubmit={() => !isEmptyVote(value) && sendAnswer(questionId, value!)}
          error={sendError}
          actions={
            <>
              {answer && (
                <button
                  type="button"
                  onClick={() => {
                    setDraft(questionId, null);
                    setEditingId(null);
                  }}
                  className={btnSecondary}
                >
                  {t('cancel')}
                </button>
              )}
              <button type="submit" disabled={sending || isEmptyVote(value)} className={`${btnPrimary} flex-1`}>
                {sending ? t('sending') : t('submit')}
              </button>
            </>
          }
        />
      );
    }

    const summary = answer && (
      <div className="mt-6">
        <ParticipantAnswerSummary question={question} answer={answer} />
      </div>
    );

    if (view === 'sent') {
      return (
        <ParticipantStatus
          icon={CheckCircle}
          tone="good"
          title={t('sentTitle')}
          description={question.has_answer ? t('sentDescQuiz') : t('sentDesc')}
        >
          {summary}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={() => setEditingId(questionId)} className={btnSecondary}>
              {t('editAnswer')}
            </button>
            {shareButton}
          </div>
        </ParticipantStatus>
      );
    }

    if (view === 'timeUp') {
      return (
        <ParticipantStatus
          icon={Clock}
          title={t('timeUpTitle')}
          description={answer ? t('timeUpDesc') : t('missedDesc')}
        >
          {summary}
        </ParticipantStatus>
      );
    }

    if (answer && answer.is_correct !== null) {
      return (
        <ParticipantStatus
          icon={answer.is_correct ? CheckCircle : CircleX}
          tone={answer.is_correct ? 'good' : 'bad'}
          title={answer.is_correct ? t('correctTitle') : t('wrongTitle')}
          description={
            <>
              {answer.is_correct && `${t('pointsEarned', { n: answer.points ?? 0 })} `}
              {t('closedDesc')}
            </>
          }
        >
          {summary}
        </ParticipantStatus>
      );
    }
    return (
      <ParticipantStatus icon={Lock} title={t('closedTitle')} description={answer ? t('closedDesc') : t('missedDesc')}>
        {summary}
      </ParticipantStatus>
    );
  };

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col font-sans">
      <header className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-lg mx-auto h-16 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDialog('exit')}
              aria-label={t('exit')}
              title={t('exit')}
              className={`${iconButton} -ml-2`}
            >
              <ArrowLeft size={18} strokeWidth={1.5} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{session.title}</p>
              <p className={`flex items-center gap-2 text-xs ${secondaryText}`}>
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${isOpen ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'}`}
                />
                <span className="truncate">{statusText}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
        </div>
        {offlineNotice && (
          <div className="border-t border-slate-200 dark:border-slate-800">
            <div className="max-w-lg mx-auto px-4 py-2">{offlineNotice}</div>
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-4 pt-6 flex flex-col">{content()}</main>

      {dialog === 'share' && <ShareDialog onClose={() => setDialog(null)} />}
      {dialog === 'exit' && (
        <Modal title={t('exitTitle')} onClose={() => setDialog(null)}>
          <p className={`text-sm leading-relaxed ${secondaryText}`}>{t('exitDesc')}</p>
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" onClick={() => setDialog(null)} className={btnSecondary}>
              {t('cancel')}
            </button>
            <button type="button" onClick={() => navigate('/')} className={btnPrimary}>
              {t('exit')}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};
