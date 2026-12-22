import type * as SQLiteNS from 'expo-sqlite';
import { Platform } from 'react-native';
import { classifyQuranTheme } from '@/data/waqfGlossary';
import {
  buildCorpusItem,
  normalizeArabicSmart,
  runSmartQuranSearch,
  type QuranSearchCorpusItem,
} from '@/lib/quranSmartSearch';
import type {
  QuranAyahRecord,
  QuranSearchHit,
  QuranSurahMeta,
  SelectedTafsirSource,
} from '@/types/quran';

type SQLiteModule = typeof SQLiteNS;
let sqliteModuleCache: SQLiteModule | null | undefined;

function getSQLiteModule(): SQLiteModule | null {
  if (Platform.OS === 'web') return null;
  if (sqliteModuleCache !== undefined) return sqliteModuleCache;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-sqlite') as SQLiteModule;
    sqliteModuleCache = mod ?? null;
  } catch {
    sqliteModuleCache = null;
  }
  return sqliteModuleCache;
}

type RawAyahTuple = [number, number, number, number, number, number, string, string, string];

interface RawQuranBundle {
  version: number;
  edition?: string;
  totalSurahs: number;
  totalAyahs: number;
  totalPages: number;
  surahs: QuranSurahMeta[];
  ayahs: RawAyahTuple[];
}

export interface QuranIntegrityReport {
  verified: boolean;
  edition: string;
  surahCount: number;
  ayahCount: number;
  pageCount: number;
  fingerprint: string;
}

const QURAN_DB_OPTIONS = { useNewConnection: true } as const;
const SEARCH_CORPUS_CHUNK_SIZE = 450;

let bundleCache: RawQuranBundle | null = null;
let dbInstance: SQLiteNS.SQLiteDatabase | null = null;
let syncDbInstance: SQLiteNS.SQLiteDatabase | null = null;
let initPromise: Promise<void> | null = null;
let surahListCache: QuranSurahMeta[] | null = null;
let surahMapCache: Map<number, QuranSurahMeta> | null = null;
let juzStartsCache: { juz: number; page: number; surahName: string }[] | null = null;
let pageMemoryIndex: Map<number, QuranAyahRecord[]> | null = null;
let searchCorpusCache: QuranSearchCorpusItem[] | null = null;
let searchCorpusPromise: Promise<QuranSearchCorpusItem[]> | null = null;

const pageLruCache = new Map<number, QuranAyahRecord[]>();
const surahLruCache = new Map<number, QuranAyahRecord[]>();
const ayahPageLookupCache = new Map<string, number>();
const ayahRangeCache = new Map<string, QuranAyahRecord[]>();

function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function getSyncDb(): SQLiteNS.SQLiteDatabase | null {
  if (syncDbInstance) return syncDbInstance;
  const SQLite = getSQLiteModule();
  if (!SQLite) return null;
  try {
    syncDbInstance = SQLite.openDatabaseSync('nafsi_quran_v2.db', QURAN_DB_OPTIONS);
    return syncDbInstance;
  } catch {
    return null;
  }
}

function getBundle(): RawQuranBundle {
  if (bundleCache) return bundleCache;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  bundleCache = require('@/assets/data/quran_bundle.json') as RawQuranBundle;
  return bundleCache;
}

export function normalizeArabicSearchQuery(input: string): string {
  return normalizeArabicSmart(input);
}

function setPageCache(page: number, records: QuranAyahRecord[]): void {
  if (pageLruCache.has(page)) pageLruCache.delete(page);
  pageLruCache.set(page, records);
  if (pageLruCache.size > 42) {
    const oldestKey = pageLruCache.keys().next().value;
    if (typeof oldestKey === 'number') pageLruCache.delete(oldestKey);
  }
}

function setSurahCache(surah: number, records: QuranAyahRecord[]): void {
  if (surahLruCache.has(surah)) surahLruCache.delete(surah);
  surahLruCache.set(surah, records);
  if (surahLruCache.size > 16) {
    const oldestKey = surahLruCache.keys().next().value;
    if (typeof oldestKey === 'number') surahLruCache.delete(oldestKey);
  }
}

function cacheSurahsArray(list: QuranSurahMeta[]): void {
  surahListCache = list;
  const map = new Map<number, QuranSurahMeta>();
  for (const s of list) map.set(s.number, s);
  surahMapCache = map;
}

function buildRecord(
  surah: number,
  ayah: number,
  page: number,
  juz: number,
  hizbQuarter: number,
  sajda: boolean,
  uthmaniText: string,
  cleanText: string,
  tafsirText: string,
): QuranAyahRecord {
  return {
    surah,
    ayah,
    page,
    juz,
    hizbQuarter,
    sajda,
    uthmaniText,
    cleanText,
    tafsirText,
    themeCategory: classifyQuranTheme(cleanText, surah),
  };
}

function buildWebMemoryIndices(): void {
  if (surahMapCache && pageMemoryIndex) return;
  const bundle = getBundle();
  cacheSurahsArray(bundle.surahs);
  pageMemoryIndex = new Map();
  for (const tuple of bundle.ayahs) {
    const rec = buildRecord(
      tuple[0], tuple[1], tuple[2], tuple[3], tuple[4],
      tuple[5] === 1, tuple[6], tuple[7], tuple[8],
    );
    const arr = pageMemoryIndex.get(rec.page);
    if (arr) arr.push(rec);
    else pageMemoryIndex.set(rec.page, [rec]);
  }
}

function loadSurahsSyncIfPossible(): boolean {
  if (surahMapCache && surahListCache) return true;
  const syncDb = getSyncDb();
  if (!syncDb) return false;
  try {
    const rows = syncDb.getAllSync<{
      number: number; name: string; english_name: string;
      revelation_type: string; ayah_count: number; start_page: number;
    }>('SELECT number, name, english_name, revelation_type, ayah_count, start_page FROM surahs ORDER BY number ASC');
    if (rows.length >= 114) {
      cacheSurahsArray(rows.map((r) => ({
        number: r.number, name: r.name, englishName: r.english_name,
        revelationType: r.revelation_type, ayahCount: r.ayah_count, startPage: r.start_page,
      })));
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
    const SQLite = getSQLiteModule();
    if (!SQLite) { buildWebMemoryIndices(); return; }
    try {
      const db = await SQLite.openDatabaseAsync('nafsi_quran_v2.db', QURAN_DB_OPTIONS);
      dbInstance = db;
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = NORMAL;
        PRAGMA temp_store = MEMORY;
        CREATE TABLE IF NOT EXISTS surahs (
          number INTEGER PRIMARY KEY, name TEXT NOT NULL, english_name TEXT NOT NULL,
          revelation_type TEXT NOT NULL, ayah_count INTEGER NOT NULL, start_page INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS ayahs (
          id INTEGER PRIMARY KEY AUTOINCREMENT, surah INTEGER NOT NULL, ayah INTEGER NOT NULL,
          page INTEGER NOT NULL, juz INTEGER NOT NULL, hizb_quarter INTEGER NOT NULL,
          sajda INTEGER NOT NULL, uthmani_text TEXT NOT NULL, clean_text TEXT NOT NULL, tafsir_text TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS extra_tafsir_cache (
          source TEXT NOT NULL, surah INTEGER NOT NULL, ayah INTEGER NOT NULL,
          text TEXT NOT NULL, PRIMARY KEY (source, surah, ayah)
        );
        CREATE INDEX IF NOT EXISTS idx_ayahs_page ON ayahs(page, surah, ayah);
        CREATE INDEX IF NOT EXISTS idx_ayahs_surah_ayah ON ayahs(surah, ayah);
        CREATE INDEX IF NOT EXISTS idx_ayahs_clean ON ayahs(clean_text);
      `);
      const existing = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM ayahs');
      if (!existing || existing.cnt < 6236) {
        const bundle = getBundle();
        if (!existing || existing.cnt < bundle.totalAyahs) {
          await db.withTransactionAsync(async () => {
            await db.execAsync('DELETE FROM surahs; DELETE FROM ayahs;');
            for (let i = 0; i < bundle.surahs.length; i += 60) {
              const slice = bundle.surahs.slice(i, i + 60);
              const ph = slice.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');
              const p: (string | number)[] = [];
              for (const s of slice) p.push(s.number, s.name, s.englishName, s.revelationType, s.ayahCount, s.startPage);
              await db.runAsync(`INSERT INTO surahs (number, name, english_name, revelation_type, ayah_count, start_page) VALUES ${ph}`, p);
            }
            for (let i = 0; i < bundle.ayahs.length; i += 80) {
              const slice = bundle.ayahs.slice(i, i + 80);
              const ph = slice.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
              const p: (string | number)[] = [];
              for (const a of slice) p.push(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8]);
              await db.runAsync(`INSERT INTO ayahs (surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text) VALUES ${ph}`, p);
            }
          });
          cacheSurahsArray(bundle.surahs);
        }
        bundleCache = null;
      }
      if (!surahListCache || !surahMapCache) {
        const sRows = await db.getAllAsync<{
          number: number; name: string; english_name: string;
          revelation_type: string; ayah_count: number; start_page: number;
        }>('SELECT number, name, english_name, revelation_type, ayah_count, start_page FROM surahs ORDER BY number ASC');
        cacheSurahsArray(sRows.map((r) => ({
          number: r.number, name: r.name, englishName: r.english_name,
          revelationType: r.revelation_type, ayahCount: r.ayah_count, startPage: r.start_page,
        })));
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
  if (loadSurahsSyncIfPossible() && surahListCache) return surahListCache;
  const bundle = getBundle();
  cacheSurahsArray(bundle.surahs);
  return bundle.surahs;
}

export function getSurahMeta(surahNumber: number): QuranSurahMeta {
  if (!surahMapCache) loadSurahsSyncIfPossible();
  if (surahMapCache) {
    return (
      surahMapCache.get(surahNumber) ??
      surahListCache?.[0] ?? {
        number: surahNumber, name: `سورة ${surahNumber}`, englishName: `Surah ${surahNumber}`,
        revelationType: 'Meccan', ayahCount: 1, startPage: 1,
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
        surah: number; ayah: number; page: number; juz: number; hizb_quarter: number;
        sajda: number; uthmani_text: string; clean_text: string; tafsir_text: string;
      }>('SELECT surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE page = ? ORDER BY surah ASC, ayah ASC', [safePage]);
      if (rows.length > 0) {
        const mapped = rows.map((r) => buildRecord(r.surah, r.ayah, r.page, r.juz, r.hizb_quarter, r.sajda === 1, r.uthmani_text, r.clean_text, r.tafsir_text));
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

function scheduleNeighborPrefetch(safePage: number): void {
  setTimeout(() => {
    if (safePage < 604 && !pageLruCache.has(safePage + 1)) void fetchPageDirect(safePage + 1);
    if (safePage + 1 < 604 && !pageLruCache.has(safePage + 2)) void fetchPageDirect(safePage + 2);
    if (safePage > 1 && !pageLruCache.has(safePage - 1)) void fetchPageDirect(safePage - 1);
  }, 220);
}

export async function getPageAyahs(pageNumber: number): Promise<QuranAyahRecord[]> {
  const safePage = Math.max(1, Math.min(604, pageNumber));
  if (pageLruCache.has(safePage)) {
    const cached = pageLruCache.get(safePage)!;
    setPageCache(safePage, cached);
    scheduleNeighborPrefetch(safePage);
    return cached;
  }
  await ensureQuranDatabaseReady();
  const records = await fetchPageDirect(safePage);
  scheduleNeighborPrefetch(safePage);
  return records;
}

export async function getAyahNeighbor(
  surah: number,
  ayah: number,
  direction: 1 | -1,
): Promise<QuranAyahRecord | null> {
  await ensureQuranDatabaseReady();

  if (dbInstance && Platform.OS !== 'web') {
    try {
      const sql =
        direction === 1
          ? 'SELECT surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE (surah = ? AND ayah > ?) OR surah > ? ORDER BY surah ASC, ayah ASC LIMIT 1'
          : 'SELECT surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE (surah = ? AND ayah < ?) OR surah < ? ORDER BY surah DESC, ayah DESC LIMIT 1';
      const row = await dbInstance.getFirstAsync<{
        surah: number; ayah: number; page: number; juz: number; hizb_quarter: number;
        sajda: number; uthmani_text: string; clean_text: string; tafsir_text: string;
      }>(sql, [surah, ayah, surah]);
      if (row) {
        return buildRecord(
          row.surah, row.ayah, row.page, row.juz, row.hizb_quarter,
          row.sajda === 1, row.uthmani_text, row.clean_text, row.tafsir_text,
        );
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
  return buildRecord(
    target[0], target[1], target[2], target[3], target[4],
    target[5] === 1, target[6], target[7], target[8],
  );
}

async function ensureSearchCorpus(): Promise<QuranSearchCorpusItem[]> {
  if (searchCorpusCache) return searchCorpusCache;
  if (searchCorpusPromise) return searchCorpusPromise;

  searchCorpusPromise = (async () => {
    try {
      await ensureQuranDatabaseReady();

      if (dbInstance && Platform.OS !== 'web') {
        try {
          const built: QuranSearchCorpusItem[] = [];
          let lastId = 0;

          while (true) {
            const rows = await dbInstance.getAllAsync<{
              id: number;
              surah: number;
              ayah: number;
              page: number;
              uthmani_text: string;
              clean_text: string;
              tafsir_text: string;
            }>(
              'SELECT id, surah, ayah, page, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE id > ? ORDER BY id ASC LIMIT ?',
              [lastId, SEARCH_CORPUS_CHUNK_SIZE],
            );

            if (rows.length === 0) break;

            const fetchedLen = rows.length;
            for (let i = 0; i < fetchedLen; i += 1) {
              const r = rows[i];
              lastId = r.id;
              built.push(
                buildCorpusItem(r.surah, r.ayah, r.page, r.uthmani_text, r.clean_text, r.tafsir_text),
              );
            }

            // Free temporary SQLite batch strings immediately and yield to prevent UI thread freeze
            rows.length = 0;
            if (fetchedLen < SEARCH_CORPUS_CHUNK_SIZE) break;
            await yieldToMainThread();
          }

          if (built.length >= 6236) {
            searchCorpusCache = built;
            return searchCorpusCache;
          }
        } catch {
          // fallback to bundle
        }
      }

      const bundle = getBundle();
      const rawAyahs = bundle.ayahs;
      const built: QuranSearchCorpusItem[] = new Array(rawAyahs.length);
      for (let start = 0; start < rawAyahs.length; start += SEARCH_CORPUS_CHUNK_SIZE) {
        const end = Math.min(rawAyahs.length, start + SEARCH_CORPUS_CHUNK_SIZE);
        for (let i = start; i < end; i += 1) {
          const t = rawAyahs[i];
          built[i] = buildCorpusItem(t[0], t[1], t[2], t[6], t[7], t[8]);
        }
        if (end < rawAyahs.length) {
          await yieldToMainThread();
        }
      }

      if (Platform.OS !== 'web') {
        bundleCache = null;
      }

      searchCorpusCache = built;
      return searchCorpusCache;
    } finally {
      searchCorpusPromise = null;
    }
  })();

  return searchCorpusPromise;
}

export async function searchQuranOffline(
  rawQuery: string,
  limit = 35,
): Promise<QuranSearchHit[]> {
  if (rawQuery.trim().length < 2) return [];
  const corpus = await ensureSearchCorpus();
  const surahs = getAllSurahsMeta();
  return runSmartQuranSearch(rawQuery, corpus, surahs, limit);
}

export function getJuzStartPages(): {
  juz: number;
  page: number;
  surahName: string;
}[] {
  if (juzStartsCache) return juzStartsCache;

  const syncDb = getSyncDb();
  if (syncDb) {
    try {
      const rows = syncDb.getAllSync<{ juz: number; page: number; surah: number }>(
        'SELECT juz, page, surah FROM ayahs WHERE id IN (SELECT MIN(id) FROM ayahs GROUP BY juz) ORDER BY juz ASC',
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
      list.push({ juz: t[3], page: t[2], surahName: getSurahMeta(t[0]).name });
    }
  }
  juzStartsCache = list;
  return list;
}

export async function getSurahAyahs(
  surahNumber: number,
): Promise<QuranAyahRecord[]> {
  const safeSurah = Math.max(1, Math.min(114, surahNumber));
  if (surahLruCache.has(safeSurah)) {
    const cached = surahLruCache.get(safeSurah)!;
    setSurahCache(safeSurah, cached);
    return cached;
  }

  await ensureQuranDatabaseReady();

  if (dbInstance && Platform.OS !== 'web') {
    try {
      const rows = await dbInstance.getAllAsync<{
        surah: number; ayah: number; page: number; juz: number; hizb_quarter: number;
        sajda: number; uthmani_text: string; clean_text: string; tafsir_text: string;
      }>(
        'SELECT surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE surah = ? ORDER BY ayah ASC',
        [safeSurah],
      );
      if (rows.length > 0) {
        const mapped = rows.map((r) =>
          buildRecord(
            r.surah, r.ayah, r.page, r.juz, r.hizb_quarter,
            r.sajda === 1, r.uthmani_text, r.clean_text, r.tafsir_text,
          ),
        );
        setSurahCache(safeSurah, mapped);
        return mapped;
      }
    } catch {
      // fallback
    }
  }

  const list: QuranAyahRecord[] = [];
  for (const t of getBundle().ayahs) {
    if (t[0] === safeSurah) {
      list.push(buildRecord(t[0], t[1], t[2], t[3], t[4], t[5] === 1, t[6], t[7], t[8]));
    }
  }
  setSurahCache(safeSurah, list);
  return list;
}

function fnv1aHex(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export async function verifyQuranDatabaseIntegrity(): Promise<QuranIntegrityReport> {
  await ensureQuranDatabaseReady();
  const surahCount = getAllSurahsMeta().length;
  let ayahCount = 6236;
  let sampleConcat = '';

  if (dbInstance && Platform.OS !== 'web') {
    try {
      const cntRow = await dbInstance.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM ayahs');
      ayahCount = cntRow?.cnt ?? 0;
      const anchorRows = await dbInstance.getAllAsync<{ uthmani_text: string }>(
        'SELECT uthmani_text FROM ayahs WHERE (surah=1 AND ayah=1) OR (surah=2 AND ayah=255) OR (surah=18 AND ayah=1) OR (surah=112 AND ayah=1) OR (surah=114 AND ayah=6) ORDER BY surah ASC, ayah ASC',
      );
      sampleConcat = anchorRows.map((r) => r.uthmani_text).join('|');
    } catch {
      ayahCount = 0;
    }
  } else {
    const b = getBundle();
    ayahCount = b.ayahs.length;
    sampleConcat = b.ayahs
      .filter((t) =>
        (t[0] === 1 && t[1] === 1) || (t[0] === 2 && t[1] === 255) ||
        (t[0] === 18 && t[1] === 1) || (t[0] === 112 && t[1] === 1) || (t[0] === 114 && t[1] === 6),
      )
      .map((t) => t[6])
      .join('|');
  }

  return {
    verified: surahCount === 114 && ayahCount === 6236 && sampleConcat.length > 40,
    edition: 'KFGQPC UthmanicHafs V2.2',
    surahCount,
    ayahCount,
    pageCount: 604,
    fingerprint: fnv1aHex(sampleConcat),
  };
}

function cleanTafsirHtml(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function getTafsirBySource(
  source: SelectedTafsirSource,
  ayah: QuranAyahRecord,
): Promise<{ text: string; cachedOffline: boolean; errorNotice?: string }> {
  if (source === 'muyassar') return { text: ayah.tafsirText, cachedOffline: true };
  const slugMap: Record<Exclude<SelectedTafsirSource, 'muyassar'>, string> = {
    saadi: 'ar-tafsir-as-saadi',
    ibn_kathir: 'ar-tafsir-ibn-kathir',
    baghawi: 'ar-tafsir-al-baghawi',
    tabari: 'ar-tafsir-al-tabari',
  };
  const slug = slugMap[source];
  await ensureQuranDatabaseReady();

  if (dbInstance && Platform.OS !== 'web') {
    try {
      const cached = await dbInstance.getFirstAsync<{ text: string }>(
        'SELECT text FROM extra_tafsir_cache WHERE source = ? AND surah = ? AND ayah = ?',
        [slug, ayah.surah, ayah.ayah],
      );
      if (cached?.text) return { text: cached.text, cachedOffline: true };
    } catch {
      // continue to fetch
    }
  }

  try {
    const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1.2.3/tafsir/${slug}/${ayah.surah}.json`;
    const ctrl = new AbortController();
    const tId = setTimeout(() => ctrl.abort(), 5000);
    let res: Response;
    try { res = await fetch(url, { signal: ctrl.signal }); } finally { clearTimeout(tId); }
    if (!res.ok) throw new Error('HTTP_FAIL');
    const data = (await res.json()) as { ayahs?: { ayah: number; text: string }[] };
    const list = Array.isArray(data.ayahs) ? data.ayahs : [];
    if (list.length === 0) throw new Error('EMPTY_TAFSIR');

    const activeDb = dbInstance;
    if (activeDb && Platform.OS !== 'web') {
      await activeDb.withTransactionAsync(async () => {
        for (const item of list) {
          const cleaned = cleanTafsirHtml(item.text ?? '');
          if (cleaned) {
            await activeDb.runAsync(
              'INSERT OR REPLACE INTO extra_tafsir_cache (source, surah, ayah, text) VALUES (?, ?, ?, ?)',
              [slug, ayah.surah, item.ayah, cleaned],
            );
          }
        }
      });
    }

    const target = list.find((item) => item.ayah === ayah.ayah);
    const finalTxt = target?.text ? cleanTafsirHtml(target.text) : '';
    if (!finalTxt) {
      return {
        text: ayah.tafsirText,
        cachedOffline: true,
        errorNotice: 'تعذر إيجاد نص هذه الآية في المصدر المختار؛ عُرض الميسر.',
      };
    }
    return { text: finalTxt, cachedOffline: true };
  } catch {
    return {
      text: ayah.tafsirText,
      cachedOffline: true,
      errorNotice: 'تعذر الاتصال الآن؛ يعمل التفسير الميسر المحفوظ على جهازك بالكامل.',
    };
  }
}

export function getSurahPageRange(surahNumber: number): { startPage: number; endPage: number } {
  const all = getAllSurahsMeta();
  const curr = all.find((s) => s.number === surahNumber);
  const next = all.find((s) => s.number === surahNumber + 1);
  const startPage = curr?.startPage ?? 1;
  const endPage = next ? Math.max(startPage, next.startPage) : 604;
  return { startPage, endPage };
}

export function getAyahPageNumber(surahNumber: number, ayahNumber: number): number {
  const key = `${surahNumber}:${ayahNumber}`;
  const cached = ayahPageLookupCache.get(key);
  if (typeof cached === 'number') return cached;

  const syncDb = getSyncDb();
  if (syncDb) {
    try {
      const row = syncDb.getFirstSync<{ page: number }>(
        'SELECT page FROM ayahs WHERE surah = ? AND ayah = ? LIMIT 1',
        [surahNumber, ayahNumber],
      );
      if (row && typeof row.page === 'number') {
        ayahPageLookupCache.set(key, row.page);
        return row.page;
      }
    } catch {
      // fallback
    }
  }

  const bundle = getBundle();
  for (const item of bundle.ayahs) {
    ayahPageLookupCache.set(`${item[0]}:${item[1]}`, item[2]);
  }
  return ayahPageLookupCache.get(key) ?? getSurahMeta(surahNumber).startPage;
}

export function getAyahRangeSync(
  surahNumber: number,
  startAyah: number,
  endAyah: number,
): QuranAyahRecord[] {
  const safeEnd = endAyah >= startAyah ? endAyah : startAyah;
  const key = `${surahNumber}:${startAyah}-${safeEnd}`;
  const cached = ayahRangeCache.get(key);
  if (cached) return cached;

  const syncDb = getSyncDb();
  if (syncDb) {
    try {
      const rows = syncDb.getAllSync<{
        surah: number; ayah: number; page: number; juz: number; hizb_quarter: number;
        sajda: number; uthmani_text: string; clean_text: string; tafsir_text: string;
      }>(
        'SELECT surah, ayah, page, juz, hizb_quarter, sajda, uthmani_text, clean_text, tafsir_text FROM ayahs WHERE surah = ? AND ayah >= ? AND ayah <= ? ORDER BY ayah ASC',
        [surahNumber, startAyah, safeEnd],
      );
      if (rows.length > 0) {
        const mapped = rows.map((r) =>
          buildRecord(
            r.surah, r.ayah, r.page, r.juz, r.hizb_quarter,
            r.sajda === 1, r.uthmani_text, r.clean_text, r.tafsir_text,
          ),
        );
        if (ayahRangeCache.size > 40) ayahRangeCache.clear();
        ayahRangeCache.set(key, mapped);
        return mapped;
      }
    } catch {
      // fallback
    }
  }

  const list = getBundle()
    .ayahs.filter((a) => a[0] === surahNumber && a[1] >= startAyah && a[1] <= safeEnd)
    .sort((a, b) => a[1] - b[1])
    .map((a) =>
      buildRecord(a[0], a[1], a[2], a[3], a[4], a[5] === 1, a[6], a[7], a[8]),
    );
  if (ayahRangeCache.size > 40) ayahRangeCache.clear();
  ayahRangeCache.set(key, list);
  return list;
}

export async function getTafsirCacheStatsAsync(): Promise<{ totalCachedAyahs: number }> {
  await ensureQuranDatabaseReady();
  if (!dbInstance || Platform.OS === 'web') return { totalCachedAyahs: 0 };
  const row = await dbInstance.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM extra_tafsir_cache');
  return { totalCachedAyahs: row?.cnt ?? 0 };
}

export async function clearExtraTafsirCacheAsync(): Promise<void> {
  await ensureQuranDatabaseReady();
  if (!dbInstance || Platform.OS === 'web') return;
  await dbInstance.runAsync('DELETE FROM extra_tafsir_cache');
}