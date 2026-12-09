import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Bell, Play, Square } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { useStopPreviewOnBackground } from '@/hooks/useStopPreviewOnBackground';
import { rescheduleAdhanNotifications, triggerTestAdhanNotification } from '@/lib/adhanNotifications';
import { useAppPrefsStore, type MuezzinChoice } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';

const MUEZZIN_OPTIONS: { id: MuezzinChoice; label: string }[] = [
  { id: 'makkah', label: 'الحرم المكي (علي ملا)' }, { id: 'madinah', label: 'المسجد النبوي' },
  { id: 'dosari', label: 'ياسر الدوسري' }, { id: 'zahrani', label: 'منصور الزهراني' },
  { id: 'raad', label: 'رعد الكردي' }, { id: 'marwan', label: 'محمد مروان' }, { id: 'chime', label: 'تنبيه هادئ' },
];

const ADHAN_ASSETS: Record<MuezzinChoice, number> = {
  makkah: require('../../assets/sounds/adhan_makkah_haram.mp3'),
  madinah: require('../../assets/sounds/adhan_madinah_haram.mp3'),
  dosari: require('../../assets/sounds/adhan_yasser_dosari.mp3'),
  zahrani: require('../../assets/sounds/adhan_mansour_zahrani.mp3'),
  raad: require('../../assets/sounds/adhan_raad_kurdi.mp3'),
  marwan: require('../../assets/sounds/adhan_muhammad_marwan.mp3'),
  chime: require('../../assets/sounds/nafsi_adhan_chime.wav'),
};

export function ProfileAdhanCard({ onOpenAdvanced }: { onOpenAdvanced: () => void }) {
  const theme = useNafsiTheme();
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const adhanEnabled = useAppPrefsStore((s) => s.adhanEnabled);
  const preReminderEnabled = useAppPrefsStore((s) => s.preReminderEnabled);
  const muezzin = useAppPrefsStore((s) => s.muezzin);
  const setAdhanEnabled = useAppPrefsStore((s) => s.setAdhanEnabled);
  const setPreReminderEnabled = useAppPrefsStore((s) => s.setPreReminderEnabled);
  const setMuezzin = useAppPrefsStore((s) => s.setMuezzin);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const previewPlayer = useAudioPlayer(null);
  const isPreviewPlaying = useAudioPlayerStatus(previewPlayer).playing;

  const stopPreviewSafely = useCallback(() => { try { previewPlayer.pause(); } catch { /* ignore */ } }, [previewPlayer]);
  useStopPreviewOnBackground(stopPreviewSafely);

  const syncSchedule = async (nextEnabled: boolean, nextPre: boolean, nextMuezzin: MuezzinChoice) => {
    const count = await rescheduleAdhanNotifications({ cityId: selectedCityId, muezzin: nextMuezzin, adhanEnabled: nextEnabled, preReminderEnabled: nextPre });
    setStatusMsg(nextEnabled ? `تمت جدولة ${count} تنبيه على قنوات v3 دون تداخل.` : 'تم إيقاف تنبيهات الأذان المجدولة.');
  };

  const handleSelectMuezzin = (choice: MuezzinChoice) => {
    if (isPreviewPlaying) stopPreviewSafely();
    setMuezzin(choice);
    if (adhanEnabled) void syncSchedule(adhanEnabled, preReminderEnabled, choice);
  };

  const handlePreviewAudio = async () => {
    try {
      if (isPreviewPlaying) { stopPreviewSafely(); return; }
      previewPlayer.replace(ADHAN_ASSETS[muezzin]);
      await previewPlayer.seekTo(0);
      previewPlayer.play();
      setStatusMsg('جاري تشغيل المعاينة بنقاء دون المساس بصوتيات الخلفية.');
    } catch { setStatusMsg('تعذر تشغيل المعاينة؛ أعد المحاولة.'); }
  };

  const handleTestNotification = async () => {
    if (isPreviewPlaying) stopPreviewSafely();
    const ok = await triggerTestAdhanNotification(muezzin);
    setStatusMsg(ok ? 'سيصل إشعار الأذان التجريبي خلال 3 ثوانٍ.' : 'فعّل إذن الإشعارات من إعدادات الجهاز.');
  };

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 mb-4 gap-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2"><Bell size={18} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-base font-black">الأذان في الخلفية وتنبيهات الصلاة</Text></View>
        <Pressable onPress={onOpenAdvanced} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-xl px-2.5 py-1"><Text style={{ color: theme.gold }} className="text-[11px] font-bold">معايرة متقدمة</Text></Pressable>
      </View>

      <View className="flex-row items-center justify-between">
        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تفعيل الأذان التلقائي خارج التطبيق</Text>
        <Switch value={adhanEnabled} onValueChange={(v) => { setAdhanEnabled(v); void syncSchedule(v, preReminderEnabled, muezzin); }} trackColor={{ false: theme.border, true: theme.sage }} thumbColor={adhanEnabled ? theme.gold : theme.textMuted} />
      </View>
      <View className="flex-row items-center justify-between">
        <Text style={{ color: theme.textSecondary }} className="text-xs font-semibold">تذكير قبل الصلاة</Text>
        <Switch value={preReminderEnabled} onValueChange={(v) => { setPreReminderEnabled(v); void syncSchedule(adhanEnabled, v, muezzin); }} trackColor={{ false: theme.border, true: theme.sage }} thumbColor={preReminderEnabled ? theme.gold : theme.textMuted} />
      </View>

      <View className="flex-row flex-wrap gap-2">
        {MUEZZIN_OPTIONS.map((m) => {
          const active = muezzin === m.id;
          return (
            <Pressable key={m.id} onPress={() => handleSelectMuezzin(m.id)} style={{ backgroundColor: active ? theme.gold : theme.surfaceElevated, borderColor: active ? theme.gold : theme.border }} className="rounded-xl border px-3 py-2">
              <Text style={{ color: active ? theme.onGold : theme.textPrimary }} className="text-[11px] font-bold">{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-row items-center gap-2">
        <Pressable onPress={() => { void handlePreviewAudio(); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border py-2.5">
          {isPreviewPlaying ? <Square size={14} color={theme.gold} /> : <Play size={14} color={theme.gold} />}
          <Text style={{ color: theme.gold }} className="text-xs font-bold">{isPreviewPlaying ? 'إيقاف صوت التجربة' : 'تجربة صوت الأذان الآن'}</Text>
        </Pressable>
        <Pressable onPress={() => { void handleTestNotification(); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3 py-2.5 items-center justify-center"><Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold">إشعار (3ث)</Text></Pressable>
      </View>
      {statusMsg ? <Text style={{ color: theme.sage }} className="text-[11px] text-right font-semibold leading-5">{statusMsg}</Text> : null}
    </View>
  );
}
