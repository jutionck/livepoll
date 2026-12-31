'use client';

import React, { useState, useEffect } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { API_BASE_URL, apiFetch, getHostId, getAuthToken } from '../config';
import {
  changeType,
  createQuestion,
  hasOptions,
  MAX_OPTIONS,
  optionKey,
  removeOption,
  restoreQuestion,
  toggleCorrect,
  toQuestionPayload,
  validateDraft,
  type DraftError,
  type QuestionDraft,
  type QuestionType,
} from '@/lib/question-draft';

import { ThemeToggle } from './ThemeToggle';
import { HostAuth } from './HostAuth';
import { KeyTile } from './KeyTile';
import { LanguageToggle } from './LanguageToggle';
import {
  btnPrimary,
  btnSecondary,
  card,
  container,
  field,
  fieldLabel,
  focusRing,
  iconButton,
  secondaryButton,
  secondaryText,
} from './ui';

interface HostNewProps {
  navigate: (path: string) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

interface SessionSummary {
  code: string;
  title: string;
  status: string;
  question_count: number;
}

const DRAFT_KEY = 'host_session_draft';
const SESSIONS_SHOWN = 3;
const QUESTION_TYPES: { type: QuestionType; labelKey: string; longLabelKey: string }[] = [
  { type: 'multiple_choice', labelKey: 'typeSingle', longLabelKey: 'typeSingleLong' },
  { type: 'multiple_selection', labelKey: 'typeMultiple', longLabelKey: 'typeMultipleLong' },
  { type: 'rating', labelKey: 'typeRating', longLabelKey: 'typeRating' },
  { type: 'open_text', labelKey: 'typeOpenText', longLabelKey: 'typeOpenText' },
];
const TIMERS = ['10', '20', '30', '45', '60', '120'];

const letter = (index: number) => optionKey(index).toUpperCase();
const titleFieldId = (q: QuestionDraft) => `question-${q.id}`;
const optionFieldId = (q: QuestionDraft, index: number) => `question-${q.id}-option-${index}`;

const Select: React.FC<{
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}> = ({ id, label, value, onChange, options }) => (
  <div className="min-w-0">
    <label htmlFor={id} className={fieldLabel}>
      {label}
    </label>
    <div className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${field} appearance-none pr-10 truncate cursor-pointer`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={16}
        strokeWidth={1.5}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 pointer-events-none"
      />
    </div>
  </div>
);

const FieldError: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="mt-2 flex items-start gap-2 text-sm text-red-700 dark:text-red-400">
    <AlertCircle size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" />
    {children}
  </p>
);

export const HostNew: React.FC<HostNewProps> = ({ navigate, theme, toggleTheme }) => {
  const t = useTranslations('hostNew');
  const tn = useTranslations('nav');
  const defaultTitle = t('defaultTitle');
  const [title, setTitle] = useState(defaultTitle);
  const [hostName, setHostName] = useState('');
  const [hostOrg, setHostOrg] = useState('');
  const [paceMode, setPaceMode] = useState<'presenter' | 'self_paced'>('presenter');
  const [questions, setQuestions] = useState<QuestionDraft[]>([]);
  const [draftError, setDraftError] = useState<DraftError | null>(null);
  const [serverError, setServerError] = useState('');
  const [launching, setLaunching] = useState<'now' | 'later' | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [mySessions, setMySessions] = useState<SessionSummary[]>([]);
  const [showAllSessions, setShowAllSessions] = useState(false);

  const loadMySessions = () => {
    const hostId = getHostId();
    if (!hostId) return;
    const headers: Record<string, string> = { 'X-Host-Id': hostId };
    const token = getAuthToken();
    if (token) headers['X-Host-Account-Token'] = token;
    apiFetch(`${API_BASE_URL}/my-sessions`, { headers })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.sessions)) setMySessions(d.sessions);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadMySessions();
  }, []);

  useEffect(() => {
    const savedDraft = localStorage.getItem(DRAFT_KEY);
    let savedQuestions: QuestionDraft[] = [];
    if (savedDraft) {
      try {
        const parsed = JSON.parse(savedDraft);
        if (parsed.title) setTitle(parsed.title);
        if (parsed.hostName) setHostName(parsed.hostName);
        if (parsed.hostOrg) setHostOrg(parsed.hostOrg);
        if (parsed.paceMode) setPaceMode(parsed.paceMode);
        if (Array.isArray(parsed.questions)) savedQuestions = parsed.questions.map(restoreQuestion);
      } catch {}
    }
    setQuestions(savedQuestions.length > 0 ? savedQuestions : [createQuestion('multiple_choice', 'temp-1')]);
  }, []);

  useEffect(() => {
    if (questions.length > 0) {
      // An untouched default title is not saved, so it follows the page language
      const savedTitle = title === defaultTitle ? '' : title;
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ title: savedTitle, questions, hostName, hostOrg, paceMode }));
    }
  }, [title, defaultTitle, questions, hostName, hostOrg, paceMode]);

  // Move to a field once it is on the page, such as a question that was just added
  useEffect(() => {
    if (!focusId) return;
    const el = document.getElementById(focusId);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'center' });
    setFocusId(null);
  }, [focusId]);

  const clearErrors = () => {
    setDraftError(null);
    setServerError('');
  };

  const editQuestion = (index: number, change: (q: QuestionDraft) => QuestionDraft) => {
    clearErrors();
    setQuestions((prev) => prev.map((q, i) => (i === index ? change(q) : q)));
  };

  const addQuestion = (type: QuestionType) => {
    clearErrors();
    const question = createQuestion(type, `temp-${Date.now()}`);
    setQuestions((prev) => [...prev, question]);
    setFocusId(titleFieldId(question));
  };

  const removeQuestion = (index: number) => {
    clearErrors();
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const moveQuestion = (index: number, offset: -1 | 1) => {
    clearErrors();
    setQuestions((prev) => {
      const next = [...prev];
      [next[index], next[index + offset]] = [next[index + offset], next[index]];
      return next;
    });
  };

  const addOption = (index: number) => {
    const q = questions[index];
    editQuestion(index, (current) => ({ ...current, options: [...current.options, ''] }));
    setFocusId(optionFieldId(q, q.options.length));
  };

  const errorText = (e: DraftError): string => {
    switch (e.code) {
      case 'title':
        return t('errorTitle');
      case 'noQuestions':
        return t('errorNoQuestions');
      case 'questionTitle':
        return t('errorNoTitle', { n: e.index + 1 });
      case 'fewOptions':
        return t('errorFewOptions', { n: e.index + 1 });
      case 'emptyCorrect':
        return t('errorEmptyCorrect', { n: e.index + 1 });
    }
  };

  const errorFieldId = (e: DraftError): string | null => {
    if (e.code === 'title') return 'session-title';
    if (e.code === 'noQuestions') return null;
    const q = questions[e.index];
    if (e.code === 'questionTitle') return titleFieldId(q);
    const blank = q.options.findIndex(
      (o, i) => !o.trim() && (e.code === 'fewOptions' || q.correctAnswer?.includes(optionKey(i))),
    );
    return optionFieldId(q, Math.max(0, blank));
  };

  const handleLaunch = async (startNow: boolean) => {
    clearErrors();
    const problem = validateDraft(title, questions);
    if (problem) {
      setDraftError(problem);
      setFocusId(errorFieldId(problem));
      return;
    }
    setLaunching(startNow ? 'now' : 'later');
    try {
      const response = await apiFetch(`${API_BASE_URL}/create-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          questions: questions.map(toQuestionPayload),
          host_name: hostName.trim(),
          host_org: hostOrg.trim(),
          host_id: getHostId(),
          pace_mode: paceMode,
          start_now: startNow,
          auth_token: getAuthToken() || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      localStorage.setItem(`host_token_${data.code}`, data.host_token);
      localStorage.removeItem(DRAFT_KEY);
      navigate(`/host/${data.code}`);
    } catch (err) {
      setServerError((err instanceof Error && err.message) || t('createFail'));
    } finally {
      setLaunching(null);
    }
  };

  const timerOptions = [
    { value: 'none', label: t('timerNone') },
    ...TIMERS.map((value) => ({ value, label: t(`timer${value}`) })),
  ];
  const visibleSessions = showAllSessions ? mySessions : mySessions.slice(0, SESSIONS_SHOWN);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans">
      <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20">
        <div className={`${container} h-16 flex items-center justify-between gap-4`}>
          <button
            type="button"
            onClick={() => navigate('/')}
            className={`inline-flex items-center gap-2 h-9 -ml-2 px-2 rounded-lg text-sm font-medium ${secondaryText} hover:text-slate-900 dark:hover:text-white transition-colors ${focusRing}`}
          >
            <ArrowLeft size={18} strokeWidth={1.5} />
            {tn('back')}
          </button>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageToggle />
            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
        </div>
      </nav>

      <main className={`${container} py-8 lg:py-12`}>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
          {t('title')}
        </h1>

        <div className="mt-6 space-y-6">
          <HostAuth collapsible onAuthChange={loadMySessions} />

          {mySessions.length > 0 && (
            <section aria-labelledby="my-sessions">
              <div className="flex items-center justify-between gap-4 mb-3">
                <h2 id="my-sessions" className="text-sm font-medium text-slate-900 dark:text-white">
                  {t('mySessions')}
                </h2>
                {mySessions.length > SESSIONS_SHOWN && (
                  <button
                    type="button"
                    onClick={() => setShowAllSessions((v) => !v)}
                    aria-expanded={showAllSessions}
                    className={`text-sm font-medium ${secondaryText} hover:text-slate-900 dark:hover:text-white transition-colors rounded ${focusRing}`}
                  >
                    {showAllSessions ? t('mySessionsLess') : t('mySessionsAll', { n: mySessions.length })}
                  </button>
                )}
              </div>
              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleSessions.map((s) => (
                  <li key={s.code} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/host/${s.code}`)}
                      className={`${card} w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${focusRing}`}
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-slate-900 dark:text-white truncate">
                          {s.title}
                        </span>
                        <span className={`flex items-center gap-2 mt-1 text-xs ${secondaryText}`}>
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${s.status === 'active' ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-slate-300 dark:bg-slate-600'}`}
                          />
                          <span className="truncate">
                            {s.status === 'active' ? t('sessionOpen') : t('sessionClosed')}, {s.code},{' '}
                            {t('mySessionsQuestions', { n: s.question_count })}
                          </span>
                        </span>
                      </span>
                      <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-slate-400" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="mt-8 grid lg:grid-cols-12 gap-6 items-start">
          {/* Title and questions */}
          <div className="lg:col-span-8 min-w-0 space-y-6">
            <div className={`${card} p-4 sm:p-6`}>
              <label htmlFor="session-title" className={fieldLabel}>
                {t('sessionTitleLabel')}
              </label>
              <input
                id="session-title"
                type="text"
                value={title}
                onChange={(e) => {
                  clearErrors();
                  setTitle(e.target.value);
                }}
                placeholder={t('sessionTitlePlaceholder')}
                maxLength={255}
                aria-invalid={draftError?.code === 'title'}
                className={`${field} h-12 sm:text-base font-semibold`}
              />
              {draftError?.code === 'title' && <FieldError>{errorText(draftError)}</FieldError>}
            </div>

            <h2 className="text-lg font-semibold text-slate-900 dark:text-white pt-2">
              {t('questionsLabel', { n: questions.length })}
            </h2>

            <ol className="space-y-4">
              {questions.map((q, qIndex) => {
                const problem = draftError && 'index' in draftError && draftError.index === qIndex ? draftError : null;
                const correctLetters = (q.correctAnswer ?? []).map((key) => key.toUpperCase()).join(', ');
                return (
                  <li key={q.id} className={`${card} p-4 sm:p-6`}>
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <span className="flex items-center gap-3">
                        <KeyTile>{qIndex + 1}</KeyTile>
                        <label htmlFor={titleFieldId(q)} className="text-sm font-medium text-slate-900 dark:text-white">
                          {t('questionLabel')}
                        </label>
                      </span>
                      {questions.length > 1 && (
                        <span className="flex items-center -mr-2">
                          <button
                            type="button"
                            onClick={() => moveQuestion(qIndex, -1)}
                            disabled={qIndex === 0}
                            aria-label={t('moveUp', { n: qIndex + 1 })}
                            title={t('moveUp', { n: qIndex + 1 })}
                            className={iconButton}
                          >
                            <ArrowUp size={16} strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveQuestion(qIndex, 1)}
                            disabled={qIndex === questions.length - 1}
                            aria-label={t('moveDown', { n: qIndex + 1 })}
                            title={t('moveDown', { n: qIndex + 1 })}
                            className={iconButton}
                          >
                            <ArrowDown size={16} strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeQuestion(qIndex)}
                            aria-label={t('deleteQuestion', { n: qIndex + 1 })}
                            title={t('deleteQuestion', { n: qIndex + 1 })}
                            className={`${iconButton} hover:text-red-700 dark:hover:text-red-400`}
                          >
                            <Trash2 size={16} strokeWidth={1.5} />
                          </button>
                        </span>
                      )}
                    </div>

                    <textarea
                      id={titleFieldId(q)}
                      rows={1}
                      value={q.title}
                      onChange={(e) =>
                        editQuestion(qIndex, (c) => ({ ...c, title: e.target.value.replace(/\n/g, ' ') }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.preventDefault();
                      }}
                      placeholder={t('questionPlaceholder')}
                      aria-invalid={problem?.code === 'questionTitle'}
                      className={`${field} field-sizing-content resize-none py-2.5 sm:text-base font-medium`}
                    />
                    {problem?.code === 'questionTitle' && <FieldError>{errorText(problem)}</FieldError>}

                    <div className="grid sm:grid-cols-2 gap-4 mt-4">
                      <Select
                        id={`${titleFieldId(q)}-type`}
                        label={t('typeLabel')}
                        value={q.type}
                        onChange={(value) => editQuestion(qIndex, (c) => changeType(c, value as QuestionType))}
                        options={QUESTION_TYPES.map((o) => ({ value: o.type, label: t(o.longLabelKey) }))}
                      />
                      <Select
                        id={`${titleFieldId(q)}-timer`}
                        label={t('timerLabel')}
                        value={q.timer ? String(q.timer) : 'none'}
                        onChange={(value) =>
                          editQuestion(qIndex, (c) => ({ ...c, timer: value === 'none' ? null : Number(value) }))
                        }
                        options={timerOptions}
                      />
                    </div>
                    {paceMode === 'self_paced' && !!q.timer && (
                      <p className={`mt-2 text-sm ${secondaryText}`}>{t('timerSelfPacedHint')}</p>
                    )}

                    {hasOptions(q.type) ? (
                      <fieldset className="mt-6">
                        <legend className="text-sm font-medium text-slate-900 dark:text-white">
                          {t('optionsLabel')}
                        </legend>
                        <p className={`mt-1 mb-3 text-sm ${secondaryText}`}>
                          {correctLetters ? t('correctAnswerSet', { letters: correctLetters }) : t('correctAnswerHint')}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((opt, optIndex) => {
                            const isCorrect = q.correctAnswer?.includes(optionKey(optIndex)) ?? false;
                            return (
                              <div key={optIndex} className="flex items-center gap-2">
                                <KeyTile tone={isCorrect ? 'correct' : 'default'}>{letter(optIndex)}</KeyTile>
                                <input
                                  id={optionFieldId(q, optIndex)}
                                  type="text"
                                  value={opt}
                                  onChange={(e) =>
                                    editQuestion(qIndex, (c) => ({
                                      ...c,
                                      options: c.options.map((o, i) => (i === optIndex ? e.target.value : o)),
                                    }))
                                  }
                                  placeholder={t('optionPlaceholder', { letter: letter(optIndex) })}
                                  aria-label={t('optionPlaceholder', { letter: letter(optIndex) })}
                                  className={`${field} flex-1 min-w-0`}
                                />
                                <button
                                  type="button"
                                  onClick={() => editQuestion(qIndex, (c) => toggleCorrect(c, optIndex))}
                                  disabled={!opt.trim() && !isCorrect}
                                  aria-pressed={isCorrect}
                                  aria-label={t('markCorrect', { letter: letter(optIndex) })}
                                  title={t('markCorrect', { letter: letter(optIndex) })}
                                  className={`inline-flex items-center justify-center w-11 h-11 rounded-lg border shrink-0 transition-colors disabled:opacity-40 ${focusRing} ${
                                    isCorrect
                                      ? 'bg-emerald-700 border-emerald-700 text-white hover:bg-emerald-800'
                                      : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  <Check size={16} strokeWidth={2} />
                                </button>
                                {q.options.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => editQuestion(qIndex, (c) => removeOption(c, optIndex))}
                                    aria-label={t('deleteOption', { letter: letter(optIndex) })}
                                    title={t('deleteOption', { letter: letter(optIndex) })}
                                    className={`${iconButton} -mr-2`}
                                  >
                                    <X size={16} strokeWidth={1.5} />
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        {(problem?.code === 'fewOptions' || problem?.code === 'emptyCorrect') && (
                          <FieldError>{errorText(problem)}</FieldError>
                        )}
                        {q.options.length < MAX_OPTIONS && (
                          <button
                            type="button"
                            onClick={() => addOption(qIndex)}
                            className={`mt-3 inline-flex items-center gap-2 h-9 -ml-2 px-2 rounded-lg text-sm font-medium ${secondaryText} hover:text-slate-900 dark:hover:text-white transition-colors ${focusRing}`}
                          >
                            <Plus size={16} strokeWidth={1.5} /> {t('addOption')}
                          </button>
                        )}
                      </fieldset>
                    ) : (
                      <p className={`mt-4 text-sm ${secondaryText}`}>
                        {q.type === 'rating' ? t('ratingHint') : t('openTextHint')}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>

            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white mb-3">{t('addQuestion')}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {QUESTION_TYPES.map(({ type, labelKey }) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addQuestion(type)}
                    className={`${secondaryButton} h-11 px-2 min-w-0`}
                  >
                    <Plus size={16} strokeWidth={1.5} className="shrink-0" />
                    <span className="truncate">{t(labelKey)}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Settings and launch */}
          <aside className="lg:col-span-4 min-w-0 space-y-6 lg:sticky lg:top-22">
            <div className={`${card} p-4 sm:p-6 space-y-5`}>
              <fieldset>
                <legend className={fieldLabel}>{t('paceModeLabel')}</legend>
                <div className="space-y-2">
                  {(
                    [
                      ['presenter', t('paceModePresenter'), t('paceModePresenterHint')],
                      ['self_paced', t('paceModeSelfPaced'), t('paceModeSelfPacedHint')],
                    ] as const
                  ).map(([value, label, hint]) => (
                    <label
                      key={value}
                      className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60 has-checked:border-slate-900 dark:has-checked:border-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-slate-900 dark:has-focus-visible:outline-white"
                    >
                      <input
                        type="radio"
                        name="pace-mode"
                        value={value}
                        checked={paceMode === value}
                        onChange={() => setPaceMode(value)}
                        className="mt-0.5 w-4 h-4 shrink-0 accent-slate-900 dark:accent-white dark:scheme-dark outline-none"
                      />
                      <span>
                        <span className="block text-sm font-medium text-slate-900 dark:text-white">{label}</span>
                        <span className={`block mt-1 text-sm leading-snug ${secondaryText}`}>{hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="host-name" className={fieldLabel}>
                  {t('hostNameLabel')}
                </label>
                <input
                  id="host-name"
                  type="text"
                  value={hostName}
                  onChange={(e) => setHostName(e.target.value)}
                  placeholder={t('hostNamePlaceholder')}
                  autoComplete="name"
                  maxLength={100}
                  className={field}
                />
              </div>
              <div>
                <label htmlFor="host-org" className={fieldLabel}>
                  {t('hostOrgLabel')}
                </label>
                <input
                  id="host-org"
                  type="text"
                  value={hostOrg}
                  onChange={(e) => setHostOrg(e.target.value)}
                  placeholder={t('hostOrgPlaceholder')}
                  autoComplete="organization"
                  maxLength={150}
                  className={field}
                />
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => handleLaunch(true)}
                disabled={launching !== null}
                className={`${btnPrimary} w-full`}
              >
                {launching === 'now' ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Play size={16} strokeWidth={1.5} />
                )}
                {t('startNow')}
              </button>
              <button
                type="button"
                onClick={() => handleLaunch(false)}
                disabled={launching !== null}
                className={`${btnSecondary} w-full`}
              >
                {launching === 'later' ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Clock size={16} strokeWidth={1.5} />
                )}
                {t('startLater')}
              </button>
              <div role="alert" className="empty:hidden">
                {(draftError || serverError) && (
                  <FieldError>{draftError ? errorText(draftError) : serverError}</FieldError>
                )}
              </div>
              <p className={`text-sm ${secondaryText}`}>{t('startHint')}</p>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
