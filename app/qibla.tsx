import { Coordinates, Qibla } from 'adhan';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Info,
  MapPin,
  Navigation,
  RefreshCw,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  I18nManager,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { useNafsiTheme } from '@/constants/theme';
import { getCityPresetById } from '@/data/cities';
import { rescheduleIfPermittedSilentAsync } from '@/lib/adhanNotifications';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useNafsiStore } from '@/store/useNafsiStore';

const KAABA_LAT = 21.4225;
const KAABA_LON = 39.8262;

const DIAL_SIZE = 280;
const DIAL_CENTER = DIAL_SIZE / 2;
const ALIGNMENT_THRESHOLD_DEG = 5;
const ALIGNED_GREEN = '#16A34A';
const ALIGNED_GREEN_GLOW = 'rgba(22, 163, 74, 0.14)';
const ALIGNED_GREEN_BORDER = 'rgba(22, 163, 74, 0.45)';

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function shortestDeltaDeg(fromDeg: number, toDeg: number): number {
  return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
}

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const earthRadiusKm = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

function getArabicCardinal(deg: number): string {
  const d = normalizeDeg(deg);
  if (d >= 337.5 || d < 22.5) return 'شمال';
  if (d < 67.5) return 'شمال شرق';
  if (d < 112.5) return 'شرق';
  if (d < 157.5) return 'جنوب شرق';
  if (d < 202.5) return 'جنوب';
  if (d < 247.5) return 'جنوب غرب';
  if (d < 292.5) return 'غرب';
  return 'شمال غرب';
}

function formatDistanceLabel(distanceKm: number): string {
  if (!Number.isFinite(distanceKm)) return '--';
  if (distanceKm < 0.05) return 'داخل المسجد الحرام';
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)} متر`;
  if (distanceKm < 10) return `${distanceKm.toFixed(1)} كم`;
  return `${Math.round(distanceKm).toLocaleString('en-US')} كم`;
}

function getPointOnCircle(radius: number, degClockwiseFromNorth: number) {
  const rad = ((degClockwiseFromNorth - 90) * Math.PI) / 180;
  return {
    x: DIAL_CENTER + radius * Math.cos(rad),
    y: DIAL_CENTER + radius * Math.sin(rad),
  };
}

export default function QiblaScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();

  const selectedCityId = useNafsiStore((s) => s.selectedCityId);
  const locationMode = useAppPrefsStore((s) => s.locationMode);
  const customCoords = useAppPrefsStore((s) => s.customCoords);
  const updatePrefs = useAppPrefsStore((s) => s.updatePrefs);
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const hapticOnMilestone = useAppPrefsStore((s) => s.hapticOnMilestone);

  const [headingDeg, setHeadingDeg] = useState<number | null>(null);
  const [headingAccuracy, setHeadingAccuracy] = useState<number | null>(null);
  const [isTrueNorth, setIsTrueNorth] = useState(false);
  const [isMagneticFallback, setIsMagneticFallback] = useState(false);
  const [permissionStatus, setPermissionStatus] = useState<'checking' | 'granted' | 'denied' | 'undetermined'>('checking');
  const [canAskPermissionAgain, setCanAskPermissionAgain] = useState(true);
  const [permissionRevision, setPermissionRevision] = useState(0);
  const [sensorError, setSensorError] = useState<string | null>(null);
  const [refreshingLocation, setRefreshingLocation] = useState(false);
  const [locationFeedback, setLocationFeedback] = useState<string | null>(null);

  const dialAnim = useRef(new Animated.Value(0)).current;
  const unwrappedDialRef = useRef<number | null>(null);
  const smoothedHeadingRef = useRef<number | null>(null);
  const hapticArmedRef = useRef(true);
  const lastHapticAtRef = useRef(0);

  const selectedCity = useMemo(() => getCityPresetById(selectedCityId), [selectedCityId]);

  const validCustomCoords = useMemo(() => {
    if (
      locationMode === 'auto_once' &&
      customCoords &&
      typeof customCoords.latitude === 'number' &&
      typeof customCoords.longitude === 'number' &&
      Number.isFinite(customCoords.latitude) &&
      Number.isFinite(customCoords.longitude)
    ) {
      return customCoords;
    }
    return null;
  }, [customCoords, locationMode]);

  const usingCustomCoords = validCustomCoords !== null;
  const activeLat = validCustomCoords ? validCustomCoords.latitude : selectedCity.latitude;
  const activeLon = validCustomCoords ? validCustomCoords.longitude : selectedCity.longitude;
  const activeCity = validCustomCoords
    ? validCustomCoords.labelAr || `موقع محفوظ (${activeLat.toFixed(2)}, ${activeLon.toFixed(2)})`
    : `${selectedCity.nameAr} (${selectedCity.countryAr})`;

  const qiblaBearing = useMemo(() => {
    const raw = Qibla(new Coordinates(activeLat, activeLon));
    return Number.isFinite(raw) ? normalizeDeg(raw) : 0;
  }, [activeLat, activeLon]);

  const distanceKm = useMemo(
    () => calculateDistanceKm(activeLat, activeLon, KAABA_LAT, KAABA_LON),
    [activeLat, activeLon],
  );

  const signedDiff = useMemo(() => {
    if (headingDeg === null) return null;
    return shortestDeltaDeg(headingDeg, qiblaBearing);
  }, [headingDeg, qiblaBearing]);

  const isAligned = signedDiff !== null && Math.abs(signedDiff) <= ALIGNMENT_THRESHOLD_DEG;

  const dialRotateStr = useMemo(
    () =>
      dialAnim.interpolate({
        inputRange: [-360000, 360000],
        outputRange: ['-360000deg', '360000deg'],
      }),
    [dialAnim],
  );

  const tickMarks = useMemo(() => {
    const ticks: { deg: number; x1: number; y1: number; x2: number; y2: number; major: boolean; medium: boolean }[] = [];
    for (let deg = 0; deg < 360; deg += 5) {
      const major = deg % 30 === 0;
      const medium = !major && deg % 15 === 0;
      const innerR = major ? 114 : medium ? 120 : 125;
      const outerR = 131;
      const p1 = getPointOnCircle(innerR, deg);
      const p2 = getPointOnCircle(outerR, deg);
      ticks.push({ deg, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, major, medium });
    }
    return ticks;
  }, []);

  const cardinalPoints = useMemo(
    () =>
      [
        { label: 'ش', deg: 0, isNorth: true },
        { label: 'ق', deg: 90, isNorth: false },
        { label: 'ج', deg: 180, isNorth: false },
        { label: 'غ', deg: 270, isNorth: false },
      ].map((item) => ({
        ...item,
        ...getPointOnCircle(95, item.deg),
      })),
    [],
  );

  useEffect(() => {
    if (signedDiff === null) return;
    const absDiff = Math.abs(signedDiff);
    const now = Date.now();
    if (absDiff <= ALIGNMENT_THRESHOLD_DEG) {
      if (hapticArmedRef.current && now - lastHapticAtRef.current > 1200) {
        hapticArmedRef.current = false;
        lastHapticAtRef.current = now;
        if (hapticOnMilestone !== false) {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      }
    } else if (absDiff > ALIGNMENT_THRESHOLD_DEG + 3) {
      hapticArmedRef.current = true;
    }
  }, [signedDiff, hapticOnMilestone]);

  useEffect(() => {
    let active = true;
    let subscription: Location.LocationSubscription | null = null;

    const startHeadingWatcher = async () => {
      try {
        setSensorError(null);

        // Silent check only — never prompt GPS permission automatically on screen open (App Store 5.1.1)
        let currentStatus: 'granted' | 'denied' | 'undetermined' = 'undetermined';
        try {
          const existingPerm = await Location.getForegroundPermissionsAsync();
          if (existingPerm.status === 'granted') currentStatus = 'granted';
          else if (existingPerm.status === 'denied') currentStatus = 'denied';
          else currentStatus = 'undetermined';
          if (active) {
            setCanAskPermissionAgain(existingPerm.canAskAgain !== false);
          }
        } catch {
          currentStatus = 'undetermined';
        }

        if (!active) return;
        setPermissionStatus(currentStatus);

        if (currentStatus === 'granted') {
          const currentPrefs = useAppPrefsStore.getState();
          const hasValidSavedCoords = Boolean(
            currentPrefs.customCoords &&
              typeof currentPrefs.customCoords.latitude === 'number' &&
              typeof currentPrefs.customCoords.longitude === 'number' &&
              Number.isFinite(currentPrefs.customCoords.latitude) &&
              Number.isFinite(currentPrefs.customCoords.longitude),
          );

          if (currentPrefs.locationMode === 'auto_once' && !hasValidSavedCoords) {
            try {
              const lastKnown = await Location.getLastKnownPositionAsync();
              if (active && lastKnown?.coords) {
                updatePrefs({
                  locationMode: 'auto_once',
                  customCoords: {
                    latitude: lastKnown.coords.latitude,
                    longitude: lastKnown.coords.longitude,
                    labelAr: 'موقع الجهاز المحفوظ',
                  },
                });
              }
            } catch {
              // Silently keep selected city coords when offline/unavailable
            }
          }
        }

        // Always start live compass heading watcher even without GPS permission,
        // using the manually selected city or saved coordinates for Qibla bearing.
        const sub = await Location.watchHeadingAsync((headingObj) => {
          if (!active) return;

          const hasTrue =
            typeof headingObj.trueHeading === 'number' &&
            Number.isFinite(headingObj.trueHeading) &&
            headingObj.trueHeading >= 0;
          const usedMagFallback =
            !hasTrue &&
            typeof headingObj.magHeading === 'number' &&
            Number.isFinite(headingObj.magHeading) &&
            headingObj.magHeading >= 0;
          const rawHeading = hasTrue ? headingObj.trueHeading : headingObj.magHeading;

          if (typeof rawHeading !== 'number' || !Number.isFinite(rawHeading) || rawHeading < 0) {
            return;
          }

          const normalized = normalizeDeg(rawHeading);
          const prev = smoothedHeadingRef.current;
          const smoothed =
            prev === null ? normalized : normalizeDeg(prev + shortestDeltaDeg(prev, normalized) * 0.35);

          smoothedHeadingRef.current = smoothed;
          setHeadingDeg(smoothed);
          setIsTrueNorth(hasTrue);
          setIsMagneticFallback(usedMagFallback);
          setHeadingAccuracy(typeof headingObj.accuracy === 'number' ? headingObj.accuracy : null);

          const targetDial = -smoothed;
          if (unwrappedDialRef.current === null) {
            unwrappedDialRef.current = targetDial;
            dialAnim.setValue(targetDial);
            return;
          }

          const delta = shortestDeltaDeg(unwrappedDialRef.current, targetDial);
          const nextUnwrapped = unwrappedDialRef.current + delta;
          unwrappedDialRef.current = nextUnwrapped;

          if (reduceMotion) {
            dialAnim.setValue(nextUnwrapped);
          } else {
            Animated.timing(dialAnim, {
              toValue: nextUnwrapped,
              duration: 120,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }).start();
          }
        });

        if (!active) {
          sub.remove();
          return;
        }
        subscription = sub;
      } catch {
        if (active) {
          setSensorError('تعذّر تشغيل مستشعر البوصلة على هذا الجهاز. يمكنك الاعتماد على زاوية القبلة المحسوبة لمدينتك أدناه.');
        }
      }
    };

    void startHeadingWatcher();

    return () => {
      active = false;
      if (subscription) {
        subscription.remove();
      }
    };
  }, [dialAnim, permissionRevision, reduceMotion, updatePrefs]);

  const handleRefreshLocation = useCallback(async () => {
    if (refreshingLocation) return;
    setRefreshingLocation(true);
    setLocationFeedback(null);

    try {
      const existing = await Location.getForegroundPermissionsAsync();
      let status = existing.status;
      let canAsk = existing.canAskAgain !== false;

      if (status !== 'granted') {
        if (!canAsk) {
          setPermissionStatus('denied');
          setCanAskPermissionAgain(false);
          setLocationFeedback(
            `إذن الموقع غير مفعّل في إعدادات النظام؛ تواصل البوصلة العمل اعتماداً على مدينتك المختارة (${selectedCity.nameAr}). يمكنك تفعيله من الإعدادات إذا رغبت.`,
          );
          return;
        }
        const req = await Location.requestForegroundPermissionsAsync();
        status = req.status;
        canAsk = req.canAskAgain !== false;
      }

      setCanAskPermissionAgain(canAsk);

      if (status !== 'granted') {
        setPermissionStatus('denied');
        setLocationFeedback(
          `لم يُمنح إذن الموقع — تواصل البوصلة العمل بدقة اعتماداً على مدينتك المختارة (${selectedCity.nameAr}).`,
        );
        return;
      }

      setPermissionStatus('granted');
      setPermissionRevision((v) => v + 1);

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = position.coords;
      let resolvedCity = `موقعي (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;

      try {
        const geocoded = await Promise.race([
          Location.reverseGeocodeAsync({ latitude, longitude }),
          new Promise<Location.LocationGeocodedAddress[]>((_, reject) =>
            setTimeout(() => reject(new Error('geocode-timeout')), 2200),
          ),
        ]);
        const first = geocoded?.[0];
        const candidate = first?.city || first?.subregion || first?.region || first?.district;
        if (candidate && candidate.trim().length > 0) {
          resolvedCity = candidate.trim();
        }
      } catch {
        // Offline fallback city name
      }

      updatePrefs({
        locationMode: 'auto_once',
        customCoords: {
          latitude,
          longitude,
          labelAr: resolvedCity,
        },
      });

      const scheduledCount = await rescheduleIfPermittedSilentAsync().catch(() => 0);
      setLocationFeedback(
        scheduledCount > 0
          ? `تم تحديث الموقع وحفظه وتحديث جدولة الأذان (${scheduledCount} تنبيه): ${resolvedCity}`
          : `تم تحديث الموقع وحفظه للعمل دون إنترنت: ${resolvedCity}`,
      );
    } catch {
      setLocationFeedback('تعذّر التقاط إشارة GPS حالياً. تأكد من تفعيل الموقع أو استمر بالمدينة المختارة يدوياً.');
    } finally {
      setRefreshingLocation(false);
    }
  }, [refreshingLocation, selectedCity.nameAr, updatePrefs]);

  const handleGoBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/explore' as never);
    }
  }, [router]);

  const accuracyStatus = useMemo(() => {
    if (headingAccuracy === null) {
      return { label: 'في انتظار القراءة', color: theme.textMuted, needsCalibration: false };
    }
    if (headingAccuracy >= 3) {
      return { label: 'دقة عالية', color: theme.sage, needsCalibration: false };
    }
    if (headingAccuracy === 2) {
      return { label: 'دقة متوسطة', color: theme.gold, needsCalibration: false };
    }
    return { label: 'تحتاج معايرة', color: '#D97706', needsCalibration: true };
  }, [headingAccuracy, theme.gold, theme.sage, theme.textMuted]);

  const guidanceText = useMemo(() => {
    if (sensorError) {
      return 'المستشعر غير متاح — استخدم زاوية القبلة الموضحة لمدينتك';
    }
    if (signedDiff === null) {
      return 'ضع الهاتف أفقياً بشكل مسطح لقراءة الاتجاه...';
    }
    if (isAligned) {
      return 'أنت الآن باتجاه الكعبة المشرفة';
    }
    const degRounded = Math.max(1, Math.round(Math.abs(signedDiff)));
    return signedDiff > 0
      ? `أدِر الهاتف لليمين بمقدار ${degRounded}°`
      : `أدِر الهاتف لليسار بمقدار ${degRounded}°`;
  }, [isAligned, sensorError, signedDiff]);

  const headerRowDirection = I18nManager.isRTL ? 'row' : 'row-reverse';
  const needleAccentColor = isAligned ? ALIGNED_GREEN : theme.gold;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{
          padding: 18,
          paddingBottom: 36,
          width: '100%',
          maxWidth: 680,
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with back button strictly on the right */}
        <View
          style={{ flexDirection: headerRowDirection }}
          className="items-center justify-between gap-2 mb-4"
        >
          <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2.5 flex-1">
            <Pressable
              onPress={handleGoBack}
              accessibilityRole="button"
              accessibilityLabel="رجوع"
              style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              className="w-10 h-10 rounded-2xl border items-center justify-center active:opacity-80"
            >
              <ArrowRight size={19} color={theme.textPrimary} />
            </Pressable>
            <View className="flex-1">
              <Text style={{ color: theme.textPrimary }} className="text-xl font-black text-right">
                بوصلة القبلة الدقيقة
              </Text>
              <Text style={{ color: theme.textMuted }} className="text-xs font-bold text-right">
                توجيه حي نحو الكعبة المشرفة
              </Text>
            </View>
          </View>

          <View
            style={{ backgroundColor: theme.sageSoftBg, flexDirection: headerRowDirection }}
            className="items-center gap-1 rounded-full px-3 py-1.5"
          >
            <Compass size={13} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-xs font-bold">
              أوفلاين
            </Text>
          </View>
        </View>

        {/* Live alignment banner */}
        <View
          style={{
            backgroundColor: isAligned ? ALIGNED_GREEN_GLOW : theme.surface,
            borderColor: isAligned ? ALIGNED_GREEN : theme.border,
          }}
          className="rounded-3xl border px-4 py-3.5 mb-4"
        >
          <View style={{ flexDirection: headerRowDirection }} className="items-center justify-between gap-2">
            <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2 flex-1">
              {isAligned ? (
                <CheckCircle2 size={22} color={ALIGNED_GREEN} />
              ) : (
                <Navigation size={19} color={theme.gold} />
              )}
              <Text
                style={{ color: isAligned ? ALIGNED_GREEN : theme.textPrimary }}
                className="text-sm font-black text-right flex-1"
              >
                {guidanceText}
              </Text>
            </View>
            {headingDeg !== null ? (
              <View
                style={{
                  backgroundColor: isAligned ? ALIGNED_GREEN : theme.surfaceElevated,
                }}
                className="rounded-xl px-2.5 py-1"
              >
                <Text
                  style={{ color: isAligned ? '#FFFFFF' : theme.textSecondary }}
                  className="text-[11px] font-black"
                >
                  {isTrueNorth ? 'شمال حقيقي' : 'شمال مغناطيسي'}
                </Text>
              </View>
            ) : null}
          </View>

          {headingDeg !== null && !isTrueNorth && isMagneticFallback ? (
            <View
              style={{
                flexDirection: headerRowDirection,
                backgroundColor: isAligned ? 'rgba(22, 163, 74, 0.12)' : theme.surfaceElevated,
                borderColor: isAligned ? ALIGNED_GREEN_BORDER : theme.border,
              }}
              className="mt-2.5 rounded-2xl border px-3 py-2 items-center gap-2"
            >
              <Info size={14} color={isAligned ? ALIGNED_GREEN : theme.textMuted} />
              <Text
                style={{ color: isAligned ? ALIGNED_GREEN : theme.textSecondary }}
                className="text-xs font-bold text-right flex-1 leading-5"
              >
                ملاحظة: تعتمد البوصلة حالياً على الشمال المغناطيسي (تعمل دون الحاجة لإذن الموقع)؛ ولأدق توجيه أبعِد الهاتف عن المعادن.
              </Text>
            </View>
          ) : null}
        </View>

        {/* Compass Dial Centerpiece */}
        <View
          style={{
            backgroundColor: isAligned ? ALIGNED_GREEN_GLOW : theme.surface,
            borderColor: isAligned ? ALIGNED_GREEN : theme.border,
          }}
          className="rounded-3xl border py-6 px-4 mb-4 items-center justify-center"
        >
          {/* Fixed top Lubber notch showing where the phone faces */}
          <View className="items-center mb-1.5">
            <View
              style={{
                backgroundColor: isAligned ? ALIGNED_GREEN : theme.surfaceElevated,
                borderColor: isAligned ? ALIGNED_GREEN : theme.border,
              }}
              className="rounded-full border px-3 py-0.5 mb-1"
            >
              <Text
                style={{ color: isAligned ? '#FFFFFF' : theme.textSecondary }}
                className="text-[11px] font-black"
              >
                اتجاه الهاتف
              </Text>
            </View>
            <Svg width={20} height={12} viewBox="0 0 20 12">
              <Polygon
                points="10,11 2,1 18,1"
                fill={isAligned ? ALIGNED_GREEN : theme.gold}
              />
            </Svg>
          </View>

          {/* Outer halo ring + rotating dial */}
          <View
            style={{
              width: DIAL_SIZE + 18,
              height: DIAL_SIZE + 18,
              borderRadius: (DIAL_SIZE + 18) / 2,
              borderWidth: isAligned ? 3 : 1.5,
              borderColor: isAligned ? ALIGNED_GREEN : theme.border,
              backgroundColor: isAligned ? 'rgba(22, 163, 74, 0.06)' : theme.background,
            }}
            className="items-center justify-center"
          >
            <Animated.View
              style={{
                width: DIAL_SIZE,
                height: DIAL_SIZE,
                transform: [{ rotate: dialRotateStr }],
              }}
            >
              {/* Compass dial ring, degree ticks, and N/E/S/W labels */}
              <Svg width={DIAL_SIZE} height={DIAL_SIZE} viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}>
                <Circle
                  cx={DIAL_CENTER}
                  cy={DIAL_CENTER}
                  r={132}
                  stroke={isAligned ? ALIGNED_GREEN : theme.border}
                  strokeWidth={2}
                  fill="none"
                />
                <Circle
                  cx={DIAL_CENTER}
                  cy={DIAL_CENTER}
                  r={107}
                  stroke={theme.border}
                  strokeWidth={1}
                  strokeDasharray="3 4"
                  fill="none"
                />

                {tickMarks.map((t) => (
                  <Line
                    key={t.deg}
                    x1={t.x1}
                    y1={t.y1}
                    x2={t.x2}
                    y2={t.y2}
                    stroke={
                      t.deg === 0
                        ? '#DC2626'
                        : t.major
                          ? theme.textSecondary
                          : t.medium
                            ? theme.textMuted
                            : theme.border
                    }
                    strokeWidth={t.major ? 2.2 : t.medium ? 1.4 : 1}
                  />
                ))}

                {cardinalPoints.map((c) => (
                  <SvgText
                    key={c.label}
                    x={c.x}
                    y={c.y + 4}
                    fill={c.isNorth ? '#DC2626' : theme.textPrimary}
                    fontSize={c.isNorth ? 14 : 13}
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {c.label}
                  </SvgText>
                ))}
              </Svg>

              {/* Qibla needle & Kaaba badge anchored statically on the dial at qiblaBearing */}
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: DIAL_SIZE,
                  height: DIAL_SIZE,
                  transform: [{ rotate: `${qiblaBearing}deg` }],
                }}
              >
                <Svg width={DIAL_SIZE} height={DIAL_SIZE} viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}>
                  {/* Subtle Qibla axis tail */}
                  <Line
                    x1={DIAL_CENTER}
                    y1={DIAL_CENTER}
                    x2={DIAL_CENTER}
                    y2={186}
                    stroke={theme.textMuted}
                    strokeWidth={2}
                    strokeLinecap="round"
                    opacity={0.45}
                  />
                  {/* Main Qibla ray */}
                  <Line
                    x1={DIAL_CENTER}
                    y1={DIAL_CENTER}
                    x2={DIAL_CENTER}
                    y2={42}
                    stroke={needleAccentColor}
                    strokeWidth={3.5}
                    strokeLinecap="round"
                  />
                  {/* Arrow tip */}
                  <Polygon
                    points={`${DIAL_CENTER},20 ${DIAL_CENTER - 9},44 ${DIAL_CENTER + 9},44`}
                    fill={needleAccentColor}
                  />
                  {/* Stylized Kaaba cube on the needle */}
                  <Rect
                    x={DIAL_CENTER - 9}
                    y={50}
                    width={18}
                    height={18}
                    rx={3}
                    fill="#18181B"
                    stroke={isAligned ? ALIGNED_GREEN : theme.gold}
                    strokeWidth={1.5}
                  />
                  <Rect
                    x={DIAL_CENTER - 9}
                    y={54.5}
                    width={18}
                    height={3.2}
                    fill={theme.gold}
                  />
                  {/* Center pivot */}
                  <Circle
                    cx={DIAL_CENTER}
                    cy={DIAL_CENTER}
                    r={11}
                    fill={theme.surface}
                    stroke={needleAccentColor}
                    strokeWidth={3}
                  />
                  <Circle
                    cx={DIAL_CENTER}
                    cy={DIAL_CENTER}
                    r={4}
                    fill={needleAccentColor}
                  />
                </Svg>
              </View>
            </Animated.View>
          </View>

          {/* Compact sensor accuracy pill under dial */}
          <View className="items-center justify-center gap-2 mt-3.5">
            <View
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.border,
                flexDirection: headerRowDirection,
              }}
              className="rounded-full border px-3 py-1 items-center gap-1.5"
            >
              <View style={{ backgroundColor: accuracyStatus.color }} className="w-2 h-2 rounded-full" />
              <Text style={{ color: theme.textSecondary }} className="text-xs font-bold">
                حالة المستشعر: {accuracyStatus.label}
              </Text>
            </View>
          </View>
        </View>

        {/* Three live metrics cards */}
        <View style={{ flexDirection: headerRowDirection }} className="justify-between gap-2 mb-4">
          <View
            style={{ backgroundColor: theme.surface, borderColor: theme.gold }}
            className="flex-1 rounded-2xl border p-3 items-center"
          >
            <Text style={{ color: theme.textMuted }} className="text-[11px] font-bold mb-1">
              زاوية القبلة
            </Text>
            <Text style={{ color: theme.gold }} className="text-base font-black">
              {qiblaBearing.toFixed(1)}°
            </Text>
            <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold mt-0.5">
              {getArabicCardinal(qiblaBearing)}
            </Text>
          </View>

          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: isAligned ? ALIGNED_GREEN : theme.border,
            }}
            className="flex-1 rounded-2xl border p-3 items-center"
          >
            <Text style={{ color: theme.textMuted }} className="text-[11px] font-bold mb-1">
              اتجاهك الحالي
            </Text>
            <Text
              style={{ color: isAligned ? ALIGNED_GREEN : theme.textPrimary }}
              className="text-base font-black"
            >
              {headingDeg !== null ? `${Math.round(headingDeg)}°` : '--°'}
            </Text>
            <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold mt-0.5">
              {headingDeg !== null ? getArabicCardinal(headingDeg) : 'بانتظار المستشعر'}
            </Text>
          </View>

          <View
            style={{ backgroundColor: theme.surface, borderColor: theme.sage }}
            className="flex-1 rounded-2xl border p-3 items-center"
          >
            <Text style={{ color: theme.textMuted }} className="text-[11px] font-bold mb-1">
              المسافة للكعبة
            </Text>
            <Text style={{ color: theme.sage }} className="text-sm font-black text-center">
              {formatDistanceLabel(distanceKm)}
            </Text>
            <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold mt-0.5">
              مسافة مباشرة
            </Text>
          </View>
        </View>

        {/* Saved location & optional GPS update card */}
        <View
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
          className="rounded-3xl border p-4 mb-4 gap-3"
        >
          <View style={{ flexDirection: headerRowDirection }} className="items-center justify-between gap-2">
            <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2 flex-1">
              <View
                style={{ backgroundColor: theme.sageSoftBg }}
                className="w-10 h-10 rounded-2xl items-center justify-center"
              >
                <MapPin size={19} color={theme.sage} />
              </View>
              <View className="flex-1">
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">
                  {activeCity}
                </Text>
                <Text style={{ color: theme.textMuted }} className="text-xs font-bold text-right">
                  الإحداثيات: {activeLat.toFixed(4)}° ، {activeLon.toFixed(4)}°
                </Text>
              </View>
            </View>
          </View>

          <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
            {usingCustomCoords
              ? 'تُحسب زاوية القبلة والمسافة إلى الكعبة المشرفة (21.4225°, 39.8262°) محلياً دون اتصال بالإنترنت اعتماداً على إحداثيات موقعك المحفوظ.'
              : `تُحسب زاوية القبلة والمسافة إلى الكعبة المشرفة (21.4225°, 39.8262°) محلياً دون اتصال بالإنترنت اعتماداً على مدينتك المختارة (${selectedCity.nameAr})، دون الحاجة لإذن GPS.`}
          </Text>

          <Pressable
            onPress={() => {
              void handleRefreshLocation();
            }}
            disabled={refreshingLocation}
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.sage,
              flexDirection: headerRowDirection,
            }}
            className="rounded-2xl border py-3 px-4 items-center justify-center gap-2 active:opacity-80"
          >
            {refreshingLocation ? (
              <ActivityIndicator size="small" color={theme.sage} />
            ) : (
              <RefreshCw size={15} color={theme.sage} />
            )}
            <Text style={{ color: theme.sage }} className="text-[13px] font-black">
              {refreshingLocation ? 'جارٍ تحديد موقعك...' : 'تحديث موقعي الحالي'}
            </Text>
          </Pressable>

          {locationFeedback ? (
            <View className="gap-2">
              <Text style={{ color: theme.textSecondary }} className="text-xs font-bold text-right leading-5">
                {locationFeedback}
              </Text>
              {permissionStatus === 'denied' && !canAskPermissionAgain ? (
                <Pressable
                  onPress={() => {
                    void Linking.openSettings().catch(() => {});
                  }}
                  style={{ borderColor: theme.border, backgroundColor: theme.surfaceElevated }}
                  className="rounded-xl border py-2 px-3 items-center active:opacity-80"
                >
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                    فتح إعدادات النظام لإذن الموقع (اختياري)
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        {/* Calibration guidance card */}
        <View
          style={{
            backgroundColor: accuracyStatus.needsCalibration ? theme.goldSoftBg : theme.surface,
            borderColor: accuracyStatus.needsCalibration ? theme.gold : theme.border,
          }}
          className="rounded-3xl border p-4 gap-2.5"
        >
          <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2">
            <View
              style={{ backgroundColor: theme.goldSoftBg }}
              className="w-9 h-9 rounded-2xl items-center justify-center"
            >
              <Info size={18} color={theme.gold} />
            </View>
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
              إرشاد معايرة البوصلة لدقة أعلى
            </Text>
          </View>
          <Text style={{ color: theme.textSecondary }} className="text-[13px] text-right leading-5">
            • حرّك الهاتف في الهواء على شكل رقم (∞) أو ثمانية بالإنكليزية في ثلاثة اتجاهات لبضع ثوانٍ لمعايرة المستشعر المغناطيسي.
          </Text>
          <Text style={{ color: theme.textSecondary }} className="text-[13px] text-right leading-5">
            • أبعِد الهاتف عن المغناطيس، والأغطية المعدنية، والسماعات، والأجهزة الكهربائية القريبة، وضَعه أفقياً بشكل مستوٍ.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}