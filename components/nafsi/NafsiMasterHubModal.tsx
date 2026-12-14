import { useRouter } from 'expo-router';
import { BookOpen, Compass, Eye, HandHeart, Heart, Moon, ShieldCheck, Sparkles, Users, X } from 'lucide-react-native';
import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { AchievementDashboardModal } from '@/components/nafsi/AchievementDashboardModal';
import { PrayerStreakBadge } from '@/components/nafsi/PrayerStreakBadge';
import { PrayerStripCard } from '@/components/nafsi/PrayerStripCard';
import { ABANDONED_SUNAN_QUICK, CONTEXTUAL_DAILY_ADHKAR, SCARY_DREAM_PROTOCOL } from '@/components/nafsi/propheticDayData';
import type { NafsiThemePalette } from '@/constants/theme';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import type { PropheticDaySnapshot } from '@/types/phase2';

const MOTHER_HUB_NODES = [
  { label: 'القرآن الكريم', route: '/quran', icon: BookOpen, tone: 'gold' },
  { label: 'الأذكار والدعاء', route: '/duas', icon: Sparkles, tone: 'sage' },
  { label: 'الأنامل والتسبيح', route: '/tasbih', icon: HandHeart, tone: 'sage' },
  { label: 'الصيام والعذر', route: '/fasting', icon: Moon, tone: 'gold' },
  { label: 'الرقية الشرعية', route: '/ruqyah', icon: ShieldCheck, tone: 'sage' },
  { label: 'غض البصر والعفة', route: '/gaze', icon: Eye, tone: 'sky' },
  { label: 'العفة والستر', route: '/modesty', icon: Heart, tone: 'gold' },
  { label: 'الصدقات اليومية', route: '/sadaqah', icon: HandHeart, tone: 'sage' },
  { label: 'سؤال وجواب', route: '/(tabs)/majalis', icon: Users, tone: 'sky' },
  { label: 'اسأل وتحقق', route: '/verify', icon: Compass, tone: 'gold' },
] as const;

export function NafsiMasterHubModal({ visible, initialSection = 'hub', theme, snapshot, onClose }: {
  visible: boolean; initialSection?: 'hub' | 'streak' | 'ahwal' | 'emergency';
  theme: NafsiThemePalette; snapshot: PropheticDaySnapshot; onClose: () => void;
}) {
  const router = useRouter();
  const [dashOpen, setDashOpen] = React.useState(false);
  const [sec, setSec] = React.useState<'hub' | 'streak' | 'ahwal' | 'emergency'>(initialSection);
  React.useEffect(() => { if (visible) setSec(initialSection); }, [visible, initialSection]);
  const hijriOffset = useAppPrefsStore((s) => s.hijriDayOffset);
  const setHijri = (v: number) => useAppPrefsStore.getState().updatePrefs({ hijriDayOffset: v });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/70 justify-end pt-10">
        <View style={{ backgroundColor: theme.background, borderTopColor: theme.gold }} className="max-h-[90%] rounded-t-3xl border-t overflow-hidden">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3 border-b">
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={theme.textPrimary} /></Pressable>
            <View className="flex-row-reverse gap-1">
              {([{ id: 'hub', t: 'الشبكة الأم' }, { id: 'streak', t: 'الصلوات 🔥' }, { id: 'ahwal', t: 'الأحوال والسنن' }, { id: 'emergency', t: 'أفزعتني رؤيا' }] as const).map((x) => (
                <Pressable key={x.id} onPress={() => setSec(x.id)} style={{ backgroundColor: sec === x.id ? (x.id === 'emergency' ? theme.coral : theme.sage) : theme.surfaceElevated }} className="rounded-xl px-2.5 py-1.5">
                  <Text style={{ color: sec === x.id ? '#FFF' : theme.textPrimary }} className="text-[10px] font-black">{x.t}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 38, gap: 12 }} showsVerticalScrollIndicator={false}>
            {sec === 'hub' ? (
              <>
                <Pressable onPress={() => setDashOpen(true)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3 flex-row-reverse items-center justify-between"><Text style={{ color: theme.gold }} className="text-xs font-black">فتح لوحة الأهداف وإحصائيات الإنجاز 2026 ↗</Text></Pressable>
                <Text style={{ color: theme.gold }} className="text-xs font-black text-right">الشبكة الأم — كل أقسام أفق التزكية متصلة من هنا</Text>
                <View className="flex-row-reverse flex-wrap justify-between gap-y-2.5">
                  {MOTHER_HUB_NODES.map((n) => {
                    const Icon = n.icon; const col = n.tone === 'gold' ? theme.gold : n.tone === 'sky' ? theme.sky : theme.sage;
                    return (
                      <Pressable key={n.route} onPress={() => { onClose(); router.push(n.route as never); }} style={{ backgroundColor: theme.surface, borderColor: theme.border, width: '48.5%' }} className="rounded-3xl border p-3.5 flex-row-reverse items-center gap-2.5">
                        <View style={{ backgroundColor: theme.surfaceElevated }} className="w-10 h-10 rounded-full items-center justify-center"><Icon size={17} color={col} /></View>
                        <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right flex-1">{n.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : sec === 'streak' ? (
              <>
                <PrayerStripCard snapshot={snapshot} />
                <PrayerStreakBadge dateKey={snapshot.gregorianDateKey} />
                <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
                  <Text style={{ color: theme.gold }} className="text-xs font-black text-right">تعديل رؤية الهلال (±١ يوم)</Text>
                  <View className="flex-row-reverse gap-1.5">{[-1, 0, 1].map((v) => <Pressable key={v} onPress={() => setHijri(v)} style={{ backgroundColor: hijriOffset === v ? theme.sage : theme.surfaceElevated }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: hijriOffset === v ? '#FFF' : theme.textPrimary }} className="text-xs font-bold">{v === 0 ? 'أم القرى' : v > 0 ? `+${v}` : `${v}`}</Text></Pressable>)}</View>
                </View>
              </>
            ) : sec === 'ahwal' ? (
              <>
                <Text style={{ color: theme.sage }} className="text-xs font-black text-right">أذكار الأحوال اليومية (تسوق، منزل، غداء، خلاء):</Text>
                {CONTEXTUAL_DAILY_ADHKAR.map((c) => <View key={c.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5 gap-1"><Text style={{ color: theme.gold }} className="text-xs font-black text-right">{c.titleAr}</Text><Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{c.textAr}</Text><Text style={{ color: theme.textMuted }} className="text-[10px] text-right">{c.noteAr}</Text></View>)}
                <Text style={{ color: theme.sage }} className="text-xs font-black text-right pt-1">السنن المهجورة:</Text>
                {ABANDONED_SUNAN_QUICK.map((s) => <View key={s.title} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3 gap-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">{s.title}</Text><Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">{s.body}</Text></View>)}
              </>
            ) : (
              <View style={{ backgroundColor: theme.surface, borderColor: theme.coral }} className="rounded-3xl border p-4 gap-3">
                <Text style={{ color: theme.coral }} className="text-sm font-black text-right">{SCARY_DREAM_PROTOCOL.titleAr}</Text>
                {SCARY_DREAM_PROTOCOL.steps.map((st) => <Text key={st} style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{st}</Text>)}
                <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-3 gap-1"><Text style={{ color: theme.sage }} className="text-[11px] font-black text-right">ذكر من تعارّ من الليل:</Text><Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">{SCARY_DREAM_PROTOCOL.taarNightDhikr}</Text></View>
                <Pressable onPress={() => { onClose(); router.push({ pathname: '/dreams', params: { tab: 'emergency', emergency: '1' } } as never); }} style={{ backgroundColor: theme.coral }} className="rounded-2xl py-3 items-center"><Text className="text-white text-xs font-black">فتح قسم الرؤى والأحلام الكامل</Text></Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
      <AchievementDashboardModal visible={dashOpen} onClose={() => setDashOpen(false)} />
    </Modal>
  );
}
