export type QuestionType = 'multiple_choice' | 'multiple_selection' | 'rating' | 'open_text';

export interface QuestionDraft {
  id: string;
  type: QuestionType;
  title: string;
  options: string[];
  timer?: number | null;
  // Letters of the correct options, by position in `options` ("a" is the first)
  correctAnswer?: string[];
}

export type DraftError =
  | { code: 'title' }
  | { code: 'noQuestions' }
  | { code: 'questionTitle' | 'fewOptions' | 'emptyCorrect'; index: number };

export const MAX_OPTIONS = 8;

export const optionKey = (index: number): string => String.fromCharCode(97 + index);
const optionIndex = (key: string): number => key.charCodeAt(0) - 97;

export const hasOptions = (type: QuestionType): boolean => type === 'multiple_choice' || type === 'multiple_selection';

export const createQuestion = (type: QuestionType, id: string): QuestionDraft => ({
  id,
  type,
  title: '',
  options: hasOptions(type) ? ['', ''] : [],
  timer: null,
});

// Drafts saved by earlier versions can hold a correct answer for an option that
// was removed. Nothing on the page shows it, so it is dropped when loading.
export const restoreQuestion = (q: QuestionDraft): QuestionDraft => ({
  ...q,
  correctAnswer: q.correctAnswer?.filter((key) => optionIndex(key) < q.options.length),
});

export const changeType = (q: QuestionDraft, type: QuestionType): QuestionDraft => ({
  ...q,
  type,
  options: hasOptions(type) && q.options.length === 0 ? ['', ''] : q.options,
  // A single-choice question can only have one correct answer
  correctAnswer: type === 'multiple_choice' ? q.correctAnswer?.slice(0, 1) : q.correctAnswer,
});

export const toggleCorrect = (q: QuestionDraft, index: number): QuestionDraft => {
  const key = optionKey(index);
  const current = q.correctAnswer ?? [];
  if (current.includes(key)) return { ...q, correctAnswer: current.filter((k) => k !== key) };
  return { ...q, correctAnswer: q.type === 'multiple_choice' ? [key] : [...current, key].sort() };
};

// Removing an option moves every later option up one letter, so the answer key
// has to move with them.
export const removeOption = (q: QuestionDraft, index: number): QuestionDraft => ({
  ...q,
  options: q.options.filter((_, i) => i !== index),
  correctAnswer: q.correctAnswer
    ?.filter((key) => optionIndex(key) !== index)
    .map((key) => (optionIndex(key) > index ? optionKey(optionIndex(key) - 1) : key)),
});

export const validateDraft = (title: string, questions: QuestionDraft[]): DraftError | null => {
  if (!title.trim()) return { code: 'title' };
  if (questions.length === 0) return { code: 'noQuestions' };
  for (const [index, q] of questions.entries()) {
    if (!q.title.trim()) return { code: 'questionTitle', index };
    if (!hasOptions(q.type)) continue;
    if (q.options.filter((o) => o.trim()).length < 2) return { code: 'fewOptions', index };
    if (q.correctAnswer?.some((key) => !q.options[optionIndex(key)]?.trim())) return { code: 'emptyCorrect', index };
  }
  return null;
};

// Blank options are dropped, and the server letters the remaining ones again
// from "a", so the answer key is rewritten to match.
export const toQuestionPayload = (q: QuestionDraft) => {
  const base = { type: q.type, title: q.title.trim(), timer: q.timer ?? null };
  if (!hasOptions(q.type)) return base;

  const kept = q.options.map((text, index) => ({ text: text.trim(), key: optionKey(index) })).filter((o) => o.text);
  const correct = kept.flatMap((o, i) => (q.correctAnswer?.includes(o.key) ? [optionKey(i)] : []));
  return {
    ...base,
    options: kept.map((o) => o.text),
    ...(correct.length > 0 ? { correct_answer: correct } : {}),
  };
};
