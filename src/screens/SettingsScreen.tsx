import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, Linking } from 'react-native';
import { THEME_PRESETS, getPresetMeta, useTheme } from '../theme';
import { useNavigation } from '../navigation/NavigationContext';
import { CLOUD_CONFIG, NAFSI_SUPPORT_EMAIL, isCloudConfigured } from '../config/cloudConfig';
import {
  CharacterGender,
  DEFAULT_ROUTINE_SETTINGS,
  DailyRoutineSettings,
  loadCharacterGender,
  loadDailyRoutineSettings,
  loadTodaySerenity,
  saveCharacterGender,
  saveDailyRoutineSettings,
  saveTodaySerenity,
} from '../storage/serenityStorage';
import { loadFavorites } from '../storage/favoritesStorage';
import {
  AudioHapticsPrefs,
  DEFAULT_AUDIO_HAPTICS_PREFS,
  MUEZZIN_PROFILES,
  isAdhanPlayingNow,
  loadAudioHapticsPrefs,
  playSoftFeedback,
  saveAudioHapticsPrefs,
  subscribeAdhanPlaybackState,
  triggerNafsiSoundAndHaptic,
  updateActiveAdhanVolume,
} from '../utils/soundEffects';
import { UserAccountSession, loadAccountSession } from '../services/authAccountService';
import { AccountAuthModal } from '../components/AccountAuthModal';
import {
  AdhanAudioCustomization,
  DEFAULT_ADHAN_CUSTOMIZATION,
  loadAdhanCustomization,
  presentNonIntrusiveAdhanAlert,
  saveAdhanCustomization,
  stopAdhanAndDismissBanner,
  syncAdhanAndAlertState,
} from '../services/adhanNotificationService';
import { scaleFont, scaleSize } from '../utils/responsiveScale';

const SLEEP_HOURS = [21, 22, 23, 0];
const WAKE_HOURS = [3, 4, 5, 6];

function formatHourShort(hour24: number): string {
  if (hour24 === 0) return '12 ص';
  if (hour24 >= 12) return `${hour24 === 12 ? 12 : hour24 - 12} م`;
  return `${hour24} ص`;
}

export const SettingsScreen: React.FC = () => {
  const { colors, isDark, presetId, autoTimeSync, softEffects, toggleTheme, setPresetId, setAutoTimeSync, setSoftEffects, resetThemeDefaults } = useTheme();
  const { navigate } = useNavigation();

  const [dhikrCountToday, setDhikrCountToday] = useState<number>(0);
  const [favoritesCount, setFavoritesCount] = useState<number>(0);
  const [gender, setGender] = useState<CharacterGender>('boy');
  const [routine, setRoutine] = useState<DailyRoutineSettings>(DEFAULT_ROUTINE_SETTINGS);
  const [audioPrefs, setAudioPrefs] = useState<AudioHapticsPrefs>(DEFAULT_AUDIO_HAPTICS_PREFS);
  const [adhanCustom, setAdhanCustom] = useState<AdhanAudioCustomization>(DEFAULT_ADHAN_CUSTOMIZATION);
  const [isAdhanPlaying, setIsAdhanPlaying] = useState<boolean>(() => isAdhanPlayingNow());
  const [session, setSession] = useState<UserAccountSession | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);

  const loadSummary = useCallback(async (): Promise<void> => {
    const [serenity, favs, loadedGender, loadedRoutine, loadedAudio, loadedAdhanCustom, loadedSession] = await Promise.all([
      loadTodaySerenity(),
      loadFavorites(),
      loadCharacterGender(),
      loadDailyRoutineSettings(),
      loadAudioHapticsPrefs(),
      loadAdhanCustomization(),
      loadAccountSession(),
    ]);
    setDhikrCountToday(serenity.dhikrCountToday);
    setFavoritesCount(favs.length);
    setGender(loadedGender);
    setRoutine(loadedRoutine);
    setAudioPrefs(loadedAudio);
    setAdhanCustom(loadedAdhanCustom);
    setSession(loadedSession);
  }, []);

  useEffect(() => {
    void loadSummary();
    const unsubscribe = subscribeAdhanPlaybackState(setIsAdhanPlaying);
    return unsubscribe;
  }, [loadSummary]);

  const updateRoutine = (next: DailyRoutineSettings): void => {
    setRoutine(next);
    void saveDailyRoutineSettings(next);
  };

  const updateAudio = (next: AudioHapticsPrefs): void => {
    setAudioPrefs(next);
    void saveAudioHapticsPrefs(next).then(() => syncAdhanAndAlertState());
  };

  const updateAdhanCustom = (next: AdhanAudioCustomization): void => {
    setAdhanCustom(next);
    void saveAdhanCustomization(next);
  };

  const handleAdjustAdhanVolume = (delta: number): void => {
    const clamped = Math.max(0.1, Math.min(1, Number((adhanCustom.adhanVolume + delta).toFixed(2))));
    if (clamped === adhanCustom.adhanVolume) return;
    const next = { ...adhanCustom, adhanVolume: clamped };
    updateAdhanCustom(next);
    if (isAdhanPlayingNow()) updateActiveAdhanVolume(clamped);
    void playSoftFeedback('tap', audioPrefs);
  };

  const handleSelectMuezzin = (muezzinId: AdhanAudioCustomization['muezzinId']): void => {
    const next = { ...adhanCustom, muezzinId };
    updateAdhanCustom(next);
    if (isAdhanPlayingNow()) {
      const profile = MUEZZIN_PROFILES.find((m) => m.id === muezzinId);
      void presentNonIntrusiveAdhanAlert(
        'تجربة نداء الأذان',
        `${profile?.labelAr ?? 'أذان'} • مستوى الصوت ${Math.round(next.adhanVolume * 100)}%`,
        next.adhanVolume,
        muezzinId,
        { forcePreview: true }
      );
    } else {
      void playSoftFeedback('tap', audioPrefs);
    }
  };

  const handleTestAdhanNow = (): void => {
    const profile = MUEZZIN_PROFILES.find((m) => m.id === adhanCustom.muezzinId);
    void presentNonIntrusiveAdhanAlert(
      'تجربة نداء الأذان',
      `${profile?.labelAr ?? 'أذان'} • مستوى الصوت ${Math.round(adhanCustom.adhanVolume * 100)}%`,
      adhanCustom.adhanVolume,
      adhanCustom.muezzinId,
      { forcePreview: true }
    );
  };

  const handleStopAdhanNow = (): void => {
    stopAdhanAndDismissBanner();
    void playSoftFeedback('tap', audioPrefs);
  };

  const handleGenderChange = (nextGender: CharacterGender): void => {
    setGender(nextGender);
    void saveCharacterGender(nextGender);
  };

  const confirmResetToday = (): void => {
    Alert.alert('تصفير حصاد اليوم', 'هل تريد إعادة ضبط عداد أذكار اليوم فقط؟ (لن تحذف مفضلتك)', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'نعم، صفر اليوم',
        style: 'destructive',
        onPress: () => {
          void saveTodaySerenity(0, 0, 0, 0, [], 'steady', 0, 0, []).then(() => setDhikrCountToday(0));
        },
      },
    ]);
  };

  const openDeveloperMail = async (): Promise<void> => {
    const targetEmail = CLOUD_CONFIG.developerEmail.trim() || NAFSI_SUPPORT_EMAIL;
    const subject = encodeURIComponent('دعم وتطوير تطبيق نفسي');
    try {
      await Linking.openURL(`mailto:${targetEmail}?subject=${subject}`);
    } catch {
      Alert.alert('بريد المطور', `يمكنك المراسلة على: ${targetEmail}`);
    }
  };

  const activePresetMeta = getPresetMeta(presetId);
  const cloudActive = isCloudConfigured();
  const activeBtnTextColor = isDark ? '#050914' : '#FFFFFF';
  const activeSubTextColor = isDark ? '#1E293B' : '#F1F5F9';
  const switchThumbOff = isDark ? '#CBD5E1' : '#FFFFFF';
  const volumePercent = Math.round(adhanCustom.adhanVolume * 100);
  const isMinVolume = adhanCustom.adhanVolume <= 0.11;
  const isMaxVolume = adhanCustom.adhanVolume >= 0.99;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>مظهر الواجهة والتخصيص الجذري</Text>

        <View style={[styles.livePreviewBox, { backgroundColor: colors.background, borderColor: colors.primary }]}>
          <View style={styles.previewHeader}>
            <View style={[styles.previewPill, { backgroundColor: colors.primary }]}>
              <Text style={[styles.previewPillText, { color: activeBtnTextColor }]}>{isDark ? 'ليلي' : 'نهاري'}</Text>
            </View>
            <Text style={[styles.previewTitle, { color: colors.textPrimary }]}>{`معاينة حية: ${activePresetMeta.nameAr}`}</Text>
          </View>
          <View style={[styles.previewSurface, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
            <Text style={[styles.previewVerse, { color: colors.primary }]}>﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾</Text>
            <Text style={[styles.previewDesc, { color: colors.textSecondary }]}>{activePresetMeta.subtitleAr}</Text>
          </View>
        </View>

        <View style={styles.themesGrid}>
          {THEME_PRESETS.map((preset) => {
            const selected = preset.id === presetId;
            const swatch = isDark ? preset.darkPrimary : preset.lightPrimary;
            return (
              <TouchableOpacity
                key={preset.id}
                style={[styles.themeTile, { backgroundColor: selected ? colors.surfaceCard : colors.background, borderColor: selected ? swatch : colors.border }]}
                onPress={() => {
                  setPresetId(preset.id);
                  void triggerNafsiSoundAndHaptic('tap', 'arena');
                }}
                activeOpacity={0.82}
              >
                <View style={[styles.swatchDot, { backgroundColor: swatch }]} />
                <Text style={[styles.themeName, { color: selected ? swatch : colors.textPrimary }]} numberOfLines={1}>
                  {preset.nameAr}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.switchRow}>
          <Switch value={autoTimeSync} onValueChange={setAutoTimeSync} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={autoTimeSync ? '#FFFFFF' : switchThumbOff} />
          <View style={styles.switchLabelBox}>
            <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>التناغم التلقائي مع وقت اليوم</Text>
            <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>يتحول المظهر بين النهاري والليلي تلقائيا حسب الساعة</Text>
          </View>
        </View>

        <View style={styles.switchRow}>
          <Switch value={softEffects} onValueChange={setSoftEffects} trackColor={{ false: colors.border, true: colors.secondary }} thumbColor={softEffects ? '#FFFFFF' : switchThumbOff} />
          <View style={styles.switchLabelBox}>
            <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>نعومة الحركة والإضاءة</Text>
            <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>تشغيل الهالات والحركات الهادئة في المشاهد التفاعلية</Text>
          </View>
        </View>

        <View style={styles.appearanceBtns}>
          <TouchableOpacity style={[styles.halfBtn, { backgroundColor: colors.primary }]} onPress={toggleTheme} activeOpacity={0.82}>
            <Text style={[styles.halfBtnText, { color: activeBtnTextColor }]}>{isDark ? 'تثبيت النهاري' : 'تثبيت الليلي'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.halfBtnOutline, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]} onPress={resetThemeDefaults} activeOpacity={0.82}>
            <Text style={[styles.halfBtnText, { color: colors.textPrimary }]}>استعادة الافتراضي</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>الأصوات الناعمة والاهتزاز والأذان</Text>

        <View style={styles.switchRow}>
          <Switch value={audioPrefs.soundEnabled} onValueChange={(val) => updateAudio({ ...audioPrefs, soundEnabled: val })} trackColor={{ false: colors.border, true: colors.secondary }} thumbColor={audioPrefs.soundEnabled ? '#FFFFFF' : switchThumbOff} />
          <View style={styles.switchLabelBox}>
            <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>المؤثرات الصوتية الناعمة</Text>
            <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>نغمة هادئة عند التسبيح والتنبيهات وإجابات المسابقات</Text>
          </View>
        </View>

        <View style={styles.switchRow}>
          <Switch value={audioPrefs.hapticsEnabled} onValueChange={(val) => updateAudio({ ...audioPrefs, hapticsEnabled: val })} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={audioPrefs.hapticsEnabled ? '#FFFFFF' : switchThumbOff} />
          <View style={styles.switchLabelBox}>
            <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>الاهتزاز اللمسي اللطيف</Text>
            <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>نبضة لمسية خفيفة مع النقر وإتمام الأعداد</Text>
          </View>
        </View>

        <View style={styles.chipsRow}>
          {[{ key: 'gentle' as const, label: 'نبرة هادئة' }, { key: 'balanced' as const, label: 'نبرة متوازنة' }].map((lvl) => {
            const active = audioPrefs.toneLevel === lvl.key;
            return (
              <TouchableOpacity
                key={lvl.key}
                style={[styles.optionChip, { backgroundColor: active ? colors.secondary : colors.surfaceCard, borderColor: active ? colors.secondary : colors.border }]}
                onPress={() => updateAudio({ ...audioPrefs, toneLevel: lvl.key })}
                activeOpacity={0.8}
              >
                <Text style={[styles.optionChipText, { color: active ? activeBtnTextColor : colors.textPrimary }]}>{lvl.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={[styles.outlineBtn, { borderColor: colors.secondary, backgroundColor: colors.surfaceCard }]} onPress={() => void playSoftFeedback('success', audioPrefs)} activeOpacity={0.8}>
          <Text style={[styles.outlineBtnText, { color: colors.secondary }]}>تجربة النغمة والاهتزاز الآن</Text>
        </TouchableOpacity>

        <View style={[styles.sectionDivider, { backgroundColor: colors.border }]} />

        <View style={styles.adhanHeaderRow}>
          <View style={[styles.volumeBadge, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}>
            <Text style={[styles.volumeBadgeText, { color: colors.primary }]}>{`${volumePercent}%`}</Text>
          </View>
          <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>مستوى صوت الأذان</Text>
        </View>

        <View style={styles.dualBtnsRow}>
          <TouchableOpacity
            style={[styles.halfBtnOutline, { borderColor: isMaxVolume ? colors.border : colors.primary, backgroundColor: colors.surfaceCard, opacity: isMaxVolume ? 0.55 : 1 }]}
            onPress={() => handleAdjustAdhanVolume(0.1)}
            disabled={isMaxVolume}
            activeOpacity={0.8}
          >
            <Text style={[styles.halfBtnText, { color: isMaxVolume ? colors.textMuted : colors.textPrimary }]}>رفع الصوت (+)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.halfBtnOutline, { borderColor: isMinVolume ? colors.border : colors.primary, backgroundColor: colors.surfaceCard, opacity: isMinVolume ? 0.55 : 1 }]}
            onPress={() => handleAdjustAdhanVolume(-0.1)}
            disabled={isMinVolume}
            activeOpacity={0.8}
          >
            <Text style={[styles.halfBtnText, { color: isMinVolume ? colors.textMuted : colors.textPrimary }]}>خفض الصوت (-)</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.subLabelStrong, { color: colors.textPrimary }]}>اختيار المؤذن</Text>
        <View style={styles.muezzinGrid}>
          {MUEZZIN_PROFILES.map((m) => {
            const selected = adhanCustom.muezzinId === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[styles.muezzinCard, { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primary : colors.surfaceCard }]}
                onPress={() => handleSelectMuezzin(m.id)}
                activeOpacity={0.82}
              >
                <Text style={[styles.muezzinTitle, { color: selected ? activeBtnTextColor : colors.textPrimary }]}>{m.labelAr}</Text>
                <Text style={[styles.muezzinSub, { color: selected ? activeSubTextColor : colors.textSecondary }]} numberOfLines={2}>{m.subtitleAr}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.switchRow}>
          <Switch value={adhanCustom.stopOnVolumeDown} onValueChange={(val) => updateAdhanCustom({ ...adhanCustom, stopOnVolumeDown: val })} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={adhanCustom.stopOnVolumeDown ? '#FFFFFF' : switchThumbOff} />
          <View style={styles.switchLabelBox}>
            <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>إيقاف الأذان عند خفض الصوت</Text>
            <Text style={[styles.itemDesc, { color: colors.textSecondary }]}>يدعم الإيقاف المباشر من إشعار قفل الشاشة أو زر الرجوع أو خفض الصوت عند التوفر</Text>
          </View>
        </View>

        <View style={styles.dualBtnsRow}>
          <TouchableOpacity style={[styles.adhanTestBtn, { backgroundColor: colors.primary }]} onPress={handleTestAdhanNow} activeOpacity={0.82}>
            <Text style={[styles.halfBtnText, { color: activeBtnTextColor }]}>{isAdhanPlaying ? 'إعادة تجربة الأذان' : 'تجربة صوت الأذان الآن'}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.adhanStopBtn,
              {
                borderColor: isAdhanPlaying ? '#EF4444' : colors.border,
                backgroundColor: isAdhanPlaying ? (isDark ? 'rgba(239, 68, 68, 0.18)' : '#FEE2E2') : colors.surfaceCard,
              },
            ]}
            onPress={handleStopAdhanNow}
            activeOpacity={0.82}
          >
            <Text style={[styles.halfBtnText, { color: isAdhanPlaying ? (isDark ? '#FCA5A5' : '#B91C1C') : colors.textPrimary }]}>إيقاف الأذان</Text>
          </TouchableOpacity>
        </View>

        {isAdhanPlaying && (
          <View style={[styles.playingStatusBox, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}>
            <Text style={[styles.playingStatusText, { color: colors.primary }]}>
              جاري تشغيل نداء الأذان الآن • يمكنك الإيقاف فوراً من هنا أو من إشعار قفل الشاشة
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>الحساب والمزامنة</Text>
        <Text style={[styles.supportHint, { color: colors.textSecondary }]}>
          {session ? `مسجل باسم: ${session.displayName} • اللقب: ${session.rankTitle} (${session.totalPoints} نقطة)` : 'سجل دخولك لحفظ مستواك في مجالس المسابقات ومزامنة لوحة الصدارة.'}
        </Text>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primary }]} onPress={() => setIsAuthOpen(true)} activeOpacity={0.82}>
          <Text style={[styles.actionBtnText, { color: activeBtnTextColor }]}>{session ? 'إدارة الحساب وتسجيل الخروج' : 'تسجيل الدخول / إنشاء حساب'}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>أوقات السكون واليقظة والشخصية</Text>
        <View style={styles.switchRow}>
          <Switch value={routine.autoTimeSync} onValueChange={(val) => updateRoutine({ ...routine, autoTimeSync: val })} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={routine.autoTimeSync ? '#FFFFFF' : switchThumbOff} />
          <View style={styles.switchLabelBox}>
            <Text style={[styles.itemTitle, { color: colors.textPrimary }]}>مزامنة هيئة الشخصية مع الوقت</Text>
          </View>
        </View>

        <Text style={[styles.subLabel, { color: colors.textSecondary }]}>بداية وقت السكون والنوم:</Text>
        <View style={styles.chipsRow}>
          {SLEEP_HOURS.map((hr) => {
            const active = routine.sleepStartHour === hr;
            return (
              <TouchableOpacity
                key={`sleep-${hr}`}
                style={[styles.optionChip, { backgroundColor: active ? colors.sectionAccents.sleep : colors.surfaceCard, borderColor: active ? colors.sectionAccents.sleep : colors.border }]}
                onPress={() => updateRoutine({ ...routine, sleepStartHour: hr })}
                activeOpacity={0.8}
              >
                <Text style={[styles.optionChipText, { color: active ? activeBtnTextColor : colors.textPrimary }]}>{formatHourShort(hr)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.subLabel, { color: colors.textSecondary }]}>وقت اليقظة المعتاد:</Text>
        <View style={styles.chipsRow}>
          {WAKE_HOURS.map((hr) => {
            const active = routine.wakeHour === hr;
            return (
              <TouchableOpacity
                key={`wake-${hr}`}
                style={[styles.optionChip, { backgroundColor: active ? colors.primary : colors.surfaceCard, borderColor: active ? colors.primary : colors.border }]}
                onPress={() => updateRoutine({ ...routine, wakeHour: hr })}
                activeOpacity={0.8}
              >
                <Text style={[styles.optionChipText, { color: active ? activeBtnTextColor : colors.textPrimary }]}>{formatHourShort(hr)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={[styles.subLabel, { color: colors.textSecondary }]}>الشخصية الرمزية:</Text>
        <View style={styles.chipsRow}>
          {[{ key: 'boy' as CharacterGender, label: 'شخصية ولد' }, { key: 'girl' as CharacterGender, label: 'شخصية بنت' }].map((item) => {
            const active = gender === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[styles.optionChip, { backgroundColor: active ? colors.secondary : colors.surfaceCard, borderColor: active ? colors.secondary : colors.border }]}
                onPress={() => handleGenderChange(item.key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.optionChipText, { color: active ? activeBtnTextColor : colors.textPrimary }]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>التوثيق وحصاد اليوم والدعم</Text>
        <View style={styles.statRow}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{dhikrCountToday}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>أذكار حصاد اليوم</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statValue, { color: colors.secondary }]}>{favoritesCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>المحفوظات بالمفضلة</Text>
        </View>
        <View style={styles.statRow}>
          <Text style={[styles.statValue, { color: cloudActive ? colors.secondary : colors.accentCalm }]}>{cloudActive ? 'سحابي متصل' : 'محلي'}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>حالة السحابة</Text>
        </View>

        <TouchableOpacity style={[styles.outlineBtn, { borderColor: colors.border, backgroundColor: colors.surfaceCard }]} onPress={confirmResetToday} activeOpacity={0.8}>
          <Text style={[styles.outlineBtnText, { color: colors.textPrimary }]}>تصفير حصاد الأذكار لليوم</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.secondary }]} onPress={() => navigate('Community')} activeOpacity={0.82}>
          <Text style={[styles.actionBtnText, { color: activeBtnTextColor }]}>فتح مجلس الفوائد وخدمة المطورين</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.outlineBtn, { borderColor: colors.secondary, backgroundColor: colors.surfaceCard }]} onPress={() => void openDeveloperMail()} activeOpacity={0.8}>
          <Text style={[styles.outlineBtnText, { color: colors.secondary }]}>مراسلة المطور ودعم التطوير (nafsicloud1)</Text>
        </TouchableOpacity>
      </View>

      <AccountAuthModal visible={isAuthOpen} session={session} onSessionChange={setSession} onClose={() => setIsAuthOpen(false)} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: scaleSize(16), paddingBottom: scaleSize(36) },
  sectionCard: { padding: scaleSize(15), borderRadius: 18, borderWidth: 1.2, marginBottom: scaleSize(14), overflow: 'hidden' },
  sectionTitle: { fontSize: scaleFont(15), fontWeight: '700', textAlign: 'right', marginBottom: scaleSize(12) },
  livePreviewBox: { borderRadius: 14, borderWidth: 1.2, padding: scaleSize(11), marginBottom: scaleSize(12) },
  previewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  previewPill: { paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(3), borderRadius: 999 },
  previewPillText: { fontSize: scaleFont(11), fontWeight: '700' },
  previewTitle: { fontSize: scaleFont(13), fontWeight: '700' },
  previewSurface: { borderRadius: 10, borderWidth: 1, padding: scaleSize(10), alignItems: 'center' },
  previewVerse: { fontSize: scaleFont(14), fontWeight: '700', textAlign: 'center', marginBottom: 3 },
  previewDesc: { fontSize: scaleFont(11), textAlign: 'center' },
  themesGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginBottom: 12 },
  themeTile: { width: '48.5%', flexDirection: 'row-reverse', alignItems: 'center', gap: 8, paddingHorizontal: scaleSize(10), paddingVertical: scaleSize(10), borderRadius: 12, borderWidth: 1.3 },
  swatchDot: { width: 16, height: 16, borderRadius: 8 },
  themeName: { fontSize: scaleFont(12), fontWeight: '700', flex: 1, textAlign: 'right' },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10 },
  switchLabelBox: { flex: 1, alignItems: 'flex-end' },
  itemTitle: { fontSize: scaleFont(13.5), fontWeight: '700', textAlign: 'right' },
  itemDesc: { fontSize: scaleFont(11), textAlign: 'right', marginTop: 2, lineHeight: 16 },
  appearanceBtns: { flexDirection: 'row-reverse', gap: 10, marginTop: 4 },
  dualBtnsRow: { flexDirection: 'row-reverse', gap: 10, marginBottom: 12 },
  halfBtn: { flex: 1, minHeight: scaleSize(44), paddingVertical: scaleSize(10), paddingHorizontal: scaleSize(8), borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  halfBtnOutline: { flex: 1, minHeight: scaleSize(44), paddingVertical: scaleSize(10), paddingHorizontal: scaleSize(8), borderRadius: 12, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center' },
  halfBtnText: { fontSize: scaleFont(12.5), fontWeight: '700', textAlign: 'center' },
  sectionDivider: { height: 1, marginVertical: 14 },
  adhanHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  volumeBadge: { paddingHorizontal: scaleSize(12), paddingVertical: scaleSize(4), borderRadius: 999, borderWidth: 1.2 },
  volumeBadgeText: { fontSize: scaleFont(13), fontWeight: '700', fontVariant: ['tabular-nums'] },
  subLabel: { fontSize: scaleFont(12), fontWeight: '600', textAlign: 'right', marginBottom: 6, marginTop: 6 },
  subLabelStrong: { fontSize: scaleFont(13), fontWeight: '700', textAlign: 'right', marginBottom: 8, marginTop: 2 },
  muezzinGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8, marginBottom: 12 },
  muezzinCard: { width: '48.5%', borderRadius: 12, borderWidth: 1.3, paddingVertical: scaleSize(10), paddingHorizontal: scaleSize(10), alignItems: 'flex-end', justifyContent: 'center' },
  muezzinTitle: { fontSize: scaleFont(12), fontWeight: '700', textAlign: 'right', marginBottom: 2 },
  muezzinSub: { fontSize: scaleFont(10.5), textAlign: 'right', lineHeight: 15 },
  adhanTestBtn: { flex: 1.3, minHeight: scaleSize(46), paddingVertical: scaleSize(11), paddingHorizontal: scaleSize(10), borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  adhanStopBtn: { flex: 1, minHeight: scaleSize(46), paddingVertical: scaleSize(11), paddingHorizontal: scaleSize(10), borderRadius: 12, borderWidth: 1.3, alignItems: 'center', justifyContent: 'center' },
  playingStatusBox: { borderRadius: 12, borderWidth: 1, paddingVertical: scaleSize(8), paddingHorizontal: scaleSize(10), marginTop: 2 },
  playingStatusText: { fontSize: scaleFont(11.5), fontWeight: '700', textAlign: 'center', lineHeight: 17 },
  chipsRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  optionChip: { paddingHorizontal: scaleSize(13), paddingVertical: scaleSize(7), borderRadius: 10, borderWidth: 1 },
  optionChipText: { fontSize: scaleFont(12), fontWeight: '700' },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  statLabel: { fontSize: scaleFont(13) },
  statValue: { fontSize: scaleFont(14), fontWeight: '700' },
  actionBtn: { width: '100%', minHeight: scaleSize(45), paddingVertical: scaleSize(12), borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  actionBtnText: { fontSize: scaleFont(13.5), fontWeight: '700' },
  outlineBtn: { width: '100%', minHeight: scaleSize(42), paddingVertical: scaleSize(10), borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  outlineBtnText: { fontSize: scaleFont(12.5), fontWeight: '600' },
  supportHint: { fontSize: scaleFont(12), textAlign: 'right', lineHeight: 19, marginBottom: 6 },
});
