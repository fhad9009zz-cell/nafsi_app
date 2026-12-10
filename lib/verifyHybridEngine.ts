import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { SAUDI_VERIFY_KB_ITEMS, SAUDI_VERIFY_KB_VERSION, type SaudiVerifyEntry, type VerifyCategory } from '@/data/saudiVerifyKb';
import { buildFtsPrefixQuery, normalizeArabicForSearch } from '@/lib/arabicNormalize';
import type { HadithGrade, QuranVerseRef } from '@/types/adhkar';

const VERIFY_DB_OPTIONS = { useNewConnection: true } as const;
const VERIFY_DB_NAME = 'nafsi_verify_v1.db';

export interface DorarHadithResult {
  id: string;
  matnAr: string;
  rawiAr: string;
  muhaddithAr: string;
  sourceAr: string;
  pageOrNumberAr: string;
  rulingAr: string;
  grade: HadithGrade;
}

export interface DorarHybridResponse {
  status: 'live' | 'cached' | 'empty' | 'offline_fallback';
  items: DorarHadithResult[];
  messageAr?: string;
}

const VERIFY_SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS verify_meta (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS saudi_kb (
  id TEXT PRIMARY KEY NOT NULL, category TEXT NOT NULL, sub_topic TEXT NOT NULL,
  title TEXT NOT NULL, summary TEXT NOT NULL, details TEXT NOT NULL,
  scholar_ref TEXT NOT NULL, official_url TEXT NOT NULL, grade TEXT NOT NULL,
  quran_ref_json TEXT, plain_text TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS dorar_cache (
  query_plain TEXT PRIMARY KEY NOT NULL, results_json TEXT NOT NULL, fetched_at_ms INTEGER NOT NULL
);
`;

const VERIFY_FTS_SQL = `
CREATE VIRTUAL TABLE IF NOT EXISTS saudi_kb_fts USING fts5(
  id UNINDEXED, category UNINDEXED, title_plain, body_plain,
  tokenize = 'unicode61 remove_diacritics 2'
);
`;

let verifyDbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let verifyReadyPromise: Promise<void> | null = null;
let verifyFtsReady = false;

async function getVerifyDb(): Promise<SQLite.SQLiteDatabase> {
  if (!verifyDbPromise) verifyDbPromise = SQLite.openDatabaseAsync(VERIFY_DB_NAME, VERIFY_DB_OPTIONS);
  return verifyDbPromise;
}

export async function ensureSaudiVerifyReady(): Promise<void> {
  if (verifyReadyPromise) return verifyReadyPromise;
  verifyReadyPromise = (async () => {
    const db = await getVerifyDb();
    await db.execAsync(VERIFY_SCHEMA_SQL);
    if (Platform.OS !== 'web') {
      try { await db.execAsync(VERIFY_FTS_SQL); verifyFtsReady = true; } catch { verifyFtsReady = false; }
    }
    const ver = await db.getFirstAsync<{ value: string }>('SELECT value FROM verify_meta WHERE key = ?', ['kb_version']);
    if (ver?.value === SAUDI_VERIFY_KB_VERSION) return;

    await db.withTransactionAsync(async () => {
      await db.execAsync('DELETE FROM saudi_kb;');
      if (verifyFtsReady) await db.execAsync('DELETE FROM saudi_kb_fts;');
      for (const item of SAUDI_VERIFY_KB_ITEMS) {
        const titlePlain = normalizeArabicForSearch(`${item.questionOrTitleAr} ${item.subTopicAr}`);
        const bodyPlain = normalizeArabicForSearch(`${item.summaryVerdictAr} ${item.evidenceDetailsAr} ${item.keywordsAr}`);
        await db.runAsync(
          'INSERT OR REPLACE INTO saudi_kb (id, category, sub_topic, title, summary, details, scholar_ref, official_url, grade, quran_ref_json, plain_text) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [item.id, item.category, item.subTopicAr, item.questionOrTitleAr, item.summaryVerdictAr, item.evidenceDetailsAr, item.scholarRefAr, item.officialUrl, item.grade, item.quranRef ? JSON.stringify(item.quranRef) : null, `${titlePlain} ${bodyPlain}`]
        );
        if (verifyFtsReady) {
          await db.runAsync('INSERT INTO saudi_kb_fts (id, category, title_plain, body_plain) VALUES (?, ?, ?, ?)', [item.id, item.category, titlePlain, bodyPlain]);
        }
      }
      await db.runAsync('INSERT OR REPLACE INTO verify_meta (key, value) VALUES (?, ?)', ['kb_version', SAUDI_VERIFY_KB_VERSION]);
    });
  })();
  return verifyReadyPromise;
}

interface KbRow {
  id: string; category: VerifyCategory; sub_topic: string; title: string;
  summary: string; details: string; scholar_ref: string; official_url: string;
  grade: HadithGrade; quran_ref_json: string | null;
}

function mapKbRow(r: KbRow): SaudiVerifyEntry {
  let qRef: QuranVerseRef | undefined;
  if (r.quran_ref_json) { try { qRef = JSON.parse(r.quran_ref_json) as QuranVerseRef; } catch { qRef = undefined; } }
  return {
    id: r.id, category: r.category, subTopicAr: r.sub_topic, questionOrTitleAr: r.title,
    summaryVerdictAr: r.summary, evidenceDetailsAr: r.details, scholarRefAr: r.scholar_ref,
    officialUrl: r.official_url, grade: r.grade, quranRef: qRef, keywordsAr: '',
  };
}

export async function searchSaudiKbOffline(rawQuery: string, category?: VerifyCategory): Promise<SaudiVerifyEntry[]> {
  await ensureSaudiVerifyReady();
  const db = await getVerifyDb();
  const q = normalizeArabicForSearch(rawQuery);
  if (!q) {
    const rows = category
      ? await db.getAllAsync<KbRow>('SELECT * FROM saudi_kb WHERE category = ?', [category])
      : await db.getAllAsync<KbRow>('SELECT * FROM saudi_kb');
    return rows.map(mapKbRow);
  }
  if (verifyFtsReady) {
    const fts = buildFtsPrefixQuery(q);
    if (fts) {
      try {
        const sql = category
          ? 'SELECT k.* FROM saudi_kb k JOIN saudi_kb_fts f ON k.id = f.id WHERE saudi_kb_fts MATCH ? AND k.category = ? LIMIT 30'
          : 'SELECT k.* FROM saudi_kb k JOIN saudi_kb_fts f ON k.id = f.id WHERE saudi_kb_fts MATCH ? LIMIT 30';
        const rows = category ? await db.getAllAsync<KbRow>(sql, [fts, category]) : await db.getAllAsync<KbRow>(sql, [fts]);
        if (rows.length > 0) return rows.map(mapKbRow);
      } catch { verifyFtsReady = false; }
    }
  }
  const like = `%${q}%`;
  const rows = category
    ? await db.getAllAsync<KbRow>('SELECT * FROM saudi_kb WHERE category = ? AND plain_text LIKE ? LIMIT 30', [category, like])
    : await db.getAllAsync<KbRow>('SELECT * FROM saudi_kb WHERE plain_text LIKE ? LIMIT 30', [like]);
  return rows.map(mapKbRow);
}

function decodeHtmlText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, '&')
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyDorarRuling(rulingAr: string): HadithGrade {
  const s = normalizeArabicForSearch(rulingAr);
  if (/(ضعيف|موضوع|باطل|منكر|لا يصح|غير صحيح|لا اصل|كذب|متروك|واه|شاذ)/.test(s)) return 'DAIF_WARNING';
  if (/(صحيح|ثابت|متفق عليه|اسناده صحيح|علي شرط)/.test(s) && !/حسن لغيره/.test(s)) return 'SAHIH_THABIT';
  if (/(حسن|صالح|مختلف|في اسناده|مقارب|صدوق|لين|له شواهد)/.test(s)) return 'HASAN_OR_DISPUTED';
  return 'HASAN_OR_DISPUTED';
}

function extractInfoField(infoText: string, label: string, nextLabels: string[]): string {
  const startIdx = infoText.indexOf(label);
  if (startIdx < 0) return '';
  const after = infoText.slice(startIdx + label.length);
  let endIdx = after.length;
  for (const nl of nextLabels) {
    const pos = after.indexOf(nl);
    if (pos >= 0 && pos < endIdx) endIdx = pos;
  }
  return after.slice(0, endIdx).trim();
}

function parseDorarHtmlResult(html: string): DorarHadithResult[] {
  const chunks = html.split(/<div[^>]*class=["']?hadith["']?[^>]*>/i).slice(1);
  const out: DorarHadithResult[] = [];
  const labels = ['الراوي:', 'المحدث:', 'المصدر:', 'الصفحة أو الرقم:', 'خلاصة حكم المحدث:', 'التخريج:'];
  for (let i = 0; i < chunks.length && out.length < 15; i += 1) {
    const chunk = chunks[i];
    const infoSplit = chunk.split(/<div[^>]*class=["']?hadith-info["']?[^>]*>/i);
    const matnAr = decodeHtmlText(infoSplit[0] ?? '').replace(/^\d+\s*-\s*/, '');
    const infoAr = decodeHtmlText(infoSplit[1] ?? '');
    if (!matnAr) continue;
    const rawiAr = extractInfoField(infoAr, 'الراوي:', labels) || 'غير مذكور';
    const muhaddithAr = extractInfoField(infoAr, 'المحدث:', labels) || 'غير مذكور';
    const sourceAr = extractInfoField(infoAr, 'المصدر:', labels) || 'موسوعة الدرر السنية';
    const pageOrNumberAr = extractInfoField(infoAr, 'الصفحة أو الرقم:', labels) || '—';
    const rulingAr = extractInfoField(infoAr, 'خلاصة حكم المحدث:', labels) || 'يُرجع لبيان المحدّث';
    out.push({
      id: `dorar_${i}_${matnAr.slice(0, 14)}`,
      matnAr,
      rawiAr,
      muhaddithAr,
      sourceAr,
      pageOrNumberAr,
      rulingAr,
      grade: classifyDorarRuling(rulingAr),
    });
  }
  return out;
}

export async function verifyHadithWithDorarHybrid(rawQuery: string): Promise<DorarHybridResponse> {
  await ensureSaudiVerifyReady();
  const trimmed = rawQuery.trim();
  const qPlain = normalizeArabicForSearch(trimmed);
  if (qPlain.length < 2) return { status: 'empty', items: [] };

  const db = await getVerifyDb();
  const cached = await db.getFirstAsync<{ results_json: string }>(
    'SELECT results_json FROM dorar_cache WHERE query_plain = ?',
    [qPlain]
  );
  if (cached?.results_json) {
    try {
      const items = JSON.parse(cached.results_json) as DorarHadithResult[];
      if (items.length > 0) return { status: 'cached', items };
    } catch { /* re-fetch */ }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const url = `https://dorar.net/dorar_api.json?skey=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('dorar_http');
    const json = (await res.json()) as { ahadith?: { result?: string } };
    const html = json?.ahadith?.result ?? '';
    const items = parseDorarHtmlResult(html);
    if (items.length > 0) {
      await db.runAsync(
        'INSERT OR REPLACE INTO dorar_cache (query_plain, results_json, fetched_at_ms) VALUES (?, ?, ?)',
        [qPlain, JSON.stringify(items), Date.now()]
      );
      return { status: 'live', items };
    }
    return { status: 'empty', items: [], messageAr: 'لم تُرصد نتائج مطابقة؛ جرّب كلمات مفتاحية أقصر من متن الحديث.' };
  } catch {
    return {
      status: 'offline_fallback',
      items: [],
      messageAr: 'تعذر الاتصال الآن؛ يعمل التطبيق بمحتواه المحفوظ بالكامل',
    };
  } finally {
    clearTimeout(timer);
  }
}
