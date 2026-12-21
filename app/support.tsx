import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { ArrowRight, CheckCircle2, ExternalLink, Headphones, Lock, RotateCcw, Send } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SupportAndPrivacyCard } from '@/components/support/SupportAndPrivacyCard';
import { useNafsiTheme } from '@/constants/theme';
import { fetchMySupportTicketsAsync, submitSupportTicketAsync, type SupportTicketCategory, type SupportTicketItem } from '@/lib/supportDesk';

const LOCAL_TICKETS_KEY = 'nafsi_local_tickets_v2';
const OFFICIAL_SUPPORT_URL = 'https://suhbat-alquran.github.io/support.html';

const CATEGORIES: { id: SupportTicketCategory; label: string }[] = [
  { id: 'question', label: 'استفسار' },
  { id: 'suggestion', label: 'اقتراح' },
  { id: 'bug', label: 'عطل تقني' },
  { id: 'report', label: 'بلاغ' },
];

export default function SupportTab() {
  const router = useRouter();
  const theme = useNafsiTheme();
  const [category, setCategory] = useState<SupportTicketCategory>('question');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    let local: SupportTicketItem[] = [];
    try {
      const raw = await AsyncStorage.getItem(LOCAL_TICKETS_KEY);
      if (raw) local = JSON.parse(raw) as SupportTicketItem[];
    } catch {}
    setTickets(local);
    const remote = await fetchMySupportTicketsAsync();
    if (remote) {
      const remoteRefs = new Set(remote.map((r) => r.refCode));
      const merged = [...remote, ...local.filter((l) => !remoteRefs.has(l.refCode))].slice(0, 30);
      setTickets(merged);
      await AsyncStorage.setItem(LOCAL_TICKETS_KEY, JSON.stringify(merged)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (openMail = false) => {
    const cleanSub = subject.trim();
    const cleanMsg = message.trim();
    if (!cleanSub || !cleanMsg) {
      setStatusNotice('يرجى كتابة العنوان ونص الرسالة قبل الإرسال.');
      return;
    }
    const { ticket, synced } = await submitSupportTicketAsync({ category, subject: cleanSub, message: cleanMsg });
    const next = [ticket, ...tickets.filter((t) => t.refCode !== ticket.refCode)].slice(0, 30);
    setTickets(next);
    setSubject('');
    setMessage('');
    await AsyncStorage.setItem(LOCAL_TICKETS_KEY, JSON.stringify(next)).catch(() => {});
    setStatusNotice(
      synced
        ? `وصلت رسالتك لفريق صحبة القرآن برمز ${ticket.refCode} ✓ وستصلك الإجابة هنا.`
        : `حُفظت رسالتك محلياً برمز ${ticket.refCode} (ويمكنك إرسالها عبر البريد أو صفحة الدعم الرسمية).`,
    );
    if (openMail) {
      void Linking.openURL(
        `mailto:nafsicloud1@gmail.com?subject=${encodeURIComponent(`[${ticket.refCode}] ${cleanSub}`)}&body=${encodeURIComponent(cleanMsg)}`,
      ).catch(() => {});
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        <View className="flex-row items-center justify-between mb-4">
          <View style={{ backgroundColor: theme.goldSoftBg }} className="flex-row items-center gap-1 rounded-full px-3 py-1">
            <Lock size={12} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-[11px] font-bold">بلا حساب أو إيميل</Text>
          </View>
          <View className="flex-row items-center gap-2.5">
            <Text style={{ color: theme.textPrimary }} className="text-2xl font-black">خدمة العملاء</Text>
            <Pressable
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/profile');
              }}
              style={{ backgroundColor: theme.surfaceElevated }}
              className="w-9 h-9 rounded-full items-center justify-center"
            >
              <ArrowRight size={18} color={theme.textPrimary} />
            </Pressable>
          </View>
        </View>

        <SupportAndPrivacyCard
          onSelectSuggestionMode={() => {
            setCategory('suggestion');
            setStatusNotice('اكتب اقتراحك في النموذج أدناه — يسعدنا رأيك.');
          }}
        />

        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-5">
          <View className="flex-row items-center justify-end gap-2 mb-3">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">الشكاوى والاقتراحات (مباشرة داخل التطبيق)</Text>
            <Headphones size={18} color={theme.gold} />
          </View>
          <View className="flex-row-reverse gap-1.5 mb-3">
            {CATEGORIES.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setCategory(c.id)}
                style={{ backgroundColor: category === c.id ? theme.sage : theme.surfaceElevated }}
                className="flex-1 rounded-xl py-2 items-center"
              >
                <Text style={{ color: category === c.id ? '#FFF' : theme.textPrimary }} className="text-[11px] font-bold">
                  {c.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            placeholder="عنوان الشكوى أو الاقتراح باختصار..."
            placeholderTextColor={theme.textMuted}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary }}
            className="rounded-2xl border px-3.5 py-2.5 text-xs text-right mb-2.5"
          />
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="اكتب التفاصيل هنا لتصلنا ونرد عليك داخل التطبيق..."
            placeholderTextColor={theme.textMuted}
            multiline
            numberOfLines={4}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary, minHeight: 88, textAlignVertical: 'top' }}
            className="rounded-2xl border px-3.5 py-2.5 text-xs text-right mb-3"
          />
          {statusNotice ? <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right mb-2.5">{statusNotice}</Text> : null}
          <View className="flex-row-reverse gap-2 mb-2.5">
            <Pressable
              onPress={() => void handleSubmit(false)}
              style={{ backgroundColor: theme.sage }}
              className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl py-3"
            >
              <Send size={14} color="#FFF" />
              <Text className="text-white text-xs font-bold">إرسال داخل التطبيق</Text>
            </Pressable>
            <Pressable
              onPress={() => void handleSubmit(true)}
              style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }}
              className="flex-1 rounded-2xl border py-3 items-center justify-center"
            >
              <Text style={{ color: theme.gold }} className="text-xs font-bold">إرسال عبر البريد</Text>
            </Pressable>
          </View>
          <Pressable
            onPress={() => {
              void Linking.openURL(OFFICIAL_SUPPORT_URL).catch(() => {});
            }}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }}
            className="flex-row items-center justify-center gap-2 rounded-2xl border py-2.5"
          >
            <ExternalLink size={14} color={theme.gold} />
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">صفحة الدعم والمساعدة الرسمية على الويب</Text>
          </Pressable>
        </View>

        <View className="mb-6 gap-2.5">
          <View className="flex-row-reverse items-center justify-between">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right">رسائلك وردود الإدارة ({tickets.length})</Text>
            <Pressable onPress={() => void loadData()} className="flex-row items-center gap-1">
              <RotateCcw size={13} color={theme.gold} />
              <Text style={{ color: theme.gold }} className="text-[11px] font-bold">تحديث الردود</Text>
            </Pressable>
          </View>
          {tickets.length === 0 ? (
            <Text style={{ color: theme.textMuted }} className="text-xs text-right">
              لم ترسل أي رسالة بعد؛ عند إرسالها ستظهر هنا مع ردنا عليك.
            </Text>
          ) : (
            tickets.map((t) => (
              <View
                key={t.id}
                style={{ backgroundColor: theme.surface, borderColor: t.adminReply ? theme.sage : theme.border }}
                className="rounded-2xl border p-3.5 gap-2"
              >
                <View className="flex-row items-center justify-between">
                  <Text style={{ color: theme.gold }} className="text-[10px] font-bold">رمز: {t.refCode}</Text>
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{t.subject}</Text>
                </View>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{t.message}</Text>
                {t.adminReply ? (
                  <View
                    style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }}
                    className="rounded-xl border p-2.5 flex-row-reverse items-start gap-1.5"
                  >
                    <CheckCircle2 size={13} color={theme.sage} />
                    <Text style={{ color: theme.sage }} className="text-xs font-bold text-right flex-1 leading-5">
                      رد الإدارة: {t.adminReply}
                    </Text>
                  </View>
                ) : null}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}