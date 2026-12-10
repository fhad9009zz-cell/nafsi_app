import { Bell, BookOpen, CheckCircle2, Lock, Share2, Users } from 'lucide-react-native';
import React from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { WIRD_NUDGE_PHRASES } from '@/data/majalisQuestionBank';
import type { MajalisMemberState } from '@/lib/majalisEngine';

interface Props {
  roomCode: string;
  isConnected: boolean;
  members: MajalisMemberState[];
  myName: string;
  myLastPage: number;
  myDoneToday: boolean;
  latestNudge: string | null;
  onSendNudge: (msg: string) => void;
  onRefreshMyWird: () => void;
}

export function SilentWirdRoomCard({
  roomCode, isConnected, members, myName, myLastPage, myDoneToday, latestNudge, onSendNudge, onRefreshMyWird,
}: Props) {
  const theme = useNafsiTheme();

  const shareInvite = async () => {
    try {
      await Share.share({
        message: `انضم إلى مجلس الصحبة الصامتة للورد والختمة في تطبيق «أفق التزكية» عبر الرمز المغلق: ${roomCode}`,
      });
    } catch {}
  };

  return (
    <View className="gap-3">
      <View style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="rounded-3xl border p-4 gap-2.5">
        <View className="flex-row-reverse items-center justify-between gap-2">
          <View className="flex-row-reverse items-center gap-2 flex-1">
            <Lock size={15} color={theme.sage} />
            <Text style={{ color: theme.textPrimary }} className="text-sm font-black">غرفة الصحبة الصامتة (بدون تفاخر)</Text>
          </View>
          <Pressable onPress={() => { void shareInvite(); }} style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-2.5 py-1 flex-row items-center gap-1">
            <Share2 size={12} color={theme.sage} />
            <Text style={{ color: theme.sage }} className="text-[11px] font-bold">دعوة: {roomCode}</Text>
          </Pressable>
        </View>
        <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right leading-5">
          تُظهر هذه الغرفة المغلقة للعائلة أو الصحبة إنجاز الورد اليومي فقط لإعانة بعضكم دون نقاط أو لوحات صدارة أو اختلاط.
        </Text>
        <Pressable onPress={onRefreshMyWird} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-xl border py-2 flex-row-reverse items-center justify-center gap-1.5">
          <BookOpen size={14} color={theme.gold} />
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">
            موقعي الحالي: صفحة {myLastPage} • {myDoneToday ? 'أتممتُ ورد اليوم ✓' : 'في انتظار إتمام الورد'}
          </Text>
        </Pressable>
      </View>

      {latestNudge ? (
        <View style={{ backgroundColor: theme.goldSoftBg, borderColor: theme.gold }} className="rounded-2xl border p-3">
          <Text style={{ color: theme.gold }} className="text-xs font-bold text-right">{latestNudge}</Text>
        </View>
      ) : null}

      <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
        <View className="flex-row-reverse items-center gap-1.5 mb-1">
          <Users size={15} color={theme.gold} />
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black">
            أفراد الصحبة المتصلون ({isConnected ? members.length : 1})
          </Text>
        </View>
        {(isConnected && members.length > 0 ? members : [{ userId: 'local', displayName: myName, lastPage: myLastPage, doneToday: myDoneToday }]).map((m) => (
          <View key={m.userId} style={{ backgroundColor: theme.surfaceElevated, borderColor: m.doneToday ? theme.sage : theme.border }} className="rounded-2xl border px-3.5 py-2.5 flex-row-reverse items-center justify-between">
            <View className="items-end">
              <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{m.displayName}</Text>
              <Text style={{ color: theme.textMuted }} className="text-[10px]">وصل إلى صفحة {m.lastPage}</Text>
            </View>
            <View className="flex-row items-center gap-1">
              {m.doneToday ? <CheckCircle2 size={15} color={theme.sage} /> : null}
              <Text style={{ color: m.doneToday ? theme.sage : theme.gold }} className="text-[11px] font-bold">
                {m.doneToday ? 'أتم الورد' : 'مستمر'}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 gap-2">
        <View className="flex-row-reverse items-center gap-1.5">
          <Bell size={14} color={theme.sage} />
          <Text style={{ color: theme.textPrimary }} className="text-xs font-black">أرسل تذكيراً أخوياً لطيفاً</Text>
        </View>
        {WIRD_NUDGE_PHRASES.map((phrase) => (
          <Pressable key={phrase} onPress={() => onSendNudge(phrase)} style={{ backgroundColor: theme.sageSoftBg, borderColor: theme.sage }} className="rounded-xl border py-2 px-3">
            <Text style={{ color: theme.sage }} className="text-[11px] font-bold text-right">{phrase}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
