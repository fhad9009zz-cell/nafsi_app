import { useRouter } from 'expo-router';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Coins,
  Info,
  RotateCcw,
  Sparkles,
  Users,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  I18nManager,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

type ZakahTab = 'wealth' | 'fitr';
type NisabStandard = 'silver' | 'gold';
type FitrStandard = 'ibn_baz' | 'uthaymeen';

const GOLD_NISAB_GRAMS = 85;
const SILVER_NISAB_GRAMS = 595;
const ZAKAH_RATE = 0.025;
const SA_KG_IBN_BAZ = 3;
const SA_KG_UTHAYMEEN = 2.04;

function normalizeDigits(raw: string): string {
  const arabicIndic = '٠١٢٣٤٥٦٧٨٩';
  const easternArabic = '۰۱۲۳۴۵۶۷۸۹';
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    const idxAr = arabicIndic.indexOf(ch);
    if (idxAr !== -1) {
      out += String(idxAr);
      continue;
    }
    const idxFa = easternArabic.indexOf(ch);
    if (idxFa !== -1) {
      out += String(idxFa);
      continue;
    }
    if (ch === '٫' || ch === ',') {
      out += '.';
      continue;
    }
    if (ch === '٬') {
      continue;
    }
    out += ch;
  }
  return out;
}

function parseLocalizedNumber(raw: string): number {
  const normalized = normalizeDigits(raw).replace(/[^0-9.]/g, '');
  if (!normalized) return 0;
  const firstDot = normalized.indexOf('.');
  const clean =
    firstDot === -1
      ? normalized
      : normalized.slice(0, firstDot + 1) + normalized.slice(firstDot + 1).replace(/\./g, '');
  const parsed = Number.parseFloat(clean);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function formatAmount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatWeight(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/\.?0+$/, '');
}

export default function ZakahScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<ZakahTab>('wealth');

  // Wealth & Gold/Silver Nisab state
  const [nisabStandard, setNisabStandard] = useState<NisabStandard>('silver');
  const [cashStr, setCashStr] = useState('');
  const [tradeGoodsStr, setTradeGoodsStr] = useState('');
  const [stocksStr, setStocksStr] = useState('');
  const [dueDebtsStr, setDueDebtsStr] = useState('');
  const [gold24Str, setGold24Str] = useState('');
  const [gold21Str, setGold21Str] = useState('');
  const [gold18Str, setGold18Str] = useState('');
  const [goldPrice24Str, setGoldPrice24Str] = useState('437');
  const [silverPriceStr, setSilverPriceStr] = useState('5.1');

  // Zakat al-Fitr state
  const [familyMembersStr, setFamilyMembersStr] = useState('1');
  const [fitrStandard, setFitrStandard] = useState<FitrStandard>('ibn_baz');

  const wealthCalc = useMemo(() => {
    const cash = parseLocalizedNumber(cashStr);
    const tradeGoods = parseLocalizedNumber(tradeGoodsStr);
    const stocks = parseLocalizedNumber(stocksStr);
    const dueDebts = parseLocalizedNumber(dueDebtsStr);
    const g24 = parseLocalizedNumber(gold24Str);
    const g21 = parseLocalizedNumber(gold21Str);
    const g18 = parseLocalizedNumber(gold18Str);
    const goldPrice24 = parseLocalizedNumber(goldPrice24Str);
    const silverPrice = parseLocalizedNumber(silverPriceStr);

    const pureGoldGrams = g24 + g21 * (21 / 24) + g18 * (18 / 24);
    const goldValue = goldPrice24 > 0 ? pureGoldGrams * goldPrice24 : 0;
    const grossWealth = cash + tradeGoods + stocks + goldValue;
    const netWealth = Math.max(0, grossWealth - dueDebts);

    const goldNisabValue = goldPrice24 > 0 ? GOLD_NISAB_GRAMS * goldPrice24 : 0;
    const silverNisabValue = silverPrice > 0 ? SILVER_NISAB_GRAMS * silverPrice : 0;

    // Pure gold held alone (with no cash/trade/stocks) has a Shar'i nisab of 85g gold
    const isPureGoldOnly =
      pureGoldGrams > 0 && cash === 0 && tradeGoods === 0 && stocks === 0;
    const effectiveStandard: NisabStandard =
      isPureGoldOnly && nisabStandard === 'silver' ? 'gold' : nisabStandard;
    const nisabValue = effectiveStandard === 'silver' ? silverNisabValue : goldNisabValue;

    const hasAnyAsset = cash > 0 || tradeGoods > 0 || stocks > 0 || pureGoldGrams > 0;
    const reachedByMoney = nisabValue > 0 && netWealth >= nisabValue;
    const reachedByGoldWeightOnly =
      effectiveStandard === 'gold' &&
      nisabValue === 0 &&
      dueDebts === 0 &&
      pureGoldGrams >= GOLD_NISAB_GRAMS;
    const isNisabReached = reachedByMoney || reachedByGoldWeightOnly;

    const zakahMoney = reachedByMoney ? netWealth * ZAKAH_RATE : 0;
    const zakahGoldGramsOnly = reachedByGoldWeightOnly ? pureGoldGrams * ZAKAH_RATE : 0;
    const remainingToNisab =
      nisabValue > 0 && netWealth < nisabValue ? nisabValue - netWealth : 0;
    const progressPct =
      nisabValue > 0 ? Math.min(100, Math.round((netWealth / nisabValue) * 100)) : 0;

    return {
      cash,
      tradeGoods,
      stocks,
      dueDebts,
      pureGoldGrams,
      goldValue,
      goldPrice24,
      silverPrice,
      grossWealth,
      netWealth,
      goldNisabValue,
      silverNisabValue,
      nisabValue,
      isPureGoldOnly,
      effectiveStandard,
      hasAnyAsset,
      reachedByMoney,
      reachedByGoldWeightOnly,
      isNisabReached,
      zakahMoney,
      zakahGoldGramsOnly,
      remainingToNisab,
      progressPct,
    };
  }, [
    nisabStandard,
    cashStr,
    tradeGoodsStr,
    stocksStr,
    dueDebtsStr,
    gold24Str,
    gold21Str,
    gold18Str,
    goldPrice24Str,
    silverPriceStr,
  ]);

  const familyMembersCount = useMemo(() => {
    const parsed = Math.floor(parseLocalizedNumber(familyMembersStr));
    return parsed >= 1 ? parsed : 1;
  }, [familyMembersStr]);

  const fitrCalc = useMemo(() => {
    const kgPerSa = fitrStandard === 'ibn_baz' ? SA_KG_IBN_BAZ : SA_KG_UTHAYMEEN;
    const totalSa = familyMembersCount;
    const totalKgSelected = totalSa * kgPerSa;
    const totalKgIbnBaz = totalSa * SA_KG_IBN_BAZ;
    const totalKgUthaymeen = totalSa * SA_KG_UTHAYMEEN;
    return {
      kgPerSa,
      totalSa,
      totalKgSelected,
      totalKgIbnBaz,
      totalKgUthaymeen,
    };
  }, [familyMembersCount, fitrStandard]);

  const handleResetWealth = () => {
    setCashStr('');
    setTradeGoodsStr('');
    setStocksStr('');
    setDueDebtsStr('');
    setGold24Str('');
    setGold21Str('');
    setGold18Str('');
  };

  const handleStepFamily = (delta: number) => {
    const next = Math.max(1, familyMembersCount + delta);
    setFamilyMembersStr(String(next));
  };

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/explore' as never);
    }
  };

  const headerRowDirection = I18nManager.isRTL ? 'row' : 'row-reverse';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: 18, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header with back button on the right */}
          <View
            style={{ flexDirection: headerRowDirection }}
            className="items-center justify-between gap-2 mb-4"
          >
            <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2.5 flex-1">
              <Pressable
                onPress={handleGoBack}
                accessibilityLabel="رجوع"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="w-10 h-10 rounded-2xl border items-center justify-center active:opacity-80"
              >
                <ArrowRight size={19} color={theme.textPrimary} />
              </Pressable>
              <View className="flex-1">
                <Text style={{ color: theme.textPrimary }} className="text-xl font-black text-right">
                  حاسبة الزكاة الشرعية
                </Text>
                <Text style={{ color: theme.textMuted }} className="text-[11px] font-bold text-right">
                  وفق فتاوى اللجنة الدائمة وابن باز وابن عثيمين رحمهم الله
                </Text>
              </View>
            </View>

            <View
              style={{ backgroundColor: theme.goldSoftBg }}
              className="flex-row items-center gap-1 rounded-full px-3 py-1.5"
            >
              <Calculator size={13} color={theme.gold} />
              <Text style={{ color: theme.gold }} className="text-[11px] font-bold">
                دقيقة
              </Text>
            </View>
          </View>

          {/* Segmented Tab Switcher */}
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              flexDirection: headerRowDirection,
            }}
            className="rounded-2xl border p-1.5 gap-1.5 mb-4"
          >
            <Pressable
              onPress={() => setActiveTab('wealth')}
              style={{
                backgroundColor: activeTab === 'wealth' ? theme.gold : 'transparent',
              }}
              className="flex-1 rounded-xl py-2.5 px-3 items-center justify-center"
            >
              <Text
                style={{ color: activeTab === 'wealth' ? theme.onGold : theme.textPrimary }}
                className="text-xs font-black"
              >
                زكاة المال والذهب
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setActiveTab('fitr')}
              style={{
                backgroundColor: activeTab === 'fitr' ? theme.sage : 'transparent',
              }}
              className="flex-1 rounded-xl py-2.5 px-3 items-center justify-center"
            >
              <Text
                style={{ color: activeTab === 'fitr' ? '#FFFFFF' : theme.textPrimary }}
                className="text-xs font-black"
              >
                زكاة الفطر
              </Text>
            </Pressable>
          </View>

          {activeTab === 'wealth' ? (
            <View className="gap-3.5">
              {/* Instant Zakah Result Banner */}
              <View
                style={{
                  backgroundColor: wealthCalc.isNisabReached ? theme.sageSoftBg : theme.surface,
                  borderColor: wealthCalc.isNisabReached ? theme.sage : theme.gold,
                }}
                className="rounded-3xl border p-4 gap-2.5"
              >
                <View style={{ flexDirection: headerRowDirection }} className="items-center justify-between gap-2">
                  <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2 flex-1">
                    {wealthCalc.isNisabReached ? (
                      <CheckCircle2 size={20} color={theme.sage} />
                    ) : (
                      <Calculator size={19} color={theme.gold} />
                    )}
                    <Text
                      style={{ color: wealthCalc.isNisabReached ? theme.sage : theme.textPrimary }}
                      className="text-sm font-black text-right flex-1"
                    >
                      {!wealthCalc.hasAnyAsset
                        ? 'أدخل أصولك لحساب النصاب والزكاة فوراً'
                        : wealthCalc.isNisabReached
                          ? 'بلغ المال النصاب — الزكاة واجبة (2.5%)'
                          : 'لم يبلغ صافي المال النصاب الشرعي بعد'}
                    </Text>
                  </View>

                  {wealthCalc.hasAnyAsset || wealthCalc.dueDebts > 0 ? (
                    <Pressable
                      onPress={handleResetWealth}
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.border,
                        flexDirection: headerRowDirection,
                      }}
                      className="rounded-xl border px-2.5 py-1 items-center gap-1"
                    >
                      <RotateCcw size={12} color={theme.textSecondary} />
                      <Text style={{ color: theme.textSecondary }} className="text-[10px] font-bold">
                        مسح
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                {wealthCalc.reachedByMoney ? (
                  <View className="items-end py-1">
                    <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold">
                      مقدار الزكاة الواجبة (ربع العشر 2.5%)
                    </Text>
                    <Text style={{ color: theme.sage }} className="text-3xl font-black mt-0.5">
                      {formatAmount(wealthCalc.zakahMoney)}
                    </Text>
                  </View>
                ) : wealthCalc.reachedByGoldWeightOnly ? (
                  <View className="items-end py-1">
                    <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold">
                      مقدار الزكاة الواجبة بالذهب الخالص (2.5%)
                    </Text>
                    <Text style={{ color: theme.sage }} className="text-2xl font-black mt-0.5">
                      {formatWeight(wealthCalc.zakahGoldGramsOnly)} جم ذهب عيار 24
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold mt-0.5">
                      أدخل سعر جرام الذهب لحساب قيمتها النقدية
                    </Text>
                  </View>
                ) : null}

                {wealthCalc.nisabValue > 0 ? (
                  <View className="gap-2 pt-1">
                    <View style={{ backgroundColor: theme.surfaceElevated }} className="h-2 w-full rounded-full overflow-hidden">
                      <View
                        style={{
                          width: `${wealthCalc.progressPct}%`,
                          backgroundColor: wealthCalc.isNisabReached ? theme.sage : theme.gold,
                        }}
                        className="h-full rounded-full"
                      />
                    </View>

                    <View className="flex-row justify-between gap-2">
                      <View
                        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                        className="flex-1 rounded-2xl border p-2.5"
                      >
                        <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold text-right">
                          صافي الوعاء الزكوي
                        </Text>
                        <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right mt-0.5">
                          {formatAmount(wealthCalc.netWealth)}
                        </Text>
                      </View>

                      <View
                        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                        className="flex-1 rounded-2xl border p-2.5"
                      >
                        <Text style={{ color: theme.textMuted }} className="text-[10px] font-bold text-right">
                          {wealthCalc.effectiveStandard === 'silver'
                            ? 'النصاب (595 جم فضة)'
                            : 'النصاب (85 جم ذهب عيار 24)'}
                        </Text>
                        <Text style={{ color: theme.gold }} className="text-sm font-black text-right mt-0.5">
                          {formatAmount(wealthCalc.nisabValue)}
                        </Text>
                      </View>
                    </View>

                    {wealthCalc.dueDebts > 0 ? (
                      <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-right">
                        إجمالي الأصول: {formatAmount(wealthCalc.grossWealth)} − الديون الحالة المخصومة: {formatAmount(wealthCalc.dueDebts)}
                      </Text>
                    ) : null}

                    {wealthCalc.isPureGoldOnly && nisabStandard === 'silver' ? (
                      <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right leading-4">
                        تنبيه فقهي: الذهب المنفرد دون نقود أو عروض تجارة يُعتبر فيه نصاب الذهب (85 جم عيار 24)، أما النقود وعروض التجارة والمختلط فيُقوَّم بنصاب الفضة.
                      </Text>
                    ) : null}

                    {wealthCalc.hasAnyAsset && !wealthCalc.isNisabReached ? (
                      <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-right">
                        المتبقي لبلوغ النصاب: {formatAmount(wealthCalc.remainingToNisab)} (وصلت إلى {wealthCalc.progressPct}% من النصاب)
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-right">
                    {wealthCalc.effectiveStandard === 'silver'
                      ? 'أدخل سعر جرام الفضة الخالصة اليوم لحساب قيمة النصاب (595 جم) ومقدار الزكاة النقدي.'
                      : 'أدخل سعر جرام الذهب عيار 24 اليوم لحساب قيمة النصاب (85 جم) ومقدار الزكاة النقدي.'}
                  </Text>
                )}
              </View>

              {/* Nisab Standard Selector Card (Silver vs Gold) */}
              <View
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="rounded-3xl border p-4 gap-2.5"
              >
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">
                  اختيار معيار حساب نصاب المال
                </Text>

                <Pressable
                  onPress={() => setNisabStandard('silver')}
                  style={{
                    backgroundColor:
                      nisabStandard === 'silver' ? theme.sageSoftBg : theme.surfaceElevated,
                    borderColor: nisabStandard === 'silver' ? theme.sage : theme.border,
                    flexDirection: headerRowDirection,
                  }}
                  className="rounded-2xl border p-3.5 items-center justify-between gap-2.5"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">
                      نصاب الفضة (595 جم فضة خالصة) — الأحظ للفقراء
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mt-0.5 leading-4">
                      فتوى اللجنة الدائمة والشيخ ابن باز رحمه الله • النصاب التقديري: {formatAmount(wealthCalc.silverNisabValue)}
                    </Text>
                  </View>
                  {nisabStandard === 'silver' ? (
                    <CheckCircle2 size={20} color={theme.sage} />
                  ) : null}
                </Pressable>

                <Pressable
                  onPress={() => setNisabStandard('gold')}
                  style={{
                    backgroundColor:
                      nisabStandard === 'gold' ? theme.goldSoftBg : theme.surfaceElevated,
                    borderColor: nisabStandard === 'gold' ? theme.gold : theme.border,
                    flexDirection: headerRowDirection,
                  }}
                  className="rounded-2xl border p-3.5 items-center justify-between gap-2.5"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">
                      نصاب الذهب (85 جم ذهب خالص عيار 24)
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mt-0.5 leading-4">
                      المعيار الذهبي (عشرون مثقالاً) • النصاب التقديري: {formatAmount(wealthCalc.goldNisabValue)}
                    </Text>
                  </View>
                  {nisabStandard === 'gold' ? (
                    <CheckCircle2 size={20} color={theme.gold} />
                  ) : null}
                </Pressable>

                <View
                  style={{ backgroundColor: theme.surfaceElevated, flexDirection: headerRowDirection }}
                  className="rounded-2xl p-3 items-start gap-2 mt-0.5"
                >
                  <Info size={16} color={theme.gold} />
                  <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5 flex-1">
                    <Text style={{ color: theme.textPrimary }} className="font-black">الفرق الفقهي المبسط:</Text> كانت قيمة 85 جم ذهباً تقارب قيمة 595 جم فضة في العصور الأولى، أما اليوم فنصاب الفضة أقل بكثير؛ لذا أفتت اللجنة الدائمة والشيخ ابن باز رحمه الله بتقويم النقود وعروض التجارة بنصاب الفضة لأنه الأحظ للفقراء وأبرأ للذمة، بينما أخذ بعض المعاصرين بنصاب الذهب لثبات قيمته عالمياً.
                  </Text>
                </View>
              </View>

              {/* Cash, Trade Goods, Stocks & Deductible Debts Card */}
              <View
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="rounded-3xl border p-4 gap-3"
              >
                <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2">
                  <View
                    style={{ backgroundColor: theme.sageSoftBg }}
                    className="w-9 h-9 rounded-2xl items-center justify-center"
                  >
                    <Coins size={18} color={theme.sage} />
                  </View>
                  <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                    النقد وعروض التجارة والأسهم والديون
                  </Text>
                </View>

                <View className="gap-1.5">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
                    النقد المدخر والأرصدة البنكية
                  </Text>
                  <TextInput
                    value={cashStr}
                    onChangeText={setCashStr}
                    placeholder="0"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="decimal-pad"
                    style={{
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                      minHeight: 46,
                    }}
                    className="rounded-2xl border px-3.5 py-2 text-right text-sm font-bold"
                  />
                </View>

                <View className="gap-1.5">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
                    عروض التجارة (البضائع المعدة للبيع بسعر اليوم)
                  </Text>
                  <TextInput
                    value={tradeGoodsStr}
                    onChangeText={setTradeGoodsStr}
                    placeholder="0"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="decimal-pad"
                    style={{
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                      minHeight: 46,
                    }}
                    className="rounded-2xl border px-3.5 py-2 text-right text-sm font-bold"
                  />
                </View>

                <View className="gap-1.5">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
                    الأسهم والصناديق الاستثمارية (القيمة الزكوية)
                  </Text>
                  <TextInput
                    value={stocksStr}
                    onChangeText={setStocksStr}
                    placeholder="0"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="decimal-pad"
                    style={{
                      backgroundColor: theme.background,
                      borderColor: theme.border,
                      color: theme.textPrimary,
                      minHeight: 46,
                    }}
                    className="rounded-2xl border px-3.5 py-2 text-right text-sm font-bold"
                  />
                </View>

                <View className="gap-1.5 pt-1">
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">
                    الديون الحالة الواجب خصمها (اختياري)
                  </Text>
                  <TextInput
                    value={dueDebtsStr}
                    onChangeText={setDueDebtsStr}
                    placeholder="0"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="decimal-pad"
                    style={{
                      backgroundColor: theme.background,
                      borderColor: wealthCalc.dueDebts > 0 ? theme.gold : theme.border,
                      color: theme.textPrimary,
                      minHeight: 46,
                    }}
                    className="rounded-2xl border px-3.5 py-2 text-right text-sm font-bold"
                  />
                  <Text style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4">
                    تُخصم الديون المستحقة السداد حالاً من وعاء الزكاة قبل حساب ربع العشر (2.5%) — ولا يُخصم كامل القروض طويلة الأجل المؤجلة.
                  </Text>
                </View>
              </View>

              {/* Gold & Silver Weight / Daily Price Card */}
              <View
                style={{ backgroundColor: theme.surface, borderColor: theme.gold }}
                className="rounded-3xl border p-4 gap-3"
              >
                <View style={{ flexDirection: headerRowDirection }} className="items-center justify-between gap-2">
                  <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2 flex-1">
                    <View
                      style={{ backgroundColor: theme.goldSoftBg }}
                      className="w-9 h-9 rounded-2xl items-center justify-center"
                    >
                      <Sparkles size={18} color={theme.gold} />
                    </View>
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                      الذهب وأسعار الجرام اليومية (الفضة والذهب)
                    </Text>
                  </View>

                  {wealthCalc.pureGoldGrams > 0 ? (
                    <View style={{ backgroundColor: theme.goldSoftBg }} className="rounded-full px-2.5 py-1">
                      <Text style={{ color: theme.gold }} className="text-[10px] font-black">
                        خالص: {formatWeight(wealthCalc.pureGoldGrams)} جم
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View className="flex-row gap-2.5">
                  <View className="flex-1 gap-1.5">
                    <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold text-right">
                      جرام الفضة الخالصة (999)
                    </Text>
                    <TextInput
                      value={silverPriceStr}
                      onChangeText={setSilverPriceStr}
                      placeholder="مثال: 5.1"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="decimal-pad"
                      style={{
                        backgroundColor: theme.background,
                        borderColor: nisabStandard === 'silver' ? theme.sage : theme.border,
                        color: theme.textPrimary,
                        minHeight: 46,
                      }}
                      className="rounded-2xl border px-3 py-2 text-right text-sm font-black"
                    />
                  </View>

                  <View className="flex-1 gap-1.5">
                    <Text style={{ color: theme.textPrimary }} className="text-[11px] font-bold text-right">
                      جرام الذهب الخالص (24)
                    </Text>
                    <TextInput
                      value={goldPrice24Str}
                      onChangeText={setGoldPrice24Str}
                      placeholder="مثال: 437"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="decimal-pad"
                      style={{
                        backgroundColor: theme.background,
                        borderColor: nisabStandard === 'gold' ? theme.gold : theme.border,
                        color: theme.textPrimary,
                        minHeight: 46,
                      }}
                      className="rounded-2xl border px-3 py-2 text-right text-sm font-black"
                    />
                  </View>
                </View>

                <Text style={{ color: theme.textMuted }} className="text-[10px] text-right">
                  قيم استرشادية تقريبية بالريال السعودي — عدّلها حسب سعر الفضة والذهب اليومي في بلدك وعملتك.
                </Text>

                <View className="flex-row gap-2">
                  <View className="flex-1 gap-1">
                    <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-center">
                      ذهب عيار 24 (جم)
                    </Text>
                    <TextInput
                      value={gold24Str}
                      onChangeText={setGold24Str}
                      placeholder="0"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="decimal-pad"
                      style={{
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                        minHeight: 44,
                      }}
                      className="rounded-2xl border px-2 py-2 text-center text-sm font-bold"
                    />
                  </View>

                  <View className="flex-1 gap-1">
                    <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-center">
                      ذهب عيار 21 (جم)
                    </Text>
                    <TextInput
                      value={gold21Str}
                      onChangeText={setGold21Str}
                      placeholder="0"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="decimal-pad"
                      style={{
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                        minHeight: 44,
                      }}
                      className="rounded-2xl border px-2 py-2 text-center text-sm font-bold"
                    />
                  </View>

                  <View className="flex-1 gap-1">
                    <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-center">
                      ذهب عيار 18 (جم)
                    </Text>
                    <TextInput
                      value={gold18Str}
                      onChangeText={setGold18Str}
                      placeholder="0"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="decimal-pad"
                      style={{
                        backgroundColor: theme.background,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                        minHeight: 44,
                      }}
                      className="rounded-2xl border px-2 py-2 text-center text-sm font-bold"
                    />
                  </View>
                </View>

                {wealthCalc.pureGoldGrams > 0 && wealthCalc.goldPrice24 > 0 ? (
                  <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3">
                    <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-right">
                      يعادل {formatWeight(wealthCalc.pureGoldGrams)} جم ذهب خالص (عيار 24) • قيمته التقديرية: {formatAmount(wealthCalc.goldValue)}
                    </Text>
                  </View>
                ) : null}
              </View>

              {/* Scholarly Fiqh Notes */}
              <View
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="rounded-3xl border p-4 gap-2"
              >
                <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2 mb-0.5">
                  <BookOpen size={17} color={theme.gold} />
                  <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                    ضوابط زكاة المال وفق الفتاوى المعتمدة
                  </Text>
                </View>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                  • يُشترط لوجوب الزكاة بلوغ النصاب ومضي حولٍ هجري كامل على الأصل، والواجب إخراج ربع العشر (2.5%).
                </Text>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                  • أفتت اللجنة الدائمة والشيخ ابن باز رحمه الله بتقدير نصاب الأوراق النقدية وعروض التجارة بالأحظ للفقراء (نصاب الفضة: 595 جم فضة خالصة)؛ لأنه أكثر نفعاً للفقراء وأحوط للمزكي، بينما يُشترط لوجوب الزكاة في الذهب المنفرد بلوغ 85 جم عيار 24.
                </Text>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                  • تُخصم الديون الحالة الواجب أداؤها حالاً عند جمهور الفقهاء (بينما اختار الشيخان ابن باز وابن عثيمين رحمهما الله أن الدين لا يمنع زكاة المال الحاضر، والأحوط للمدين سداد الديون الحالة قبل تمام الحول).
                </Text>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                  • تُقوَّم عروض التجارة بسعر بيعها وقت تمام الحول، وتُزكى أسهم المضاربة بقيمتها السوقية، ومذهب اللجنة الدائمة والشيخ ابن باز رحمه الله وجوب الزكاة في حلي الذهب والفضة المعد للزينة إذا بلغ النصاب وحال عليه الحول.
                </Text>
              </View>
            </View>
          ) : (
            <View className="gap-3.5">
              {/* Family Members Input Card */}
              <View
                style={{ backgroundColor: theme.surface, borderColor: theme.sage }}
                className="rounded-3xl border p-4 gap-3"
              >
                <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2">
                  <View
                    style={{ backgroundColor: theme.sageSoftBg }}
                    className="w-10 h-10 rounded-2xl items-center justify-center"
                  >
                    <Users size={19} color={theme.sage} />
                  </View>
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">
                      عدد أفراد الأسرة
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">
                      تجب عن المسلم وعمن تلزمه نفقته (الزوجة والأولاد)
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center justify-between gap-3">
                  <Pressable
                    onPress={() => handleStepFamily(-1)}
                    style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
                    className="w-12 h-12 rounded-2xl border items-center justify-center active:opacity-80"
                  >
                    <Text style={{ color: theme.textPrimary }} className="text-xl font-black">
                      −
                    </Text>
                  </Pressable>

                  <TextInput
                    value={familyMembersStr}
                    onChangeText={(txt) => {
                      const clean = normalizeDigits(txt).replace(/[^0-9]/g, '');
                      setFamilyMembersStr(clean);
                    }}
                    onBlur={() => {
                      if (!familyMembersStr || parseLocalizedNumber(familyMembersStr) < 1) {
                        setFamilyMembersStr('1');
                      }
                    }}
                    keyboardType="number-pad"
                    style={{
                      backgroundColor: theme.background,
                      borderColor: theme.sage,
                      color: theme.textPrimary,
                      minHeight: 48,
                    }}
                    className="flex-1 rounded-2xl border text-center text-xl font-black"
                  />

                  <Pressable
                    onPress={() => handleStepFamily(1)}
                    style={{ backgroundColor: theme.sage }}
                    className="w-12 h-12 rounded-2xl items-center justify-center active:opacity-85"
                  >
                    <Text className="text-white text-xl font-black">+</Text>
                  </Pressable>
                </View>
              </View>

              {/* Sa' Scholarly Standard Selector */}
              <View
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="rounded-3xl border p-4 gap-2.5"
              >
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">
                  اختيار تقدير الصاع النبوي بالوزن
                </Text>

                <Pressable
                  onPress={() => setFitrStandard('ibn_baz')}
                  style={{
                    backgroundColor:
                      fitrStandard === 'ibn_baz' ? theme.sageSoftBg : theme.surfaceElevated,
                    borderColor: fitrStandard === 'ibn_baz' ? theme.sage : theme.border,
                    flexDirection: headerRowDirection,
                  }}
                  className="rounded-2xl border p-3.5 items-center justify-between gap-2.5"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">
                      تقدير الشيخ ابن باز واللجنة الدائمة (3 كجم / صاع)
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mt-0.5 leading-4">
                      ثلاثة كيلوجرامات تقريباً على وجه الاحتياط وإبراءً للذمة
                    </Text>
                  </View>
                  {fitrStandard === 'ibn_baz' ? (
                    <CheckCircle2 size={20} color={theme.sage} />
                  ) : null}
                </Pressable>

                <Pressable
                  onPress={() => setFitrStandard('uthaymeen')}
                  style={{
                    backgroundColor:
                      fitrStandard === 'uthaymeen' ? theme.goldSoftBg : theme.surfaceElevated,
                    borderColor: fitrStandard === 'uthaymeen' ? theme.gold : theme.border,
                    flexDirection: headerRowDirection,
                  }}
                  className="rounded-2xl border p-3.5 items-center justify-between gap-2.5"
                >
                  <View className="flex-1">
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-black text-right">
                      تقدير الشيخ ابن عثيمين رحمه الله (2.04 كجم / صاع)
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[11px] text-right mt-0.5 leading-4">
                      التقدير الدقيق لصاع البُرّ الجيد، ويزيد قليلاً في الأصناف الأخف أو الأثقل
                    </Text>
                  </View>
                  {fitrStandard === 'uthaymeen' ? (
                    <CheckCircle2 size={20} color={theme.gold} />
                  ) : null}
                </Pressable>
              </View>

              {/* Result Summary Card */}
              <View
                style={{
                  backgroundColor: fitrStandard === 'ibn_baz' ? theme.sageSoftBg : theme.goldSoftBg,
                  borderColor: fitrStandard === 'ibn_baz' ? theme.sage : theme.gold,
                }}
                className="rounded-3xl border p-5 gap-3"
              >
                <View style={{ flexDirection: headerRowDirection }} className="items-center justify-between">
                  <Text style={{ color: theme.textPrimary }} className="text-sm font-black">
                    المقدار الواجب إخراجه
                  </Text>
                  <View
                    style={{
                      backgroundColor: fitrStandard === 'ibn_baz' ? theme.sage : theme.gold,
                    }}
                    className="rounded-full px-3 py-1"
                  >
                    <Text
                      style={{
                        color: fitrStandard === 'ibn_baz' ? '#FFFFFF' : theme.onGold,
                      }}
                      className="text-[11px] font-black"
                    >
                      عن {fitrCalc.totalSa} {fitrCalc.totalSa === 1 ? 'فرد' : 'أفراد'}
                    </Text>
                  </View>
                </View>

                <View className="flex-row justify-between gap-2.5">
                  <View
                    style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                    className="flex-1 rounded-2xl border p-3.5 items-center"
                  >
                    <Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">
                      عدد الأصوع النبوية
                    </Text>
                    <Text style={{ color: theme.textPrimary }} className="text-2xl font-black mt-1">
                      {fitrCalc.totalSa} صاع
                    </Text>
                  </View>

                  <View
                    style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                    className="flex-1 rounded-2xl border p-3.5 items-center"
                  >
                    <Text style={{ color: theme.textMuted }} className="text-[11px] font-bold">
                      الوزن بالتقدير المختار
                    </Text>
                    <Text
                      style={{ color: fitrStandard === 'ibn_baz' ? theme.sage : theme.gold }}
                      className="text-2xl font-black mt-1"
                    >
                      {formatWeight(fitrCalc.totalKgSelected)} كجم
                    </Text>
                  </View>
                </View>

                <View
                  style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                  className="rounded-2xl border p-3 gap-1"
                >
                  <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-right">
                    • بالاحتياط (فتوى ابن باز: 3 كجم للصاع): {formatWeight(fitrCalc.totalKgIbnBaz)} كجم طعام
                  </Text>
                  <Text style={{ color: theme.textSecondary }} className="text-[11px] font-bold text-right">
                    • بتقدير صاع البر (ابن عثيمين: 2.04 كجم للصاع): {formatWeight(fitrCalc.totalKgUthaymeen)} كجم طعام
                  </Text>
                </View>
              </View>

              {/* Timing & Ruling Card */}
              <View
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                className="rounded-3xl border p-4 gap-2.5"
              >
                <View style={{ flexDirection: headerRowDirection }} className="items-center gap-2">
                  <View
                    style={{ backgroundColor: theme.goldSoftBg }}
                    className="w-9 h-9 rounded-2xl items-center justify-center"
                  >
                    <Clock size={18} color={theme.gold} />
                  </View>
                  <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
                    وقت إخراج زكاة الفطر وأحكامها
                  </Text>
                </View>

                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                  • <Text style={{ color: theme.textPrimary }} className="font-black">الوقت الأفضل:</Text> يوم العيد قبل خروج الناس إلى صلاة العيد؛ لحديث ابن عمر رضي الله عنهما: «أن رسول الله ﷺ أمر بزكاة الفطر أن تُؤدى قبل خروج الناس إلى الصلاة».
                </Text>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                  • <Text style={{ color: theme.textPrimary }} className="font-black">وقت الجواز:</Text> يجوز تعجيلها قبل العيد بيوم أو يومين (ليلة 28 أو 29 رمضان)، ولا يجوز تأخيرها عن صلاة العيد بلا عذر.
                </Text>
                <View
                  style={{ backgroundColor: theme.surfaceElevated, flexDirection: headerRowDirection }}
                  className="rounded-2xl p-3 items-start gap-2 mt-0.5"
                >
                  <Info size={16} color={theme.sage} />
                  <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5 flex-1">
                    مذهب اللجنة الدائمة والشيخين ابن باز وابن عثيمين رحمهم الله أن الواجب إخراجها طعاماً من غالب قوت البلد (كالأرز أو التمر أو البر)، ولا يجزئ إخراجها نقداً.
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}