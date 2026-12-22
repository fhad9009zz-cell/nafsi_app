import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Bell, MapPin, Play, ShieldAlert, ShieldCheck, Square, Volume2 } from 'lucide-react-native';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Switch, Text, View } from 'react-native';
import { OemAdhanGuideModal } from '@/components/settings/OemAdhanGuideModal';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import { useAndroidAlarmReadiness } from '@/hooks/useAndroidAlarmReadiness';
import { useStopPreviewOnBackground } from '@/hooks/useStopPreviewOnBackground';
import {
  ensureAdhanPermissionsAndChannel,
  rescheduleAdhanNotifications,
  rescheduleIfPermittedSilentAsync,
  triggerTestAdhanNotification,
} from '@/lib/adhanNotifications';
import { setDefaultNativeAdhanVolumeAsync } from '@/modules/nafsi-adhan-alarm';
import { detectAndApplyAutoLocationAsync } from '@/lib/autoLocation';
import { playHumanVoiceReminderAsync, stopVoiceReminderAsync } from '@/lib/voiceReminder';
import { useAppPrefsStore, type MuezzinChoice } from '@/store/useAppPrefsStore';
import { registerExternalAudioStopper, useQuranAudioStore } from '@/store/useQuranAudioStore';
import { useNafsiStore } from '@/store/useNafsiStore';

const MUEZZIN_OPTIONS: { id: MuezzinChoice; label: string }[] = [
  { id: 'makkah', label: 'الحرم المكي' }, { id: 'madinah', label: 'المسجد النبوي' },
  { id: 'dosari', label: 'الدوسري' }, { id: 'zahrani', label: 'الزهراني' },
  { id: 'raad', label: 'رعد الكردي' }, { id: 'marwan', label: 'محمد مروان' }, { id: 'alafasy', label: 'العفاسي' },
  { id: 'makkah_fajr', label: 'فجر مكة' }, { id: 'madinah_fajr', label: 'فجر المدينة' }, { id: 'chime', label: 'تنبيه هادئ' },
];

const ADHAN_ASSETS: Record<MuezzinChoice, number> = {
  makkah: require('../../assets/sounds/adhan_makkah_haram.mp3'),
  madinah: require('../../assets/sounds/adhan_madinah_haram.mp3'),
  dosari: require('../../assets/sounds/adhan_yasser_dosari.mp3'),
  zahrani: require('../../assets/sounds/adhan_mansour_zahrani.mp3'),
  raad: require('../../assets/sounds/adhan_raad_kurdi.mp3'),
  marwan: require('../../assets/sounds/adhan_muhammad_marwan.mp3'),
  alafasy: require('../../assets/sounds/adhan_alafasy.mp3'),
  makkah_fajr: require('../../assets/sounds/adhan_makkah_fajr.mp3'),
  madinah_fajr: require('../../assets/sounds/adhan_madinah_fajr.mp3'),
  chime: require('../../assets/sounds/nafsi_adhan_chime.wav'),
};

export function ProfileAdhanCard({ onOpenAdvanced }: { onOpenAdvanced: () => void }) {
  const theme = useNafsiTheme();
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const adhanEnabled = useAppPrefsStore((s) => s.adhanEnabled);
  const preReminderEnabled = useAppPrefsStore((s) => s.preReminderEnabled);
  const muezzin = useAppPrefsStore((s) => s.muezzin);
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const customCoords = useAppPrefsStore((s) => s.customCoords);
  const setAdhanEnabled = useAppPrefsStore((s) => s.setAdhanEnabled);
  const setMuezzin = useAppPrefsStore((s) => s.setMuezzin);
  const adhanVolume = useAppPrefsStore((s) => s.adhanVolume);
  const setAdhanVolume = useAppPrefsStore((s) => s.setAdhanVolume);
  const reschedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (reschedTimerRef.current) clearTimeout(reschedTimerRef.current); }, []);
  const updateAdhanVolumeLive = (val: number) => {
    const clamped = Math.max(0.1, Math.min(1, Number(val.toFixed(1))));
    setAdhanVolume(clamped);
    void setDefaultNativeAdhanVolumeAsync(clamped);
    if (adhanEnabled && notificationsGranted) {
      if (reschedTimerRef.current) clearTimeout(reschedTimerRef.current);
      reschedTimerRef.current = setTimeout(() => { void rescheduleIfPermittedSilentAsync().catch(() => {}); }, 350);
    }
  };
  const voiceRemindersEnabled = useAppPrefsStore((s) => s.voiceRemindersEnabled);
  const setVoiceRemindersEnabled = useAppPrefsStore((s) => s.setVoiceRemindersEnabled);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [adhanToggleBusy, setAdhanToggleBusy] = useState(false);
  const [oemGuideOpen, setOemGuideOpen] = useState(false);
  const {
    notificationsGranted,
    exactAlarmGranted,
    batteryOptimizationIgnored,
    fullScreenIntentGranted,
    isChecking,
    refreshReadiness,
    openFullScreenIntentSettings,
    requestAllReadiness,
  } = useAndroidAlarmReadiness();
  const adhanReady = notificationsGranted && exactAlarmGranted && batteryOptimizationIgnored && fullScreenIntentGranted;
  const previewPlayer = useAudioPlayer(null);
  const previewStatus = useAudioPlayerStatus(previewPlayer);
  const isPreviewPlaying = previewStatus.playing;
  const loadedMuezzinRef = useRef<MuezzinChoice | null>(null);
  const pendingPreviewPlayRef = useRef(false);

  const stopPreviewSafely = useCallback(() => {
    pendingPreviewPlayRef.current = false;
    try { previewPlayer.pause(); } catch { /* ignore */ }
  }, [previewPlayer]);

  useEffect(() => { try { previewPlayer.volume = adhanVolume; } catch {} }, [adhanVolume, previewPlayer]);

  useEffect(() => {
    if (!isChecking && Platform.OS !== 'web' && !notificationsGranted && adhanEnabled) {
      setAdhanEnabled(false);
    }
  }, [isChecking, notificationsGranted, adhanEnabled, setAdhanEnabled]);

  useEffect(() => {
    if (!pendingPreviewPlayRef.current || !previewStatus.isLoaded) return;
    pendingPreviewPlayRef.current = false;
    void (async () => {
      try {
        if (previewStatus.currentTime > 0.05) {
          await previewPlayer.seekTo(0).catch(() => {});
        }
        previewPlayer.volume = adhanVolume;
        previewPlayer.play();
      } catch {
        loadedMuezzinRef.current = null;
        setStatusMsg('تعذر تشغيل المعاينة.');
      }
    })();
  }, [previewStatus.isLoaded, previewStatus.currentTime, adhanVolume, previewPlayer]);

  useStopPreviewOnBackground(stopPreviewSafely);
  useEffect(() => {
    registerExternalAudioStopper(stopPreviewSafely);
    return () => { registerExternalAudioStopper(null); stopPreviewSafely(); };
  }, [stopPreviewSafely]);
  useFocusEffect(useCallback(() => () => stopPreviewSafely(), [stopPreviewSafely]));

  const activeCityLabel = locationMode === 'auto_once' && customCoords
    ? `${customCoords.labelAr} (تلقائي)`
    : getCityPresetById(selectedCityId).nameAr;

  const syncSchedule = async (nextEnabled: boolean, nextMuezzin: MuezzinChoice) => {
    if (nextEnabled && locationMode === 'auto_once') void detectAndApplyAutoLocationAsync({ requestIfDenied: false });
    const count = await rescheduleAdhanNotifications({
      cityId: useNafsiStore.getState().selectedCityId,
      muezzin: nextMuezzin,
      adhanEnabled: nextEnabled,
      preReminderEnabled,
      promptIfNeeded: false,
    });
    setStatusMsg(nextEnabled ? `تمت جدولة ${count} تنبيه تلقائياً لـ ${activeCityLabel}.` : 'تم إيقاف تنبيهات الأذان.');
  };

  const handleToggleAdhan = async (nextValue: boolean) => {
    if (adhanToggleBusy) return;
    setAdhanToggleBusy(true);
    setStatusMsg(null);
    try {
      if (!nextValue) {
        setAdhanEnabled(false);
        await syncSchedule(false, muezzin);
        return;
      }

      if (Platform.OS === 'web') {
        setAdhanEnabled(false);
        setStatusMsg('تنبيهات الأذان غير متاحة على نسخة المتصفح.');
        return;
      }

      const granted = await ensureAdhanPermissionsAndChannel(muezzin, true);
      await refreshReadiness(true);
      if (!granted) {
        setAdhanEnabled(false);
        setStatusMsg('يرجى منح إذن الإشعارات أولاً لتفعيل تنبيهات الأذان.');
        return;
      }

      setAdhanEnabled(true);
      await syncSchedule(true, muezzin);
    } finally {
      setAdhanToggleBusy(false);
    }
  };

  const handleSelectMuezzin = (choice: MuezzinChoice) => {
    if (isPreviewPlaying) stopPreviewSafely();
    pendingPreviewPlayRef.current = false;
    if (loadedMuezzinRef.current !== choice) loadedMuezzinRef.current = null;
    setMuezzin(choice);
    if (adhanEnabled && notificationsGranted) void syncSchedule(adhanEnabled, choice);
  };

  const handlePreviewAudio = async () => {
    try {
      setStatusMsg(null);
      if (isPreviewPlaying) { stopPreviewSafely(); return; }
      useQuranAudioStore.getState().stopAudio();
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'doNotMix' }).catch(() => {});
      if (loadedMuezzinRef.current === muezzin && previewStatus.isLoaded) {
        if (previewStatus.currentTime > 0.05) {
          await previewPlayer.seekTo(0).catch(() => {});
        }
        previewPlayer.volume = adhanVolume;
        previewPlayer.play();
        return;
      }
      loadedMuezzinRef.current = muezzin;
      pendingPreviewPlayRef.current = true;
      previewPlayer.replace(ADHAN_ASSETS[muezzin]);
      previewPlayer.volume = adhanVolume;
      if (previewPlayer.isLoaded) {
        pendingPreviewPlayRef.current = false;
        if (previewPlayer.currentTime > 0.05) {
          await previewPlayer.seekTo(0).catch(() => {});
        }
        previewPlayer.play();
      }
    } catch {
      pendingPreviewPlayRef.current = false;
      loadedMuezzinRef.current = null;
      setStatusMsg('تعذر تشغيل المعاينة.');
    }
  };

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 mb-4 gap-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2 flex-1">
          <Bell size={17} color={theme.gold} />
          <View className="flex-1">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">الأذان وتنبيهات الصلاة</Text>
            <Pressable onPress={onOpenAdvanced} className="flex-row items-center gap-1 mt-0.5">
              <MapPin size={11} color={theme.sage} />
              <Text style={{ color: theme.sage }} className="text-[11px] font-bold">{activeCityLabel} • تخصيص</Text>
            </Pressable>
          </View>
        </View>
        <Switch
          value={adhanEnabled}
          disabled={adhanToggleBusy}
          onValueChange={(v) => { void handleToggleAdhan(v); }}
          trackColor={{ false: theme.border, true: theme.sage }}
          thumbColor={adhanEnabled ? theme.gold : theme.textMuted}
        />
      </View>

      <View className="flex-row flex-wrap gap-1.5">
        {MUEZZIN_OPTIONS.map((m) => {
          const active = muezzin === m.id;
          return (
            <Pressable key={m.id} onPress={() => handleSelectMuezzin(m.id)} style={{ backgroundColor: active ? theme.gold : theme.surfaceElevated, borderColor: active ? theme.gold : theme.border }} className="rounded-xl border px-2.5 py-1.5">
              <Text style={{ color: active ? theme.onGold : theme.textPrimary }} className="text-[11px] font-bold">{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-row items-center gap-2">
        <Pressable onPress={() => { void handlePreviewAudio(); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border py-2">
          {isPreviewPlaying ? <Square size={13} color={theme.gold} /> : <Play size={13} color={theme.gold} />}
          <Text style={{ color: theme.gold }} className="text-xs font-bold">{isPreviewPlaying ? 'إيقاف التجربة' : 'تجربة الصوت'}</Text>
        </Pressable>
        <Pressable onPress={() => { void triggerTestAdhanNotification(muezzin).then((ok) => setStatusMsg(ok ? 'سيصدح اختبار الأذان خلال 5ث.' : 'فعّل إذن الإشعارات.')); }} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3 py-2">
          <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold">اختبار 5ث</Text>
        </Pressable>
      </View>

      <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-2">
        <View className="flex-row-reverse items-center justify-between">
          <View className="flex-row-reverse items-center gap-1.5">
            <Volume2 size={14} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">مستوى صوت الأذان</Text>
          </View>
          <Text style={{ color: theme.gold }} className="text-xs font-black">{Math.round(adhanVolume * 100)}%</Text>
        </View>
        <View className="flex-row-reverse items-center gap-1.5">
          <Pressable onPress={() => updateAdhanVolumeLive(Math.max(0.1, Number((adhanVolume - 0.1).toFixed(1))))} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-xl border px-2.5 py-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-black">-</Text></Pressable>
          <View className="flex-1 flex-row-reverse gap-1">
            {[0.2, 0.4, 0.6, 0.8, 1.0].map((lvl) => (
              <Pressable key={lvl} onPress={() => updateAdhanVolumeLive(lvl)} style={{ backgroundColor: adhanVolume >= lvl - 0.05 ? theme.gold : theme.border }} className="flex-1 h-2.5 rounded-full" />
            ))}
          </View>
          <Pressable onPress={() => updateAdhanVolumeLive(Math.min(1, Number((adhanVolume + 0.1).toFixed(1))))} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-xl border px-2.5 py-1"><Text style={{ color: theme.textPrimary }} className="text-xs font-black">+</Text></Pressable>
        </View>
      </View>

      <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3 py-2.5 flex-row-reverse items-center justify-between gap-2">
        <View className="flex-1">
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">التنبيه الصوتي البشري للمهام</Text>
          <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">نطق عربي لطيف عند إنجاز الصلوات والأوراد</Text>
        </View>
        <Pressable onPress={() => { void playHumanVoiceReminderAsync('wird_reminder', 'حياك الله، حان وقت وردك اليومي وتزكية قلبك', { enabled: true }); }} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1.5">
          <Text style={{ color: theme.sage }} className="text-[10px] font-bold">تجربة</Text>
        </Pressable>
        <Switch value={voiceRemindersEnabled} onValueChange={(v) => { setVoiceRemindersEnabled(v); if (!v) void stopVoiceReminderAsync(); }} trackColor={{ false: theme.border, true: theme.sage }} thumbColor={voiceRemindersEnabled ? theme.gold : theme.textMuted} />
      </View>

      {statusMsg ? <Text style={{ color: notificationsGranted ? theme.sage : theme.gold }} className="text-[11px] text-right font-semibold">{statusMsg}</Text> : null}
      <Pressable
        onPress={() => setOemGuideOpen(true)}
        style={{ backgroundColor: adhanReady ? theme.sageSoftBg : theme.goldSoftBg, borderColor: adhanReady ? theme.sage : theme.gold }}
        className="rounded-2xl border px-3 py-2.5 flex-row-reverse items-center justify-between"
      >
        <View className="flex-row-reverse items-center gap-2">
          {adhanReady ? <ShieldCheck size={15} color={theme.sage} /> : <ShieldAlert size={15} color={theme.gold} />}
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تأكد من وصول الأذان واستثناء البطارية</Text>
        </View>
        <Text style={{ color: adhanReady ? theme.sage : theme.gold }} className="text-[11px] font-black">
          {adhanReady ? 'مُؤمَّن ✓' : 'مراجعة'}
        </Text>
      </Pressable>
      {(!notificationsGranted || !exactAlarmGranted) ? (
        <Pressable onPress={() => { void requestAllReadiness(); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border px-3 py-2">
          <Text style={{ color: theme.gold }} className="text-[11px] font-black text-right">
            {!notificationsGranted
              ? 'فعّل إذن الإشعارات والمنبّهات الدقيقة ليصدح الأذان في وقته ↗'
              : 'فعّل إذن «المنبّهات الدقيقة» ليصدح الأذان في موعده تماماً ↗'}
          </Text>
        </Pressable>
      ) : null}
      {!fullScreenIntentGranted ? <Pressable onPress={() => { void openFullScreenIntentSettings(); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border px-3 py-2"><Text style={{ color: theme.gold }} className="text-[11px] font-black text-right">فعّل إذن «ملء الشاشة» لفتح الأذان عند قفل الهاتف ↗</Text></Pressable> : null}
      <OemAdhanGuideModal visible={oemGuideOpen} onClose={() => setOemGuideOpen(false)} />
    </View>
  );
}