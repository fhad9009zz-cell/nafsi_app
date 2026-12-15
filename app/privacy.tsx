import { useRouter } from 'expo-router';
import { ArrowRight, BookOpen, Lock, Mail, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

const PRIVACY_SECTIONS: readonly { title: string; body: string }[] = [
  {
    title: '١. تخزين بيانات العبادات محلياً على جهازك فقط',
    body: 'تُحفظ جميع بيانات عباداتك — بما فيها الصلوات الخمس وسجل القضاء، ورد القرآن وحفظ المواضع والعلامات، التسبيح والأذكار، ومفكرة الصيام والعذر الشرعي — محلياً على جهازك فقط دون طلب بريد إلكتروني أو إنشاء حساب، مع إمكانية التصدير والاستيراد عبر نسخة احتياطية مشفّرة متى شئت.',
  },
  {
    title: '٢. الميزات الشبكية الاختيارية والشفافية الكاملة',
    body: '• الدعم الفني (Supabase): لا يرسل التطبيق أي بيانات تلقائياً؛ وفقط عند قيامك طوعاً بإرسال تذكرة أو رسالة دعم يتم إرسال نص الرسالة والعنوان ومعرّف تقني مجهول للجهاز إلى خوادم خدمة الدعم (Supabase) لتمكين الرد عليك داخل التطبيق.\n• ميزة «نبض الأمة» (اختيارية): تعتمد على معرّف عشوائي مجهول لحساب عدّاد الذاكرين لحظياً فقط دون ربطه بأي هوية شخصية ودون مزامنة صلواتك أو أورادك أو عباداتك، ويمكنك إيقافها من الإعدادات في أي وقت.\n• الطقس والمواقيت: تُحسب مواقيت الصلاة محلياً بالكامل؛ وعند تفعيل تحديث حالة الطقس والموقع يُستخدم الإحداثي التقريبي بشكل مجهول عبر خدمة Open-Meteo دون تخزين هوية المستخدم، كما يمكنك الاعتماد على اختيار المدينة يدوياً بالكامل دون أي اتصال.',
  },
  {
    title: '٣. الأذونات المطلوبة والأذونات المحظورة',
    body: '• التنبيهات والمنبّه الدقيق (SCHEDULE_EXACT_ALARM) وإظهار التنبيه بملء الشاشة أو فوق التطبيقات: تُستخدم حصراً لصدوح الأذان في وقته الشرعي الدقيق وإظهار نافذة إيقاف الأذان عند دخول الوقت، ولا تُستخدم لأي غرض إعلاني أو تتبع.\n• الموقع التقريبي (أثناء الاستخدام فقط - اختياري): لتحديد المدينة وحساب المواقيت محلياً، ويتوفر الاختيار اليدوي للمدينة بديلاً كاملاً.\n• البصمة وقفل الجهاز (اختياري): لحماية خصوصيتك محلياً.\n• محظور تماماً: صلاحية الميكروفون والموقع في الخلفية، والتطبيق مجاني خالٍ من الإعلانات ومن أي تتبع تجاري أو بيع بيانات.',
  },
  {
    title: '٤. حقوقك في الاطلاع والتصدير والحذف',
    body: 'لك الحق الكامل في: (أ) الاطلاع على جميع بياناتك المحفوظة محلياً، (ب) تصديرها في نسخة احتياطية مشفّرة أو نصية، (ج) تعديلها أو تصفيرها نهائياً من داخل التطبيق عبر خيار «تصفير بياناتي» أو بحذف بيانات التطبيق، و(د) طلب حذف أي تذكرة دعم فني أرسلتها مسبقاً عبر مراسلتنا على البريد الرسمي أدناه.',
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
        <View className="flex-row items-center gap-2"><Text style={{ color: theme.textPrimary }} className="text-base font-black">سياسة الخصوصية والأذونات</Text><ShieldCheck size={18} color={theme.sage} /></View>
        <Pressable onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)/profile'); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><ArrowRight size={18} color={theme.textPrimary} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-3xl border p-4 flex-row items-start justify-end gap-2.5">
          <Text style={{ color: theme.sage }} className="flex-1 text-xs font-bold text-right leading-5">التزام شرعي ونظامي: خصوصية عبادتك أمانة؛ التطبيق مجاني خالٍ من الإعلانات والحسابات وبيع البيانات؛ وجميع عباداتك محفوظة محلياً في جهازك.</Text>
          <Lock size={17} color={theme.sage} />
        </View>
        {PRIVACY_SECTIONS.map((sec) => (
          <View key={sec.title} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-4 gap-1.5">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">{sec.title}</Text>
            <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-6">{sec.body}</Text>
          </View>
        ))}
        <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-2xl border p-4 gap-2.5">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">التراخيص وحقوق الاستخدام والتواصل</Text>
          <Pressable onPress={() => router.push('/licenses' as never)} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-xl border py-2.5 flex-row items-center justify-center gap-2">
            <BookOpen size={15} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">عرض شاشة الحقوق والتراخيص والمصادر</Text>
          </Pressable>
          <Pressable onPress={() => { void Linking.openURL('mailto:nafsicloud1@gmail.com?subject=طلب%20حذف%20البيانات%20أو%20الخصوصية'); }} style={{ backgroundColor: theme.sage }} className="rounded-xl py-2.5 flex-row items-center justify-center gap-2">
            <Mail size={15} color="#FFFFFF" /><Text className="text-white text-xs font-bold">استفسار الخصوصية: nafsicloud1@gmail.com</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}