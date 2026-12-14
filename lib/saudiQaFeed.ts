import { MAJALIS_QUESTIONS_BANK, type QaCategoryId } from '@/data/majalisQuestionBank';
import type { CategoryStat } from '@/store/useMajalisStatsStore';

export const QA_BADGES_DEF = [
  { id: 'first_step', titleAr: 'طالب العلم', descAr: 'أكملت أول جولة معرفية', target: 1 },
  { id: 'streak_5', titleAr: 'ثبات الخمس', descAr: '٥ إجابات متتالية بلا خطأ', target: 5 },
  { id: 'master_80', titleAr: 'إتقان ٨٠٪', descAr: 'إتقان ٨٠٪ في جولة من ١٠ أسئلة', target: 80 },
  { id: 'streak_10', titleAr: 'نجم السلسلة', descAr: '١٠ إجابات صحيحة متتالية', target: 10 },
  { id: 'scholar_50', titleAr: 'متفقه بالعلم', descAr: '٥٠ إجابة صحيحة موثقة', target: 50 },
  { id: 'explorer_40', titleAr: 'جامع الدرر', descAr: 'استكشاف ٤٠ سؤالاً من المكتبة', target: 40 },
] as const;

export function pickWeakestSaudiCategory(stats: Record<string, CategoryStat>): { cat: QaCategoryId; labelAr: string } {
  const labels: Record<string, string> = {
    quran_aqeedah: 'القرآن والعقيدة', fiqh_seerah: 'الفقه والسيرة',
    tajweed_waqf: 'التجويد والوقف', verify_hadith: 'فحص المرويات',
    debates_hikmah: 'رد الشبهات', prophets_wits: 'فطنة الأنبياء', visual_riddles: 'الألغاز الرمزية',
  };
  let best: string = 'debates_hikmah'; let minAcc = 2;
  for (const k of Object.keys(labels)) {
    const s = stats[k];
    const acc = s && s.answered > 0 ? s.correct / s.answered : -1;
    if (acc < minAcc) { minAcc = acc; best = k; }
  }
  return { cat: best as QaCategoryId, labelAr: labels[best] ?? 'رد الشبهات' };
}

export async function fetchSaudiLiveGuidanceTipAsync(queryAr: string): Promise<{ text: string; source: string } | null> {
  const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch('https://dorar.net/dorar_api.json?skey=' + encodeURIComponent(queryAr), { signal: ctrl.signal });
    if (!res.ok) return null;
    const raw = await res.text();
    const cleaned = raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length < 30) return null;
    const idx = cleaned.indexOf('حديث');
    return { text: cleaned.slice(Math.max(0, idx), Math.max(0, idx) + 220), source: 'بوابة الدرر السنية (تحقق مباشر)' };
  } catch { return null; } finally { clearTimeout(tm); }
}

export function getDailyQuestionCount(): number { return MAJALIS_QUESTIONS_BANK.length; }
