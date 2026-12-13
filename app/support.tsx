import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { ArrowRight, Headphones, Lock, Send } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SupportAndPrivacyCard } from '@/components/support/SupportAndPrivacyCard';
import { useNafsiTheme } from '@/constants/theme';

type TicketCategory = 'question' | 'bug' | 'suggestion' | 'report';
interface LocalSupportNote { id: string; category: TicketCategory; subject: string; message: string; createdAt: string; }

const LOCAL_TICKETS_KEY = 'nafsi_local_tickets_v1';
const CATEGORIES: { id: TicketCategory; label: string }[] = [
  { id: 'question', label: 'استفسار' }, { id: 'suggestion', label: 'اقتراح' },
  { id: 'bug', label: 'عطل تقني' }, { id: 'report', label: 'بلاغ' },
];

export default function SupportTab() {
  const router = useRouter();
  const theme = useNafsiTheme();
  const [category, setCategory] = useState<TicketCategory>('question');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<LocalSupportNote[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try { const raw = await AsyncStorage.getItem(LOCAL_TICKETS_KEY); if (raw) setTickets(JSON.parse(raw) as LocalSupportNote[]); } catch {}
  }, []);
  useEffect(() => { void loadData(); }, [loadData]);

  const handleSubmit = async (openMail = false) => {
    const cleanSub = subject.trim(); const cleanMsg = message.trim();
    if (!cleanSub || !cleanMsg) { setStatusNotice('يرجى كتابة العنوان ونص الرسالة قبل الإرسال.'); return; }
    const refCode = `NF-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    const next = [{ id: refCode, category, subject: cleanSub, message: cleanMsg, createdAt: new Date().toISOString() }, ...tickets].slice(0, 25);
    setTickets(next); setSubject(''); setMessage('');
    try { await AsyncStorage.setItem(LOCAL_TICKETS_KEY, JSON.stringify(next)); } catch {}
    setStatusNotice(`تم حفظ ملاحظتك محلياً برمز ${refCode}.`);
    if (openMail) void Linking.openURL(`mailto:nafsicloud1@gmail.com?subject=${encodeURIComponent(`[${refCode}] ${cleanSub}`)}&body=${encodeURIComponent(cleanMsg)}`).catch(() => {});
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        <View className="flex-row items-center justify-between mb-4">
          <View style={{ backgroundColor: theme.goldSoftBg }} className="flex-row items-center gap-1 rounded-full px-3 py-1"><Lock size={12} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">خصوصية تامة بدون حساب</Text></View>
          <View className="flex-row items-center gap-2.5">
            <Text style={{ color: theme.textPrimary }} className="text-2xl font-black">خدمة العملاء</Text>
            <Pressable onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/profile'); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><ArrowRight size={18} color={theme.textPrimary} /></Pressable>
          </View>
        </View>
        <SupportAndPrivacyCard onSelectSuggestionMode={() => { setCategory('suggestion'); setStatusNotice('اكتب اقتراحك في النموذج أدناه — يسعدنا رأيك.'); }} />
        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-5">
          <View className="flex-row items-center justify-end gap-2 mb-3"><Text style={{ color: theme.textPrimary }} className="text-sm font-bold">ملاحظاتك واقتراحاتك للتطوير</Text><Headphones size={18} color={theme.gold} /></View>
          <View className="flex-row-reverse gap-1.5 mb-3">
            {CATEGORIES.map((c) => <Pressable key={c.id} onPress={() => setCategory(c.id)} style={{ backgroundColor: category === c.id ? theme.sage : theme.surfaceElevated }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: category === c.id ? '#FFF' : theme.textPrimary }} className="text-[11px] font-bold">{c.label}</Text></Pressable>)}
          </View>
          <TextInput value={subject} onChangeText={setSubject} placeholder="عنوان الموضوع باختصار..." placeholderTextColor={theme.textMuted} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary }} className="rounded-2xl border px-3.5 py-2.5 text-xs text-right mb-2.5" />
          <TextInput value={message} onChangeText={setMessage} placeholder="اكتب رسالتك أو اقتراحك هنا بدون تسجيل دخول..." placeholderTextColor={theme.textMuted} multiline numberOfLines={4} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary, minHeight: 88, textAlignVertical: 'top' }} className="rounded-2xl border px-3.5 py-2.5 text-xs text-right mb-3" />
          {statusNotice ? <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right mb-2.5">{statusNotice}</Text> : null}
          <View className="flex-row-reverse gap-2">
            <Pressable onPress={() => void handleSubmit(false)} style={{ backgroundColor: theme.sage }} className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl py-3"><Send size={14} color="#FFF" /><Text className="text-white text-xs font-bold">حفظ محلياً</Text></Pressable>
            <Pressable onPress={() => void handleSubmit(true)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 rounded-2xl border py-3 items-center justify-center"><Text style={{ color: theme.gold }} className="text-xs font-bold">إرسال لفريق الدعم</Text></Pressable>
          </View>
        </View>
        {tickets.length > 0 ? (
          <View className="mb-6 gap-2.5">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right">سجلاتك المحفوظة ({tickets.length})</Text>
            {tickets.map((t) => (
              <View key={t.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5">
                <View className="flex-row items-center justify-between mb-1"><Text style={{ color: theme.gold }} className="text-[10px] font-bold">رمز: {t.id}</Text><Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{t.subject}</Text></View>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{t.message}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
