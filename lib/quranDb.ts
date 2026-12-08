import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { classifyContemplativeTone } from '@/data/waqfGlossary';
import type {
  QuranAyahRecord,
  QuranSearchHit,
  QuranSurahMeta,
} from '@/types/quran';

type RawAyahTuple = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  string,
  string,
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
let surahListCache: QuranSurahMeta[] | null = null;
let surahMapCache: Map<number, QuranSurahMeta> | null = null;
let juzStartsCache: { juz: number; page: number; surahName: string }[] | null = null;
let pageMemoryIndex: Map<number, QuranAyahRecord[]> | null = null;
const pageLruCache = new Map<number, QuranAyahRecord[]>();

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

function setPageCache(page: number, records: QuranAyahRecord[]): void {
  if (pageLruCache.has(page)) {
    pageLruCache.delete(page);
  }
  pageLruCache.set(page, records);
  if (pageLruCache.size > 6) {
    const oldestKey = pageLruCache.keys().next().value;
    if (typeof oldestKey === 'number') {
      pageLruCache.delete(oldestKey);
    }
  }
}

function cacheSurahsArray(list: QuranSurahMeta[]): void {
  surahListCache = list;
  const map = new Map<number, QuranSurahMeta>();
  for (const s of list) {
    map.set(s.number, s);
  }
  surahMapCache = map;
}

function buildWebMemoryIndices(): void {
  if (surahMapCache && pageMemoryIndex) return;
  const bundle = getBundle();
  cacheSurahsArray(bundle.surahs);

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
    if (arr) arr.push(rec);
    else pageMemoryIndex.set(rec.page, [rec]);
  }
}

function loadSurahsSyncIfPossible(): boolean {
  if (surahMapCache && surahListCache) return true;
  if (Platform.OS === 'web') return false;

  try {
    const syncDb = SQLite.openDatabaseSync('nafsi_quran_v2.db');
    const rows = syncDb.getAllSync<{
      number: number;
      name: string;
      english_name: string;
      revelation_type: string;
      ayah_count: number;
      start_page: number;
    }>(
      'SELECT number, name, english_name, revelation_type, ayah_count, start_page FROM surahs ORDER BY number ASC'
    );
    if (rows.length >= 114) {
      cacheSurahsArray(
        rows.map((r) => ({
          number: r.number,
          name: r.name,
          englishName: r.english_name,
          revelationType: r.revelation_type,
          ayahCount: r.ayah_count,
          startPage: r.start_page,
        }))
      );
      return true;
    }
  } catch {
    // القاعدة لم تُهيأ بعد
  }
  return false;
}

export async function ensureQuranDatabaseReady(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (Platform.OS === 'web') {
      buildWebMemoryIndices();
      return;
    }

    try {
      const db = await SQLite.openDatabaseAsync('nafsi_quran_v2.db');
      dbInstance = db;

      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA temp_store = MEMORY;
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
        CREATE INDEX IF NOT EXISTS idx_ayahs_clean ON ayahs(clean_text);
      `);

      const existing = await db.getFirstAsync<{ cnt: number }>(
        'SELECT COUNT(*) as cnt FROM ayahs'
      );

      if (!existing || existing.cnt < 6236) {
        const bundle = getBundle();
        if (!existing || existing.cnt < bundle.totalAyahs) {
          await db.withTransactionAsync(async () => {
            await db.execAsync('DELETE FROM surahs; DELETE FROM ayahs;');

            const SURAH_BATCH = 60;
            for (let i = 0; i < bundle.surahs.length; i += SURAH_BATCH) {
              const slice = bundle.surahs.slice(i, i + SURAH_BATCH);
              const placeholders = slice
                .map(() => '(?, ?, ?, ?, ?, ?)')
                .join(', ');
              const params: (string | number)[] = [];
              for (const s of slice) {
                params.push(
                  s.number,
                  s.name,
                  s.englishName,
                  s.revelationType,
                  s.ayahCount,
                  s.startPage
                );
              }
              await db.runAsync(
                `INSERT INTO surahs (number, name, english_name, revelation_type, ayah_count, start_page) VALUES ${placeholders}`,
                params
              );
            }

            const AYAH_BATCH = 80;
            for (let i = 0; i < bundle.ayahs.length; i += AYAH_BATCH) {
              const slice = bundle.ayahs.slice(i, i + AYAH_BATCH);
              const placeholders = slice
                .map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?)')
                .join(', ');
              const params: (string | number)[] = [];
              for (const a of slice) {
                params.push(
                  a[0],
                  a[1],
                  a[2],
                  a[3],
                  a[4],
                  a[5],
                  a[6],
                  a[7],
                  a[8]
                );
              }
              await db.runAsync(
                `INSERT INTO ayahs (surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text) VALUES ${placeholders}`,
                params
              );
            }
          });
          cacheSurahsArray(bundle.surahs);
        }
        // تحرير الذاكرة فوراً بعد التخزين في SQLite
        bundleCache = null;
      }

      if (!surahListCache || !surahMapCache) {
        const sRows = await db.getAllAsync<{
          number: number;
          name: string;
          english_name: string;
          revelation_type: string;
          ayah_count: number;
          start_page: number;
        }>(
          'SELECT number, name, english_name, revelation_type, ayah_count, start_page FROM surahs ORDER BY number ASC'
        );
        cacheSurahsArray(
          sRows.map((r) => ({
            number: r.number,
            name: r.name,
            englishName: r.english_name,
            revelationType: r.revelation_type,
            ayahCount: r.ayah_count,
            startPage: r.start_page,
          }))
        );
      }

      if (!juzStartsCache) {
        const jRows = await db.getAllAsync<{
          juz: number;
          page: number;
          surah: number;
        }>(
          'SELECT juz, page, surah FROM ayahs WHERE id IN (SELECT MIN(id) FROM ayahs GROUP BY juz) ORDER BY juz ASC'
        );
        juzStartsCache = jRows.map((r) => ({
          juz: r.juz,
          page: r.page,
          surahName: getSurahMeta(r.surah).name,
        }));
      }
    } catch {
      dbInstance = null;
      buildWebMemoryIndices();
    }
  })();

  return initPromise;
}

export function getAllSurahsMeta(): QuranSurahMeta[] {
  if (surahListCache) return surahListCache;
  if (loadSurahsSyncIfPossible() && surahListCache) {
    return surahListCache;
  }
  const bundle = getBundle();
  cacheSurahsArray(bundle.surahs);
  return bundle.surahs;
}

export function getSurahMeta(surahNumber: number): QuranSurahMeta {
  if (!surahMapCache) {
    loadSurahsSyncIfPossible();
  }
  if (surahMapCache) {
    return (
      surahMapCache.get(surahNumber) ??
      surahListCache?.[0] ?? {
        number: surahNumber,
        name: `سورة ${surahNumber}`,
        englishName: `Surah ${surahNumber}`,
        revelationType: 'Meccan',
        ayahCount: 1,
        startPage: 1,
      }
    );
  }
  const list = getAllSurahsMeta();
  return list.find((s) => s.number === surahNumber) ?? list[0];
}

async function fetchPageDirect(safePage: number): Promise<QuranAyahRecord[]> {
  if (pageLruCache.has(safePage)) {
    const cached = pageLruCache.get(safePage)!;
    setPageCache(safePage, cached);
    return cached;
  }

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
        const mapped = rows.map((r) => ({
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
        setPageCache(safePage, mapped);
        return mapped;
      }
    } catch {
      // fallback
    }
  }

  buildWebMemoryIndices();
  const fallback = pageMemoryIndex?.get(safePage) ?? [];
  setPageCache(safePage, fallback);
  return fallback;
}

export async function getPageAyahs(
  pageNumber: number
): Promise<QuranAyahRecord[]> {
  const safePage = Math.max(1, Math.min(604, pageNumber));
  await ensureQuranDatabaseReady();
  const records = await fetchPageDirect(safePage);

  // استباق خفيف للصفحة التالية والسابقة لتقليب فوري بلا تأخير
  setTimeout(() => {
    if (safePage < 604 && !pageLruCache.has(safePage + 1)) {
      void fetchPageDirect(safePage + 1);
    }
    if (safePage > 1 && !pageLruCache.has(safePage - 1)) {
      void fetchPageDirect(safePage - 1);
    }
  }, 40);

  return records;
}

export async function getAyahNeighbor(
  surah: number,
  ayah: number,
  direction: 1 | -1
): Promise<QuranAyahRecord | null> {
  await ensureQuranDatabaseReady();

  if (dbInstance && Platform.OS !== 'web') {
    try {
      const sql =
        direction === 1
          ? 'SELECT surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE (surah = ? AND ayah > ?) OR surah > ? ORDER BY surah ASC, ayah ASC LIMIT 1'
          : 'SELECT surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE (surah = ? AND ayah < ?) OR surah < ? ORDER BY surah DESC, ayah DESC LIMIT 1';
      const row = await dbInstance.getFirstAsync<{
        surah: number;
        ayah: number;
        page: number;
        juz: number;
        hizb_quarter: number;
        sajda: number;
        uthmani_text: string;
        clean_text: string;
        tafsir_text: string;
      }>(sql, [surah, ayah, surah]);

      if (row) {
        return {
          surah: row.surah,
          ayah: row.ayah,
          page: row.page,
          juz: row.juz,
          hizbQuarter: row.hizb_quarter,
          sajda: row.sajda === 1,
          uthmaniText: row.uthmani_text,
          cleanText: row.clean_text,
          tafsirText: row.tafsir_text,
          tone: classifyContemplativeTone(row.clean_text),
        };
      }
    } catch {
      // fallback below
    }
  }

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
      // fallback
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

export function getJuzStartPages(): {
  juz: number;
  page: number;
  surahName: string;
}[] {
  if (juzStartsCache) return juzStartsCache;

  if (Platform.OS !== 'web') {
    try {
      const syncDb = SQLite.openDatabaseSync('nafsi_quran_v2.db');
      const rows = syncDb.getAllSync<{
        juz: number;
        page: number;
        surah: number;
      }>(
        'SELECT juz, page, surah FROM ayahs WHERE id IN (SELECT MIN(id) FROM ayahs GROUP BY juz) ORDER BY juz ASC'
      );
      if (rows.length >= 30) {
        juzStartsCache = rows.map((r) => ({
          juz: r.juz,
          page: r.page,
          surahName: getSurahMeta(r.surah).name,
        }));
        return juzStartsCache;
      }
    } catch {
      // fallback
    }
  }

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
  juzStartsCache = list;
  return list;
}

export async function getSurahAyahs(
  surahNumber: number
): Promise<QuranAyahRecord[]> {
  const safeSurah = Math.max(1, Math.min(114, surahNumber));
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
        'SELECT surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE surah = ? ORDER BY ayah ASC',
        [safeSurah]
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
      // fallback
    }
  }

  const list: QuranAyahRecord[] = [];
  for (const t of getBundle().ayahs) {
    if (t[0] === safeSurah) {
      list.push({
        surah: t[0],
        ayah: t[1],
        page: t[2],
        juz: t[3],
        hizbQuarter: t[4],
        sajda: t[5] === 1,
        uthmaniText: t[6],
        cleanText: t[7],
        tafsirText: t[8],
        tone: classifyContemplativeTone(t[7]),
      });
    }
  }
  return list;
}
