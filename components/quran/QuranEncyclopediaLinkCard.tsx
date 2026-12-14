import { useRouter } from 'expo-router';
import { ArrowUpLeft, HandHeart, Sparkles } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useMushafModalTheme as useNafsiTheme } from '@/components/quran/QuranMushafThemes';
import {
  DISCOVERY_MODESTY_QURAN_ANCHORS,
  DISCOVERY_RUQYAH_PRESCRIPTION,
  DISCOVERY_SIHR_FOUNDATIONS,
} from '@/data/discoveryShieldData';
import { DREAM_QURAN_MODELS } from '@/data/dreamEtiquetteData';
import { PROPHETS_QURAN_TIMELINE } from '@/data/prophetsEncyclopediaData';
import { getEncyclopediaLinksForAyah } from '@/lib/quranEncyclopediaBridge';
import type { QuranThemeCategory } from '@/types/quran';

interface QuranEncyclopediaLinkCardProps {
  surah: number;
  ayah: number;
  themeCategory?: QuranThemeCategory;
  onCloseSheet: () => void;
}

const GAZE_ANCHOR_IDS = new Set(['mod_q_noor_30', 'mod_q_yusuf_23', 'mod_q_qasas_25']);

export function QuranEncyclopediaLinkCard({ surah, ayah, themeCategory, onCloseSheet }: QuranEncyclopediaLinkCardProps) {
  const theme = useNafsiTheme();
  const router = useRouter();
  const links = useMemo(() => getEncyclopediaLinksForAyah(surah, ayah), [surah, ayah]);

  const sectionLinks = useMemo(() => {
    const out: { labelAr: string; pathname: string; params?: Record<string, string> }[] = [];
    const matchRange = (s: number, a: number, end?: number) => s === surah && ayah >= a && ayah <= (end ?? a);

    const prophet = PROPHETS_QURAN_TIMELINE.find((p) => p.quranRef && matchRange(p.quranRef.surah, p.quranRef.ayah));
    if (prophet) out.push({ labelAr: 'الأنبياء والمتون', pathname: '/prophets', params: { tab: 'timeline' } });

    const dream = DREAM_QURAN_MODELS.find((d) => d.quranRef && matchRange(d.quranRef.surah, d.quranRef.ayah));
    if (dream) out.push({ labelAr: 'آداب الرؤيا', pathname: '/dreams', params: { tab: 'scholars' } });

    const mod = DISCOVERY_MODESTY_QURAN_ANCHORS.find((m) => matchRange(m.surah, m.ayah, m.ayahEnd));
    if (mod) {
      out.push(
        GAZE_ANCHOR_IDS.has(mod.id)
          ? { labelAr: 'غض البصر والعفة', pathname: '/gaze', params: { tab: 'verses' } }
          : { labelAr: 'الحجاب والستر', pathname: '/modesty', params: { tab: 'quran' } }
      );
    }

    const sihr = DISCOVERY_SIHR_FOUNDATIONS.find((sf) => sf.quranRef && matchRange(sf.quranRef.surah, sf.quranRef.ayah, sf.quranRef.ayahEnd));
    const ruq = DISCOVERY_RUQYAH_PRESCRIPTION.find((rq) => rq.quranRef && matchRange(rq.quranRef.surah, rq.quranRef.ayah, rq.quranRef.ayahEnd));
    if (sihr || ruq) {
      out.push({ labelAr: 'الرقية والتحصين', pathname: '/ruqyah', params: { tab: sihr ? 'bidah' : 'ruqyah' } });
    }
    if (themeCategory === 'stories' && !out.some((o) => o.pathname === '/prophets')) {
      out.push({ labelAr: 'قصص الأنبياء والمتون', pathname: '/prophets', params: { tab: 'timeline' } });
    }
    if (themeCategory === 'dua' && !out.some((o) => o.pathname === '/duas')) {
      out.push({ labelAr: 'الأدعية والمناجاة', pathname: '/duas', params: { tab: 'duas' } });
    }
    return out;
  }, [surah, ayah, themeCategory]);

  if (!links.hasAny && sectionLinks.length === 0) return null;

  const firstDua = links.duas[0];
  const firstAsma = links.asma[0];
  const firstDhikr = links.adhkar[0];

  const handleOpenInEncyclopedia = () => {
    onCloseSheet();
    if (firstDua) { router.push({ pathname: '/duas', params: { tab: 'duas', q: firstDua.title } }); return; }
    if (firstAsma) { router.push({ pathname: '/duas', params: { tab: 'asma', q: firstAsma.namePlain } }); return; }
    if (firstDhikr) { router.push('/tasbih'); }
  };

  return (
    <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3 mb-3 gap-1.5">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-1.5">
          <Sparkles size={14} color={theme.gold} />
          <Text style={{ color: theme.gold }} className="text-xs font-bold">ارتباط الآية بأقسام نفسي</Text>
        </View>
        {links.hasAny ? (
          <Pressable onPress={handleOpenInEncyclopedia} style={{ backgroundColor: theme.gold }} className="rounded-xl px-2.5 py-1 flex-row items-center gap-1">
            <HandHeart size={12} color="#101413" />
            <Text style={{ color: '#101413' }} className="text-[10px] font-bold">الدعاء والأسماء</Text>
            <ArrowUpLeft size={11} color="#101413" />
          </Pressable>
        ) : null}
      </View>

      {links.asma.length > 0 ? (
        <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">
          الأسماء الحسنى في الآية: {links.asma.map((a) => a.nameDiacritized).join(' • ')}
        </Text>
      ) : null}
      {links.duas.length > 0 ? (
        <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">
          دعاء مأثور: {links.duas.map((d) => d.title).join(' • ')}
        </Text>
      ) : null}
      {links.adhkar.length > 0 ? (
        <Text style={{ color: theme.textMuted }} className="text-[11px] text-right leading-5">
          ورد يومي: {links.adhkar.map((z) => z.title).join(' • ')}
        </Text>
      ) : null}

      {sectionLinks.length > 0 ? (
        <View className="flex-row flex-wrap gap-1.5 pt-0.5">
          {sectionLinks.map((sec) => (
            <Pressable
              key={sec.pathname}
              onPress={() => { onCloseSheet(); router.push({ pathname: sec.pathname, params: sec.params } as never); }}
              style={{ backgroundColor: theme.surface }}
              className="rounded-xl px-2.5 py-1 flex-row items-center gap-1"
            >
              <Text style={{ color: theme.sage }} className="text-[10px] font-bold">{sec.labelAr}</Text>
              <ArrowUpLeft size={10} color={theme.sage} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
