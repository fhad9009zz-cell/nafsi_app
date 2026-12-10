import { ADHKAR_DAILY_ENTRIES } from '@/data/adhkarDaily';
import { ASMA_ALLAH_99 } from '@/data/asmaAllah';
import { ALL_DUAS_ENCYCLOPEDIA } from '@/data/duasEncyclopedia';
import { useEncyclopediaStore } from '@/store/useEncyclopediaStore';
import type { AsmaAllahEntry, DhikrEntry, DuaEntry, QuranVerseRef } from '@/types/adhkar';

export interface AyahEncyclopediaLinks {
  asma: AsmaAllahEntry[];
  duas: DuaEntry[];
  adhkar: DhikrEntry[];
  hasAny: boolean;
}

function matchesVerseRef(ref: QuranVerseRef | undefined, surah: number, ayah: number): boolean {
  if (!ref || ref.surah !== surah) return false;
  const end = ref.ayahEnd ?? ref.ayah;
  return ayah >= ref.ayah && ayah <= end;
}

export function getEncyclopediaLinksForAyah(
  surah: number,
  ayah: number
): AyahEncyclopediaLinks {
  const asma = ASMA_ALLAH_99.filter((a) => matchesVerseRef(a.quranRef, surah, ayah));
  const duas = ALL_DUAS_ENCYCLOPEDIA.filter((d) => matchesVerseRef(d.quranRef, surah, ayah));
  const adhkar = ADHKAR_DAILY_ENTRIES.filter((z) => matchesVerseRef(z.quranRef, surah, ayah));
  return {
    asma,
    duas,
    adhkar,
    hasAny: asma.length > 0 || duas.length > 0 || adhkar.length > 0,
  };
}

export function prepareQuranJumpAndReturn(
  ref: QuranVerseRef,
  titleAr: string,
  sourceRoute: '/duas' | '/tasbih' | '/modesty' | '/gaze' | '/ruqyah' | '/dreams' | '/prophets' | '/verify'
): { surah: string; ayah: string; page?: string } {
  useEncyclopediaStore.getState().setQuranReturnContext({
    titleAr,
    sourceRoute,
    surah: ref.surah,
    ayah: ref.ayah,
    useRouterBack: true,
  });
  const params: { surah: string; ayah: string; page?: string } = {
    surah: String(ref.surah),
    ayah: String(ref.ayah),
  };
  if (typeof ref.page === 'number' && ref.page >= 1 && ref.page <= 604) {
    params.page = String(ref.page);
  }
  return params;
}
