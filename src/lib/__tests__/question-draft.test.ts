import { describe, expect, it } from 'vitest';
import {
  changeType,
  createQuestion,
  removeOption,
  restoreQuestion,
  toggleCorrect,
  toQuestionPayload,
  validateDraft,
  type QuestionDraft,
} from '../question-draft';

const capital: QuestionDraft = {
  id: '1',
  type: 'multiple_choice',
  title: 'Ibu kota Indonesia?',
  options: ['Bandung', 'Medan', 'Jakarta', 'Solo'],
  timer: 30,
  correctAnswer: ['c'],
};

// The option texts the saved answer key points to
const savedAnswer = (q: QuestionDraft) => {
  const payload = toQuestionPayload(q) as { options: string[]; correct_answer?: string[] };
  return payload.correct_answer?.map((key) => payload.options[key.charCodeAt(0) - 97]);
};

describe('answer key', () => {
  it('stays on the same option when an earlier one is removed', () => {
    expect(savedAnswer(removeOption(capital, 0))).toEqual(['Jakarta']);
  });

  it('stays on the same option when a later one is removed', () => {
    expect(savedAnswer(removeOption(capital, 3))).toEqual(['Jakarta']);
  });

  it('is cleared when the correct option itself is removed', () => {
    expect(savedAnswer(removeOption(capital, 2))).toBeUndefined();
  });

  it('skips blank options', () => {
    expect(savedAnswer({ ...capital, options: ['Bandung', ' ', 'Jakarta', 'Solo'] })).toEqual(['Jakarta']);
  });

  it('keeps several correct answers in place', () => {
    const q: QuestionDraft = { ...capital, type: 'multiple_selection', correctAnswer: ['b', 'd'] };
    expect(savedAnswer(removeOption(q, 0))).toEqual(['Medan', 'Solo']);
  });
});

describe('toggleCorrect', () => {
  it('replaces the answer for single choice and can clear it', () => {
    expect(toggleCorrect(capital, 0).correctAnswer).toEqual(['a']);
    expect(toggleCorrect(capital, 2).correctAnswer).toEqual([]);
  });

  it('adds answers for multiple selection', () => {
    expect(toggleCorrect({ ...capital, type: 'multiple_selection' }, 0).correctAnswer).toEqual(['a', 'c']);
  });
});

describe('changeType', () => {
  it('keeps one correct answer when switching to single choice', () => {
    const q: QuestionDraft = { ...capital, type: 'multiple_selection', correctAnswer: ['a', 'c'] };
    expect(changeType(q, 'multiple_choice').correctAnswer).toEqual(['a']);
  });

  it('keeps the options when switching to rating and back, but does not send them', () => {
    const rating = changeType(capital, 'rating');
    expect(toQuestionPayload(rating)).toEqual({ type: 'rating', title: capital.title, timer: 30 });
    expect(changeType(rating, 'multiple_choice').options).toEqual(capital.options);
  });

  it('adds blank options when a question never had any', () => {
    expect(changeType(createQuestion('open_text', '1'), 'multiple_choice').options).toEqual(['', '']);
  });
});

describe('restoreQuestion', () => {
  it('drops a correct answer whose option no longer exists', () => {
    const old: QuestionDraft = { ...capital, options: ['Bandung', 'Jakarta'], correctAnswer: ['b', 'd'] };
    expect(restoreQuestion(old).correctAnswer).toEqual(['b']);
  });
});

describe('validateDraft', () => {
  it('accepts a complete draft', () => {
    expect(validateDraft('Kuis', [capital, { ...createQuestion('rating', '2'), title: 'Nilai?' }])).toBeNull();
  });

  it('reports the first problem and where it is', () => {
    expect(validateDraft(' ', [capital])).toEqual({ code: 'title' });
    expect(validateDraft('Kuis', [])).toEqual({ code: 'noQuestions' });
    expect(validateDraft('Kuis', [capital, createQuestion('rating', '2')])).toEqual({
      code: 'questionTitle',
      index: 1,
    });
    expect(validateDraft('Kuis', [{ ...capital, options: ['Jakarta', ''] }])).toEqual({ code: 'fewOptions', index: 0 });
    expect(validateDraft('Kuis', [{ ...capital, options: ['A', 'B', ' '] }])).toEqual({
      code: 'emptyCorrect',
      index: 0,
    });
  });
});
