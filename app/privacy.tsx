import { useRouter } from 'expo-router';
import { ArrowRight, Lock, Mail, ShieldCheck, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';

const PRIVACY_SECTIONS: readonly { title: string; body: string }[] = [
  {
    title: '١. بيانات تبقى على جهازك بنسبة ١٠٠٪',
    body: 'نص القرآن الكريم، الأذكار اليومية، سجل عباداتك السري (خلوتي مع الله)، خطة الأوراد وجدول المراجعة الذكي، والعلامات المفضلة — تبقى محفوظة محلياً على جهازك فقط، ولا تُرفع ولا يطلع عليها أي شخص أو خادم خارجي.',
  },
  {
    title: '٢. لا بيع للبيانات ولا إعلانات تتبع',
    body: 'تطبيق «نفسي» مجاني وخالٍ تماماً من الإعلانات وأدوات التتبع التجاري، ولا يبيع أو يشارك بياناتك أو موقعك الجغرافي مع أي جهة خارجية.',
  },
  {
    title: '٣. الأذونات المطلوبة وسبب كل إذن',
    body: '• الموقع التقريبي (عند السماح): لحساب أوقات الصلاة وتحديد المدينة محلياً فقط، ويمكنك تحديد مدينتك يدوياً في أي وقت.\n• التنبيهات والمنبه الدقيق: لوصول الأذان وتنبيهات الأذكار والأوراد محلياً على جهازك.\n• البصمة / قفل الجهاز (اختياري): لحماية سجلك السري على هاتفك فقط.\n• أذونات محظورة تماماً: الميكروفون (تسجيل الصوت) والموقع في الخلفية محظوران في التطبيق ولا يُطلبان أبداً.',
  },
  {
    title: '٤. التسجيل وحذف الحساب نهائياً',
    body: 'التسجيل اختياري للمزامنة في مجالس الصحبة أو حفظ رسائل الدعم؛ ويمكنك استخدام التطبيق كاملاً كزائر كريم. وإذا سجّلت حساباً، يمكنك حذفه مع كامل بياناته السحابية نهائياً في أي لحظة من الإعدادات ← النسخ الاحتياطي وحذف الحساب.',
  },
];

export default function PrivacyPolicyScreen() {
  const router = useRouter();
  const theme = useNafsiTheme();
  const user = useAuthStore((s) => s.user);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3 border-b">
        <View className="w-9" />
        <View className="flex-row items-center gap-2">
          <Text style={{ color: theme.textPrimary }} className="text-base font-black">سياسة الخصوصية والأذونات</Text>
          <ShieldCheck size={18} color={theme.sage} />
        </View>
        <Pressable onPress={() => router.back()} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center">
          <ArrowRight size={18} color={theme.textPrimary} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-3xl border p-4 flex-row items-start justify-end gap-2.5">
          <Text style={{ color: theme.sage }} className="flex-1 text-xs font-bold text-right leading-5">
            التزام شرعي ونظامي: خصوصية عبادتك أمانة؛ التطبيق يعمل أوفلاين للقرآن والأذكار والمواقيت بلا إعلانات ولا بيع للبيانات.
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
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">الشفافية والتواصل وحذف الحساب</Text>
          {user ? (
            <Pressable onPress={() => router.push('/(tabs)/profile')} style={{ backgroundColor: theme.coralSoftBg, borderColor: theme.coral }} className="rounded-xl border py-2.5 flex-row items-center justify-center gap-2">
              <Trash2 size={15} color={theme.coral} />
              <Text style={{ color: theme.coral }} className="text-xs font-bold">الانتقال إلى حذف الحساب نهائياً من الإعدادات</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => { void Linking.openURL('mailto:nafsicloud1@gmail.com?subject=استفسار%20الخصوصية%20في%20تطبيق%20نفسي'); }} style={{ backgroundColor: theme.sage }} className="rounded-xl py-2.5 flex-row items-center justify-center gap-2">
            <Mail size={15} color="#FFFFFF" />
            <Text className="text-white text-xs font-bold">مراسلة فريق الخصوصية: nafsicloud1@gmail.com</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
