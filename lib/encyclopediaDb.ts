import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { buildFtsPrefixQuery, normalizeArabicForSearch } from '@/lib/arabicNormalize';
import type {
  AsmaAllahEntry,
  AsmaLifeNeedKey,
  DhikrEntry,
  DhikrPeriod,
  DuaCategory,
  DuaEntry,
  EncyclopediaSearchHit,
  HadithGrade,
  PostPrayerVariant,
  QuranVerseRef,
  VisualSceneAnimationMode,
  VisualSceneAsset,
  WarningItem,
} from '@/types/adhkar';

const ENC_DB_OPTIONS = { useNewConnection: true } as const;
const DB_NAME = 'nafsi_encyclopedia_v1.db';

const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS meta_kv (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS asma_allah (
  id TEXT PRIMARY KEY NOT NULL,
  order_index INTEGER NOT NULL,
  name_diacritized TEXT NOT NULL,
  name_plain TEXT NOT NULL,
  source_type TEXT NOT NULL,
  evidence_text TEXT NOT NULL,
  evidence_ref TEXT NOT NULL,
  quran_ref_json TEXT,
  simple_meaning TEXT NOT NULL,
  life_duas_json TEXT NOT NULL,
  spiritual_fruit TEXT NOT NULL,
  pairing_json TEXT,
  is_annexed INTEGER NOT NULL DEFAULT 0,
  dispute_note TEXT
);

CREATE TABLE IF NOT EXISTS visual_scenes (
  id TEXT PRIMARY KEY NOT NULL,
  dhikr_id TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  hadith_basis TEXT NOT NULL,
  local_asset_path TEXT NOT NULL,
  dominant_hex TEXT NOT NULL,
  animation_mode TEXT NOT NULL,
  imagen4_prompt TEXT
);

CREATE TABLE IF NOT EXISTS duas (
  id TEXT PRIMARY KEY NOT NULL,
  category TEXT NOT NULL,
  sub_category TEXT NOT NULL,
  prophet_or_companion TEXT,
  surah_number INTEGER,
  ayah_range TEXT,
  quran_ref_json TEXT,
  title TEXT NOT NULL,
  text_diacritized TEXT NOT NULL,
  text_plain TEXT NOT NULL,
  grade TEXT NOT NULL,
  grade_details TEXT NOT NULL,
  attribution_status TEXT,
  source_ref TEXT NOT NULL,
  linked_asma_json TEXT NOT NULL,
  context_note TEXT
);

CREATE TABLE IF NOT EXISTS adhkar (
  id TEXT PRIMARY KEY NOT NULL,
  period TEXT NOT NULL,
  post_prayer_variant TEXT,
  title TEXT NOT NULL,
  text_diacritized TEXT NOT NULL,
  text_plain TEXT NOT NULL,
  repeat_count INTEGER NOT NULL,
  grade TEXT NOT NULL,
  grade_details TEXT NOT NULL,
  source_ref TEXT NOT NULL,
  quran_ref_json TEXT,
  visual_scene_id TEXT,
  virtue_note TEXT
);

CREATE TABLE IF NOT EXISTS warning_items (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  circulated_text TEXT NOT NULL,
  circulated_plain TEXT NOT NULL,
  grade TEXT NOT NULL,
  defect_reason TEXT NOT NULL,
  scholars_verdict TEXT NOT NULL,
  authentic_alternative_id TEXT,
  authentic_alternative_text TEXT NOT NULL,
  alternative_quran_ref_json TEXT
);
`;

const FTS_SQL = `
CREATE VIRTUAL TABLE IF NOT EXISTS encyclopedia_fts USING fts5(
  entity_type,
  entity_id UNINDEXED,
  title_plain,
  body_plain,
  tokenize = 'unicode61 remove_diacritics 2'
);
`;

export interface EncyclopediaSeedBundle {
  seedVersion: string;
  asmaList: readonly AsmaAllahEntry[];
  duasList: readonly DuaEntry[];
  adhkarList: readonly DhikrEntry[];
  scenesList: readonly VisualSceneAsset[];
  warningsList: readonly WarningItem[];
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;
let schemaPromise: Promise<void> | null = null;
let ftsSupported = false;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME, ENC_DB_OPTIONS);
  }
  return dbPromise;
}

export async function ensureEncyclopediaDbReady(): Promise<void> {
  if (schemaPromise) return schemaPromise;
  schemaPromise = (async () => {
    const db = await getDb();
    await db.execAsync(SCHEMA_SQL);
    if (Platform.OS !== 'web') {
      try {
        await db.execAsync(FTS_SQL);
        ftsSupported = true;
      } catch {
        ftsSupported = false;
      }
    }
  })();
  return schemaPromise;
}

function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function seedEncyclopediaIfNeeded(
  bundle: EncyclopediaSeedBundle
): Promise<boolean> {
  await ensureEncyclopediaDbReady();
  const db = await getDb();
  const existing = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM meta_kv WHERE key = ?',
    ['seed_version']
  );
  if (existing?.value === bundle.seedVersion) {
    return false;
  }

  await db.withTransactionAsync(async () => {
    await db.execAsync(
      'DELETE FROM asma_allah; DELETE FROM duas; DELETE FROM adhkar; DELETE FROM visual_scenes; DELETE FROM warning_items;'
    );
    if (ftsSupported) {
      await db.execAsync('DELETE FROM encyclopedia_fts;');
    }

    for (const s of bundle.scenesList) {
      await db.runAsync(
        'INSERT OR REPLACE INTO visual_scenes (id, dhikr_id, title_ar, hadith_basis, local_asset_path, dominant_hex, animation_mode, imagen4_prompt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          s.id,
          s.dhikrId,
          s.titleAr,
          s.hadithBasis,
          s.localAssetPath,
          s.dominantHex,
          s.animationMode,
          s.imagen4Prompt ?? null,
        ]
      );
    }

    for (const a of bundle.asmaList) {
      const namePlain = normalizeArabicForSearch(a.namePlain || a.nameDiacritized);
      const bodyPlain = normalizeArabicForSearch(
        `${a.simpleMeaning} ${a.spiritualFruit} ${a.evidenceText} ${Object.values(a.lifeApplicationDuas).join(' ')}`
      );
      await db.runAsync(
        'INSERT OR REPLACE INTO asma_allah (id, order_index, name_diacritized, name_plain, source_type, evidence_text, evidence_ref, quran_ref_json, simple_meaning, life_duas_json, spiritual_fruit, pairing_json, is_annexed, dispute_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          a.id,
          a.orderIndex,
          a.nameDiacritized,
          namePlain,
          a.sourceType,
          a.evidenceText,
          a.evidenceRef,
          a.quranRef ? JSON.stringify(a.quranRef) : null,
          a.simpleMeaning,
          JSON.stringify(a.lifeApplicationDuas),
          a.spiritualFruit,
          a.pairing ? JSON.stringify(a.pairing) : null,
          a.isAnnexedName ? 1 : 0,
          a.disputeNote ?? null,
        ]
      );
      if (ftsSupported) {
        await db.runAsync(
          'INSERT INTO encyclopedia_fts (entity_type, entity_id, title_plain, body_plain) VALUES (?, ?, ?, ?)',
          ['ASMA', a.id, namePlain, bodyPlain]
        );
      }
    }

    for (const d of bundle.duasList) {
      const titlePlain = normalizeArabicForSearch(d.title);
      const bodyPlain = normalizeArabicForSearch(`${d.textPlain || d.textDiacritized} ${d.subCategory}`);
      await db.runAsync(
        'INSERT OR REPLACE INTO duas (id, category, sub_category, prophet_or_companion, surah_number, ayah_range, quran_ref_json, title, text_diacritized, text_plain, grade, grade_details, attribution_status, source_ref, linked_asma_json, context_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          d.id,
          d.category,
          d.subCategory,
          d.prophetOrCompanionName ?? null,
          d.surahNumber ?? null,
          d.ayahRange ?? null,
          d.quranRef ? JSON.stringify(d.quranRef) : null,
          d.title,
          d.textDiacritized,
          normalizeArabicForSearch(d.textPlain || d.textDiacritized),
          d.grade,
          d.gradeDetails,
          d.attributionStatus ?? null,
          d.sourceRef,
          JSON.stringify(d.linkedAsmaIds),
          d.contextOrSecretOfAcceptance ?? null,
        ]
      );
      if (ftsSupported) {
        await db.runAsync(
          'INSERT INTO encyclopedia_fts (entity_type, entity_id, title_plain, body_plain) VALUES (?, ?, ?, ?)',
          ['DUA', d.id, titlePlain, bodyPlain]
        );
      }
    }

    for (const z of bundle.adhkarList) {
      const titlePlain = normalizeArabicForSearch(z.title);
      const bodyPlain = normalizeArabicForSearch(z.textPlain || z.textDiacritized);
      await db.runAsync(
        'INSERT OR REPLACE INTO adhkar (id, period, post_prayer_variant, title, text_diacritized, text_plain, repeat_count, grade, grade_details, source_ref, quran_ref_json, visual_scene_id, virtue_note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          z.id,
          z.period,
          z.postPrayerVariant ?? null,
          z.title,
          z.textDiacritized,
          bodyPlain,
          z.repeatCount,
          z.grade,
          z.gradeDetails,
          z.sourceRef,
          z.quranRef ? JSON.stringify(z.quranRef) : null,
          z.visualSceneId,
          z.virtueNote ?? null,
        ]
      );
      if (ftsSupported) {
        await db.runAsync(
          'INSERT INTO encyclopedia_fts (entity_type, entity_id, title_plain, body_plain) VALUES (?, ?, ?, ?)',
          ['DHIKR', z.id, titlePlain, bodyPlain]
        );
      }
    }

    for (const w of bundle.warningsList) {
      const titlePlain = normalizeArabicForSearch(w.misconceptionTitle);
      const circulatedPlain = normalizeArabicForSearch(w.circulatedText);
      await db.runAsync(
        'INSERT OR REPLACE INTO warning_items (id, title, circulated_text, circulated_plain, grade, defect_reason, scholars_verdict, authentic_alternative_id, authentic_alternative_text, alternative_quran_ref_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          w.id,
          w.misconceptionTitle,
          w.circulatedText,
          circulatedPlain,
          w.grade,
          w.defectReason,
          w.scholarsVerdict,
          w.authenticAlternativeId ?? null,
          w.authenticAlternativeText,
          w.alternativeQuranRef ? JSON.stringify(w.alternativeQuranRef) : null,
        ]
      );
      if (ftsSupported) {
        await db.runAsync(
          'INSERT INTO encyclopedia_fts (entity_type, entity_id, title_plain, body_plain) VALUES (?, ?, ?, ?)',
          ['WARNING', w.id, titlePlain, `${circulatedPlain} ${normalizeArabicForSearch(w.authenticAlternativeText)}`]
        );
      }
    }

    await db.runAsync(
      'INSERT OR REPLACE INTO meta_kv (key, value) VALUES (?, ?)',
      ['seed_version', bundle.seedVersion]
    );
  });

  return true;
}

interface AsmaRow {
  id: string;
  order_index: number;
  name_diacritized: string;
  name_plain: string;
  source_type: 'QURAN' | 'SUNNAH' | 'BOTH';
  evidence_text: string;
  evidence_ref: string;
  quran_ref_json: string | null;
  simple_meaning: string;
  life_duas_json: string;
  spiritual_fruit: string;
  pairing_json: string | null;
  is_annexed: number;
  dispute_note: string | null;
}

interface DuaRow {
  id: string;
  category: DuaCategory;
  sub_category: string;
  prophet_or_companion: string | null;
  surah_number: number | null;
  ayah_range: string | null;
  quran_ref_json: string | null;
  title: string;
  text_diacritized: string;
  text_plain: string;
  grade: HadithGrade;
  grade_details: string;
  attribution_status: 'MARFU' | 'MAWQUF' | 'QURAN' | null;
  source_ref: string;
  linked_asma_json: string;
  context_note: string | null;
}

interface DhikrRow {
  id: string;
  period: DhikrPeriod;
  post_prayer_variant: PostPrayerVariant | null;
  title: string;
  text_diacritized: string;
  text_plain: string;
  repeat_count: number;
  grade: HadithGrade;
  grade_details: string;
  source_ref: string;
  quran_ref_json: string | null;
  visual_scene_id: string | null;
  virtue_note: string | null;
}

interface WarningRow {
  id: string;
  title: string;
  circulated_text: string;
  grade: 'HASAN_OR_DISPUTED' | 'DAIF_WARNING';
  defect_reason: string;
  scholars_verdict: string;
  authentic_alternative_id: string | null;
  authentic_alternative_text: string;
  alternative_quran_ref_json: string | null;
}

interface SceneRow {
  id: string;
  dhikr_id: string;
  title_ar: string;
  hadith_basis: string;
  local_asset_path: string;
  dominant_hex: string;
  animation_mode: VisualSceneAnimationMode;
  imagen4_prompt: string | null;
}

const EMPTY_LIFE_DUAS: Record<AsmaLifeNeedKey, string> = {
  distress: '',
  provision: '',
  marriage_family: '',
  guidance: '',
  concealment: '',
  healing: '',
  repentance: '',
  parents_kin: '',
  knowledge_work: '',
  victory_justice: '',
  travel_safety: '',
  gratitude: '',
};

export async function getAllAsmaFromDb(): Promise<AsmaAllahEntry[]> {
  await ensureEncyclopediaDbReady();
  const db = await getDb();
  const rows = await db.getAllAsync<AsmaRow>(
    'SELECT * FROM asma_allah ORDER BY order_index ASC'
  );
  return rows.map((r) => ({
    id: r.id,
    orderIndex: r.order_index,
    nameDiacritized: r.name_diacritized,
    namePlain: r.name_plain,
    sourceType: r.source_type,
    evidenceText: r.evidence_text,
    evidenceRef: r.evidence_ref,
    quranRef: safeJsonParse<QuranVerseRef | undefined>(r.quran_ref_json, undefined),
    simpleMeaning: r.simple_meaning,
    lifeApplicationDuas: safeJsonParse(r.life_duas_json, EMPTY_LIFE_DUAS),
    spiritualFruit: r.spiritual_fruit,
    pairing: safeJsonParse(r.pairing_json, undefined),
    isAnnexedName: r.is_annexed === 1,
    disputeNote: r.dispute_note ?? undefined,
  }));
}

export async function getDuasFromDb(category?: DuaCategory): Promise<DuaEntry[]> {
  await ensureEncyclopediaDbReady();
  const db = await getDb();
  const rows = category
    ? await db.getAllAsync<DuaRow>('SELECT * FROM duas WHERE category = ?', [category])
    : await db.getAllAsync<DuaRow>('SELECT * FROM duas');
  return rows.map((r) => ({
    id: r.id,
    category: r.category,
    subCategory: r.sub_category,
    prophetOrCompanionName: r.prophet_or_companion ?? undefined,
    surahNumber: r.surah_number ?? undefined,
    ayahRange: r.ayah_range ?? undefined,
    quranRef: safeJsonParse<QuranVerseRef | undefined>(r.quran_ref_json, undefined),
    title: r.title,
    textDiacritized: r.text_diacritized,
    textPlain: r.text_plain,
    grade: r.grade,
    gradeDetails: r.grade_details,
    attributionStatus: r.attribution_status ?? undefined,
    sourceRef: r.source_ref,
    linkedAsmaIds: safeJsonParse<string[]>(r.linked_asma_json, []),
    contextOrSecretOfAcceptance: r.context_note ?? undefined,
  }));
}

export async function getAdhkarFromDb(period?: DhikrPeriod): Promise<DhikrEntry[]> {
  await ensureEncyclopediaDbReady();
  const db = await getDb();
  const rows = period
    ? await db.getAllAsync<DhikrRow>('SELECT * FROM adhkar WHERE period = ?', [period])
    : await db.getAllAsync<DhikrRow>('SELECT * FROM adhkar');
  return rows.map((r) => ({
    id: r.id,
    period: r.period,
    postPrayerVariant: r.post_prayer_variant ?? undefined,
    title: r.title,
    textDiacritized: r.text_diacritized,
    textPlain: r.text_plain,
    repeatCount: r.repeat_count,
    grade: r.grade,
    gradeDetails: r.grade_details,
    sourceRef: r.source_ref,
    quranRef: safeJsonParse<QuranVerseRef | undefined>(r.quran_ref_json, undefined),
    visualSceneId: r.visual_scene_id ?? '',
    useFingerCounting: true as const,
    virtueNote: r.virtue_note ?? undefined,
  }));
}

export async function getWarningsFromDb(): Promise<WarningItem[]> {
  await ensureEncyclopediaDbReady();
  const db = await getDb();
  const rows = await db.getAllAsync<WarningRow>('SELECT * FROM warning_items');
  return rows.map((r) => ({
    id: r.id,
    misconceptionTitle: r.title,
    circulatedText: r.circulated_text,
    grade: r.grade,
    defectReason: r.defect_reason,
    scholarsVerdict: r.scholars_verdict,
    authenticAlternativeId: r.authentic_alternative_id ?? undefined,
    authenticAlternativeText: r.authentic_alternative_text,
    alternativeQuranRef: safeJsonParse<QuranVerseRef | undefined>(
      r.alternative_quran_ref_json,
      undefined
    ),
  }));
}

export async function getVisualScenesFromDb(): Promise<VisualSceneAsset[]> {
  await ensureEncyclopediaDbReady();
  const db = await getDb();
  const rows = await db.getAllAsync<SceneRow>('SELECT * FROM visual_scenes');
  return rows.map((r) => ({
    id: r.id,
    dhikrId: r.dhikr_id,
    titleAr: r.title_ar,
    hadithBasis: r.hadith_basis,
    localAssetPath: r.local_asset_path,
    dominantHex: r.dominant_hex,
    animationMode: r.animation_mode,
    imagen4Prompt: r.imagen4_prompt ?? undefined,
  }));
}

export async function searchEncyclopediaOffline(
  rawQuery: string,
  limit = 40
): Promise<EncyclopediaSearchHit[]> {
  await ensureEncyclopediaDbReady();
  const normalized = normalizeArabicForSearch(rawQuery);
  if (!normalized) return [];
  const db = await getDb();
  const hits: EncyclopediaSearchHit[] = [];

  if (ftsSupported) {
    const ftsQuery = buildFtsPrefixQuery(normalized);
    if (ftsQuery) {
      try {
        const rows = await db.getAllAsync<{
          entity_type: 'ASMA' | 'DUA' | 'DHIKR' | 'WARNING';
          entity_id: string;
        }>(
          'SELECT entity_type, entity_id FROM encyclopedia_fts WHERE encyclopedia_fts MATCH ? LIMIT ?',
          [ftsQuery, limit]
        );
        const byType = new Map<string, Set<string>>();
        for (const r of rows) {
          if (!byType.has(r.entity_type)) byType.set(r.entity_type, new Set());
          byType.get(r.entity_type)?.add(r.entity_id);
        }
        const [asma, duas, adhkar, warnings] = await Promise.all([
          byType.has('ASMA') ? getAllAsmaFromDb() : Promise.resolve([]),
          byType.has('DUA') ? getDuasFromDb() : Promise.resolve([]),
          byType.has('DHIKR') ? getAdhkarFromDb() : Promise.resolve([]),
          byType.has('WARNING') ? getWarningsFromDb() : Promise.resolve([]),
        ]);
        for (const a of asma) {
          if (byType.get('ASMA')?.has(a.id)) {
            hits.push({
              entityType: 'ASMA',
              entityId: a.id,
              title: a.nameDiacritized,
              subtitle: a.simpleMeaning,
              grade: a.disputeNote ? 'HASAN_OR_DISPUTED' : 'SAHIH_THABIT',
              quranRef: a.quranRef,
            });
          }
        }
        for (const d of duas) {
          if (byType.get('DUA')?.has(d.id)) {
            hits.push({
              entityType: 'DUA',
              entityId: d.id,
              title: d.title,
              subtitle: d.textDiacritized,
              grade: d.grade,
              quranRef: d.quranRef,
            });
          }
        }
        for (const z of adhkar) {
          if (byType.get('DHIKR')?.has(z.id)) {
            hits.push({
              entityType: 'DHIKR',
              entityId: z.id,
              title: z.title,
              subtitle: z.textDiacritized,
              grade: z.grade,
              quranRef: z.quranRef,
            });
          }
        }
        for (const w of warnings) {
          if (byType.get('WARNING')?.has(w.id)) {
            hits.push({
              entityType: 'WARNING',
              entityId: w.id,
              title: w.misconceptionTitle,
              subtitle: w.authenticAlternativeText,
              grade: w.grade,
              quranRef: w.alternativeQuranRef,
            });
          }
        }
        return hits.slice(0, limit);
      } catch {
        ftsSupported = false;
      }
    }
  }

  const pattern = `%${normalized}%`;
  const asmaLike = await db.getAllAsync<AsmaRow>(
    'SELECT * FROM asma_allah WHERE name_plain LIKE ? OR simple_meaning LIKE ? LIMIT ?',
    [pattern, pattern, limit]
  );
  for (const a of asmaLike) {
    hits.push({
      entityType: 'ASMA',
      entityId: a.id,
      title: a.name_diacritized,
      subtitle: a.simple_meaning,
      grade: a.dispute_note ? 'HASAN_OR_DISPUTED' : 'SAHIH_THABIT',
      quranRef: safeJsonParse<QuranVerseRef | undefined>(a.quran_ref_json, undefined),
    });
  }
  const duasLike = await db.getAllAsync<DuaRow>(
    'SELECT * FROM duas WHERE text_plain LIKE ? OR title LIKE ? LIMIT ?',
    [pattern, pattern, limit]
  );
  for (const d of duasLike) {
    hits.push({
      entityType: 'DUA',
      entityId: d.id,
      title: d.title,
      subtitle: d.text_diacritized,
      grade: d.grade,
      quranRef: safeJsonParse<QuranVerseRef | undefined>(d.quran_ref_json, undefined),
    });
  }
  return hits.slice(0, limit);
}
