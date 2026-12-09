import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useRouter } from 'expo-router';
import {
  Bell,
  BookOpen,
  Headphones,
  LogIn,
  LogOut,
  Play,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Square,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import {
  rescheduleAdhanNotifications,
  triggerTestAdhanNotification,
} from '@/lib/adhanNotifications';
import {
  useAppPrefsStore,
  type MuezzinChoice,
} from '@/store/useAppPrefsStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useDhikrStore } from '@/store/useDhikrStore';
import { useNafsiStore } from '@/store/useNafsiStore';
import { usePresenceStore } from '@/store/usePresenceStore';
import { useQuranStore } from '@/store/useQuranStore';

const MUEZZIN_OPTIONS: { id: MuezzinChoice; label: string }[] = [
  { id: 'makkah', label: 'الحرم المكي (علي ملا)' },
  { id: 'madinah', label: 'المسجد النبوي' },
  { id: 'dosari', label: 'ياسر الدوسري' },
  { id: 'zahrani', label: 'منصور الزهراني' },
  { id: 'raad', label: 'رعد الكردي' },
  { id: 'marwan', label: 'محمد مروان' },
  { id: 'chime', label: 'تنبيه هادئ' },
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

export default function ProfileTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const role = useAuthStore((s) => s.role);
  const deviceId = useAuthStore((s) => s.deviceId);
  const isAuthenticating = useAuthStore((s) => s.isAuthenticating);
  const signOut = useAuthStore((s) => s.signOut);
  const refreshSecurityStatus = useAuthStore((s) => s.refreshSecurityStatus);
  const leaveRoomPresence = usePresenceStore((s) => s.leaveRoomPresence);
  const selectedCityId = useNafsiStore((s) => s.selectedCityId);

  const preferredSoundEnabled = useAppPrefsStore((s) => s.preferredSoundEnabled);
  const adhanEnabled = useAppPrefsStore((s) => s.adhanEnabled);
  const preReminderEnabled = useAppPrefsStore((s) => s.preReminderEnabled);
  const muezzin = useAppPrefsStore((s) => s.muezzin);
  const togglePreferredSound = useAppPrefsStore((s) => s.togglePreferredSound);
  const setAdhanEnabled = useAppPrefsStore((s) => s.setAdhanEnabled);
  const setPreReminderEnabled = useAppPrefsStore((s) => s.setPreReminderEnabled);
  const setMuezzin = useAppPrefsStore((s) => s.setMuezzin);

  const lastPage = useQuranStore((s) => s.lastPage);
  const totalTasbeehCount = useDhikrStore((s) => s.totalTasbeehCount);

  const [adhanStatusMsg, setAdhanStatusMsg] = useState<string | null>(null);
  const previewPlayer = useAudioPlayer(null);
  const previewStatus = useAudioPlayerStatus(previewPlayer);
  const isPreviewPlaying = previewStatus.playing;

  const handleSignOut = async () => {
    await leaveRoomPresence('تسجيل خروج المستخدم');
    await signOut();
  };

  const syncSchedule = async (
    nextEnabled: boolean,
    nextPre: boolean,
    nextMuezzin: MuezzinChoice
  ) => {
    const count = await rescheduleAdhanNotifications({
      cityId: selectedCityId,
      muezzin: nextMuezzin,
      adhanEnabled: nextEnabled,
      preReminderEnabled: nextPre,
    });
    setAdhanStatusMsg(
      nextEnabled
        ? `تمت جدولة ${count} تنبيه للأذان والصلاة القادمة بدون تكرار.`
        : 'تم إيقاف تنبيهات الأذان المجدولة.'
    );
  };

  const handleSelectMuezzin = (choice: MuezzinChoice) => {
    if (isPreviewPlaying) {
      try {
        previewPlayer.pause();
      } catch {
        // ignore
      }
    }
    setMuezzin(choice);
    if (adhanEnabled) {
      void syncSchedule(adhanEnabled, preReminderEnabled, choice);
    }
  };

  const handlePreviewAudio = async () => {
    try {
      if (isPreviewPlaying) {
        previewPlayer.pause();
        return;
      }
      previewPlayer.replace(ADHAN_ASSETS[muezzin]);
      await previewPlayer.seekTo(0);
      previewPlayer.play();
      setAdhanStatusMsg('جاري تشغيل صوت الأذان بنقاء كامل (بدون تداخل إشعارات).');
    } catch {
      setAdhanStatusMsg('تعذر تشغيل المعاينة؛ أعد المحاولة.');
    }
  };

  const handleTestNotification = async () => {
    if (isPreviewPlaying) {
      try {
        previewPlayer.pause();
      } catch {
        // ignore
      }
    }
    const ok = await triggerTestAdhanNotification(muezzin);
    setAdhanStatusMsg(
      ok
        ? 'سيصل إشعار الأذان التجريبي خلال 3 ثوانٍ.'
        : 'فعّل إذن الإشعارات من إعدادات الجهاز ليظهر التنبيه في الخلفية.'
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
        <Text style={{ color: theme.textPrimary }} className="text-2xl font-black text-right mb-5">
          أنا وإعداداتي
        </Text>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-5 mb-4">
          <View className="flex-row items-center justify-end gap-3 mb-4">
            <View className="items-end flex-1">
              <Text style={{ color: theme.textPrimary }} className="text-lg font-bold">
                {profile?.displayName ?? 'ضيف نفسي'}
              </Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs">
                {user?.email ?? 'وضع العمل المحلي 100% بدون إنترنت'}
              </Text>
            </View>
            <View style={{ backgroundColor: theme.sageSoftBg }} className="w-12 h-12 rounded-2xl items-center justify-center">
              <UserIcon size={24} color={theme.sage} />
            </View>
          </View>

          <View
            style={{ backgroundColor: role === 'owner' ? theme.goldSoftBg : role === 'moderator' ? theme.sageSoftBg : theme.surfaceElevated }}
            className="rounded-2xl p-3.5 flex-row items-center justify-between mb-4"
          >
            <Text style={{ color: role === 'owner' ? theme.gold : role === 'moderator' ? theme.sage : theme.textSecondary }} className="text-xs font-bold">
              {profile?.roleLabelAr ?? 'وضع الضيف المحلي'}
            </Text>
            <View className="flex-row items-center gap-1.5">
              <Text style={{ color: theme.textSecondary }} className="text-xs font-semibold">رتبة الحساب</Text>
              <ShieldCheck size={15} color={theme.sage} />
            </View>
          </View>

          <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3.5 mb-4">
            <View className="flex-row items-center justify-end gap-1.5 mb-1">
              <Text style={{ color: theme.textMuted }} className="text-xs font-semibold">معرّف الجهاز</Text>
              <Smartphone size={14} color={theme.textMuted} />
            </View>
            <Text style={{ color: theme.textPrimary }} className="text-[11px] font-mono text-right" selectable>
              {deviceId || 'غير متوفر'}
            </Text>
          </View>

          <View className="gap-2.5">
            <Pressable
              onPress={() => { void refreshSecurityStatus(); }}
              style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
              className="w-full flex-row items-center justify-center gap-2 rounded-2xl border py-3 active:opacity-80"
            >
              <RefreshCw size={15} color={theme.textPrimary} />
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تحديث التحقق الأمني من السحابة</Text>
            </Pressable>

            {user ? (
              <Pressable
                onPress={() => { void handleSignOut(); }}
                disabled={isAuthenticating}
                style={{ backgroundColor: theme.coralSoftBg }}
                className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-80"
              >
                <LogOut size={15} color={theme.coral} />
                <Text style={{ color: theme.coral }} className="text-sm font-bold">تسجيل الخروج بأمان</Text>
              </Pressable>
            ) : (
              <Pressable onPress={() => router.push('/auth')} style={{ backgroundColor: theme.sage }} className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3 active:opacity-85">
                <LogIn size={15} color="#FFFFFF" />
                <Text className="text-white text-sm font-bold">تسجيل الدخول أو إنشاء حساب</Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-5 mb-4 gap-3">
          <View className="flex-row items-center justify-end gap-2">
            <Text style={{ color: theme.textPrimary }} className="text-base font-black">الأذان في الخلفية وتنبيهات الصلاة</Text>
            <Bell size={18} color={theme.gold} />
          </View>

          <View className="flex-row items-center justify-between">
            <Switch
              value={adhanEnabled}
              onValueChange={(val) => {
                setAdhanEnabled(val);
                void syncSchedule(val, preReminderEnabled, muezzin);
              }}
              trackColor={{ false: '#CBD5E1', true: theme.sage }}
            />
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">تفعيل الأذان التلقائي خارج التطبيق</Text>
          </View>

          <View className="flex-row items-center justify-between">
            <Switch
              value={preReminderEnabled}
              onValueChange={(val) => {
                setPreReminderEnabled(val);
                void syncSchedule(adhanEnabled, val, muezzin);
              }}
              trackColor={{ false: '#CBD5E1', true: theme.sage }}
            />
            <Text style={{ color: theme.textSecondary }} className="text-xs font-semibold">تذكير قبل الصلاة بـ 5 دقائق</Text>
          </View>

          <View className="flex-row-reverse flex-wrap gap-2">
            {MUEZZIN_OPTIONS.map((m) => {
              const active = muezzin === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => handleSelectMuezzin(m.id)}
                  style={{
                    backgroundColor: active ? theme.gold : theme.surfaceElevated,
                    borderColor: active ? theme.gold : theme.border,
                  }}
                  className="rounded-xl border px-3 py-2"
                >
                  <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary }} className="text-[11px] font-bold">
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() => { void handleTestNotification(); }}
              style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
              className="rounded-2xl border px-3 py-2.5 items-center justify-center"
            >
              <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold">إشعار (3ث)</Text>
            </Pressable>

            <Pressable
              onPress={() => { void handlePreviewAudio(); }}
              style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
              className="flex-1 flex-row items-center justify-center gap-2 rounded-2xl border py-2.5"
            >
              {isPreviewPlaying ? <Square size={14} color={theme.gold} /> : <Play size={14} color={theme.gold} />}
              <Text style={{ color: theme.gold }} className="text-xs font-bold">
                {isPreviewPlaying ? 'إيقاف صوت التجربة' : 'تجربة صوت الأذان الآن'}
              </Text>
            </Pressable>
          </View>

          {adhanStatusMsg ? (
            <Text style={{ color: theme.sage }} className="text-[11px] text-right font-semibold leading-5">
              {adhanStatusMsg}
            </Text>
          ) : null}
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-5 gap-3">
          <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right">التفضيلات وحالة الأصول المحلية</Text>
          <View className="flex-row items-center justify-between">
            <Switch value={preferredSoundEnabled} onValueChange={togglePreferredSound} trackColor={{ false: '#CBD5E1', true: theme.sage }} />
            <View className="flex-row items-center gap-2">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">المؤثرات الصوتية الهادئة (دون موسيقى)</Text>
              {preferredSoundEnabled ? <Volume2 size={16} color={theme.sage} /> : <VolumeX size={16} color={theme.textMuted} />}
            </View>
          </View>
          <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3.5 gap-1">
            <View className="flex-row items-center justify-end gap-1.5">
              <Text style={{ color: theme.sage }} className="text-xs font-bold">مصحف المدينة الحديث KFGQPC V2.2</Text>
              <BookOpen size={14} color={theme.sage} />
            </View>
            <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right">
              آخر صفحة مقروءة: {lastPage} • مجموع التسبيح: {totalTasbeehCount}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.push('/support')}
          style={{ backgroundColor: theme.surface, borderColor: theme.gold }}
          className="rounded-3xl border p-5 mt-4 flex-row items-center justify-between active:opacity-85"
        >
          <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-2xl px-3 py-1.5">
            <Text style={{ color: theme.gold }} className="text-xs font-bold">فتح ↗</Text>
          </View>
          <View className="flex-1 items-end mx-3">
            <Text style={{ color: theme.textPrimary }} className="text-base font-black">
              الدعم والرسائل والإدارة
            </Text>
            <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right mt-0.5">
              أرسل استفسارك أو اقتراحك أو بلاغك وتابع الردود بأمان
            </Text>
          </View>
          <View style={{ backgroundColor: theme.goldSoftBg }} className="w-11 h-11 rounded-2xl items-center justify-center">
            <Headphones size={20} color={theme.gold} />
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
