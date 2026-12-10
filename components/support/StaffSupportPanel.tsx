import { CheckCircle2, MessageSquare, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';

export interface StaffTicketView {
  id: string;
  displayName: string;
  subject: string;
  message: string;
}

export interface BannedDeviceView {
  id: number;
  device_id: string;
  reason: string | null;
}

interface Props {
  roleLabelAr?: string;
  staffTickets: StaffTicketView[];
  bannedList: BannedDeviceView[];
  banDeviceInput: string;
  banReasonInput: string;
  replyDrafts: Record<string, string>;
  onChangeBanDevice: (v: string) => void;
  onChangeBanReason: (v: string) => void;
  onChangeReplyDraft: (id: string, text: string) => void;
  onBanDevice: () => void;
  onLiftBan: (id: number) => void;
  onStaffReply: (id: string, preset?: string) => void;
}

export function StaffSupportPanel(p: Props) {
  const theme = useNafsiTheme();
  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="rounded-3xl border p-4 gap-4">
      <View className="flex-row items-center justify-between">
        <Text style={{ color: theme.gold }} className="text-[11px] font-bold">{p.roleLabelAr}</Text>
        <View className="flex-row items-center gap-1.5">
          <Text style={{ color: theme.textPrimary }} className="text-sm font-black">قسم المتابعة الحصري</Text>
          <ShieldCheck size={17} color={theme.gold} />
        </View>
      </View>

      <View>
        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-2">إدارة تقييد الأجهزة المخالفة</Text>
        <TextInput value={p.banDeviceInput} onChangeText={p.onChangeBanDevice} placeholder="معرّف الجهاز المراد تقييده..." placeholderTextColor={theme.textMuted}
          style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary }} className="rounded-xl border px-3 py-2 text-xs text-right mb-2" />
        <View className="flex-row items-center gap-2 mb-2">
          <Pressable onPress={p.onBanDevice} style={{ backgroundColor: theme.coral }} className="rounded-xl px-4 py-2 flex-row items-center gap-1">
            <ShieldAlert size={14} color="#FFFFFF" /><Text className="text-white text-xs font-bold">تقييد</Text>
          </Pressable>
          <TextInput value={p.banReasonInput} onChangeText={p.onChangeBanReason} placeholder="سبب التقييد..." placeholderTextColor={theme.textMuted}
            style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border, color: theme.textPrimary }} className="flex-1 rounded-xl border px-3 py-2 text-xs text-right" />
        </View>
        {p.bannedList.map((b) => (
          <View key={b.id} style={{ backgroundColor: theme.surfaceElevated }} className="flex-row items-center justify-between rounded-xl px-3 py-2 mt-1.5">
            <Pressable onPress={() => p.onLiftBan(b.id)}><Trash2 size={15} color={theme.coral} /></Pressable>
            <View className="items-end flex-1 ml-2">
              <Text style={{ color: theme.textPrimary }} className="text-[11px] font-mono">{b.device_id}</Text>
              <Text style={{ color: theme.textMuted }} className="text-[10px]">{b.reason ?? 'تقييد نشط'}</Text>
            </View>
          </View>
        ))}
      </View>

      <View>
        <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right mb-2">رسائل المستفيدين الواردة ({p.staffTickets.length})</Text>
        {p.staffTickets.map((st) => (
          <View key={st.id} style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3 mb-2">
            <View className="flex-row items-center justify-between mb-1">
              <MessageSquare size={13} color={theme.sage} />
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{st.displayName}: {st.subject}</Text>
            </View>
            <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right mb-2">{st.message}</Text>
            <View className="flex-row items-center gap-1.5">
              <Pressable onPress={() => p.onStaffReply(st.id, 'جزاك الله خيراً، تم استلام رسالتك ومتابعتها من فريق خدمة العملاء.')} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-lg px-2.5 py-1.5 flex-row items-center gap-1">
                <CheckCircle2 size={12} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-[10px] font-bold">رد سريع</Text>
              </Pressable>
              <TextInput value={p.replyDrafts[st.id] ?? ''} onChangeText={(t) => p.onChangeReplyDraft(st.id, t)} placeholder="أو اكتب رداً مخصصاً..." placeholderTextColor={theme.textMuted}
                style={{ backgroundColor: theme.surface, color: theme.textPrimary }} className="flex-1 rounded-lg px-2.5 py-1 text-[11px] text-right" />
              <Pressable onPress={() => p.onStaffReply(st.id)} style={{ backgroundColor: theme.sage }} className="rounded-lg px-2.5 py-1.5"><Text className="text-white text-[10px] font-bold">رد</Text></Pressable>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
