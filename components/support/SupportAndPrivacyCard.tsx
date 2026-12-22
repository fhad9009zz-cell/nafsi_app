import { useRouter } from 'expo-router';
import { Heart, Mail, MessageSquare, Share2, ShieldCheck, Sparkles } from 'lucide-react-native';
import { TIKTOK_OFFICIAL_URL } from '@/lib/supportDesk';
import React from 'react';
import { Linking, Pressable, Share, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

interface Props {
  onSelectSuggestionMode: () => void;
}

export function SupportAndPrivacyCard({ onSelectSuggestionMode }: Props) {
  const router = useRouter();
  const theme = useNafsiTheme();

  const handleShareApp = async () => {
    try {
      await Share.share({
        message: 'تطبيق «صحبة القرآن» — مصحف المدينة بالتلوين الموضوعي والتجويد، وأذكار اليوم والليلة، ومواقيت أم القرى بدون إعلانات. شاركه لينفعك الله بأجر من قرأ وذكر.',
        title: 'مشاركة تطبيق صحبة القرآن',
      });
    } catch {
      // تجاهل آمن
    }
  };

  const handleDirectEmail = () => {
    void Linking.openURL('mailto:nafsicloud1@gmail.com?subject=رسالة%20خدمة%20العملاء%20-%20تطبيق%20صحبة%20القرآن').catch(() => {});
  };

  return (
    <View className="gap-4 mb-5">
      <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-3">
        <View className="flex-row items-center justify-end gap-2">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black">مساندة التطبيق المعنوية (مجاني ١٠٠٪)</Text>
          <Heart size={17} color={theme.gold} />
        </View>
        <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
          التطبيق مجاني بالكامل وخالٍ من الإعلانات. أعظم مساندة الآن هي نشر الخير والدعاء بظهر الغيب، وإرسال اقتراحاتك لتطوير التطبيق.
        </Text>
        <View className="flex-row-reverse gap-2">
          <Pressable onPress={() => void handleShareApp()} style={{ backgroundColor: theme.sage }} className="flex-1 rounded-2xl py-2.5 flex-row items-center justify-center gap-1.5">
            <Share2 size={14} color="#FFFFFF" />
            <Text className="text-white text-xs font-bold">مشاركة التطبيق</Text>
          </Pressable>
          <Pressable onPress={onSelectSuggestionMode} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 rounded-2xl border py-2.5 flex-row items-center justify-center gap-1.5">
            <MessageSquare size={14} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-xs font-bold">اقتراح وملاحظة</Text>
          </Pressable>
        </View>
        <Text style={{ color: theme.textMuted }} className="text-[10px] text-right leading-4">
          ملاحظة نظامية: لا يجمع التطبيق أموالاً أو هبات مالية ولا يقبل روابط دفع خارجية أو تحويلات شخصية؛ وأي مساندة تطويرية اختيارية لتكاليف الاستضافة مستقبلاً لن تكون إلا عبر فوترة المتاجر الرسمية دون قفل أي ميزة مجانية.
        </Text>
      </View>

      <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2.5">
        <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right">التواصل المباشر وسياسة الخصوصية</Text>
        <Pressable onPress={handleDirectEmail} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border px-3.5 py-2.5 flex-row items-center justify-between">
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">فتح البريد</Text>
          <View className="flex-row items-center gap-2">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">nafsicloud1@gmail.com</Text>
            <Mail size={15} color={theme.gold} />
          </View>
        </Pressable>
        <Pressable onPress={() => { void Linking.openURL(TIKTOK_OFFICIAL_URL).catch(() => {}); }} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border px-3.5 py-2.5 flex-row items-center justify-between">
          <Text style={{ color: theme.gold }} className="text-[11px] font-bold">فتح الحساب</Text>
          <View className="flex-row items-center gap-2">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">حساب تيك توك الرسمي (@12rgo4)</Text>
            <Sparkles size={15} color={theme.gold} />
          </View>
        </Pressable>
        <Pressable onPress={() => router.push('/privacy' as never)} style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-2xl border px-3.5 py-2.5 flex-row items-center justify-between">
          <Text style={{ color: theme.sage }} className="text-[11px] font-bold">عرض النص</Text>
          <View className="flex-row items-center gap-2">
            <Text style={{ color: theme.sage }} className="text-xs font-bold">سياسة الخصوصية والأذونات</Text>
            <ShieldCheck size={15} color={theme.sage} />
          </View>
        </Pressable>
      </View>
    </View>
  );
}