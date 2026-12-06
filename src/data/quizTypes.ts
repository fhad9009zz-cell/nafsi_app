export type QuizDifficulty = 'easy' | 'medium' | 'hard';

export type QuizCategory =
  | 'القصص والأنبياء'
  | 'السيرة والصحابة'
  | 'ألغاز قرآنية وذكية'
  | 'الحضارة الإسلامية';

export type MajlisVisualSceneKey =
  | 'yusuf_well_wolf'
  | 'nuh_ark_waves'
  | 'musa_staff_sea'
  | 'yunus_whale_deep'
  | 'sulayman_hoopoe_throne'
  | 'hijra_cave_web'
  | 'madinah_palm_crescent'
  | 'quran_key_light'
  | 'justice_scale_balance'
  | 'wisdom_star_compass'
  | 'arch_manuscript_scroll';

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  difficulty: QuizDifficulty;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  points: number;
  explanation: string;
  sourceRef: string;
  sceneKey?: MajlisVisualSceneKey;
}

export const QUESTION_COUNT_OPTIONS: readonly (10 | 30 | 50 | 100)[] = [10, 30, 50, 100];

export const QUIZ_CATEGORIES: readonly ('الكل' | QuizCategory)[] = [
  'الكل',
  'القصص والأنبياء',
  'السيرة والصحابة',
  'ألغاز قرآنية وذكية',
  'الحضارة الإسلامية',
];
