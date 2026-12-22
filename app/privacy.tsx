import { useRouter } from 'expo-router';
import { ArrowRight, BookOpen, ExternalLink, Lock, Mail, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { I18nManager, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

const OFFICIAL_PRIVACY_URL = 'https://fhad9009zz-cell.github.io/nafsi_app/privacy.html';

const PRIVACY_SECTIONS: readonly { title: string; body: string }[] = [
  {
    title: '١. حفظ التقدم والأذكار والمفضلة وبيانات العبادات محلياً فقط',
    body: 'تُحفظ جميع بيانات عباداتك وتقدمك — بما فيها الصلوات الخمس وسجل القضاء، ورد القرآن وحفظ المواضع والعلامات وإعدادات القراءة، التقدم في المسارات التعليمية، التسبيح والأذكار والمفضلة، ومفكرة الصيام والعذر الشرعي — محلياً بالكامل على جهازك فقط دون طلب بريد إلكتروني أو إنشاء حساب، مع إمكانية التصدير والاستيراد عبر نسخة احتياطية مشفّرة متى شئت.',
  },
  {
    title: '٢. الإفصاح الدقيق عن الاتصال الشبكي ونطاقاته المحدودة',
    body: 'يعمل التطبيق وفق مبدأ الخصوصية أولاً (Local-First)، ولا يتصل بأي خادم خارجي إلا في الحالات والنطاقات الشفافة التالية حصراً:\n• الطقس لمدينتك والمواقيت (open-meteo.com): تُحسب مواقيت الصلاة واتجاه القبلة محلياً بالكامل دون إنترنت؛ وعند عرض حالة الطقس في الشاشة الرئيسية لمدينتك المختارة أو عند تحديث موقعك، يُرسل فقط الإحداثي التقريبي بشكل مجهول إلى نطاق open-meteo.com لجلب حالة الطقس دون أي هوية شخصية.\n• التفاسير الإضافية ومكتبة الحديث (quranenc.com و hadeethenc.com و cdn.jsdelivr.net): لا يتم الاتصال بها إلا عند طلبك تحميل التفاسير الإضافية أو استعراض/تحديث مكتبة الحديث، وتُحفظ النصوص محلياً على جهازك دون إرسال أي بيانات شخصية أو تعبدية.\n• التلاوات الصوتية وفحص الاتصال الصوتي (everyayah.com و api.quran.com و verses.quran.foundation و mp3quran.net و cdn.mp3quran.net و download.quranicaudio.com و clients3.google.com): لا يتم الاتصال بها إلا عند طلبك تشغيل التلاوات الصوتية أو تحميل السور للاستماع دون إنترنت (مع التحقق التقني من توفر الاتصال عبر clients3.google.com وبوابات التلاوة قبل البث الصوتي)، وذلك لجلب الملفات الصوتية والتوقيتات فقط دون إرسال أي معلومات شخصية.\n• البحث في الدرر السنية وتخريج الحديث (dorar.net): لا يتم الاتصال به إلا عند طلبك البحث أو التحقق من صحة حديث داخل التطبيق، وتُحفظ النتائج مؤقتاً في قاعدة بيانات جهازك المحلية (dorar_cache) دون إرسال أي معرّفات شخصية.\n• خدمة العملاء وميزة «نبض الأمة» (supabase.co):\n  - خدمة العملاء: لا يُرسل أي شيء تلقائياً؛ وفقط عند إرسالك طوعاً تذكرة دعم أو استفساراً تُرسل بيانات التذكرة (التصنيف، العنوان، النص، ومعرّف تقني عشوائي محلي للجهاز) عبر supabase.co لنتمكن من الرد عليك داخل التطبيق.\n  - «نبض الأمة»: ميزة اختيارية تتيح إظهار عدد المتذاكرين لحظياً عبر supabase.co باستخدام معرّف جلسة عشوائي مؤقت ومجهول دون ربطه بهويتك ودون مزامنة صلواتك أو أورادك، ويمكنك إيقافها في أي وقت من الإعدادات.\n• تحديثات النظام والاستقرار (expo.dev): قد يتحقق التطبيق تقنياً عبر خوادم expo.dev (Expo Updates) من توفر تحديثات لإصلاح الأعطال وتحسين الاستقرار، مع الاقتصار على البيانات التقنية الأساسية لنسخة التطبيق ونظام التشغيل فقط.',
  },
  {
    title: '٣. الأذونات المطلوبة والأذونات المحظورة',
    body: '• التنبيهات والمنبّه الدقيق (SCHEDULE_EXACT_ALARM / AlarmKit) وإظهار تنبيه الأذان بملء الشاشة وتشغيل الصوت في الخلفية: تُستخدم حصراً لصدوح الأذان في وقته الشرعي الدقيق وإتاحة إيقاف التنبيه عند دخول الوقت، ولا تُستخدم لأي إعلانات أو تتبع.\n• الموقع التقريبي (أثناء استخدام التطبيق فقط - اختياري): يُطلب فقط عند ضغطك لتحديث موقعك الحالي في القبلة أو الإعدادات، ويتوفر الاختيار اليدوي للمدينة بديلاً كاملاً ومستقلاً في جميع الشاشات.\n• البصمة وقفل الجهاز (اختياري): لحماية خصوصيتك محلياً على جهازك فقط دون مغادرة البيانات الحيوية للجهاز.\n• محظور تماماً: صلاحية الميكروفون، الكاميرا، جهات الاتصال، والموقع في الخلفية؛ كما أن التطبيق مجاني وخالٍ تماماً من الإعلانات ومن التتبع التجاري وبيع البيانات ومشاركتها مع أطراف تسويقية.',
  },
  {
    title: '٤. حقوقك في الاطلاع والتصدير والتصفير النهائي',
    body: 'لك الحق الكامل في: (أ) الاطلاع على جميع بياناتك المحفوظة محلياً، (ب) تصديرها في نسخة احتياطية مشفّرة أو نصية، (ج) تعديلها أو تصفيرها نهائياً من داخل التطبيق عبر خيار «تصفير بياناتي» — الذي يحذف كل التلاوات المحملة، والتفاسير الإضافية، وسجل بحث الدرر السنية (dorar_cache)، والمفاتيح المحلية الآمنة، وإعدادات المصحف والمفضلة، ويلغي جميع الإشعارات ومنبهات الأذان المجدولة — أو بحذف التطبيق، و(د) إيقاف أي ميزة شبكية اختيارية في أي وقت أو طلب حذف أي تذكرة دعم فني أرسلتها مسبقاً عبر مراسلتنا على البريد الرسمي أدناه.',
  },
  {
    title: '٥. إخلاء المسؤولية الطبية والشرعية',
    body: 'هذا التطبيق وسيلة دينية وتزكوية وتربوية وتعليمية، وليس جهازاً طبياً ولا يقدم تشخيصاً أو علاجاً طبياً أو نفسياً بأي حال، ولا يُغني النص الرقمي عن المصحف الورقي المعتمد أو التلقي على معلم متقن.',
  },
];

export default function PrivacyPolicyScreen() {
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
            else router.replace('/(tabs)/profile');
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
            سياسة الخصوصية والأذونات
          </Text>
        </View>

        <View className="w-10" />
      </View>

      <ScrollView
        contentContainerStyle={{
          padding: 18,
          paddingBottom: 36,
          gap: 12,
          width: '100%',
          maxWidth: 720,
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage, flexDirection: rowDirection }}
          className="rounded-3xl border p-4 items-start gap-2.5"
        >
          <Lock size={17} color={theme.sage} style={{ marginTop: 2 }} />
          <Text style={{ color: theme.sage }} className="flex-1 text-[13px] font-bold text-right leading-6">
            التزام شرعي ونظامي: خصوصية عبادتك أمانة؛ التطبيق مجاني خالٍ من الإعلانات والحسابات وبيع البيانات؛ وجميع عباداتك وتفضيلاتك وتقدمك محفوظة محلياً في جهازك.
          </Text>
        </View>

        {PRIVACY_SECTIONS.map((sec) => (
          <View
            key={sec.title}
            style={{ backgroundColor: theme.surface, borderColor: theme.border }}
            className="rounded-2xl border p-4 gap-2"
          >
            <Text style={{ color: theme.textPrimary }} className="text-[15px] font-black text-right">
              {sec.title}
            </Text>
            <Text style={{ color: theme.textSecondary }} className="text-[13px] text-right leading-6">
              {sec.body}
            </Text>
          </View>
        ))}

        <View
          style={{ backgroundColor: theme.surface, borderColor: theme.gold }}
          className="rounded-2xl border p-4 gap-2.5"
        >
          <Text style={{ color: theme.textPrimary }} className="text-[15px] font-black text-right">
            النسخة الرسمية على الويب والتراخيص والتواصل
          </Text>
          <Pressable
            onPress={() => {
              void Linking.openURL(OFFICIAL_PRIVACY_URL).catch(() => {});
            }}
            style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold, flexDirection: rowDirection }}
            className="rounded-xl border py-3 px-3 items-center justify-center gap-2 active:opacity-80"
          >
            <ExternalLink size={15} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-[13px] font-bold">
              فتح سياسة الخصوصية الرسمية على الويب
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/licenses' as never)}
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              flexDirection: rowDirection,
            }}
            className="rounded-xl border py-3 px-3 items-center justify-center gap-2 active:opacity-80"
          >
            <BookOpen size={15} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-[13px] font-bold">
              عرض شاشة الحقوق والتراخيص والمصادر
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              void Linking.openURL('mailto:nafsicloud1@gmail.com?subject=طلب%20حذف%20البيانات%20أو%20الخصوصية').catch(() => {});
            }}
            style={{ backgroundColor: theme.sage, flexDirection: rowDirection }}
            className="rounded-xl py-3 px-3 items-center justify-center gap-2 active:opacity-85"
          >
            <Mail size={15} color="#FFFFFF" />
            <Text className="text-white text-[13px] font-bold">
              استفسار الخصوصية: nafsicloud1@gmail.com
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}