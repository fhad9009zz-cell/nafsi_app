import {
  QUESTION_COUNT_OPTIONS,
  QUIZ_CATEGORIES,
  QuizCategory,
  QuizDifficulty,
  QuizQuestion,
} from './quizTypes';
import { QUIZ_BANK_PROPHETS_QURAN } from './quizBankProphetsQuran';
import { QUIZ_BANK_SEERAH_COMPANIONS } from './quizBankSeerahCompanions';
import { QUIZ_BANK_HISTORY_RIDDLES } from './quizBankHistoryRiddles';

export type { QuizCategory, QuizDifficulty, QuizQuestion };
export { QUESTION_COUNT_OPTIONS, QUIZ_CATEGORIES };

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  ...QUIZ_BANK_PROPHETS_QURAN,
  ...QUIZ_BANK_SEERAH_COMPANIONS,
  ...QUIZ_BANK_HISTORY_RIDDLES,
].filter((q): q is QuizQuestion => Boolean(q));
