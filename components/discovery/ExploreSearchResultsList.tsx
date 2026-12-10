import { useRouter } from 'expo-router';
import { BookOpen } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import type { ExploreSearchResult } from '@/lib/exploreUniversalSearch';
import { getAyahPageNumber } from '@/lib/quranDb';
import { prepareQuranJumpAndReturn } from '@/lib/quranEncyclopediaBridge';

interface ExploreSearchResultsListProps {
  query: string;
  filteredResults: ExploreSearchResult[];
  onSelectResult: (item: ExploreSearchResult) => void;
}

export function ExploreSearchResultsList({
  query,
  filteredResults,
  onSelectResult,
}: ExploreSearchResultsListProps) {
  const theme = useNafsiTheme();
  const router = useRouter();

  const scopeBadgeStyle = (s: ExploreSearchResult['scope']) => {
    if (s === 'quran' || s === 'adhkar_tasbih') {
      return { color: theme.sage, bg: theme.sageSoftBg };
    }
    if (s === 'asma_dua') {
      return { color: theme.gold, bg: theme.goldSoftBg };
    }
    if (s === 'prophets') {
      return { color: theme.sky, bg: 'rgba(78, 128, 152, 0.14)' };
    }
    if (s === 'dreams') {
      return { color: theme.violet, bg: 'rgba(126, 107, 158, 0.14)' };
    }
    return { color: theme.coral, bg: theme.coralSoftBg };
  };

  if (filteredResults.length === 0) {
    if (query.trim().length < 2) return null;
    return (
      <View
        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
        className="rounded-2xl border p-4 mb-5"
      >
        <Text style={{ color: theme.textMuted }} className="text-xs text-center">
          لم يُعثر على مطابقة قريبة في أقسام الاكتشاف؛ جرّب كلمةً أخرى أو رقم
          السورة والآية (مثل: 2:255).
        </Text>
      </View>
    );
  }

  return (
    <View
      style={{ backgroundColor: theme.surface, borderColor: theme.border }}
      className="rounded-3xl border p-3.5 mb-5 gap-2.5"
    >
      <Text
        style={{ color: theme.sage }}
        className="text-xs font-bold text-right mb-0.5"
      >
        نتائج البحث الشامل في الاكتشاف ({filteredResults.length})
      </Text>
      {filteredResults.map((item) => {
        const badge = scopeBadgeStyle(item.scope);
        return (
          <Pressable
            key={item.id}
            onPress={() => onSelectResult(item)}
            style={{ backgroundColor: theme.surfaceElevated }}
            className="rounded-2xl p-3 gap-1.5"
          >
            <View className="flex-row items-center justify-between gap-2">
              <Text
                maxFontSizeMultiplier={1.3} style={{ color: theme.gold, lineHeight: 21 }} className="text-xs font-bold text-right flex-1"
              >
                {item.titleAr}
              </Text>
              <View
                style={{ backgroundColor: badge.bg }}
                className="rounded-xl px-2.5 py-1 shrink-0"
              >
                <Text maxFontSizeMultiplier={1.25} style={{ color: badge.color, lineHeight: 16 }} className="text-[10px] font-bold">
                  {item.badgeAr}
                </Text>
              </View>
            </View>

            <Text
              style={
                item.isUthmani
                  ? {
                      color: theme.textPrimary,
                      fontFamily: 'UthmanicHafs',
                      fontSize: 17,
                      lineHeight: 28,
                    }
                  : { color: theme.textPrimary }
              }
              maxFontSizeMultiplier={1.3} className={item.isUthmani ? 'text-right' : 'text-xs text-right leading-6'}
            >
              {item.bodyAr}
            </Text>

            <View className="flex-row items-center justify-between gap-2">
              {item.metaAr ? (
                <Text
                  style={{ color: theme.textMuted }}
                  className="text-[10px] text-right flex-1"
                >
                  {item.metaAr}
                </Text>
              ) : (
                <View className="flex-1" />
              )}
              {item.quranJump ? (
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    const q = item.quranJump!;
                    const page = getAyahPageNumber(q.surah, q.ayah);
                    const retRoute =
                      item.target.kind === 'gaze'
                        ? '/gaze'
                        : item.target.kind === 'ruqyah' ? '/ruqyah' : item.target.kind === 'dreams' ? '/dreams' : item.target.kind === 'prophets' ? '/prophets'
                          : item.target.kind === 'modesty'
                            ? '/modesty'
                            : '/duas';
                    const jump = prepareQuranJumpAndReturn(
                      { ...q, page },
                      item.titleAr,
                      retRoute
                    );
                    router.push({ pathname: '/quran', params: jump });
                  }}
                  style={{
                    backgroundColor: theme.sageSoftBg,
                    borderColor: theme.sage,
                    minHeight: 30,
                  }}
                  className="rounded-xl border px-2.5 py-1 flex-row items-center gap-1 shrink-0"
                >
                  <BookOpen size={11} color={theme.sage} />
                  <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                    في المصحف
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
