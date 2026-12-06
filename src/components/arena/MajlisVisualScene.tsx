import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Line,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../theme';
import { MajlisVisualSceneKey } from '../../data/quizTypes';
import { playSoftFeedback } from '../../utils/soundEffects';

interface MajlisVisualSceneProps {
  sceneKey: MajlisVisualSceneKey;
  onUseHint?: (hintText: string) => void;
}

const SCENE_DETAILS: Record<
  MajlisVisualSceneKey,
  {
    title: string;
    subtitle: string;
    clue: string;
    elements: readonly string[];
  }
> = {
  yusuf_well_wolf: {
    title: 'لوحة لغز • بئر عميق وذئب',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: اجمع بين «البئر» و«الذئب» في قصة قرآنية خالدة عن صبر نبي كريم وغدر إخوته.',
    elements: ['بئر حجرية بعمق مظلم', 'ذئب متربص وسط الصخور', 'سماء غروب بتدرج دافئ'],
  },
  nuh_ark_waves: {
    title: 'لوحة لغز • فلك وسط أمواج عاتية',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: سفينة تحمل المؤمنين والزوجين من كل نوع وسط طوفان عظيم.',
    elements: ['سفينة خشبية متماسكة', 'أمواج متلاطمة', 'أفق عاصف'],
  },
  musa_staff_sea: {
    title: 'لوحة لغز • عصا وانفلاق البحر',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: طريق يابس بين جبلين من الماء بعد ضربة العصا.',
    elements: ['طريق مائي منشق', 'موجتان مرتفعتان', 'عصا المعجزة'],
  },
  yunus_whale_deep: {
    title: 'لوحة لغز • ظلمات البحر والحوت',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: نداء التسبيح والاعتراف في ظلمات ثلاث.',
    elements: ['أعماق داكنة', 'حوت ضخم', 'ومضات تسبيح'],
  },
  sulayman_hoopoe_throne: {
    title: 'لوحة لغز • هدهد النبأ والعرش',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: طائر جاء بنبأ يقين عن ملك وعرش عظيم.',
    elements: ['هدهد برسالة', 'عرش مزخرف', 'أفق ملك وحكمة'],
  },
  hijra_cave_web: {
    title: 'لوحة لغز • غار ثور والنسج',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: لحظة الحفظ والمعية في الغار أثناء الهجرة.',
    elements: ['فوهة غار جبلية', 'خيوط ونسج دقيق', 'حفظ إلهي'],
  },
  madinah_palm_crescent: {
    title: 'لوحة لغز • نخيل المدينة والهلال',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: دار الهجرة وموطن الأنصار ونور النبوة.',
    elements: ['سعف ونخيل باسق', 'هلال سماوي', 'أجواء المدينة'],
  },
  quran_key_light: {
    title: 'لوحة لغز • مفتاح التدبر والنور',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: ما يفتح أقفال القلوب ويكشف معاني الآيات.',
    elements: ['مفتاح ذهبي', 'شعاع نور متوهج', 'أثر التدبر'],
  },
  justice_scale_balance: {
    title: 'لوحة لغز • ميزان القسط والعدل',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: إقامة العدل والوفاء في الكيل والميزان.',
    elements: ['كفتان متوازنتان', 'عمود ارتكاز ثابت', 'رمز القسط'],
  },
  wisdom_star_compass: {
    title: 'لوحة لغز • نجمة الفلك والبوصلة',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: اهتداء العلماء بالنجوم والقياس في الحضارة الإسلامية.',
    elements: ['نجمة ثمانية هندسية', 'دوائر فلكية ودرجات', 'بوصلة توجيه'],
  },
  arch_manuscript_scroll: {
    title: 'لوحة لغز • القوس والمخطوطة',
    subtitle: 'اضغط على اللوحة لطلب تلميح بصري ذكي',
    clue: 'تلميح: جمال العمارة وحفظ العلم في المخطوطات.',
    elements: ['قوس إسلامي متدرج', 'مخطوطة مسطورة', 'زخرفة تراثية'],
  },
};

export const MajlisVisualScene: React.FC<MajlisVisualSceneProps> = ({
  sceneKey,
  onUseHint,
}) => {
  const { colors, isDark } = useTheme();
  const [hintRevealed, setHintRevealed] = useState<boolean>(false);
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setHintRevealed(false);
  }, [sceneKey]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const detail = SCENE_DETAILS[sceneKey];

  const handleTriggerHint = (): void => {
    if (hintRevealed) {
      return;
    }
    void playSoftFeedback('tap');
    setHintRevealed(true);
    onUseHint?.(detail.clue);
  };

  const driftY = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-2.5, 2.5],
  });

  const renderRichScene = (): React.ReactElement => {
    const skyTop = isDark ? '#0B132B' : '#1E293B';
    const skyBottom = isDark ? '#1C2541' : '#334155';
    const gold = '#F59E0B';
    const amberLight = '#FBBF24';
    const teal = '#2DD4BF';

    switch (sceneKey) {
      case 'yusuf_well_wolf':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Defs>
              <LinearGradient id="yusufSky" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={skyTop} />
                <Stop offset="65%" stopColor={skyBottom} />
                <Stop offset="100%" stopColor="#78350F" />
              </LinearGradient>
              <LinearGradient id="wellPit" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#020617" />
                <Stop offset="100%" stopColor="#090D16" />
              </LinearGradient>
            </Defs>

            <Rect x="0" y="0" width="320" height="148" rx="14" fill="url(#yusufSky)" />
            {/* هالة غروب خفيفة */}
            <Circle cx="160" cy="66" r="38" fill={gold} fillOpacity="0.14" />
            <Circle cx="160" cy="66" r="22" fill={amberLight} fillOpacity="0.18" />

            {/* جبال خلفية */}
            <Polygon points="0,104 56,58 114,104" fill="#0F172A" fillOpacity="0.7" />
            <Polygon points="205,104 268,52 320,104" fill="#0F172A" fillOpacity="0.75" />

            {/* أرضية الصحراء */}
            <Path d="M0 102 Q160 94 320 102 L320 148 L0 148 Z" fill="#291D14" />
            <Path d="M0 102 Q160 94 320 102" fill="none" stroke={gold} strokeWidth="1.5" strokeOpacity="0.65" />

            {/* الذئب بتفاصيل أوضح على اليسار */}
            <G transform="translate(26, 56)">
              {/* ظل */}
              <Ellipse cx="44" cy="62" rx="34" ry="6" fill="#000000" fillOpacity="0.45" />
              {/* الذيل */}
              <Path
                d="M14 44 C2 38 0 24 10 20 C16 26 18 35 20 42 Z"
                fill="#94A3B8"
                stroke="#E2E8F0"
                strokeWidth="1.3"
              />
              {/* الجسد */}
              <Path
                d="M16 42 L26 26 L56 24 L74 18 L84 26 L76 35 L66 44 L66 60 L57 60 L56 46 L34 46 L30 60 L21 60 Z"
                fill="#64748B"
                stroke="#F8FAFC"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* أذنان حادتان */}
              <Polygon points="60,22 57,9 67,19" fill="#94A3B8" stroke="#F8FAFC" strokeWidth="1.2" />
              <Polygon points="71,20 74,8 79,19" fill="#94A3B8" stroke="#F8FAFC" strokeWidth="1.2" />
              {/* عين متوهجة */}
              <Circle cx="76" cy="25" r="2.4" fill={amberLight} />
            </G>

            {/* فاصل الدمج الأوسط */}
            <G transform="translate(144, 60)">
              <Circle cx="16" cy="16" r="15" fill="#0F172A" stroke={gold} strokeWidth="1.8" />
              <Line x1="10" y1="16" x2="22" y2="16" stroke={amberLight} strokeWidth="2.4" strokeLinecap="round" />
              <Line x1="16" y1="10" x2="16" y2="22" stroke={amberLight} strokeWidth="2.4" strokeLinecap="round" />
            </G>

            {/* البئر الحجري العميق على اليمين */}
            <G transform="translate(194, 58)">
              <Ellipse cx="48" cy="64" rx="44" ry="8" fill="#000000" fillOpacity="0.45" />
              {/* جدار البئر */}
              <Rect x="10" y="18" width="76" height="44" rx="6" fill="#334155" stroke={gold} strokeWidth="2" />
              {/* أحجار البناء */}
              <Line x1="10" y1="32" x2="86" y2="32" stroke="#1E293B" strokeWidth="1.8" />
              <Line x1="10" y1="47" x2="86" y2="47" stroke="#1E293B" strokeWidth="1.8" />
              <Line x1="34" y1="18" x2="34" y2="32" stroke="#1E293B" strokeWidth="1.6" />
              <Line x1="62" y1="18" x2="62" y2="32" stroke="#1E293B" strokeWidth="1.6" />
              <Line x1="48" y1="32" x2="48" y2="47" stroke="#1E293B" strokeWidth="1.6" />
              <Line x1="24" y1="47" x2="24" y2="62" stroke="#1E293B" strokeWidth="1.6" />
              <Line x1="68" y1="47" x2="68" y2="62" stroke="#1E293B" strokeWidth="1.6" />
              {/* فوهة البئر العميقة */}
              <Ellipse cx="48" cy="18" rx="38" ry="9" fill="url(#wellPit)" stroke={amberLight} strokeWidth="2.2" />
              <Ellipse cx="48" cy="19" rx="26" ry="5" fill="#000000" />
            </G>
          </Svg>
        );

      case 'nuh_ark_waves':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Defs>
              <LinearGradient id="arkSky" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#091326" />
                <Stop offset="100%" stopColor="#16324F" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="url(#arkSky)" />
            {/* السفينة */}
            <G transform="translate(86, 30)">
              <Line x1="74" y1="4" x2="74" y2="28" stroke={amberLight} strokeWidth="2.4" />
              <Rect x="38" y="28" width="72" height="24" rx="4" fill="#451A03" stroke={gold} strokeWidth="2" />
              <Rect x="48" y="34" width="12" height="10" rx="2" fill={amberLight} fillOpacity="0.7" />
              <Rect x="68" y="34" width="12" height="10" rx="2" fill={amberLight} fillOpacity="0.7" />
              <Rect x="88" y="34" width="12" height="10" rx="2" fill={amberLight} fillOpacity="0.7" />
              <Polygon points="10,52 138,52 118,78 30,78" fill="#78350F" stroke={amberLight} strokeWidth="2.2" />
            </G>
            {/* طبقات الأمواج */}
            <Path d="M0 104 Q26 90 52 104 T104 104 T156 104 T208 104 T260 104 T320 104 L320 148 L0 148 Z" fill="#0F4C81" fillOpacity="0.75" />
            <Path d="M0 118 Q32 106 64 118 T128 118 T192 118 T256 118 T320 118" fill="none" stroke={teal} strokeWidth="2.5" />
            <Path d="M0 132 Q40 122 80 132 T160 132 T240 132 T320 132" fill="none" stroke={amberLight} strokeWidth="1.6" strokeOpacity="0.6" />
          </Svg>
        );

      case 'musa_staff_sea':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="#0B192C" />
            {/* جدار البحر الأيسر */}
            <Path d="M0 18 L92 18 C112 48 112 96 92 126 L0 126 Z" fill="#0284C7" fillOpacity="0.55" stroke={teal} strokeWidth="2.2" />
            {/* جدار البحر الأيمن */}
            <Path d="M320 18 L228 18 C208 48 208 96 228 126 L320 126 Z" fill="#0284C7" fillOpacity="0.55" stroke={teal} strokeWidth="2.2" />
            {/* الممر اليابس الأوسط */}
            <Polygon points="96,126 224,126 204,92 116,92" fill="#92400E" fillOpacity="0.65" stroke={gold} strokeWidth="1.6" />
            {/* العصا */}
            <Line x1="160" y1="26" x2="160" y2="112" stroke={amberLight} strokeWidth="4" strokeLinecap="round" />
            <Circle cx="160" cy="24" r="6" fill={gold} />
          </Svg>
        );

      case 'yunus_whale_deep':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="#040B16" />
            <Circle cx="160" cy="74" r="64" fill="#0F2942" fillOpacity="0.45" />
            {/* الحوت */}
            <Path
              d="M66 78 C66 40 210 38 232 70 L264 52 L254 76 L266 100 L232 82 C210 116 66 116 66 78 Z"
              fill="#1E3A5F"
              stroke={teal}
              strokeWidth="2.2"
            />
            <Circle cx="98" cy="70" r="4" fill={amberLight} />
            <Circle cx="52" cy="36" r="2.5" fill={amberLight} />
            <Circle cx="278" cy="32" r="2.5" fill={gold} />
            <Circle cx="160" cy="24" r="3" fill={teal} />
          </Svg>
        );

      case 'sulayman_hoopoe_throne':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="#131A2E" />
            {/* الهدهد */}
            <G transform="translate(34, 42)">
              <Circle cx="36" cy="38" r="22" fill="#92400E" stroke={gold} strokeWidth="2" />
              <Polygon points="56,34 80,38 56,44" fill={amberLight} />
              <Path d="M24 18 Q36 2 48 18" fill="none" stroke={amberLight} strokeWidth="2.6" />
              <Circle cx="44" cy="33" r="3" fill="#FFFBEB" />
            </G>
            {/* العرش */}
            <G transform="translate(178, 34)">
              <Polygon points="14,88 30,22 92,22 108,88" fill="#78350F" fillOpacity="0.6" stroke={gold} strokeWidth="2.2" />
              <Rect x="34" y="34" width="54" height="44" rx="4" fill="#1E293B" stroke={amberLight} strokeWidth="1.8" />
              <Circle cx="61" cy="56" r="10" fill={gold} fillOpacity="0.35" stroke={amberLight} strokeWidth="1.5" />
            </G>
          </Svg>
        );

      case 'hijra_cave_web':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="#0F172A" />
            <Polygon points="16,132 102,24 188,132" fill="#1E293B" stroke="#64748B" strokeWidth="2.2" />
            <Path d="M74 132 C74 92 130 92 130 132 Z" fill="#020617" stroke={gold} strokeWidth="2" />
            {/* شبكة هندسية متقنة */}
            <G transform="translate(232, 74)">
              <Circle cx="0" cy="0" r="36" fill="none" stroke={teal} strokeWidth="1.5" strokeDasharray="4 3" />
              <Circle cx="0" cy="0" r="22" fill="none" stroke={amberLight} strokeWidth="1.5" />
              <Circle cx="0" cy="0" r="10" fill="none" stroke={gold} strokeWidth="1.5" />
              <Line x1="-36" y1="0" x2="36" y2="0" stroke={teal} strokeWidth="1.2" />
              <Line x1="0" y1="-36" x2="0" y2="36" stroke={teal} strokeWidth="1.2" />
              <Line x1="-25" y1="-25" x2="25" y2="25" stroke={amberLight} strokeWidth="1.1" />
              <Line x1="-25" y1="25" x2="25" y2="-25" stroke={amberLight} strokeWidth="1.1" />
            </G>
          </Svg>
        );

      case 'madinah_palm_crescent':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="#0F2027" />
            {/* نخلة */}
            <Path d="M92 130 Q100 84 106 54" fill="none" stroke="#B45309" strokeWidth="6" strokeLinecap="round" />
            <Path d="M106 54 Q70 36 46 56" fill="none" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />
            <Path d="M106 54 Q76 20 102 14" fill="none" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
            <Path d="M106 54 Q136 22 154 44" fill="none" stroke="#10B981" strokeWidth="3.2" strokeLinecap="round" />
            <Path d="M106 54 Q142 46 158 68" fill="none" stroke="#34D399" strokeWidth="3.2" strokeLinecap="round" />
            {/* هلال */}
            <Path d="M234 26 A30 30 0 1 0 260 80 A23 23 0 1 1 234 26 Z" fill={amberLight} fillOpacity="0.35" stroke={gold} strokeWidth="2.2" />
          </Svg>
        );

      case 'quran_key_light':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="#111827" />
            <Circle cx="238" cy="74" r="42" fill={amberLight} fillOpacity="0.16" />
            <Circle cx="86" cy="74" r="24" fill="none" stroke={gold} strokeWidth="3" />
            <Circle cx="86" cy="74" r="9" fill="none" stroke={amberLight} strokeWidth="2" />
            <Line x1="110" y1="74" x2="196" y2="74" stroke={gold} strokeWidth="3.5" strokeLinecap="round" />
            <Line x1="172" y1="74" x2="172" y2="94" stroke={amberLight} strokeWidth="3" strokeLinecap="round" />
            <Line x1="190" y1="74" x2="190" y2="94" stroke={amberLight} strokeWidth="3" strokeLinecap="round" />
            <Circle cx="238" cy="74" r="14" fill={amberLight} stroke="#FFFBEB" strokeWidth="2" />
          </Svg>
        );

      case 'wisdom_star_compass':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="#0B132B" />
            <Circle cx="160" cy="74" r="54" fill="none" stroke={teal} strokeWidth="1.8" />
            <Circle cx="160" cy="74" r="44" fill="none" stroke={gold} strokeWidth="1.4" strokeDasharray="6 4" />
            <Polygon
              points="160,26 172,58 206,58 178,78 188,110 160,90 132,110 142,78 114,58 148,58"
              fill={gold}
              fillOpacity="0.28"
              stroke={amberLight}
              strokeWidth="2.2"
            />
            <Circle cx="160" cy="74" r="6" fill={teal} />
          </Svg>
        );

      case 'arch_manuscript_scroll':
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="#131926" />
            <Path d="M44 128 L44 68 C44 28 138 28 138 68 L138 128" fill="none" stroke={gold} strokeWidth="3" />
            <Path d="M62 128 L62 74 C62 46 120 46 120 74 L120 128" fill={gold} fillOpacity="0.14" stroke={teal} strokeWidth="1.8" />
            <Rect x="176" y="34" width="102" height="84" rx="10" fill="#1E293B" stroke={amberLight} strokeWidth="2" />
            <Line x1="194" y1="58" x2="260" y2="58" stroke={amberLight} strokeWidth="2.2" strokeLinecap="round" />
            <Line x1="194" y1="76" x2="252" y2="76" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
            <Line x1="194" y1="94" x2="236" y2="94" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
          </Svg>
        );

      case 'justice_scale_balance':
      default:
        return (
          <Svg width="100%" height="148" viewBox="0 0 320 148">
            <Rect x="0" y="0" width="320" height="148" rx="14" fill="#0F172A" />
            <Line x1="160" y1="24" x2="160" y2="124" stroke={gold} strokeWidth="3.5" strokeLinecap="round" />
            <Polygon points="116,124 204,124 188,112 132,112" fill={gold} fillOpacity="0.35" stroke={amberLight} strokeWidth="1.8" />
            <Line x1="76" y1="48" x2="244" y2="48" stroke={teal} strokeWidth="3" strokeLinecap="round" />
            <Line x1="76" y1="48" x2="54" y2="88" stroke="#94A3B8" strokeWidth="1.8" />
            <Line x1="76" y1="48" x2="98" y2="88" stroke="#94A3B8" strokeWidth="1.8" />
            <Path d="M48 88 Q76 104 104 88 Z" fill={gold} fillOpacity="0.3" stroke={amberLight} strokeWidth="2" />
            <Line x1="244" y1="48" x2="222" y2="88" stroke="#94A3B8" strokeWidth="1.8" />
            <Line x1="244" y1="48" x2="266" y2="88" stroke="#94A3B8" strokeWidth="1.8" />
            <Path d="M216 88 Q244 104 272 88 Z" fill={teal} fillOpacity="0.3" stroke={teal} strokeWidth="2" />
          </Svg>
        );
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surfaceCard, borderColor: colors.primary }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={[
            styles.hintBtn,
            {
              backgroundColor: hintRevealed ? 'rgba(16, 185, 129, 0.16)' : colors.surface,
              borderColor: hintRevealed ? '#10B981' : colors.secondary,
            },
          ]}
          onPress={handleTriggerHint}
          activeOpacity={0.82}
        >
          <Text style={[styles.hintBtnText, { color: hintRevealed ? '#10B981' : colors.secondary }]}>
            {hintRevealed ? 'تم كشف التلميح ✓' : 'تلميح بصري'}
          </Text>
        </TouchableOpacity>
        <Text style={[styles.titleText, { color: colors.primary }]}>{detail.title}</Text>
      </View>

      <TouchableOpacity
        style={styles.canvasWrap}
        onPress={handleTriggerHint}
        activeOpacity={0.92}
      >
        <Animated.View style={{ transform: [{ translateY: driftY }], width: '100%' }}>
          {renderRichScene()}
        </Animated.View>
      </TouchableOpacity>

      <View style={styles.tagsRow}>
        {detail.elements.map((el, idx) => (
          <View
            key={`el-${idx}`}
            style={[styles.elementTag, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={[styles.elementTagText, { color: colors.textSecondary }]}>{el}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.clueText, { color: hintRevealed ? colors.primary : colors.textSecondary }]}>
        {hintRevealed ? detail.clue : detail.subtitle}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1.4,
    padding: 11,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  titleText: {
    fontSize: 12.5,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  hintBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1.2,
  },
  hintBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  canvasWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  tagsRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  elementTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  elementTagText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  clueText: {
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'right',
    lineHeight: 18,
    marginTop: 7,
  },
});
