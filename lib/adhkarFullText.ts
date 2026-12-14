import { getAyahRangeSync } from '@/lib/quranDb';
import type { DhikrEntry } from '@/types/adhkar';

const MUAWWIDHAT_IDS = new Set(['m_muawidhat', 'e_muawidhat', 's_nafth']);

export function resolveFullDhikrText(item: DhikrEntry): string | null {
  if (MUAWWIDHAT_IDS.has(item.id)) {
    const s112 = getAyahRangeSync(112, 1, 4).map((a) => `${a.uthmaniText} (${a.ayah})`).join(' ');
    const s113 = getAyahRangeSync(113, 1, 5).map((a) => `${a.uthmaniText} (${a.ayah})`).join(' ');
    const s114 = getAyahRangeSync(114, 1, 6).map((a) => `${a.uthmaniText} (${a.ayah})`).join(' ');
    const combined = [
      s112 ? `سورة الإخلاص: ${s112}` : '',
      s113 ? `سورة الفلق: ${s113}` : '',
      s114 ? `سورة الناس: ${s114}` : '',
    ].filter(Boolean).join('\n\n');
    return combined || null;
  }
  const q = item.quranRef;
  if (q) {
    const endAyah = q.ayahEnd ?? (q.surah === 109 ? 6 : q.ayah);
    const ayahs = getAyahRangeSync(q.surah, q.ayah, Math.min(q.ayah + 15, endAyah));
    if (ayahs.length > 0) {
      const joined = ayahs.map((a) => `${a.uthmaniText} (${a.ayah})`).join(' ');
      return endAyah > q.ayah + 15 ? `${joined} ... (أكمل قراءة السورة كاملة في مصحف المدينة أدناه)` : joined;
    }
  }
  if (item.proofTextAr && item.proofTextAr.length > item.textDiacritized.length + 25) {
    return item.proofTextAr;
  }
  return null;
}
