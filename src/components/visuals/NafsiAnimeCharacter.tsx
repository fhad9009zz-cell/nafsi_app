import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { NafsiShariaState } from '../../store/useAppStore';
import type { VisualPeriodKey } from '../../utils/nafsiTimeEngine';
import { playNafsiInteraction } from '../../services/soundEngine';

export type AnimePoseKey = 'standing' | 'tasbih' | 'dua' | 'sleep';

interface NafsiAnimeCharacterProps {
  gender: 'boy' | 'girl';
  nafsiState: NafsiShariaState;
  visualPeriod: VisualPeriodKey;
  isLastThirdNow: boolean;
  isSleepWindow: boolean;
  isFriday: boolean;
  isWhiteDays: boolean;
  isMondayOrThursday: boolean;
  isDark: boolean;
  todayDhikrCount: number;
  onTapDhikr: () => void;
}

interface PeriodPalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  ridgeFar: string;
  ridgeNear: string;
  ground: string;
  celestial: string;
  isNight: boolean;
}

function getPeriodPalette(period: VisualPeriodKey, isDark: boolean): PeriodPalette {
  if (period === 'dawn') {
    return {
      skyTop: isDark ? '#070F22' : '#CBD5E1',
      skyMid: isDark ? '#1A274A' : '#E2E8F0',
      skyBottom: isDark ? '#42304C' : '#FDE68A',
      ridgeFar: isDark ? '#182240' : '#94A3B8',
      ridgeNear: isDark ? '#0F172A' : '#64748B',
      ground: isDark ? '#090E1D' : '#CBD5E1',
      celestial: '#FDE68A',
      isNight: false,
    };
  }
  if (period === 'day') {
    return {
      skyTop: isDark ? '#06152E' : '#BAE6FD',
      skyMid: isDark ? '#0F2A54' : '#E0F2FE',
      skyBottom: isDark ? '#1A4073' : '#F8FAFC',
      ridgeFar: isDark ? '#0D2347' : '#94A3B8',
      ridgeNear: isDark ? '#081833' : '#64748B',
      ground: isDark ? '#050F24' : '#E2E8F0',
      celestial: '#FBBF24',
      isNight: false,
    };
  }
  if (period === 'afternoon') {
    return {
      skyTop: isDark ? '#0B1226' : '#E0E7FF',
      skyMid: isDark ? '#1E2448' : '#FFEDD5',
      skyBottom: isDark ? '#422D48' : '#FDE68A',
      ridgeFar: isDark ? '#1B1F3E' : '#94A3B8',
      ridgeNear: isDark ? '#11152E' : '#64748B',
      ground: isDark ? '#090D1F' : '#CBD5E1',
      celestial: '#FB923C',
      isNight: false,
    };
  }
  if (period === 'sunset') {
    return {
      skyTop: isDark ? '#080B1E' : '#DDD6FE',
      skyMid: isDark ? '#241942' : '#FCE7F3',
      skyBottom: isDark ? '#4C224F' : '#FDE68A',
      ridgeFar: isDark ? '#1B1538' : '#818CF8',
      ridgeNear: isDark ? '#110E29' : '#4F46E5',
      ground: isDark ? '#080A1C' : '#CBD5E1',
      celestial: '#FDE68A',
      isNight: true,
    };
  }
  return {
    skyTop: '#030714',
    skyMid: '#0A1530',
    skyBottom: '#13244B',
    ridgeFar: '#0C1836',
    ridgeNear: '#071026',
    ground: '#040917',
    celestial: '#FDE68A',
    isNight: true,
  };
}

export const NafsiAnimeCharacter: React.FC<NafsiAnimeCharacterProps> = ({
  gender,
  nafsiState,
  visualPeriod,
  isLastThirdNow,
  isSleepWindow,
  isFriday,
  isWhiteDays,
  isMondayOrThursday,
  isDark,
  todayDhikrCount,
  onTapDhikr,
}) => {
  const [tapBurstText, setTapBurstText] = useState<string>('');

  const pose: AnimePoseKey = isSleepWindow
    ? 'sleep'
    : isLastThirdNow || visualPeriod === 'sunset'
      ? 'dua'
      : visualPeriod === 'dawn' || visualPeriod === 'afternoon' || nafsiState === 'mutmainnah'
        ? 'tasbih'
        : 'standing';

  const breathScale = useSharedValue(1);
  const auraOpacity = useSharedValue(0.65);
  const handShiftY = useSharedValue(0);
  const shadowTremorX = useSharedValue(0);
  const rippleScale = useSharedValue(0.45);
  const rippleOpacity = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(breathScale);
    cancelAnimation(auraOpacity);
    cancelAnimation(handShiftY);
    cancelAnimation(shadowTremorX);

    breathScale.value = withRepeat(
      withSequence(
        withTiming(1.035, { duration: 1900, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.985, { duration: 1900, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    if (nafsiState === 'ammarah') {
      auraOpacity.value = withTiming(0.32, { duration: 400 });
      shadowTremorX.value = withRepeat(
        withSequence(
          withTiming(1.6, { duration: 180 }),
          withTiming(-1.6, { duration: 180 })
        ),
        -1,
        true
      );
    } else if (nafsiState === 'lawwamah') {
      shadowTremorX.value = withTiming(0, { duration: 200 });
      auraOpacity.value = withRepeat(
        withSequence(
          withTiming(0.92, { duration: 650, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.35, { duration: 650, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      shadowTremorX.value = withTiming(0, { duration: 200 });
      auraOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.76, { duration: 1600, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    }

    handShiftY.value = withRepeat(
      withSequence(
        withTiming(-2.8, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      false
    );

    return () => {
      cancelAnimation(breathScale);
      cancelAnimation(auraOpacity);
      cancelAnimation(handShiftY);
      cancelAnimation(shadowTremorX);
    };
  }, [nafsiState, breathScale, auraOpacity, handShiftY, shadowTremorX]);

  const auraStyle = useAnimatedStyle(() => ({
    transform: [{ scale: breathScale.value }],
    opacity: auraOpacity.value,
  }));

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shadowTremorX.value }],
  }));

  const handMotionStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: handShiftY.value }],
  }));

  const rippleAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: rippleScale.value }],
    opacity: rippleOpacity.value,
  }));

  const handleStageTap = (): void => {
    void playNafsiInteraction('tasbih');
    rippleScale.value = 0.45;
    rippleOpacity.value = 0.9;
    rippleScale.value = withTiming(1.65, { duration: 650, easing: Easing.out(Easing.ease) });
    rippleOpacity.value = withTiming(0, { duration: 680, easing: Easing.out(Easing.ease) });
    handShiftY.value = withSequence(withSpring(-5, { damping: 9 }), withSpring(0, { damping: 14 }));
    setTapBurstText('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ');
    setTimeout(() => setTapBurstText(''), 1200);
    onTapDhikr();
  };

  const palette = getPeriodPalette(visualPeriod, isDark);
  const auraColor =
    nafsiState === 'mutmainnah'
      ? '#F5C451'
      : nafsiState === 'lawwamah'
        ? '#38BDF8'
        : '#64748B';
  const secondaryAura =
    nafsiState === 'mutmainnah' ? '#38BDF8' : nafsiState === 'lawwamah' ? '#A78BFA' : '#334155';

  const skinBase = '#E8CCB3';
  const skinShadow = '#C8A284';
  const robeBase = gender === 'girl' ? '#1E293B' : '#F8FAFC';
  const robeShadow1 = gender === 'girl' ? '#0F172A' : '#CBD5E1';
  const robeShadow2 = gender === 'girl' ? '#020617' : '#94A3B8';
  const robeRim = gender === 'girl' ? '#475569' : '#FFFFFF';
  const shumaghBase = '#F8FAFC';
  const shumaghRed = '#B91C1C';
  const shumaghDark = '#7F1D1D';
  const iqalDark = '#090D16';
  const inkStroke = '#0F172A';

  const poseLabel =
    pose === 'sleep'
      ? 'الاضطجاع على الشق الأيمن'
      : pose === 'dua'
        ? 'خشوع ورفع اليدين للدعاء'
        : pose === 'tasbih'
          ? 'جلوس والتسبيح بالأنامل'
          : 'وقفة استعداد ومجاهدة';

  const virtuousBoost = isFriday || isWhiteDays || isMondayOrThursday;

  const renderFacelessAnimeHead = (cx: number, cy: number): React.ReactElement => {
    if (gender === 'girl') {
      return (
        <G>
          <Path
            d={`M ${cx - 14} ${cy + 4} C ${cx - 16} ${cy - 17} ${cx + 16} ${cy - 17} ${cx + 14} ${cy + 4} C ${cx + 21} ${cy + 20} ${cx + 25} ${cy + 33} ${cx + 20} ${cy + 46} Q ${cx} ${cy + 55} ${cx - 20} ${cy + 46} C ${cx - 25} ${cy + 33} ${cx - 21} ${cy + 20} ${cx - 14} ${cy + 4} Z`}
            fill="#1E293B"
            stroke={inkStroke}
            strokeWidth="1.3"
          />
          <Path
            d={`M ${cx - 12} ${cy + 6} Q ${cx + 4} ${cy + 26} ${cx + 19} ${cy + 42} Q ${cx} ${cy + 52} ${cx - 18} ${cy + 44} Z`}
            fill="#0F172A"
          />
          <Path
            d={`M ${cx - 9} ${cy - 10} Q ${cx} ${cy - 14} ${cx + 9} ${cy - 10}`}
            fill="none"
            stroke="#475569"
            strokeWidth="1.2"
          />
          <Ellipse cx={cx} cy={cy} rx="8.5" ry="10" fill={skinBase} />
          <Path
            d={`M ${cx - 8.2} ${cy + 1} Q ${cx} ${cy + 10.5} ${cx + 8.2} ${cy + 1} Q ${cx + 2} ${cy + 7} ${cx - 8.2} ${cy + 1} Z`}
            fill={skinShadow}
            fillOpacity="0.65"
          />
          <Path
            d={`M ${cx - 8.5} ${cy - 4.5} Q ${cx} ${cy - 10.5} ${cx + 8.5} ${cy - 4.5} Q ${cx} ${cy - 7} ${cx - 8.5} ${cy - 4.5} Z`}
            fill="#020617"
          />
        </G>
      );
    }

    return (
      <G>
        <Path
          d={`M ${cx - 13} ${cy - 2} C ${cx - 15} ${cy - 19} ${cx + 15} ${cy - 19} ${cx + 13} ${cy - 2} L ${cx + 22} ${cy + 31} Q ${cx + 12} ${cy + 37} ${cx + 6} ${cy + 25} L ${cx} ${cy + 19} L ${cx - 6} ${cy + 25} Q ${cx - 12} ${cy + 37} ${cx - 22} ${cy + 31} Z`}
          fill={shumaghBase}
          stroke={inkStroke}
          strokeWidth="1.25"
        />
        <Path
          d={`M ${cx - 11} ${cy - 12} Q ${cx} ${cy - 16} ${cx + 11} ${cy - 12} L ${cx + 19} ${cy + 27} Q ${cx + 11} ${cy + 31} ${cx + 7} ${cy + 22} L ${cx} ${cy + 17} L ${cx - 7} ${cy + 22} Q ${cx - 11} ${cy + 31} ${cx - 19} ${cy + 27} Z`}
          fill={shumaghRed}
          fillOpacity="0.26"
        />
        <Path
          d={`M ${cx + 6} ${cy + 4} L ${cx + 19} ${cy + 29} Q ${cx + 12} ${cy + 34} ${cx + 7} ${cy + 23} Z`}
          fill={shumaghDark}
          fillOpacity="0.34"
        />
        <Ellipse cx={cx} cy={cy} rx="8.4" ry="9.8" fill={skinBase} />
        <Path
          d={`M ${cx + 2} ${cy - 8} Q ${cx + 8.6} ${cy} ${cx + 1} ${cy + 9.5} Q ${cx + 8} ${cy + 6} ${cx + 8.4} ${cy - 1} Z`}
          fill={skinShadow}
          fillOpacity="0.55"
        />
        <Path
          d={`M ${cx - 11} ${cy - 10} Q ${cx} ${cy - 13.5} ${cx + 11} ${cy - 10}`}
          fill="none"
          stroke={iqalDark}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <Path
          d={`M ${cx - 10} ${cy - 7.5} Q ${cx} ${cy - 10.5} ${cx + 10} ${cy - 7.5}`}
          fill="none"
          stroke="#1E293B"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </G>
    );
  };

  return (
    <Pressable
      onPress={handleStageTap}
      accessibilityRole="button"
      accessibilityLabel="الشخصية التفاعلية"
      style={[
        styles.stageCard,
        {
          borderColor: auraColor,
          backgroundColor: palette.ground,
        },
      ]}
    >
      <View style={styles.svgContainer}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 320 230"
          preserveAspectRatio="xMidYMid slice"
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <LinearGradient id="charSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={palette.skyTop} />
              <Stop offset="55%" stopColor={palette.skyMid} />
              <Stop offset="100%" stopColor={palette.skyBottom} />
            </LinearGradient>
            <RadialGradient id="volumetricAura" cx="50%" cy="56%" r="48%">
              <Stop offset="0%" stopColor={auraColor} stopOpacity={nafsiState === 'mutmainnah' ? '0.62' : '0.38'} />
              <Stop offset="62%" stopColor={secondaryAura} stopOpacity="0.14" />
              <Stop offset="100%" stopColor={palette.ground} stopOpacity="0" />
            </RadialGradient>
          </Defs>

          <Rect x="0" y="0" width="320" height="230" fill="url(#charSky)" />

          {isWhiteDays ? (
            <G>
              <Circle cx="268" cy="42" r="24" fill="#F8FAFC" fillOpacity="0.16" />
              <Circle cx="268" cy="42" r="12" fill="#F8FAFC" />
            </G>
          ) : palette.isNight ? (
            <G>
              <Circle cx="268" cy="42" r="20" fill={palette.celestial} fillOpacity="0.18" />
              <Path d="M 272 30 A 11 11 0 1 0 272 54 A 8.5 8.5 0 1 1 272 30 Z" fill={palette.celestial} />
            </G>
          ) : (
            <G>
              <Circle cx="268" cy="42" r="26" fill={palette.celestial} fillOpacity="0.22" />
              <Circle cx="268" cy="42" r="11" fill={palette.celestial} />
            </G>
          )}

          {(palette.isNight || virtuousBoost) && (
            <G>
              {[
                { x: 46, y: 34, r: 2.2 },
                { x: 96, y: 54, r: 1.8 },
                { x: 158, y: 26, r: 2.5 },
                { x: 214, y: 46, r: 2.0 },
              ].map((s, idx) => (
                <Circle
                  key={`st-${idx}`}
                  cx={s.x}
                  cy={s.y}
                  r={s.r}
                  fill="#FDE68A"
                  fillOpacity={virtuousBoost ? 0.9 : 0.65}
                />
              ))}
            </G>
          )}

          <Path
            d="M 0 162 Q 70 132 150 154 Q 230 128 320 152 L 320 194 L 0 194 Z"
            fill={palette.ridgeFar}
          />
          <Path
            d="M 0 176 Q 90 158 175 174 Q 250 158 320 172 L 320 198 L 0 198 Z"
            fill={palette.ridgeNear}
          />
          <Rect x="0" y="188" width="320" height="42" fill={palette.ground} />
          <Ellipse cx="160" cy="198" rx="46" ry="7" fill="#020617" fillOpacity="0.48" />
        </Svg>

        <Animated.View style={[StyleSheet.absoluteFill, auraStyle]} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox="0 0 320 230">
            <Circle cx="160" cy="134" r={virtuousBoost ? 84 : 72} fill="url(#volumetricAura)" />
            <Circle
              cx="160"
              cy="134"
              r={nafsiState === 'mutmainnah' ? 62 : 54}
              fill="none"
              stroke={auraColor}
              strokeWidth={nafsiState === 'mutmainnah' ? '1.8' : '1.2'}
              strokeDasharray={nafsiState === 'ammarah' ? '5 6' : undefined}
              strokeOpacity="0.65"
            />
            {nafsiState === 'ammarah' && (
              <G>
                <Ellipse cx="116" cy="146" rx="18" ry="8" fill="#1E293B" fillOpacity="0.58" />
                <Ellipse cx="204" cy="142" rx="18" ry="8" fill="#1E293B" fillOpacity="0.58" />
              </G>
            )}
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.rippleOverlay, rippleAnimStyle]} pointerEvents="none">
          <Svg width="160" height="160" viewBox="0 0 160 160">
            <Circle cx="80" cy="80" r="56" fill="none" stroke={auraColor} strokeWidth="2.4" />
          </Svg>
        </Animated.View>

        <Animated.View style={[StyleSheet.absoluteFill, bodyStyle]} pointerEvents="none">
          {pose === 'sleep' ? (
            <Svg width="100%" height="100%" viewBox="0 0 320 230">
              <Path
                d="M 96 192 Q 160 187 224 192 L 230 202 Q 160 206 90 202 Z"
                fill="#0F172A"
                stroke={auraColor}
                strokeWidth="1.2"
              />
              <Path
                d="M 180 180 Q 202 173 216 183 Q 216 193 196 194 Q 178 192 180 180 Z"
                fill={robeShadow1}
                stroke={inkStroke}
                strokeWidth="1"
              />
              <Path
                d="M 110 188 C 122 169 168 168 184 182 L 185 194 Q 148 197 110 193 Z"
                fill={robeBase}
                stroke={inkStroke}
                strokeWidth="1.3"
              />
              <Path
                d="M 116 189 Q 148 183 180 190 L 182 194 Q 148 197 112 193 Z"
                fill={robeShadow1}
              />
              <Ellipse cx="194" cy="178" rx="9" ry="7.8" fill={skinBase} stroke={inkStroke} strokeWidth="1" />
              <Path
                d="M 185 172 Q 198 168 203 179 Q 195 176 185 172 Z"
                fill={gender === 'girl' ? '#1E293B' : shumaghRed}
                fillOpacity="0.85"
              />
            </Svg>
          ) : pose === 'standing' ? (
            <Svg width="100%" height="100%" viewBox="0 0 320 230">
              <Path
                d="M 142 110 C 148 105 172 105 178 110 L 184 188 Q 160 194 136 188 Z"
                fill={robeBase}
                stroke={inkStroke}
                strokeWidth="1.3"
              />
              <Path
                d="M 162 111 L 176 112 L 182 187 Q 168 190 158 190 L 160 144 Z"
                fill={robeShadow1}
              />
              <Path
                d="M 171 114 L 178 114 L 183 187 Q 176 189 170 189 Z"
                fill={robeShadow2}
                fillOpacity="0.45"
              />
              <Path d="M 145 114 L 141 182" stroke={robeRim} strokeWidth="1.2" strokeOpacity="0.7" />
              {renderFacelessAnimeHead(160, 92)}
            </Svg>
          ) : (
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <Svg width="100%" height="100%" viewBox="0 0 320 230">
                <Path
                  d="M 110 191 Q 160 186 210 191 L 217 201 Q 160 205 103 201 Z"
                  fill="#0F172A"
                  stroke={auraColor}
                  strokeWidth="1.2"
                />
                <Path
                  d="M 143 130 C 149 125 171 125 177 130 L 181 174 Q 160 181 139 174 Z"
                  fill={robeBase}
                  stroke={inkStroke}
                  strokeWidth="1.3"
                />
                <Path
                  d="M 161 129 L 176 131 L 180 174 Q 168 178 158 177 Z"
                  fill={robeShadow1}
                />
                <Path
                  d="M 129 181 Q 160 172 191 181 Q 194 192 160 193 Q 126 192 129 181 Z"
                  fill={robeShadow1}
                  stroke={inkStroke}
                  strokeWidth="1.25"
                />
                <Path
                  d="M 155 178 Q 176 177 189 182 Q 191 190 160 191 Z"
                  fill={robeShadow2}
                  fillOpacity="0.45"
                />
                {renderFacelessAnimeHead(160, 111)}
              </Svg>

              <Animated.View style={[StyleSheet.absoluteFill, handMotionStyle]}>
                <Svg width="100%" height="100%" viewBox="0 0 320 230">
                  {pose === 'dua' ? (
                    <G>
                      <Path
                        d="M 142 132 Q 128 140 132 127 L 138 128 Q 134 137 143 137 Z"
                        fill={robeShadow1}
                        stroke={inkStroke}
                        strokeWidth="1"
                      />
                      <Ellipse cx="134" cy="124" rx="4.2" ry="3.2" fill={skinBase} stroke={inkStroke} strokeWidth="0.9" />
                      <Path
                        d="M 178 132 Q 192 140 188 127 L 182 128 Q 186 137 177 137 Z"
                        fill={robeBase}
                        stroke={inkStroke}
                        strokeWidth="1"
                      />
                      <Ellipse cx="186" cy="124" rx="4.2" ry="3.2" fill={skinBase} stroke={inkStroke} strokeWidth="0.9" />
                      <Polygon points="134,111 136.5,116 134,121 131.5,116" fill={auraColor} />
                      <Polygon points="186,111 188.5,116 186,121 183.5,116" fill={auraColor} />
                    </G>
                  ) : (
                    <G>
                      <Path
                        d="M 143 132 C 136 141 136 156 141 169 L 148 168 C 145 156 146 143 148 136 Z"
                        fill={robeShadow1}
                        stroke={inkStroke}
                        strokeWidth="1"
                      />
                      <Ellipse cx="144" cy="171" rx="3.8" ry="4" fill={skinBase} stroke={inkStroke} strokeWidth="0.9" />
                      <Path
                        d="M 177 132 C 185 138 187 149 180 155 C 174 159 166 156 161 153 L 164 148 C 169 151 174 151 176 148 C 178 144 175 139 172 136 Z"
                        fill={robeBase}
                        stroke={inkStroke}
                        strokeWidth="1"
                      />
                      <Ellipse cx="160" cy="150" rx="5.2" ry="4.2" fill={skinBase} stroke={inkStroke} strokeWidth="0.95" />
                      <Circle cx="160" cy="150" r="9" fill="none" stroke={auraColor} strokeWidth="1.2" strokeOpacity="0.8" />
                    </G>
                  )}
                </Svg>
              </Animated.View>
            </View>
          )}
        </Animated.View>
      </View>

      <View style={[styles.footerStrip, { borderTopColor: 'rgba(255,255,255,0.12)' }]}>
        <Text style={[styles.poseText, { color: auraColor }]}>
          {tapBurstText || poseLabel}
        </Text>
        <Text style={styles.hintText}>
          {`انقر على الشخصية للتسبيح • اليوم: ${todayDhikrCount}`}
        </Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  stageCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  svgContainer: {
    width: '100%',
    height: 220,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rippleOverlay: {
    position: 'absolute',
    width: 160,
    height: 160,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerStrip: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    backgroundColor: 'rgba(5, 9, 20, 0.72)',
  },
  poseText: {
    fontSize: 12,
    fontWeight: '700',
  },
  hintText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#CBD5E1',
  },
});
