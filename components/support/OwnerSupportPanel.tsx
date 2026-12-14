import { CheckCircle2, KeyRound, Lock, RotateCcw, Send, ShieldCheck, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { clearAdminKeySecureAsync, fetchAdminSupportTicketsAsync, loadAdminKeySecureAsync, replySupportTicketAsync, saveAdminKeySecureAsync, type SupportTicketItem } from '@/lib/supportDesk';

export function OwnerSupportPanel({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useNafsiTheme();
  const [adminKey, setAdminKey] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'open' | 'replied'>('open');
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});

  const loadList = async (keyToUse: string) => {
    if (!keyToUse.trim()) { setErr('أدخل رمز الإدارة السري أولاً.'); return; }
    setBusy(true); setErr(null);
    const res = await fetchAdminSupportTicketsAsync(keyToUse.trim());
    setBusy(false);
    if (!res.ok) { setErr(res.error ?? 'تعذر التحقق.'); return; }
    setUnlocked(true); setTickets(res.tickets);
    await saveAdminKeySecureAsync(keyToUse.trim());
  };

  useEffect(() => {
    if (!visible) return;
    void loadAdminKeySecureAsync().then((saved) => { if (saved) { setAdminKey(saved); void loadList(saved); } });
  }, [visible]);

  const sendReply = async (t: SupportTicketItem) => {
    const txt = (replyMap[t.id] ?? '').trim();
    if (!txt || !t.serverId) return;
    setBusy(true);
    const res = await replySupportTicketAsync(adminKey.trim(), t.serverId, txt, 'replied');
    setBusy(false);
    if (!res.ok) { setErr(res.error ?? 'تعذر إرسال الرد.'); return; }
    setReplyMap((m) => ({ ...m, [t.id]: '' }));
    await loadList(adminKey);
  };

  const shown = tickets.filter((t) => filter === 'all' ? true : filter === 'open' ? t.status === 'open' : t.status !== 'open');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/75 justify-end pt-10">
        <View style={{ backgroundColor: theme.background, borderTopColor: theme.gold }} className="max-h-[92%] rounded-t-3xl border-t overflow-hidden">
          <View style={{ borderBottomColor: theme.border }} className="flex-row items-center justify-between px-4 py-3.5 border-b">
            <Pressable onPress={onClose} style={{ backgroundColor: theme.surfaceElevated }} className="w-8 h-8 rounded-full items-center justify-center"><X size={17} color={theme.textPrimary} /></Pressable>
            <View className="flex-row-reverse items-center gap-2"><ShieldCheck size={17} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-sm font-black">بوابة المالك — الشكاوى والاقتراحات</Text></View>
          </View>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 38, gap: 12 }} showsVerticalScrollIndicator={false}>
            {!unlocked ? (
              <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-3">
                <View className="flex-row-reverse items-center gap-2"><Lock size={16} color={theme.gold} /><Text style={{ color: theme.textPrimary }} className="text-sm font-black">تحقق المالك السري</Text></View>
                <Text style={{ color: theme.textMuted }} className="text-xs text-right leading-5">أدخل رمز الإدارة السري الذي أعددتَه في لوحة Supabase لقراءة رسائل المستخدمين والرد عليها من داخل التطبيق.</Text>
                <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row-reverse items-center rounded-2xl border px-3 py-2 gap-2">
                  <KeyRound size={15} color={theme.gold} />
                  <TextInput value={adminKey} onChangeText={setAdminKey} placeholder="رمز الإدارة (NAFSI_ADMIN_SECRET)" placeholderTextColor={theme.textMuted} secureTextEntry style={{ color: theme.textPrimary }} className="flex-1 text-xs text-right" />
                </View>
                {err ? <Text style={{ color: theme.coral }} className="text-xs font-bold text-right">{err}</Text> : null}
                <Pressable disabled={busy} onPress={() => void loadList(adminKey)} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3 items-center">{busy ? <ActivityIndicator size="small" color="#FFF" /> : <Text className="text-white text-xs font-black">فتح صندوق الرسائل</Text>}</Pressable>
              </View>
            ) : (
              <>
                <View className="flex-row-reverse items-center justify-between gap-2">
                  <View className="flex-row-reverse gap-1.5">
                    {([{ id: 'open', l: 'جديدة' }, { id: 'replied', l: 'تم الرد' }, { id: 'all', l: 'الكل' }] as const).map((f) => (
                      <Pressable key={f.id} onPress={() => setFilter(f.id)} style={{ backgroundColor: filter === f.id ? theme.sage : theme.surfaceElevated }} className="rounded-xl px-3 py-1.5"><Text style={{ color: filter === f.id ? '#FFF' : theme.textPrimary }} className="text-[11px] font-bold">{f.l}</Text></Pressable>
                    ))}
                  </View>
                  <View className="flex-row items-center gap-2">
                    <Pressable onPress={() => void loadList(adminKey)} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl p-2"><RotateCcw size={14} color={theme.gold} /></Pressable>
                    <Pressable onPress={() => { setUnlocked(false); setAdminKey(''); void clearAdminKeySecureAsync(); }}><Text style={{ color: theme.coral }} className="text-[10px] font-bold">قفل</Text></Pressable>
                  </View>
                </View>
                {shown.length === 0 ? <Text style={{ color: theme.textMuted }} className="text-xs text-center py-6">لا توجد رسائل في هذا التصنيف حالياً.</Text> : shown.map((t) => (
                  <View key={t.id} style={{ backgroundColor: theme.surface, borderColor: t.status === 'open' ? theme.gold : theme.border }} className="rounded-3xl border p-4 gap-2">
                    <View className="flex-row-reverse items-center justify-between"><Text style={{ color: theme.gold }} className="text-xs font-black">{t.subject} ({t.refCode})</Text><Text style={{ color: theme.textMuted }} className="text-[10px]">{t.category}</Text></View>
                    <Text style={{ color: theme.textPrimary }} className="text-xs text-right leading-5">{t.message}</Text>
                    {t.adminReply ? <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-2xl p-2.5 flex-row-reverse items-start gap-1.5"><CheckCircle2 size={13} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right flex-1">ردك السابق: {t.adminReply}</Text></View> : null}
                    <TextInput value={replyMap[t.id] ?? ''} onChangeText={(v) => setReplyMap((m) => ({ ...m, [t.id]: v }))} placeholder="اكتب ردك للمستخدم هنا..." placeholderTextColor={theme.textMuted} multiline style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary, minHeight: 58, textAlignVertical: 'top' }} className="rounded-2xl border px-3 py-2 text-xs text-right" />
                    <Pressable disabled={busy} onPress={() => void sendReply(t)} style={{ backgroundColor: theme.sage }} className="rounded-xl py-2 flex-row items-center justify-center gap-1.5"><Send size={13} color="#FFF" /><Text className="text-white text-xs font-black">إرسال الرد للمستخدم ✓</Text></Pressable>
                  </View>
                ))}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
