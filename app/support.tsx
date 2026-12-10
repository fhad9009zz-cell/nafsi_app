import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { ArrowRight, Headphones, Lock, Send } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StaffSupportPanel, type BannedDeviceView } from '@/components/support/StaffSupportPanel';
import { SupportAndPrivacyCard } from '@/components/support/SupportAndPrivacyCard';
import { useNafsiTheme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';

type TicketCategory = 'question' | 'bug' | 'suggestion' | 'report';
interface SupportTicketItem {
  id: string; userId: string; deviceId: string; displayName: string; category: TicketCategory;
  subject: string; message: string; status: 'open' | 'replied'; adminReply?: string | null; createdAt: string;
}

const LOCAL_TICKETS_KEY = 'nafsi_local_tickets_v1';
const CATEGORIES: { id: TicketCategory; label: string }[] = [
  { id: 'question', label: 'استفسار' }, { id: 'suggestion', label: 'اقتراح' },
  { id: 'bug', label: 'عطل تقني' }, { id: 'report', label: 'بلاغ' },
];

export default function SupportTab() {
  const router = useRouter();
  const theme = useNafsiTheme();
  const { user, profile, role, deviceId } = useAuthStore();
  const isStaff = role === 'owner' || role === 'moderator';
  const effectiveName = profile?.displayName ?? 'زائر كريم';

  const [category, setCategory] = useState<TicketCategory>('question');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [staffTickets, setStaffTickets] = useState<SupportTicketItem[]>([]);
  const [bannedList, setBannedList] = useState<BannedDeviceView[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [banDeviceInput, setBanDeviceInput] = useState('');
  const [banReasonInput, setBanReasonInput] = useState('');

  const mapRow = (r: Record<string, unknown>): SupportTicketItem => ({
    id: String(r.id), userId: String(r.user_id ?? ''), deviceId: String(r.device_id ?? ''),
    displayName: String(r.display_name ?? 'زائر كريم'), category: (r.category as TicketCategory) ?? 'question',
    subject: String(r.subject ?? ''), message: String(r.message ?? ''),
    status: r.status === 'replied' ? 'replied' : 'open',
    adminReply: typeof r.admin_reply === 'string' ? r.admin_reply : null, createdAt: String(r.created_at ?? ''),
  });

  const loadData = useCallback(async () => {
    let list: SupportTicketItem[] = [];
    try { const raw = await AsyncStorage.getItem(LOCAL_TICKETS_KEY); if (raw) list = JSON.parse(raw) as SupportTicketItem[]; } catch { list = []; }
    if (user) {
      try {
        const { data } = await supabase.from('support_tickets').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(25);
        if (Array.isArray(data)) {
          const cloud = data.map((r) => mapRow(r as Record<string, unknown>));
          const keys = new Set(cloud.map((t) => `${t.subject}:::${t.message}`));
          list = [...cloud, ...list.filter((t) => !keys.has(`${t.subject}:::${t.message}`))].slice(0, 25);
        }
      } catch { /* محفوظ محلياً */ }
    }
    setTickets(Array.isArray(list) ? list : []);
    if (isStaff && user) {
      try {
        const { data: s } = await supabase.from('support_tickets').select('*').order('created_at', { ascending: false }).limit(30);
        if (Array.isArray(s)) setStaffTickets(s.map((r) => mapRow(r as Record<string, unknown>)));
        const { data: b } = await supabase.from('banned_devices').select('id, device_id, reason').eq('is_active', true).limit(20);
        if (Array.isArray(b)) setBannedList(b as BannedDeviceView[]);
      } catch { /* تجاهل */ }
    }
  }, [isStaff, user]);

  useEffect(() => { void loadData(); }, [loadData]);

  const handleSubmit = async (viaEmailOnly = false) => {
    const cleanSub = subject.trim(); const cleanMsg = message.trim();
    if (!cleanSub || !cleanMsg) { setStatusNotice('يرجى كتابة العنوان ونص الرسالة قبل الإرسال.'); return; }
    const refCode = `NF-${Date.now().toString(36).toUpperCase().slice(-5)}`;
    const item: SupportTicketItem = { id: refCode, userId: user?.id ?? `visitor-${deviceId || 'local'}`, deviceId: deviceId || 'local', displayName: effectiveName, category, subject: cleanSub, message: cleanMsg, status: 'open', adminReply: null, createdAt: new Date().toISOString() };
    const next = [item, ...tickets].slice(0, 25);
    setTickets(next); setSubject(''); setMessage('');
    try { await AsyncStorage.setItem(LOCAL_TICKETS_KEY, JSON.stringify(next)); } catch { /* تجاهل */ }
    if (user && !viaEmailOnly) {
      try { await supabase.from('support_tickets').insert({ user_id: user.id, device_id: item.deviceId, display_name: effectiveName, category, subject: cleanSub, message: cleanMsg }); } catch { /* محفوظ محلياً */ }
      setStatusNotice(`تم استلام رسالتك برمز المتابعة ${refCode}.`);
      return;
    }
    setStatusNotice(`تم حفظ رسالتك محلياً (رمز المتابعة: ${refCode}). يمكنك إرسالها مباشرة عبر البريد أيضاً.`);
    if (viaEmailOnly) void Linking.openURL(`mailto:nafsicloud1@gmail.com?subject=${encodeURIComponent(`[${refCode}] ${cleanSub}`)}&body=${encodeURIComponent(cleanMsg)}`).catch(() => {});
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        <View className="flex-row items-center justify-between mb-4">
          <View style={{ backgroundColor: theme.goldSoftBg }} className="flex-row items-center gap-1 rounded-full px-3 py-1"><Lock size={12} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">خصوصية تامة لرسائلك</Text></View>
          <View className="flex-row items-center gap-2.5">
            <Text style={{ color: theme.textPrimary }} className="text-2xl font-black">خدمة العملاء</Text>
            <Pressable onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/profile'); }} style={{ backgroundColor: theme.surfaceElevated }} className="w-9 h-9 rounded-full items-center justify-center"><ArrowRight size={18} color={theme.textPrimary} /></Pressable>
          </View>
        </View>
        <SupportAndPrivacyCard onSelectSuggestionMode={() => { setCategory('suggestion'); setStatusNotice('اكتب اقتراحك في النموذج أدناه — يسعدنا رأيك.'); }} />
        <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-5">
          <View className="flex-row items-center justify-end gap-2 mb-3"><Text style={{ color: theme.textPrimary }} className="text-sm font-bold">مراسلة فريق الدعم والمساندة (مفتوح للزوار)</Text><Headphones size={18} color={theme.gold} /></View>
          <View className="flex-row-reverse gap-1.5 mb-3">
            {CATEGORIES.map((c) => <Pressable key={c.id} onPress={() => setCategory(c.id)} style={{ backgroundColor: category === c.id ? theme.sage : theme.surfaceElevated }} className="flex-1 rounded-xl py-2 items-center"><Text style={{ color: category === c.id ? '#FFF' : theme.textPrimary }} className="text-[11px] font-bold">{c.label}</Text></Pressable>)}
          </View>
          <TextInput value={subject} onChangeText={setSubject} placeholder="عنوان الموضوع باختصار..." placeholderTextColor={theme.textMuted} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary }} className="rounded-2xl border px-3.5 py-2.5 text-xs text-right mb-2.5" />
          <TextInput value={message} onChangeText={setMessage} placeholder="اكتب رسالتك أو استفسارك هنا (لا يشترط تسجيل الدخول)..." placeholderTextColor={theme.textMuted} multiline numberOfLines={4} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary, minHeight: 88, textAlignVertical: 'top' }} className="rounded-2xl border px-3.5 py-2.5 text-xs text-right mb-3" />
          {statusNotice ? <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right mb-2.5">{statusNotice}</Text> : null}
          <View className="flex-row-reverse gap-2">
            <Pressable onPress={() => void handleSubmit(false)} style={{ backgroundColor: theme.sage }} className="flex-1 flex-row items-center justify-center gap-1.5 rounded-2xl py-3"><Send size={14} color="#FFF" /><Text className="text-white text-xs font-bold">حفظ وإرسال الرسالة</Text></Pressable>
            {!user ? <Pressable onPress={() => void handleSubmit(true)} style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="flex-1 rounded-2xl border py-3 items-center justify-center"><Text style={{ color: theme.gold }} className="text-xs font-bold">إرسال بالبريد مباشرة</Text></Pressable> : null}
          </View>
        </View>
        {tickets.length > 0 ? (
          <View className="mb-6 gap-2.5">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right">رسائلك المحفوظة ({tickets.length})</Text>
            {tickets.map((t) => (
              <View key={t.id} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-2xl border p-3.5">
                <View className="flex-row items-center justify-between mb-1">
                  <View style={{ backgroundColor: t.status === 'replied' ? theme.sageSoftBg : theme.goldSoftBg }} className="rounded-full px-2.5 py-0.5"><Text style={{ color: t.status === 'replied' ? theme.sage : theme.gold }} className="text-[10px] font-bold">{t.status === 'replied' ? 'تم الرد' : `رمز: ${t.id}`}</Text></View>
                  <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{t.subject}</Text>
                </View>
                <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">{t.message}</Text>
                {t.adminReply ? <View style={{ backgroundColor: theme.sageSoftBg }} className="mt-2 rounded-xl p-2.5"><Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">رد فريق الدعم: {t.adminReply}</Text></View> : null}
              </View>
            ))}
          </View>
        ) : null}
        {isStaff ? <StaffSupportPanel roleLabelAr={profile?.roleLabelAr} staffTickets={staffTickets} bannedList={bannedList} banDeviceInput={banDeviceInput} banReasonInput={banReasonInput} replyDrafts={replyDrafts} onChangeBanDevice={setBanDeviceInput} onChangeBanReason={setBanReasonInput} onChangeReplyDraft={(id, txt) => setReplyDrafts((p) => ({ ...p, [id]: txt }))}
          onBanDevice={() => { void (async () => { if (!banDeviceInput.trim() || !user) return; try { await supabase.from('banned_devices').insert({ device_id: banDeviceInput.trim(), reason: banReasonInput.trim() || 'مخالفة الضوابط', is_active: true, banned_by: user.id }); setBanDeviceInput(''); setBanReasonInput(''); void loadData(); } catch {} })(); }}
          onLiftBan={(id) => { setBannedList((p) => p.filter((b) => b.id !== id)); void supabase.from('banned_devices').update({ is_active: false }).eq('id', id); }}
          onStaffReply={(id, preset) => { const txt = (preset ?? replyDrafts[id] ?? '').trim(); if (!txt) return; setStaffTickets((p) => p.map((t) => t.id === id ? { ...t, status: 'replied', adminReply: txt } : t)); void supabase.from('support_tickets').update({ status: 'replied', admin_reply: txt }).eq('id', id); }} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
