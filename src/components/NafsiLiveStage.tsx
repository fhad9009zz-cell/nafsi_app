import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TouchableOpacity, ScrollView, Modal } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import { NafsiTimeSnapshot, PrayerKey } from '../utils/nafsiTimeEngine';
import { CharacterGender, ContinuityInfo, UserMoodState } from '../storage/serenityStorage';
import { NafsiCharacterSvg, CharacterPose } from './NafsiCharacterSvg';
import { NafsiSkyLayer, NafsiTerrainLayer } from './NafsiStageBackdrop';
import { getStageAtmosphere } from '../utils/nafsiStageTheme';
import { useNafsiStageMotion } from '../hooks/useNafsiStageMotion';
import {
  DhikrPresetId,
  STAGE_DHIKR_PRESETS,
  getStageDhikrPreset,
} from '../data/stageDhikrPresets';

interface NafsiLiveStageProps {
  snapshot: NafsiTimeSnapshot;
  completedPrayers: PrayerKey[];
  dhikrCountToday: number;
  continuity: ContinuityInfo;
  activeMood: UserMoodState;
  characterGender: CharacterGender;
  selectedPresetId: DhikrPresetId;
  presetCounts: Record<DhikrPresetId, number>;
  onSelectPreset: (presetId: DhikrPresetId) => void;
  onResetPresetCount: (presetId: DhikrPresetId) => void;
  onToggleGender: (gender: CharacterGender) => void;
  onTogglePrayer: (prayer: PrayerKey) => void;
  onOpenCityModal: () => void;
  onOpenNotifications?: () => void;
  onTapDhikr: () => void;
}

export const NafsiLiveStage: React.FC<NafsiLiveStageProps> = ({
  snapshot,
  completedPrayers,
  dhikrCountToday,
  continuity,
  activeMood,
  characterGender,
  selectedPresetId,
  presetCounts,
  onSelectPreset,
  onResetPresetCount,
  onToggleGender,
  onTogglePrayer,
  onOpenCityModal,
  onOpenNotifications,
  onTapDhikr,
}) => {
  const { colors, isDark } = useTheme();
  const { moderateScale, isLargeDevice } = useResponsive();
  const [isSourceModalOpen, setIsSourceModalOpen] = useState<boolean>(false);

  const activePreset = getStageDhikrPreset(selectedPresetId);
  const currentPresetCount = presetCounts[selectedPresetId] ?? 0;

  const motion = useNafsiStageMotion({
    userMood: activeMood,
    effectType: activePreset.effectType,
    onTapDhikr,
  });

  const atmosphere = getStageAtmosphere(snapshot.visualPeriod, isDark);
  const isLightSky = !isDark && snapshot.visualPeriod !== 'night';
  const hudTextPrimary = isLightSky ? '#0F172A' : '#F8FAFC';
  const hudTextSecondary = isLightSky ? '#334155' : '#CBD5E1';
  const activeChipTextColor = isLightSky ? '#FFFFFF' : '#050914';

  const stageHeight = isLargeDevice ? moderateScale(252) : moderateScale(224);
  const activePose: CharacterPose =
    activeMood === 'resting'
      ? 'resting'
      : activeMood === 'serene'
        ? 'dua'
        : activeMood === 'steady'
          ? 'tasbih'
          : 'walking';

  const poseLabel =
    activePose === 'resting'
      ? 'سكون ونوم'
      : activePose === 'dua'
        ? 'خشوع ودعاء'
        : activePose === 'tasbih'
          ? 'جلوس للتسبيح'
          : 'سير ومجاهدة';

  const displayTitle =
    selectedPresetId === 'time-wird'
      ? snapshot.dhikrAlert.currentWindowTitle
      : activePreset.title;
  const displayDhikrText =
    selectedPresetId === 'time-wird'
      ? snapshot.dhikrAlert.currentDhikrText
      : activePreset.dhikrText;
  const displayMeaning =
    selectedPresetId === 'time-wird'
      ? snapshot.dhikrAlert.currentMeaning
      : activePreset.meaning;
  const displaySource =
    selectedPresetId === 'time-wird'
      ? snapshot.dhikrAlert.currentSource
      : activePreset.source;

  const continuityNote =
    continuity.status === 'steady' && continuity.consecutiveDays > 0
      ? `مواظبة منذ ${continuity.consecutiveDays} ${continuity.consecutiveDays === 1 ? 'يوم' : 'أيام'}`
      : continuity.status === 'returning'
        ? 'جدد نيتك • أحب الأعمال أدومها وإن قل'
        : 'انقر على الشخصية للذكر والعد';

  const countLabel =
    activePreset.recommendedCount > 0
      ? `${currentPresetCount} / ${activePreset.recommendedCount}`
      : `العد: ${currentPresetCount}`;

  const handleCyclePreset = (): void => {
    const idx = STAGE_DHIKR_PRESETS.findIndex((item) => item.id === selectedPresetId);
    const nextIdx = (idx + 1) % STAGE_DHIKR_PRESETS.length;
    onSelectPreset(STAGE_DHIKR_PRESETS[nextIdx].id);
  };

  return (
    <View style={[styles.heroContainer, { borderColor: atmosphere.hudGlassBorder }]}>
      <NafsiSkyLayer
        atmosphere={atmosphere}
        celestialIsSun={snapshot.celestialIsSun}
        celestialArcProgress={snapshot.celestialArcProgress}
        cloudStyle={motion.cloudStyle}
        starStyle={motion.starStyle}
      />

      {/* الشريط العلوي الطافي: التاريخ والساعة والمواقيت */}
      <View style={styles.floatingHud}>
        <View style={styles.hudTopRow}>
          <View style={styles.topLeftActions}>
            <TouchableOpacity
              style={[
                styles.glassPill,
                { backgroundColor: atmosphere.hudGlassBg, borderColor: atmosphere.hudGlassBorder },
              ]}
              onPress={onOpenCityModal}
              activeOpacity={0.8}
            >
              <Text style={[styles.cityText, { color: atmosphere.ringAccent }]}>
                {`${snapshot.city.nameAr} ▾`}
              </Text>
            </TouchableOpacity>

            {onOpenNotifications && (
              <TouchableOpacity
                style={[
                  styles.glassPill,
                  styles.notifBtn,
                  { backgroundColor: atmosphere.hudGlassBg, borderColor: atmosphere.hudGlassBorder },
                ]}
                onPress={onOpenNotifications}
                activeOpacity={0.8}
              >
                <Svg width="14" height="14" viewBox="0 0 24 24">
                  <Path
                    d="M 18 8 A 6 6 0 0 0 6 8 C 6 15 3 17 3 17 L 21 17 C 21 17 18 15 18 8 Z"
                    fill="none"
                    stroke={atmosphere.ringAccent}
                    strokeWidth="2"
                  />
                  <Circle cx="12" cy="20" r="1.4" fill={atmosphere.ringAccent} />
                </Svg>
                <Text style={[styles.notifLabel, { color: hudTextPrimary }]}>التنبيهات</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.dateCol}>
            <View style={styles.liveDayRow}>
              <Text style={[styles.weekdayTitle, { color: hudTextPrimary }]}>
                {snapshot.arabicWeekday}
              </Text>
              <View style={[styles.liveDot, { backgroundColor: colors.sectionAccents.tahseen }]} />
            </View>
            <Text style={[styles.dateSubText, { color: hudTextSecondary }]}>
              {`${snapshot.hijriInfo.formattedAr} • ${snapshot.gregorianFormatted}`}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.clockGlassRow,
            { backgroundColor: atmosphere.hudGlassBg, borderColor: atmosphere.hudGlassBorder },
          ]}
        >
          <View style={styles.clockSide}>
            <Text style={[styles.clockLabel, { color: hudTextSecondary }]}>
              {`المتبقي لـ ${snapshot.nextEventLabel}`}
            </Text>
            <Text style={[styles.countdownTimer, { color: atmosphere.ringAccent, fontSize: moderateScale(20) }]}>
              {snapshot.countdownText}
            </Text>
          </View>
          <View style={[styles.hudDivider, { backgroundColor: atmosphere.hudGlassBorder }]} />
          <View style={styles.clockSideRight}>
            <Text style={[styles.clockLabel, { color: hudTextSecondary }]}>الساعة الآن</Text>
            <Text style={[styles.liveClockText, { color: hudTextPrimary, fontSize: moderateScale(17) }]}>
              {snapshot.liveClockTime}
            </Text>
          </View>
        </View>

        <View style={styles.prayersRow}>
          {snapshot.prayers.map((prayer) => {
            const isDone = completedPrayers.includes(prayer.key);
            const isNext = prayer.key === snapshot.nextPrayerKey;
            const doneBg = colors.sectionAccents.tahseen;
            return (
              <TouchableOpacity
                key={prayer.key}
                style={[
                  styles.prayerPill,
                  {
                    backgroundColor: isDone ? doneBg : atmosphere.hudGlassBg,
                    borderColor: isDone
                      ? doneBg
                      : isNext
                        ? atmosphere.ringAccent
                        : atmosphere.hudGlassBorder,
                  },
                ]}
                onPress={() => onTogglePrayer(prayer.key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.prayerName, { color: isDone ? activeChipTextColor : hudTextPrimary }]}>
                  {isDone ? `${prayer.label} ✓` : prayer.label}
                </Text>
                <Text style={[styles.prayerTime, { color: isDone ? activeChipTextColor : hudTextSecondary }]}>
                  {prayer.timeFormatted}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* شريط تنويع الأذكار المباشر */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetRow}>
        {STAGE_DHIKR_PRESETS.map((preset) => {
          const isSelected = preset.id === selectedPresetId;
          return (
            <TouchableOpacity
              key={preset.id}
              style={[
                styles.presetChip,
                {
                  backgroundColor: isSelected ? preset.effectColor : atmosphere.hudGlassBg,
                  borderColor: isSelected ? preset.effectColor : atmosphere.hudGlassBorder,
                },
              ]}
              onPress={() => onSelectPreset(preset.id)}
              activeOpacity={0.82}
            >
              <Text style={[styles.presetChipText, { color: isSelected ? '#050914' : hudTextPrimary }]}>
                {preset.shortLabel}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* ساحة الشخصية السعودية خالية تماما من أي صندوق يغطيها */}
      <Pressable
        onPress={motion.handlePress}
        style={[styles.characterStage, { height: stageHeight }]}
        accessibilityRole="button"
        accessibilityLabel="انقر على الشخصية للذكر والعد"
      >
        <NafsiTerrainLayer
          atmosphere={atmosphere}
          calmFactor={motion.calmFactor}
          effectType={activePreset.effectType}
          effectColor={activePreset.effectColor}
          presetCount={currentPresetCount}
          rippleStyle={motion.rippleStyle}
          auraBreathStyle={motion.auraBreathStyle}
          effectParticleStyle={motion.effectParticleStyle}
        />

        <NafsiCharacterSvg
          gender={characterGender}
          activePose={activePose}
          skinTone={atmosphere.skinTone}
          garmentMain={atmosphere.garmentMain}
          garmentShade={atmosphere.garmentShade}
          headwearColor={atmosphere.headwearColor}
          shumaghAccent={atmosphere.shumaghAccent}
          iqalColor={atmosphere.iqalColor}
          accentColor={activePreset.effectColor}
          shoeColor={atmosphere.shoeColor}
          bodyMotionStyle={motion.bodyMotionStyle}
          leftLegStyle={motion.leftLegStyle}
          rightLegStyle={motion.rightLegStyle}
          leftArmStyle={motion.leftArmStyle}
          rightArmStyle={motion.rightArmStyle}
          tasbihHandStyle={motion.tasbihHandStyle}
          duaArmsStyle={motion.duaArmsStyle}
          groundShadowStyle={motion.groundShadowStyle}
        />

        <View style={styles.stageControlRow}>
          <View
            style={[
              styles.poseBadge,
              { backgroundColor: atmosphere.hudGlassBg, borderColor: atmosphere.hudGlassBorder },
            ]}
            pointerEvents="none"
          >
            <Text style={[styles.poseBadgeText, { color: atmosphere.ringAccent }]}>
              {`${poseLabel} • حصاد اليوم: ${dhikrCountToday}`}
            </Text>
          </View>

          <View
            style={[
              styles.genderSwitch,
              { backgroundColor: atmosphere.hudGlassBg, borderColor: atmosphere.hudGlassBorder },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.genderBtn,
                characterGender === 'boy' && { backgroundColor: atmosphere.auraPrimary },
              ]}
              onPress={() => onToggleGender('boy')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.genderBtnText,
                  { color: characterGender === 'boy' ? activeChipTextColor : hudTextPrimary },
                ]}
              >
                ولد
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.genderBtn,
                characterGender === 'girl' && { backgroundColor: atmosphere.auraPrimary },
              ]}
              onPress={() => onToggleGender('girl')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.genderBtnText,
                  { color: characterGender === 'girl' ? activeChipTextColor : hudTextPrimary },
                ]}
              >
                بنت
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.symbolicBadgeBottom} pointerEvents="none">
          <Text style={[styles.symbolicTagText, { color: atmosphere.ringAccent }]}>
            تصاوير رمزية لتقريب المعنى
          </Text>
        </View>
      </Pressable>

      {/* صندوق الذكر أسفل الشخصية مباشرة دون أن يغطيها */}
      <View style={[styles.dhikrFooterArea, { backgroundColor: atmosphere.terraceBase }]}>
        <Pressable
          onPress={motion.handlePress}
          style={[
            styles.dhikrBox,
            { backgroundColor: colors.overlay, borderColor: activePreset.effectColor },
          ]}
        >
          <View style={styles.dhikrTopLine}>
            <View style={styles.counterActionGroup}>
              <View style={[styles.countPill, { borderColor: activePreset.effectColor }]}>
                <Text style={[styles.countPillText, { color: activePreset.effectColor }]}>
                  {countLabel}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.miniBtn, { borderColor: atmosphere.ringAccent }]}
                onPress={handleCyclePreset}
                activeOpacity={0.75}
              >
                <Text style={[styles.miniBtnText, { color: atmosphere.ringAccent }]}>تبديل</Text>
              </TouchableOpacity>
              {currentPresetCount > 0 && (
                <TouchableOpacity
                  style={[styles.miniBtn, { borderColor: colors.border }]}
                  onPress={() => onResetPresetCount(selectedPresetId)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.miniBtnText, { color: colors.textSecondary }]}>تصفير</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.miniBtn, { borderColor: activePreset.effectColor }]}
                onPress={() => setIsSourceModalOpen(true)}
                activeOpacity={0.75}
              >
                <Text style={[styles.miniBtnText, { color: activePreset.effectColor }]}>الدليل</Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.dhikrStageTitle, { color: atmosphere.ringAccent }]} numberOfLines={1}>
              {motion.pulseFeedback || displayTitle}
            </Text>
          </View>

          <Text style={[styles.dhikrStageText, { color: colors.textPrimary }]}>
            «{displayDhikrText}»
          </Text>
          <Text style={[styles.continuityHint, { color: colors.textSecondary }]}>
            {continuityNote}
          </Text>
        </Pressable>
      </View>

      <Modal
        visible={isSourceModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSourceModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
            onPress={() => setIsSourceModalOpen(false)}
          />
          <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: activePreset.effectColor }]}>
            <Text style={[styles.modalTitle, { color: activePreset.effectColor }]}>{displayTitle}</Text>
            <ScrollView style={styles.modalScroll} nestedScrollEnabled={true} showsVerticalScrollIndicator={true}>
              <Text style={[styles.modalDhikr, { color: colors.textPrimary }]}>«{displayDhikrText}»</Text>
              <Text style={[styles.modalMeaning, { color: colors.textPrimary }]}>{displayMeaning}</Text>
              <Text style={[styles.modalSource, { color: colors.secondary }]}>{displaySource}</Text>
              {selectedPresetId === 'time-wird' && (
                <Text style={[styles.modalNextNote, { color: colors.textSecondary }]}>
                  {`${snapshot.dhikrAlert.nextDhikrPrompt}: ${snapshot.dhikrAlert.remainingToNextFormatted}`}
                </Text>
              )}
            </ScrollView>
            <TouchableOpacity
              style={[styles.modalCloseBtn, { backgroundColor: colors.primary }]}
              onPress={() => setIsSourceModalOpen(false)}
              activeOpacity={0.85}
            >
              <Text style={[styles.modalCloseBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>إغلاق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  heroContainer: { width: '100%', borderRadius: 24, borderWidth: 1.2, overflow: 'hidden', position: 'relative' },
  floatingHud: { paddingTop: 12, paddingHorizontal: 12, paddingBottom: 6, gap: 8 },
  hudTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  topLeftActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  glassPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  notifBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cityText: { fontSize: 11, fontWeight: '700' },
  notifLabel: { fontSize: 11, fontWeight: '700' },
  dateCol: { flex: 1, alignItems: 'flex-end', marginLeft: 8 },
  liveDayRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 8, height: 8, borderRadius: 4 },
  weekdayTitle: { fontSize: 16, fontWeight: '700' },
  dateSubText: { fontSize: 11, textAlign: 'right', marginTop: 2 },
  clockGlassRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  clockSide: { flex: 1, alignItems: 'flex-start' },
  clockSideRight: { flex: 1, alignItems: 'flex-end' },
  hudDivider: { width: 1, height: 30, marginHorizontal: 10 },
  clockLabel: { fontSize: 10.5, fontWeight: '600' },
  countdownTimer: { fontWeight: '700', fontVariant: ['tabular-nums'], marginTop: 1 },
  liveClockText: { fontWeight: '700', fontVariant: ['tabular-nums'], marginTop: 1 },
  prayersRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', gap: 5 },
  prayerPill: { flex: 1, paddingVertical: 6, paddingHorizontal: 3, borderRadius: 11, borderWidth: 1, alignItems: 'center' },
  prayerName: { fontSize: 11, fontWeight: '700', marginBottom: 1 },
  prayerTime: { fontSize: 9.5, fontWeight: '600' },
  presetRow: { flexDirection: 'row-reverse', paddingHorizontal: 12, paddingVertical: 6, gap: 6 },
  presetChip: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  presetChipText: { fontSize: 11, fontWeight: '700' },
  characterStage: { width: '100%', position: 'relative', justifyContent: 'center', alignItems: 'center' },
  stageControlRow: {
    position: 'absolute',
    top: 6,
    right: 12,
    left: 12,
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  poseBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1 },
  poseBadgeText: { fontSize: 11, fontWeight: '700' },
  genderSwitch: { flexDirection: 'row-reverse', borderRadius: 999, borderWidth: 1, padding: 2, gap: 2 },
  genderBtn: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  genderBtnText: { fontSize: 11, fontWeight: '700' },
  symbolicBadgeBottom: { position: 'absolute', bottom: 4, alignSelf: 'center' },
  symbolicTagText: { fontSize: 10, fontWeight: '600', opacity: 0.9 },
  dhikrFooterArea: { paddingHorizontal: 10, paddingBottom: 10, paddingTop: 4 },
  dhikrBox: { width: '100%', paddingHorizontal: 11, paddingVertical: 8, borderRadius: 15, borderWidth: 1, gap: 4 },
  dhikrTopLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  counterActionGroup: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  countPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, borderWidth: 1 },
  countPillText: { fontSize: 10.5, fontWeight: '700' },
  miniBtn: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, borderWidth: 1 },
  miniBtnText: { fontSize: 10, fontWeight: '700' },
  dhikrStageTitle: { fontSize: 11, fontWeight: '700', flex: 1, textAlign: 'right' },
  dhikrStageText: { fontSize: 12.5, fontWeight: '700', textAlign: 'center', lineHeight: 19 },
  continuityHint: { fontSize: 10, textAlign: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  modalCard: { width: '100%', maxHeight: '78%', borderRadius: 20, borderWidth: 1.5, padding: 16, flexShrink: 1 },
  modalTitle: { fontSize: 16, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  modalScroll: { flexGrow: 0, flexShrink: 1 },
  modalDhikr: { fontSize: 15, fontWeight: '700', textAlign: 'center', lineHeight: 25, marginBottom: 10 },
  modalMeaning: { fontSize: 13, textAlign: 'right', lineHeight: 21, marginBottom: 8 },
  modalSource: { fontSize: 12, textAlign: 'right', lineHeight: 19, marginBottom: 8 },
  modalNextNote: { fontSize: 11.5, textAlign: 'right', lineHeight: 18 },
  modalCloseBtn: { marginTop: 12, paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  modalCloseBtnText: { fontSize: 13, fontWeight: '700' },
});
