export type QuestionType = 'multiple_choice' | 'multiple_selection' | 'rating' | 'open_text';

// A single option, several options, the text of an open answer, or a rating
export type VoteValue = string | string[] | number;

// A participant's own answer. The last three fields stay empty until a quiz question closes.
export interface ParticipantAnswer {
  vote: VoteValue;
  correct_answer: string[] | null;
  is_correct: boolean | null;
  points: number | null;
}

export interface Question {
  id: string;
  type: QuestionType;
  title: string;
  options: Record<string, string>;
  timer?: number | null;
  votes?: Record<string, any>;
  correct_answer?: string[] | null;
  // The public session only tells whether a question has a correct answer
  has_answer?: boolean;
}

export interface Session {
  code: string;
  title: string;
  status: 'active' | 'closed';
  pace_mode?: 'presenter' | 'self_paced';
  is_quiz?: boolean;
  host_name?: string | null;
  host_org?: string | null;
  active_question_id: string;
  active_question_activated_at?: number | null;
  questions: Record<string, Question>;
  active_question?: {
    id: string;
    type: QuestionType;
    title: string;
    options: Record<string, string>;
    timer?: number | null;
    has_answer?: boolean;
  } | null;
  version: number;
  expires_at?: number;
}
