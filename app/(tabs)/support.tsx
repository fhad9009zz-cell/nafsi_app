import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  CheckCircle2,
  Headphones,
  Lock,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';

type TicketCategory = 'question' | 'bug' | 'suggestion' | 'report';

interface SupportTicketItem {
  id: string;
  userId: string;
  deviceId: string;
  displayName: string;
  category: TicketCategory;
  subject: string;
  message: string;
  status: 'open' | 'replied';
  adminReply?: string | null;
  createdAt: string;
}

interface BannedDeviceRow {
  id: number;
  device_id: string;
  reason: string | null;
  is_active: boolean;
}

const LOCAL_TICKETS_KEY = 'nafsi_local_tickets_v1';

const CATEGORY_LABELS: { id: TicketCategory; label: string }[] = [
  { id: 'question', label: 'استفسار' },
  { id: 'suggestion', label: 'اقتراح' },
  { id: 'bug', label: 'عطل تقني' },
  { id: 'report', label: 'بلاغ' },
];

export default function SupportTab() {
  const router = useRouter();
  const theme = useNafsiTheme();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const role = useAuthStore((s) => s.role);
  const deviceId = useAuthStore((s) => s.deviceId);

  const isOwner = role === 'owner';
  const isStaff = isOwner || role === 'moderator';
  const effectiveUserId = user?.id ?? `guest-${deviceId || 'local'}`;
  const effectiveName = profile?.displayName ?? 'ضيف نفسي';

  const [category, setCategory] = useState<TicketCategory>('question');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [staffTickets, setStaffTickets] = useState<SupportTicketItem[]>([]);
  const [bannedList, setBannedList] = useState<BannedDeviceRow[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [banDeviceInput, setBanDeviceInput] = useState('');
  const [banReasonInput, setBanReasonInput] = useState('');
  const mapTicketRow = (r: Record<string, unknown>): SupportTicketItem => ({
    id: String(r.id),
    userId: String(r.user_id ?? ''),
    deviceId: String(r.device_id ?? ''),
    displayName: String(r.display_name ?? 'مستخدم'),
    category: (r.category as TicketCategory) ?? 'question',
    subject: String(r.subject ?? ''),
    message: String(r.message ?? ''),
    status: r.status === 'replied' ? 'replied' : 'open',
    adminReply: typeof r.admin_reply === 'string' ? r.admin_reply : null,
    createdAt: String(r.created_at ?? new Date().toISOString()),
  });

  const loadData = useCallback(async () => {
    let localList: SupportTicketItem[] = [];
    try {
      const raw = await AsyncStorage.getItem(LOCAL_TICKETS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SupportTicketItem[];
        if (Array.isArray(parsed)) localList = parsed;
      }
    } catch {
      localList = [];
    }

    if (user) {
      try {
        const { data: myRows } = await supabase
          .from('support_tickets')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(25);
        if (Array.isArray(myRows)) {
          const cloudMine = myRows.map((r) => mapTicketRow(r as Record<string, unknown>));
          const seenKeys = new Set(cloudMine.map((t) => `${t.subject}:::${t.message}`));
          const unsyncedLocal = localList.filter((t) => !seenKeys.has(`${t.subject}:::${t.message}`));
          localList = [...cloudMine, ...unsyncedLocal].slice(0, 25);
        }
      } catch {
        // محفوظ محلياً قبل تفعيل SQL
      }
    }
    setTickets(localList);

    if (isStaff && user) {
      try {
        const { data: sTickets } = await supabase
          .from('support_tickets')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(30);
        if (Array.isArray(sTickets)) {
          setStaffTickets(sTickets.map((r) => mapTicketRow(r as Record<string, unknown>)));
        }
      } catch {
        // جدول التذاكر اختياري قبل تفعيل SQL
      }

      try {
        const { data: bans } = await supabase
          .from('banned_devices')
          .select('id, device_id, reason, is_active')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(20);
        if (Array.isArray(bans)) {
          setBannedList(bans as BannedDeviceRow[]);
        }
      } catch {
        // تجاهل آمن
      }
    }
  }, [isStaff, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmitTicket = async () => {
    const cleanSub = subject.trim();
    const cleanMsg = message.trim();
    if (!cleanSub || !cleanMsg) {
      setStatusNotice('يرجى كتابة العنوان ونص الرسالة قبل الإرسال.');
      return;
    }

    const item: SupportTicketItem = {
      id: `t-${Date.now().toString(36)}`,
      userId: effectiveUserId,
      deviceId: deviceId || 'local-device',
      displayName: effectiveName,
      category,
      subject: cleanSub,
      message: cleanMsg,
      status: 'open',
      adminReply: null,
      createdAt: new Date().toISOString(),
    };

    const nextList = [item, ...tickets].slice(0, 25);
    setTickets(nextList);
    setSubject('');
    setMessage('');
    setStatusNotice('تم حفظ رسالتك وإرسالها لفريق الدعم والإدارة.');

    try {
      await AsyncStorage.setItem(LOCAL_TICKETS_KEY, JSON.stringify(nextList));
    } catch {
      // تجاهل آمن
    }

    if (user) {
      try {
        await supabase.from('support_tickets').insert({
          user_id: user.id,
          device_id: deviceId || 'local-device',
          display_name: effectiveName,
          category,
          subject: cleanSub,
          message: cleanMsg,
        });
      } catch {
        // محفوظ محلياً حتى لو لم يُرفع SQL التذاكر بعد
      }
    }
  };
  const handleStaffReply = async (ticketId: string, presetText?: string) => {
    const replyText = (presetText ?? replyDrafts[ticketId] ?? '').trim();
    if (!replyText || !isStaff) return;

    setStaffTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, status: 'replied', adminReply: replyText }
          : t
      )
    );
    try {
      await supabase
        .from('support_tickets')
        .update({ status: 'replied', admin_reply: replyText })
        .eq('id', ticketId);
    } catch {
      // تجاهل آمن
    }
  };

  const handleBanDevice = async () => {
    const dev = banDeviceInput.trim();
    if (!dev || !isStaff || !user) return;
    try {
      await supabase.from('banned_devices').insert({
        device_id: dev,
        reason: banReasonInput.trim() || 'مخالفة ضوابط التطبيق',
        is_active: true,
        banned_by: user.id,
      });
      setBanDeviceInput('');
      setBanReasonInput('');
      void loadData();
    } catch {
      // تجاهل آمن
    }
  };

  const handleLiftBan = async (banId: number) => {
    if (!isOwner) return;
    setBannedList((prev) => prev.filter((b) => b.id !== banId));
    try {
      await supabase
        .from('banned_devices')
        .update({ is_active: false })
        .eq('id', banId);
    } catch {
      // تجاهل آمن
    }
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
        <View className="flex-row items-center justify-between mb-4">
          <View
            style={{ backgroundColor: theme.goldSoftBg }}
            className="flex-row items-center gap-1 rounded-full px-3 py-1"
          >
            <Lock size={12} color={theme.gold} />
            <Text style={{ color: theme.gold }} className="text-[11px] font-bold">
              محصور مع الإدارة فقط
            </Text>
          </View>
          <View className="flex-row items-center gap-2.5">
            <Text style={{ color: theme.textPrimary }} className="text-2xl font-black">
              الدعم والرسائل
            </Text>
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

        <View
          style={{ backgroundColor: theme.surface, borderColor: theme.border }}
          className="rounded-3xl border p-4 mb-5"
        >
          <View className="flex-row items-center justify-end gap-2 mb-3">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold">
              تذكرة تواصل مباشر مع الإدارة والدعم
            </Text>
            <Headphones size={18} color={theme.gold} />
          </View>

          <View className="flex-row-reverse gap-1.5 mb-3">
            {CATEGORY_LABELS.map((c) => {
              const active = category === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCategory(c.id)}
                  style={{
                    backgroundColor: active ? theme.sage : theme.surfaceElevated,
                  }}
                  className="flex-1 rounded-xl py-2 items-center"
                >
                  <Text
                    style={{ color: active ? '#FFFFFF' : theme.textPrimary }}
                    className="text-[11px] font-bold"
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            placeholder="عنوان الموضوع باختصار..."
            placeholderTextColor={theme.textMuted}
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              color: theme.textPrimary,
            }}
            className="rounded-2xl border px-3.5 py-2.5 text-xs text-right mb-2.5"
          />

          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="اكتب رسالتك أو ملاحظتك أو البلاغ هنا..."
            placeholderTextColor={theme.textMuted}
            multiline
            numberOfLines={4}
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.border,
              color: theme.textPrimary,
              minHeight: 88,
              textAlignVertical: 'top',
            }}
            className="rounded-2xl border px-3.5 py-2.5 text-xs text-right mb-3"
          />

          {statusNotice ? (
            <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right mb-2.5">
              {statusNotice}
            </Text>
          ) : null}

          <Pressable
            onPress={() => void handleSubmitTicket()}
            style={{ backgroundColor: theme.sage }}
            className="flex-row items-center justify-center gap-2 rounded-2xl py-3"
          >
            <Send size={15} color="#FFFFFF" />
            <Text className="text-white text-xs font-bold">إرسال التذكرة للإدارة</Text>
          </Pressable>
        </View>

        {tickets.length > 0 ? (
          <View className="mb-6">
            <Text style={{ color: theme.textPrimary }} className="text-sm font-bold text-right mb-2.5">
              رسائلك المرسلة ({tickets.length})
            </Text>
            <View className="gap-2.5">
              {tickets.map((t) => (
                <View
                  key={t.id}
                  style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                  className="rounded-2xl border p-3.5"
                >
                  <View className="flex-row items-center justify-between mb-1">
                    <View
                      style={{
                        backgroundColor: t.status === 'replied' ? theme.sageSoftBg : theme.goldSoftBg,
                      }}
                      className="rounded-full px-2.5 py-0.5"
                    >
                      <Text
                        style={{ color: t.status === 'replied' ? theme.sage : theme.gold }}
                        className="text-[10px] font-bold"
                      >
                        {t.status === 'replied' ? 'تم الرد' : 'قيد المراجعة'}
                      </Text>
                    </View>
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                      {t.subject}
                    </Text>
                  </View>
                  <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5">
                    {t.message}
                  </Text>
                  {t.adminReply ? (
                    <View style={{ backgroundColor: theme.sageSoftBg }} className="mt-2 rounded-xl p-2.5">
                      <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">
                        رد الإدارة: {t.adminReply}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {isStaff ? (
          <View
            style={{ backgroundColor: theme.surface, borderColor: theme.gold }}
            className="rounded-3xl border p-4 gap-4"
          >
            <View className="flex-row items-center justify-between">
              <Text style={{ color: theme.gold }} className="text-[11px] font-bold">
                {profile?.roleLabelAr}
              </Text>
              <View className="flex-row items-center gap-1.5">
                <Text style={{ color: theme.textPrimary }} className="text-sm font-black">
                  لوحة الإشراف الحصرية
                </Text>
                <ShieldCheck size={17} color={theme.gold} />
              </View>
            </View>

            <View>
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-2">
                إدارة حظر الأجهزة المخالفة (banned_devices)
              </Text>
              <TextInput
                value={banDeviceInput}
                onChangeText={setBanDeviceInput}
                placeholder="معرّف الجهاز المراد حظره..."
                placeholderTextColor={theme.textMuted}
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                }}
                className="rounded-xl border px-3 py-2 text-xs text-right mb-2"
              />
              <View className="flex-row items-center gap-2 mb-2">
                <Pressable
                  onPress={() => void handleBanDevice()}
                  style={{ backgroundColor: theme.coral }}
                  className="rounded-xl px-4 py-2 flex-row items-center gap-1"
                >
                  <ShieldAlert size={14} color="#FFFFFF" />
                  <Text className="text-white text-xs font-bold">تفعيل الحظر</Text>
                </Pressable>
                <TextInput
                  value={banReasonInput}
                  onChangeText={setBanReasonInput}
                  placeholder="سبب الحظر..."
                  placeholderTextColor={theme.textMuted}
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  }}
                  className="flex-1 rounded-xl border px-3 py-2 text-xs text-right"
                />
              </View>

              {bannedList.map((b) => (
                <View
                  key={b.id}
                  style={{ backgroundColor: theme.surfaceElevated }}
                  className="flex-row items-center justify-between rounded-xl px-3 py-2 mt-1.5"
                >
                  {isOwner ? (
                    <Pressable onPress={() => void handleLiftBan(b.id)}>
                      <Trash2 size={15} color={theme.coral} />
                    </Pressable>
                  ) : (
                    <View />
                  )}
                  <View className="items-end flex-1 ml-2">
                    <Text style={{ color: theme.textPrimary }} className="text-[11px] font-mono">
                      {b.device_id}
                    </Text>
                    <Text style={{ color: theme.textMuted }} className="text-[10px]">
                      {b.reason ?? 'حظر نشط'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <View>
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-2">
                تذاكر المستفيدين السحابية ({staffTickets.length})
              </Text>
              {staffTickets.map((st) => (
                <View
                  key={st.id}
                  style={{ backgroundColor: theme.surfaceElevated }}
                  className="rounded-2xl p-3 mb-2"
                >
                  <View className="flex-row items-center justify-between mb-1">
                    <MessageSquare size={13} color={theme.sage} />
                    <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
                      {st.displayName}: {st.subject}
                    </Text>
                  </View>
                  <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right mb-2">
                    {st.message}
                  </Text>
                  <View className="flex-row items-center gap-1.5">
                    <Pressable
                      onPress={() =>
                        void handleStaffReply(
                          st.id,
                          'جزاك الله خيراً، تم استلام رسالتك ومتابعتها من الإدارة.'
                        )
                      }
                      style={{ backgroundColor: theme.sageSoftBg }}
                      className="rounded-lg px-2.5 py-1.5 flex-row items-center gap-1"
                    >
                      <CheckCircle2 size={12} color={theme.sage} />
                      <Text style={{ color: theme.sage }} className="text-[10px] font-bold">
                        رد سريع
                      </Text>
                    </Pressable>
                    <TextInput
                      value={replyDrafts[st.id] ?? ''}
                      onChangeText={(txt) =>
                        setReplyDrafts((prev) => ({ ...prev, [st.id]: txt }))
                      }
                      placeholder="أو اكتب رداً مخصصاً..."
                      placeholderTextColor={theme.textMuted}
                      style={{ backgroundColor: theme.surface, color: theme.textPrimary }}
                      className="flex-1 rounded-lg px-2.5 py-1 text-[11px] text-right"
                    />
                    <Pressable
                      onPress={() => void handleStaffReply(st.id)}
                      style={{ backgroundColor: theme.sage }}
                      className="rounded-lg px-2.5 py-1.5"
                    >
                      <Text className="text-white text-[10px] font-bold">رد</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
