import type { SQLiteDatabase } from 'expo-sqlite';

export type EmotionalTone = 'mercy' | 'warning' | 'contemplation' | 'dua' | null;

export interface SurahRow {
  id: number;
  name_ar: string;
  revelation_type: string;
  ayah_count: number;
  maqsad: string | null;
}

export interface AyahRow {
  id: number;
  surah_id: number;
  ayah_number: number;
  page_number: number;
  juz_number: number;
  text_uthmani: string;
  clean_text: string;
  emotional_tone: EmotionalTone;
}

export interface TafsirRow {
  surah_id: number;
  ayah_number: number;
  muyassar_text: string;
  mukhtasar_text: string;
  gharib_words: string | null;
  ayah_benefits: string | null;
}

export interface WaqfMarkInfo {
  symbol: string;
  name: string;
  ruling: string;
  guidance: string;
}

export const WAQF_GLOSSARY: Record<string, WaqfMarkInfo> = {
  '\u06D8': {
    symbol: 'مـ',
    name: 'الوقف اللازم',
    ruling: 'يلزم الوقف هنا لأن الوصل يوهم خلاف المراد.',
    guidance: 'قف هنا؛ فالوصل يغير المعنى، والتوقف يعين على التدبر.',
  },
  '\u06D7': {
    symbol: 'قلى',
    name: 'الوقف أولى',
    ruling: 'الوقف جائز وهو الأرجح لتمام معنى الجملة.',
    guidance: 'يُستحسن الوقف لتمام الجملة، ويجوز الوصل.',
  },
  '\u06DA': {
    symbol: 'ج',
    name: 'الوقف الجائز',
    ruling: 'جواز الوقف والوصل بالتساوي دون ترجيح.',
    guidance: 'الوقف والاستمرار متساويان؛ افعل ما يوافق نفسك.',
  },
  '\u06D6': {
    symbol: 'صلى',
    name: 'الوصل أولى',
    ruling: 'يجوز الوقف، لكن الاستمرار أولى لتعلق المعنى بما بعده.',
    guidance: 'استمر في التلاوة لترابط المعنى ما دام نفسك يسمح.',
  },
  '\u06D9': {
    symbol: 'لا',
    name: 'النهي عن الوقف',
    ruling: 'يُوصل الكلام (وحُذفت هذه العلامة في طبعات مصحف المدينة الحديثة).',
    guidance: 'لا تتعمد الوقف؛ وإن انقطع نفسك اضطراراً فأعد من كلمة قبلها يصح البدء بها.',
  },
  '\u06DB': {
    symbol: '∴ ∴',
    name: 'تعانق الوقف',
    ruling: 'يصح الوقف على أحد الموضعين فقط دون الجمع بينهما.',
    guidance: 'قف على أحد الموضعين ولا تقف على كليهما؛ تجنباً لبتر المعنى.',
  },
};

export const WAQF_CHARS_REGEX = /([\u06D6\u06D7\u06D8\u06D9\u06DA\u06DB])/g;

// دالة تهيئة تُمرر لـ <SQLiteProvider onInit={initQuranDatabase}>
export async function initQuranDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA temp_store = MEMORY;
    PRAGMA cache_size = -4000;

    CREATE TABLE IF NOT EXISTS surahs (
      id INTEGER PRIMARY KEY,
      name_ar TEXT NOT NULL,
      revelation_type TEXT NOT NULL,
      ayah_count INTEGER NOT NULL,
      maqsad TEXT
    );

    CREATE TABLE IF NOT EXISTS ayahs (
      id INTEGER PRIMARY KEY,
      surah_id INTEGER NOT NULL,
      ayah_number INTEGER NOT NULL,
      page_number INTEGER NOT NULL,
      juz_number INTEGER NOT NULL,
      text_uthmani TEXT NOT NULL,
      clean_text TEXT NOT NULL,
      emotional_tone TEXT DEFAULT NULL
    );

    CREATE TABLE IF NOT EXISTS tafsir_entries (
      surah_id INTEGER NOT NULL,
      ayah_number INTEGER NOT NULL,
      muyassar_text TEXT NOT NULL,
      mukhtasar_text TEXT NOT NULL,
      gharib_words TEXT,
      ayah_benefits TEXT,
      PRIMARY KEY (surah_id, ayah_number)
    );

    CREATE INDEX IF NOT EXISTS idx_ayahs_page ON ayahs (page_number, id);
    CREATE INDEX IF NOT EXISTS idx_ayahs_surah ON ayahs (surah_id, ayah_number);
    CREATE INDEX IF NOT EXISTS idx_ayahs_clean ON ayahs (clean_text);
  `);
}

export async function getPageAyahs(
  db: SQLiteDatabase,
  pageNumber: number
): Promise<AyahRow[]> {
  return db.getAllAsync<AyahRow>(
    `SELECT id, surah_id, ayah_number, page_number, juz_number, text_uthmani, clean_text, emotional_tone
     FROM ayahs
     WHERE page_number = ?
     ORDER BY id ASC`,
    [pageNumber]
  );
}

export async function getSurahMeta(
  db: SQLiteDatabase,
  surahId: number
): Promise<SurahRow | null> {
  return db.getFirstAsync<SurahRow>(
    `SELECT id, name_ar, revelation_type, ayah_count, maqsad FROM surahs WHERE id = ?`,
    [surahId]
  );
}

export async function getAyahTafsir(
  db: SQLiteDatabase,
  surahId: number,
  ayahNumber: number
): Promise<TafsirRow | null> {
  return db.getFirstAsync<TafsirRow>(
    `SELECT surah_id, ayah_number, muyassar_text, mukhtasar_text, gharib_words, ayah_benefits
     FROM tafsir_entries
     WHERE surah_id = ? AND ayah_number = ?`,
    [surahId, ayahNumber]
  );
}

// تطبيع البحث الإملائي لإزالة التشكيل وتوحيد الألف والهمزة
export function normalizeArabicSearch(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

export async function searchAyahsFast(
  db: SQLiteDatabase,
  rawQuery: string,
  limit = 40
): Promise<AyahRow[]> {
  const normalized = normalizeArabicSearch(rawQuery);
  if (normalized.length < 2) return [];

  return db.getAllAsync<AyahRow>(
    `SELECT id, surah_id, ayah_number, page_number, juz_number, text_uthmani, clean_text, emotional_tone
     FROM ayahs
     WHERE clean_text LIKE ?
     ORDER BY id ASC
     LIMIT ?`,
    [`%${normalized}%`, limit]
  );
}
