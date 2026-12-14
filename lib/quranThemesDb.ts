import * as SQLite from 'expo-sqlite';
import { Platform } from 'react-native';
import { resolveThematicHighlightAlpha } from '@/data/waqfGlossary';
import type { ThematicIntensityMode } from '@/types/quran';

export type ThematicSchemeType = 'general_axes' | 'aysar_tafasir' | 'thematic_mushaf';

export interface ThematicSchemeGuideItem {
  id: ThematicSchemeType;
  titleAr: string;
  scopeAr: string;
  differenceAr: string;
}

export const THEMATIC_SCHEME_GUIDE: readonly ThematicSchemeGuideItem[] = [
  {
    id: 'general_axes',
    titleAr: 'المحاور الستة العامة',
    scopeAr: 'تصنيف موضوعي شمولي لمقاصد السور الكبرى (العقيدة، التشريع، القصص، الرقائق، البشارات والنذر، الدعاء).',
    differenceAr: 'يعرض الإطار العام لموضوع السورة دون تقطيع الآيات التفصيلي.',
  },
  {
    id: 'aysar_tafasir',
    titleAr: 'أيسر التفاسير (المقاطع الإجمالية)',
    scopeAr: 'تجميع الآيات ذات المعنى الواحد في مقاطع واضحة مستخلصة من أيسر التفاسير.',
    differenceAr: 'يركّز على المعنى التفسيري المجمّل لكل مقطع قرآني طويل نسبياً.',
  },
  {
    id: 'thematic_mushaf',
    titleAr: 'المصحف الموضوعي التفصيلي',
    scopeAr: 'تلوين دقيق لمجموعات الآيات المتقاربة موضوعياً داخل الصفحة الواحدة.',
    differenceAr: 'يميز الانتقالات الموضوعية السريعة بين بضع آيات وأخرى أثناء التلاوة.',
  },
];

export interface QuranThemeRange {
  surahId: number;
  startAyah: number;
  endAyah: number;
  topicTitle: string;
  schemeType: Exclude<ThematicSchemeType, 'general_axes'>;
  colorSlot: 0 | 1 | 2 | 3 | 4;
}

const SLOT_RGBS = ['94, 140, 114', '200, 164, 93', '107, 163, 190', '155, 130, 185', '194, 128, 108'] as const;
export function resolveThematicSlotBg(slot: 0 | 1 | 2 | 3 | 4, isNight: boolean, intensity: ThematicIntensityMode = 'auto', paperBgHex = ''): string {
  return `rgba(${SLOT_RGBS[slot] ?? SLOT_RGBS[0]}, ${resolveThematicHighlightAlpha(isNight, intensity, paperBgHex)})`;
}
export const THEMATIC_PASTEL_SLOTS: readonly { dayBg: string; nightBg: string; labelHex: string }[] = [
  { dayBg: 'rgba(94, 140, 114, 0.20)', nightBg: 'rgba(94, 140, 114, 0.22)', labelHex: '#4E7D63' },
  { dayBg: 'rgba(200, 164, 93, 0.20)', nightBg: 'rgba(200, 164, 93, 0.22)', labelHex: '#A6833A' },
  { dayBg: 'rgba(107, 163, 190, 0.20)', nightBg: 'rgba(107, 163, 190, 0.22)', labelHex: '#4A829D' },
  { dayBg: 'rgba(155, 130, 185, 0.19)', nightBg: 'rgba(155, 130, 185, 0.21)', labelHex: '#7A5E9E' },
  { dayBg: 'rgba(194, 128, 108, 0.19)', nightBg: 'rgba(194, 128, 108, 0.21)', labelHex: '#A35E49' },
];

const INITIAL_VERIFIED_THEMES: readonly QuranThemeRange[] = [
  { surahId: 1, startAyah: 1, endAyah: 4, topicTitle: 'الثناء على الله وتمجيده وإثبات الربوبية', schemeType: 'thematic_mushaf', colorSlot: 0 },
  { surahId: 1, startAyah: 5, endAyah: 7, topicTitle: 'إفراد الله بالعبادة وطلب الهداية للصراط المستقيم', schemeType: 'thematic_mushaf', colorSlot: 1 },
  { surahId: 1, startAyah: 1, endAyah: 7, topicTitle: 'أم القرآن: التوحيد والعبادة والدعاء (أيسر التفاسير)', schemeType: 'aysar_tafasir', colorSlot: 0 },
  { surahId: 2, startAyah: 1, endAyah: 5, topicTitle: 'صفات المؤمنين المتقين وفلاحهم', schemeType: 'thematic_mushaf', colorSlot: 0 },
  { surahId: 2, startAyah: 6, endAyah: 7, topicTitle: 'حال الكافرين المعرضين وختم قلوبهم', schemeType: 'thematic_mushaf', colorSlot: 4 },
  { surahId: 2, startAyah: 8, endAyah: 20, topicTitle: 'خصال المنافقين وأمثالهم في القرآن', schemeType: 'thematic_mushaf', colorSlot: 2 },
  { surahId: 2, startAyah: 1, endAyah: 20, topicTitle: 'أقسام الناس الثلاثة تجاه الهداية (أيسر التفاسير)', schemeType: 'aysar_tafasir', colorSlot: 1 },
  { surahId: 112, startAyah: 1, endAyah: 4, topicTitle: 'إخلاص التوحيد وتنزيه الله عن الشبيه والند', schemeType: 'thematic_mushaf', colorSlot: 0 },
  { surahId: 113, startAyah: 1, endAyah: 5, topicTitle: 'الاستعاذة بالله من شرور الليل والسحر والحسد', schemeType: 'thematic_mushaf', colorSlot: 3 },
  { surahId: 114, startAyah: 1, endAyah: 6, topicTitle: 'الاعتصام برب الناس من وساوس الخناس', schemeType: 'thematic_mushaf', colorSlot: 2 },
];

let themesDb: SQLite.SQLiteDatabase | null = null;
let readyPromise: Promise<void> | null = null;
const memoryFallbackThemes = [...INITIAL_VERIFIED_THEMES];

export async function ensureQuranThemesTableAsync(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    const db = await SQLite.openDatabaseAsync('nafsi_quran_v2.db', { useNewConnection: true });
    themesDb = db;
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS quran_themes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        surah_id INTEGER NOT NULL,
        start_ayah INTEGER NOT NULL,
        end_ayah INTEGER NOT NULL,
        topic_title TEXT NOT NULL,
        scheme_type TEXT NOT NULL,
        color_slot INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_quran_themes_lookup ON quran_themes(scheme_type, surah_id, start_ayah, end_ayah);
    `);
    const row = await db.getFirstAsync<{ cnt: number }>('SELECT COUNT(*) as cnt FROM quran_themes');
    if (!row || row.cnt === 0) {
      await db.withTransactionAsync(async () => {
        for (const t of INITIAL_VERIFIED_THEMES) {
          await db.runAsync(
            'INSERT INTO quran_themes (surah_id, start_ayah, end_ayah, topic_title, scheme_type, color_slot) VALUES (?, ?, ?, ?, ?, ?)',
            [t.surahId, t.startAyah, t.endAyah, t.topicTitle, t.schemeType, t.colorSlot]
          );
        }
      });
    }
  })().catch(() => { themesDb = null; });
  return readyPromise;
}

export async function getPageThemesMapAsync(
  surahIds: number[],
  schemeType: Exclude<ThematicSchemeType, 'general_axes'>
): Promise<QuranThemeRange[]> {
  if (surahIds.length === 0) return [];
  await ensureQuranThemesTableAsync();
  if (!themesDb || Platform.OS === 'web') {
    return memoryFallbackThemes.filter((t) => t.schemeType === schemeType && surahIds.includes(t.surahId));
  }
  try {
    const ph = surahIds.map(() => '?').join(',');
    const rows = await themesDb.getAllAsync<{
      surah_id: number; start_ayah: number; end_ayah: number; topic_title: string; scheme_type: string; color_slot: number;
    }>(
      `SELECT surah_id, start_ayah, end_ayah, topic_title, scheme_type, color_slot FROM quran_themes WHERE scheme_type = ? AND surah_id IN (${ph})`,
      [schemeType, ...surahIds]
    );
    return rows.map((r) => ({
      surahId: r.surah_id,
      startAyah: r.start_ayah,
      endAyah: r.end_ayah,
      topicTitle: r.topic_title,
      schemeType,
      colorSlot: (Math.abs(r.color_slot) % 5) as 0 | 1 | 2 | 3 | 4,
    }));
  } catch {
    return memoryFallbackThemes.filter((t) => t.schemeType === schemeType && surahIds.includes(t.surahId));
  }
}

export function findThemeRangeForAyah(
  ranges: readonly QuranThemeRange[],
  surahId: number,
  ayahNum: number
): QuranThemeRange | null {
  return ranges.find((r) => r.surahId === surahId && ayahNum >= r.startAyah && ayahNum <= r.endAyah) ?? null;
}
