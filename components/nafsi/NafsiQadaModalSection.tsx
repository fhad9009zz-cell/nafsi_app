import { useRouter } from 'expo-router';
import { AlertTriangle, BookOpen, CheckCircle2, Plus, ShieldCheck, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { NafsiThemePalette } from '@/constants/theme';
import { QADA_CORE_RULINGS, QADA_HADITHS, QADA_QURAN_VERSES } from '@/data/prayerQadaFiqh';
import { getAyahPageNumber } from '@/lib/quranDb';
import { FIVE_PRAYER_KEYS, PRAYER_LABELS_AR, usePrayerStreakStore, type PendingQadaEntry } from '@/store/usePrayerStreakStore';

export function NafsiQadaModalSection({ theme, pendingQada, onCloseParent }: {
  theme: NafsiThemePalette; pendingQada: readonly PendingQadaEntry[]; onCloseParent: () => void;
}) {
  const router = useRouter();
  const [fiqhTab, setFiqhTab] = useState<'rulings' | 'verses' | 'hadiths'>('rulings');
  const markPrayerQadaCompleted = usePrayerStreakStore((s) => s.markPrayerQadaCompleted);
  const markPrayerLogged = usePrayerStreakStore((s) => s.markPrayerLogged);
  const addManualQadaItem = usePrayerStreakStore((s) => s.addManualQadaItem);
  const completeManualQadaItem = usePrayerStreakStore((s) => s.completeManualQadaItem);
  const removeManualQadaItem = usePrayerStreakStore((s) => s.removeManualQadaItem);

  const handleQadaDone = (entry: PendingQadaEntry) => {
    if (entry.kind === 'manual' && entry.manualId) completeManualQadaItem(entry.manualId);
    else markPrayerQadaCompleted(entry.dateKey, entry.prayer);
  };

  return (
    <View className="gap-3">
      <View style={{ backgroundColor: pendingQada.length > 0 ? theme.coralSoftBg : theme.sageSoftBg, borderColor: pendingQada.length > 0 ? theme.coral : theme.sage }} className="rounded-3xl border p-4 gap-2.5">
        <View className="flex-row-reverse items-center justify-between">
          <View className="flex-row-reverse items-center gap-1.5">
            {pendingQada.length > 0 ? <AlertTriangle size={16} color={theme.coral} /> : <CheckCircle2 size={16} color={theme.sage} />}
            <Text style={{ color: pendingQada.length > 0 ? theme.coral : theme.sage }} className="text-sm font-black">
              خانة القضاء ({pendingQada.length > 0 ? `${pendingQada.length} بانتظار القضاء` : 'صافية ✓'})
            </Text>
          </View>
          <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">مرتّبة من الأقدم</Text>
        </View>
        {pendingQada.length === 0 ? (
          <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">الحمد لله؛ لا توجد صلوات خرج وقتها بدون تسجيل. حافظ على صلواتك في أوقاتها.</Text>
        ) : (
          <View className="gap-2">
            <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">الواجب المبادرة بقضاء ما فاتك مرتباً، أو توثيقها إن كنت قد صليتها في وقتها ونسيت التسجيل:</Text>
            {pendingQada.map((item) => (
              <View key={item.uid} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3 gap-2">
                <View className="flex-row-reverse items-center justify-between">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-black">{item.labelAr}</Text>
                  {item.kind === 'manual' && item.manualId ? (
                    <Pressable onPress={() => removeManualQadaItem(item.manualId!)}><Trash2 size={14} color={theme.textMuted} /></Pressable>
                  ) : null}
                </View>
                <View className="flex-row-reverse gap-1.5">
                  <Pressable onPress={() => handleQadaDone(item)} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-xl py-2 items-center">
                    <Text className="text-white text-[11px] font-black">قضيتُها الآن ✓</Text>
                  </Pressable>
                  {item.kind !== 'manual' ? (
                    <Pressable onPress={() => markPrayerLogged(item.dateKey, item.prayer, true, true)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-xl border px-3 py-2 items-center">
                      <Text style={{ color: theme.gold }} className="text-[10px] font-black">صليتها في وقتها</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )}
        <View className="pt-2 border-t gap-1.5" style={{ borderTopColor: theme.border }}>
          <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold text-right">إضافة صلاة فائتة من سابق الأيام لقضائها:</Text>
          <View className="flex-row-reverse flex-wrap gap-1.5">
            {FIVE_PRAYER_KEYS.map((k) => (
              <Pressable key={k} onPress={() => addManualQadaItem(k)} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-xl border px-2.5 py-1 flex-row-reverse items-center gap-1">
                <Plus size={10} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-[10px] font-bold">{PRAYER_LABELS_AR[k]}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2.5">
        <View className="flex-row-reverse items-center gap-1.5"><ShieldCheck size={16} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-sm font-black">أحكام فوات الصلاة والقضاء (القرآن والتفسير والسنّة)</Text></View>
        <View className="flex-row-reverse gap-1.5">
          {([{ id: 'rulings', t: 'الأحكام (٤)' }, { id: 'verses', t: 'الآيات والتفسير' }, { id: 'hadiths', t: 'الأحاديث' }] as const).map((tb) => (
            <Pressable key={tb.id} onPress={() => setFiqhTab(tb.id)} style={{ backgroundColor: fiqhTab === tb.id ? theme.sage : theme.surfaceElevated }} className="flex-1 rounded-xl py-2 items-center">
              <Text style={{ color: fiqhTab === tb.id ? '#FFF' : theme.textPrimary }} className="text-[11px] font-black">{tb.t}</Text>
            </Pressable>
          ))}
        </View>
        {fiqhTab === 'rulings' ? QADA_CORE_RULINGS.map((r) => (
          <View key={r.id} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-1">
            <Text style={{ color: theme.gold }} className="text-xs font-black text-right">{r.titleAr}</Text>
            <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">{r.verdictAr}</Text>
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold text-right">{r.sourceAr}</Text>
          </View>
        )) : fiqhTab === 'verses' ? QADA_QURAN_VERSES.map((v) => (
          <View key={v.id} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-1.5">
            <Text style={{ color: theme.gold, fontFamily: 'UthmanicHafs' }} className="text-base text-right leading-7">{v.verseAr}</Text>
            <Text style={{ color: theme.textPrimary }} className="text-[11px] text-right leading-5">{v.tafsirAr}</Text>
            <View className="flex-row-reverse items-center justify-between pt-0.5">
              <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold">{v.refAr}</Text>
              <Pressable onPress={() => { onCloseParent(); router.push({ pathname: '/quran', params: { page: String(getAyahPageNumber(v.surah, v.ayah)), surah: String(v.surah), ayah: String(v.ayah) } }); }} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1 flex-row-reverse items-center gap-1">
                <BookOpen size={11} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-[10px] font-bold">في المصحف</Text>
              </Pressable>
            </View>
          </View>
        )) : QADA_HADITHS.map((h) => (
          <View key={h.id} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-1">
            <Text style={{ color: theme.gold }} className="text-xs font-black text-right">{h.titleAr}</Text>
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right leading-6">{h.textAr}</Text>
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold text-right">{h.sourceAr}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
