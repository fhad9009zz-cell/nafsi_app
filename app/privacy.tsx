import { useRouter } from 'expo-router';
import { ArrowRight, BookOpen, Lock, Mail, ShieldCheck } from 'lucide-react-native';
import React from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';

const PRIVACY_SECTIONS: readonly { title: string; body: string }[] = [
  {
    title: '١. خصوصية محلية ١٠٠٪ بدون حسابات أو خوادم',
    body: 'يعمل التطبيق بالكامل محلياً على جهازك دون طلب بريد إلكتروني أو إنشاء حساب؛ وتبقى جميع عباداتك وأورادك محفوظة في هاتفك فقط مع إمكانية التصدير والاستيراد عبر ملف نسخة احتياطية مشفّرة متى أردت.',
  },
  {
    title: '٢. حقوقك وفق اللائحة الأوروبية لحماية البيانات',
    body: 'لك الحق الكامل في: (أ) الاطلاع على بياناتك، (ب) تصديرها في ملف نصي أو نسخة مشفرة محمية، (ج) تصحيحها أو تحديثها، و(د) طلب الحذف الفوري النهائي من داخل التطبيق أو بحذف بيانات التطبيق لعدم وجود أي خوادم تخزّن بياناتك الشخصية.',
  },
  {
    title: '٣. الأذونات المطلوبة والأذونات المحظورة',
    body: '• الموقع التقريبي (أثناء الاستخدام فقط): لحساب المواقيت محلياً، ويمكنك استخدام الاختيار اليدوي للمدينة بديلاً كاملاً.\n• التنبيهات والمنبه الدقيق: لصدوح الأذان والتذكيرات في وقتها.\n• البصمة وقفل الجهاز (اختياري): لحماية خصوصيتك محلياً.\n• محظور تماماً: صلاحية الميكروفون والموقع في الخلفية، والتطبيق بلا إعلانات وبلا تتبع تجاري.',
  },
  {
    title: '٤. إخلاء المسؤولية الطبية والشرعية',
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
        <Pressable onPress={() => router.back()} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><ArrowRight size={18} color={theme.textPrimary} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-3xl border p-4 flex-row items-start justify-end gap-2.5">
          <Text style={{ color: theme.sage }} className="flex-1 text-xs font-bold text-right leading-5">التزام شرعي ونظامي: خصوصية عبادتك أمانة؛ التطبيق مجاني خالٍ من الإعلانات والحسابات وبيع البيانات؛ كل شيء محفوظ في جهازك.</Text>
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
