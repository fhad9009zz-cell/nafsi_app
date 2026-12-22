import { useRouter } from 'expo-router';
import { ArrowRight, BookOpen, ExternalLink, Lock, Mail, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

const OFFICIAL_PRIVACY_URL = 'https://suhbat-alquran.github.io/privacy.html';

const PRIVACY_SECTIONS: readonly { title: string; body: string }[] = [
  {
    title: '١. تخزين بيانات العبادات محلياً على جهازك فقط',
    body: 'تُحفظ جميع بيانات عباداتك — بما فيها الصلوات الخمس وسجل القضاء، ورد القرآن وحفظ المواضع والعلامات، التسبيح والأذكار، ومفكرة الصيام والعذر الشرعي — محلياً على جهازك فقط دون طلب بريد إلكتروني أو إنشاء حساب، مع إمكانية التصدير والاستيراد عبر نسخة احتياطية مشفّرة متى شئت.',
  },
  {
    title: '٢. الإفصاح الكامل عن نقاط الاتصال الشبكية والنطاقات الاختيارية',
    body: 'يعمل التطبيق وفق مبدأ الخصوصية أولاً (Local-First)، ولا يتصل بأي خوادم خارجية إلا اختيارياً وعند الحاجة عبر النطاقات المحددة التالية حصراً:\n• الطقس والمواقيت (open-meteo.com): تُحسب مواقيت الصلاة واتجاه القبلة محلياً بالكامل؛ وعند تفعيلك الاختياري لتحديث حالة الطقس والموقع يُرسل الإحداثي التقريبي بشكل مجهول إلى نطاق open-meteo.com لجلب حالة الطقس فقط دون أي هوية شخصية، مع توفر اختيار المدينة يدوياً بالكامل دون اتصال.\n• التفسير ومكتبة الحديث الشريف (quranenc.com و hadeethenc.com و cdn.jsdelivr.net): عند استخدامك أو تحديثك الاختياري للتفاسير والأحاديث قد يتصل التطبيق بهذه المصادر الإسلامية الموثوقة (quranenc.com، hadeethenc.com، و cdn.jsdelivr.net) لجلب النصوص وحفظها محلياً على جهازك دون إرسال أي بيانات شخصية أو تعبدية.\n• التلاوات الصوتية والتحميل دون إنترنت (everyayah.com و api.quran.com و mp3quran.net): عند تشغيل التلاوات الصوتية للقرآن الكريم أو تحميل السور للاستماع دون إنترنت يتصل التطبيق اختيارياً بنطاقات التلاوة الصوتية الموثوقة (everyayah.com، api.quran.com، و mp3quran.net) لجلب الملفات الصوتية والتوقيتات فقط دون إرسال أي معلومات شخصية.\n• التحقق من صحة الحديث وتخريجه (dorar.net): عند طلبك الاختياري للتحقق من درجة صحة حديث أو البحث عن تخريجه داخل التطبيق قد يتصل التطبيق بموسوعة الحديث في نطاق dorar.net لإرجاع نتيجة التخريج دون إرسال أي بيانات شخصية أو معرّفات للمستخدم.\n• خدمة العملاء وميزة «نبض الأمة» الاختيارية (supabase.co):\n  - خدمة العملاء: لا يُرسل أي شيء تلقائياً؛ وفقط عند إرسالك طوعاً رسالة أو شكوى تُرسل بيانات التذكرة (التصنيف، العنوان، النص، ومعرّف تقني مجهول للجهاز) عبر supabase.co لنتمكن من الرد عليك داخل التطبيق.\n  - «نبض الأمة» (اختياري): عند تفعيلك لهذه الميزة يُستخدم معرّف جلسة عشوائي مؤقت ومجهول عبر supabase.co لحساب عدد الذاكرين لحظياً فقط دون ربطه بهويتك ودون مزامنة صلواتك أو أورادك، ويمكنك إيقافه من الإعدادات في أي وقت.\n• تحديثات النظام والاستقرار (expo.dev): قد يتحقق التطبيق تقنياً عبر خوادم expo.dev (Expo Updates) من توفر تحديثات لإصلاح الأعطال وتحسين الاستقرار، ويقتصر الاتصال على البيانات التقنية الأساسية لنسخة التطبيق ونظام التشغيل فقط دون إرسال أي بيانات شخصية أو تعبدية.',
  },
  {
    title: '٣. الأذونات المطلوبة والأذونات المحظورة',
    body: '• التنبيهات والمنبّه الدقيق (SCHEDULE_EXACT_ALARM) وإظهار تنبيه الأذان بملء الشاشة: تُستخدم حصراً لصدوح الأذان في وقته الشرعي الدقيق وإتاحة إيقاف التنبيه عند دخول الوقت، ولا تُستخدم لأي إعلانات أو تتبع.\n• الموقع التقريبي (أثناء استخدام التطبيق فقط - اختياري): لتحديد المدينة وحساب المواقيت محلياً، ويتوفر الاختيار اليدوي للمدينة بديلاً كاملاً.\n• البصمة وقفل الجهاز (اختياري): لحماية خصوصيتك محلياً على جهازك فقط دون مغادرة البيانات الحيوية للجهاز.\n• محظور تماماً: صلاحية الميكروفون، الكاميرا، جهات الاتصال، والموقع في الخلفية؛ كما أن التطبيق مجاني وخالٍ تماماً من الإعلانات ومن التتبع التجاري وبيع البيانات ومشاركتها مع أطراف تسويقية.',
  },
  {
    title: '٤. حقوقك في الاطلاع والتصدير والحذف',
    body: 'لك الحق الكامل في: (أ) الاطلاع على جميع بياناتك المحفوظة محلياً، (ب) تصديرها في نسخة احتياطية مشفّرة أو نصية، (ج) تعديلها أو تصفيرها نهائياً — بما في ذلك التلاوات والتفاسير المحملة محلياً — من داخل التطبيق عبر خيار «تصفير بياناتي» أو بحذف التطبيق، و(د) إيقاف أي ميزة شبكية اختيارية في أي وقت أو طلب حذف أي تذكرة دعم فني أرسلتها مسبقاً عبر مراسلتنا على البريد الرسمي أدناه.',
  },
  {
    title: '٥. إخلاء المسؤولية الطبية والشرعية',
    body: 'هذا التطبيق وسيلة دينية وتزكوية وتربوية وتعليمية، وليس جهازاً طبياً ولا يقدم تشخيصاً أو علاجاً طبياً أو نفسياً بأي حال، ولا يُغني النص الرقمي عن المصحف الورقي المعتمد أو التلقي على معلم متقن.',
  },
];

export default function PrivacyPolicyScreen() {
  const router = useRouter();
  const theme = useNafsiTheme();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3 border-b">
        <View className="w-9" />
        <View className="flex-row items-center gap-2">
          <Text style={{ color: theme.textPrimary }} className="text-base font-black">سياسة الخصوصية والأذونات</Text>
          <ShieldCheck size={18} color={theme.sage} />
        </View>
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace('/(tabs)/profile');
          }}
          style={{ backgroundColor: theme.surfaceElevated }}
          className="w-9 h-9 rounded-full items-center justify-center"
        >
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-3xl border p-4 flex-row items-start justify-end gap-2.5">
          <Text style={{ color: theme.sage }} className="flex-1 text-xs font-bold text-right leading-5">
            التزام شرعي ونظامي: خصوصية عبادتك أمانة؛ التطبيق مجاني خالٍ من الإعلانات والحسابات وبيع البيانات؛ وجميع عباداتك محفوظة محلياً في جهازك.
          </Text>
          <Lock size={17} color={theme.sage} />
        </View>

        {PRIVACY_SECTIONS.map((sec) => (
          <View key={sec.title} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-4 gap-1.5">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{sec.title}</Text>
            <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-6">{sec.body}</Text>
          </View>
        ))}

        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border p-4 gap-2.5">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">النسخة الرسمية على الويب والتراخيص والتواصل</Text>
          <Pressable
            onPress={() => {
              void Linking.openURL(OFFICIAL_PRIVACY_URL).catch(() => {});
            }}
            style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
            className="rounded-xl border py-2.5 flex-row items-center justify-center gap-2"
          >
            <ExternalLink size={15} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-xs font-bold">فتح سياسة الخصوصية الرسمية على الويب</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/licenses' as never)}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
            className="rounded-xl border py-2.5 flex-row items-center justify-center gap-2"
          >
            <BookOpen size={15} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">عرض شاشة الحقوق والتراخيص والمصادر</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              void Linking.openURL('mailto:nafsicloud1@gmail.com?subject=طلب%20حذف%20البيانات%20أو%20الخصوصية').catch(() => {});
            }}
            style={{ backgroundColor: theme.sage }}
            className="rounded-xl py-2.5 flex-row items-center justify-center gap-2"
          >
            <Mail size={15} color="#FFFFFF" />
            <Text className="text-white text-xs font-bold">استفسار الخصوصية: nafsicloud1@gmail.com</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}