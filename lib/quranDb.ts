import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { classifyContemplativeTone } from '@/data/waqfGlossary';
import type {
  QuranAyahRecord,
  QuranSearchHit,
  QuranSurahMeta,
} from '@/types/quran';

type RawAyahTuple = [
  number, // 0: surah
  number, // 1: ayah
  number, // 2: page
  number, // 3: juz
  number, // 4: hizbQuarter
  number, // 5: sajda (0|1)
  string, // 6: uthmaniText
  string, // 7: cleanText
  string, // 8: tafsirText
];

interface RawQuranBundle {
  version: number;
  totalSurahs: number;
  totalAyahs: number;
  totalPages: number;
  surahs: QuranSurahMeta[];
  ayahs: RawAyahTuple[];
}

let bundleCache: RawQuranBundle | null = null;
let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<void> | null = null;
let surahMapCache: Map<number, QuranSurahMeta> | null = null;
let pageMemoryIndex: Map<number, QuranAyahRecord[]> | null = null;

function getBundle(): RawQuranBundle {
  if (bundleCache) return bundleCache;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  bundleCache = require('@/assets/data/quran_bundle.json') as RawQuranBundle;
  return bundleCache;
}

export function normalizeArabicSearchQuery(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildMemoryIndices(): void {
  if (surahMapCache && pageMemoryIndex) return;
  const bundle = getBundle();
  surahMapCache = new Map();
  for (const s of bundle.surahs) {
    surahMapCache.set(s.number, s);
  }

  pageMemoryIndex = new Map();
  for (const tuple of bundle.ayahs) {
    const rec: QuranAyahRecord = {
      surah: tuple[0],
      ayah: tuple[1],
      page: tuple[2],
      juz: tuple[3],
      hizbQuarter: tuple[4],
      sajda: tuple[5] === 1,
      uthmaniText: tuple[6],
      cleanText: tuple[7],
      tafsirText: tuple[8],
      tone: classifyContemplativeTone(tuple[7]),
    };
    const arr = pageMemoryIndex.get(rec.page);
    if (arr) {
      arr.push(rec);
    } else {
      pageMemoryIndex.set(rec.page, [rec]);
    }
  }
}

export async function ensureQuranDatabaseReady(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    buildMemoryIndices();

    if (Platform.OS === 'web') {
      return;
    }

    try {
      const db = await SQLite.openDatabaseAsync('nafsi_quran_v1.db');
      dbInstance = db;

      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS surahs (
          number INTEGER PRIMARY KEY,
          name TEXT NOT NULL,
          english_name TEXT NOT NULL,
          revelation_type TEXT NOT NULL,
          ayah_count INTEGER NOT NULL,
          start_page INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS ayahs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          surah INTEGER NOT NULL,
          ayah INTEGER NOT NULL,
          page INTEGER NOT NULL,
          juz INTEGER NOT NULL,
          hizb_quarter INTEGER NOT NULL,
          sajda INTEGER NOT NULL,
          uthmani_text TEXT NOT NULL,
          clean_text TEXT NOT NULL,
          tafsir_text TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_ayahs_page ON ayahs(page, surah, ayah);
        CREATE INDEX IF NOT EXISTS idx_ayahs_surah_ayah ON ayahs(surah, ayah);
      `);

      const existing = await db.getFirstAsync<{ cnt: number }>(
        'SELECT COUNT(*) as cnt FROM ayahs'
      );

      const bundle = getBundle();
      if (!existing || existing.cnt < bundle.totalAyahs) {
        await db.withTransactionAsync(async () => {
          await db.execAsync('DELETE FROM surahs; DELETE FROM ayahs;');

          for (const s of bundle.surahs) {
            await db.runAsync(
              'INSERT INTO surahs (number, name, english_name, revelation_type, ayah_count, start_page) VALUES (?, ?, ?, ?, ?, ?)',
              [
                s.number,
                s.name,
                s.englishName,
                s.revelationType,
                s.ayahCount,
                s.startPage,
              ]
            );
          }

          for (const a of bundle.ayahs) {
            await db.runAsync(
              'INSERT INTO ayahs (surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
              [a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8]]
            );
          }
        });
      }
    } catch {
      dbInstance = null;
    }
  })();

  return initPromise;
}

export function getAllSurahsMeta(): QuranSurahMeta[] {
  return getBundle().surahs;
}

export function getSurahMeta(surahNumber: number): QuranSurahMeta {
  buildMemoryIndices();
  return (
    surahMapCache?.get(surahNumber) ??
    getBundle().surahs[0]
  );
}

export async function getPageAyahs(pageNumber: number): Promise<QuranAyahRecord[]> {
  const safePage = Math.max(1, Math.min(604, pageNumber));
  await ensureQuranDatabaseReady();

  if (dbInstance && Platform.OS !== 'web') {
    try {
      const rows = await dbInstance.getAllAsync<{
        surah: number;
        ayah: number;
        page: number;
        juz: number;
        hizb_quarter: number;
        sajda: number;
        uthmani_text: string;
        clean_text: string;
        tafsir_text: string;
      }>(
        'SELECT surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE page = ? ORDER BY surah ASC, ayah ASC',
        [safePage]
      );

      if (rows.length > 0) {
        return rows.map((r) => ({
          surah: r.surah,
          ayah: r.ayah,
          page: r.page,
          juz: r.juz,
          hizbQuarter: r.hizb_quarter,
          sajda: r.sajda === 1,
          uthmaniText: r.uthmani_text,
          cleanText: r.clean_text,
          tafsirText: r.tafsir_text,
          tone: classifyContemplativeTone(r.clean_text),
        }));
      }
    } catch {
      // fallback to memory index
    }
  }

  buildMemoryIndices();
  return pageMemoryIndex?.get(safePage) ?? [];
}

export async function getAyahNeighbor(
  surah: number,
  ayah: number,
  direction: 1 | -1
): Promise<QuranAyahRecord | null> {
  await ensureQuranDatabaseReady();
  const bundle = getBundle();
  const idx = bundle.ayahs.findIndex((t) => t[0] === surah && t[1] === ayah);
  if (idx < 0) return null;
  const target = bundle.ayahs[idx + direction];
  if (!target) return null;
  return {
    surah: target[0],
    ayah: target[1],
    page: target[2],
    juz: target[3],
    hizbQuarter: target[4],
    sajda: target[5] === 1,
    uthmaniText: target[6],
    cleanText: target[7],
    tafsirText: target[8],
    tone: classifyContemplativeTone(target[7]),
  };
}

export async function searchQuranOffline(
  rawQuery: string,
  limit = 35
): Promise<QuranSearchHit[]> {
  const q = normalizeArabicSearchQuery(rawQuery);
  if (q.length < 2) return [];
  await ensureQuranDatabaseReady();

  if (dbInstance && Platform.OS !== 'web') {
    try {
      const rows = await dbInstance.getAllAsync<{
        surah: number;
        ayah: number;
        page: number;
        uthmani_text: string;
        tafsir_text: string;
      }>(
        'SELECT surah, ayah, page, uthmani_text, tafsir_text FROM ayahs WHERE clean_text LIKE ? ORDER BY surah ASC, ayah ASC LIMIT ?',
        [`%${q}%`, limit]
      );
      return rows.map((r) => ({
        surah: r.surah,
        surahName: getSurahMeta(r.surah).name,
        ayah: r.ayah,
        page: r.page,
        uthmaniText: r.uthmani_text,
        tafsirText: r.tafsir_text,
      }));
    } catch {
      // fallback below
    }
  }

  const hits: QuranSearchHit[] = [];
  for (const t of getBundle().ayahs) {
    if (t[7].includes(q)) {
      hits.push({
        surah: t[0],
        surahName: getSurahMeta(t[0]).name,
        ayah: t[1],
        page: t[2],
        uthmaniText: t[6],
        tafsirText: t[8],
      });
      if (hits.length >= limit) break;
    }
  }
  return hits;
}

export function getJuzStartPages(): { juz: number; page: number; surahName: string }[] {
  const bundle = getBundle();
  const seen = new Set<number>();
  const list: { juz: number; page: number; surahName: string }[] = [];
  for (const t of bundle.ayahs) {
    if (!seen.has(t[3])) {
      seen.add(t[3]);
      list.push({
        juz: t[3],
        page: t[2],
        surahName: getSurahMeta(t[0]).name,
      });
    }
  }
  return list;
}
