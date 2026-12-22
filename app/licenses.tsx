import { useRouter } from 'expo-router';
import { ArrowRight, Bell, BookOpen, CheckCircle2, Database, Headphones, Mail, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { I18nManager, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { QURAN_RECITERS } from '@/lib/quranAudioTimings';

const OPEN_SOURCE_SUMMARY: readonly { name: string; license: string; note: string }[] = [
  { name: 'Expo SDK 58 & Expo Modules', license: 'MIT', note: 'الإطار التشغيلي ووحدات الصوت والإشعارات والتشفير وSQLite' },
  { name: 'React & React Native (0.88.2)', license: 'MIT', note: 'محرك الواجهة والمعمارية الجديدة Fabric' },
  { name: '@shopify/react-native-skia & Reanimated', license: 'MIT', note: 'المشاهد السماوية والهندسة الإسلامية والرسوم التفاعلية' },
  { name: 'adhan & moment-hijri', license: 'MIT', note: 'حساب مواقيت الصلاة العالمية والتقويم الهجري' },
  { name: '@supabase/supabase-js & zustand', license: 'MIT', note: 'نبض الأمة الاختياري المجهول وإدارة الحالة المحلية (بلا حسابات)' },
  { name: 'lucide-react-native & nativewind', license: 'ISC / MIT', note: 'الأيقونات وتنسيق الواجهة' },
  { name: 'جرد الاعتماديات الشامل (node_modules)', license: '633 MIT • 41 ISC • 18 BSD • 13 Apache-2.0', note: 'خلوّ تام من رخص GPL/AGPL الخالصة (اعتماد BSD-3-Clause لـ node-forge)' },
];

export default function LicensesScreen() {
  const router = useRouter();
  const theme = useNafsiTheme();
  const rowDirection = I18nManager.isRTL ? 'row' : 'row-reverse';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View
        style={{ borderBottomColor: theme.border, flexDirection: rowDirection }}
        className="items-center justify-between px-4 py-3 border-b"
      >
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)' as never);
          }}
          accessibilityRole="button"
          accessibilityLabel="رجوع"
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-10 h-10 rounded-full items-center justify-center active:opacity-80"
        >
          <ArrowRight size={19} color={theme.textPrimary} />
        </Pressable>
        <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
          <ShieldCheck size={18} color={theme.sage} />
          <Text style={{ color: theme.textPrimary }} className="text-base font-black">
            الحقوق والتراخيص والمصادر
          </Text>
        </View>
        <View className="w-10" />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 18,
          paddingBottom: 38,
          gap: 12,
          width: '100%',
          maxWidth: 720,
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-2">
          <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
            <BookOpen size={17} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
              ١. خط مصحف المدينة والنص القرآني الرقمي
            </Text>
          </View>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-6">
            خط المصحف العثماني (KFGQPC Uthmanic Script Hafs V2.2 — UthmanicHafs.ttf) محفوظ سليماً دون تعديل أو تفكيك رموز، وحقوق ملكيته مسجلة لمجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة (Copyright 2010 • ISBN: 978-603-8010-15-0).
          </Text>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
            إخلاء مسؤولية المصحف الرقمي: النص القرآني الرقمي وسيلة تعليمية للقراءة والتدبر والمراجعة فقط، ولا يُعد بديلاً عن المصحف الورقي المعتمد رسمياً أو التلقي المشافه على معلم متقن.
          </Text>
          <Pressable
            onPress={() => {
              void Linking.openURL('https://fonts.qurancomplex.gov.sa');
            }}
            style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
            className="rounded-xl border py-2.5 items-center mt-1"
          >
            <Text style={{ color: theme.gold }} className="text-xs font-bold">
              الموقع الرسمي لخطوط مجمع الملك فهد
            </Text>
          </Pressable>
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
          <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
            <Headphones size={17} color={theme.sage} />
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
              ٢. التلاوات الصوتية (EveryAyah.com — {QURAN_RECITERS.length} قارئاً)
            </Text>
          </View>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-6">
            تُبث تلاوات الآيات وتُخزَّن مؤقتاً للاستماع الشخصي فقط عبر مشروع EveryAyah.com (ومصادر التلاوة المتصلة الموثقة) دون إتاحة حزم تحميل مجمّعة أو واجهة برمجية، مع احتفاظ كل قارئ أو ورثته بحقوقهم الأدبية والمادية:
          </Text>
          <View style={{ flexDirection: rowDirection }} className="flex-wrap gap-1.5 mt-1">
            {QURAN_RECITERS.map((r) => (
              <View key={r.id} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-xl border px-2.5 py-1">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                  {r.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-1.5">
          <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
            <Bell size={17} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
              ٣. أصوات الأذان والتنبيه
            </Text>
          </View>
          <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-6">
            ملفات الأذان التسعة ونغمة التنبيه مخصّصة للتنبيه الديني غير التجاري داخل التطبيق المجاني الخالي من الإعلانات. لأي استفسار أو طلب إزالة فوري يخص أي تسجيل صوتي يرجى مراسلتنا مباشرة.
          </Text>
        </View>

        <View style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-3xl border p-4 gap-1.5">
          <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
            <ShieldAlert size={17} color={theme.coral} />
            <Text style={{ color: theme.coral }} className="text-sm font-black text-right flex-1">
              ٤. إخلاء المسؤولية الطبية والشرعية
            </Text>
          </View>
          <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-6">
            هذا التطبيق وسيلة دينية وتزكوية وتربوية، وليس جهازاً طبياً أو أداة علاج نفسي أو سريري، ولا يقدم تشخيصاً أو علاجاً طبياً أو نفسياً بأي حال. كما أن أذان الجوال منبّه لدخول الوقت ولا يُغني الرجال عن صلاة الجماعة في المسجد.
          </Text>
        </View>

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
          <View style={{ flexDirection: rowDirection }} className="items-center gap-2">
            <Database size={17} color={theme.sage} />
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">
              ٥. تراخيص مكتبات المصدر المفتوح
            </Text>
          </View>
          {OPEN_SOURCE_SUMMARY.map((item) => (
            <View key={item.name} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 gap-1">
              <View style={{ flexDirection: rowDirection }} className="items-center justify-between gap-2">
                <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right flex-1">
                  {item.name}
                </Text>
                <Text style={{ color: theme.sage }} className="text-[11px] font-bold">
                  {item.license}
                </Text>
              </View>
              <Text style={{ color: theme.textMuted }} className="text-xs text-right">
                {item.note}
              </Text>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => {
            void Linking.openURL('mailto:nafsicloud1@gmail.com?subject=الحقوق%20والتراخيص');
          }}
          style={{ backgroundColor: theme.sage, flexDirection: rowDirection }}
          className="rounded-2xl py-3 items-center justify-center gap-2"
        >
          <Mail size={15} color="#FFF" />
          <Text className="text-white text-xs font-bold">
            التواصل لطلبات الحقوق والإزالة: nafsicloud1@gmail.com
          </Text>
        </Pressable>
        <View style={{ flexDirection: rowDirection }} className="items-center justify-center gap-1.5">
          <CheckCircle2 size={13} color={theme.sage} />
          <Text style={{ color: theme.textMuted }} className="text-xs">
            الإصدار التعليمي المجاني الخالي من الإعلانات
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}