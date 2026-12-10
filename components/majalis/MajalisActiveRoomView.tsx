import { Lock, ShieldCheck, Sparkles } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { FacelessSeatAvatar } from '@/components/majalis/MajalisParts';
import { VisualRiddleCard } from '@/components/majalis/VisualRiddleCard';
import type { NafsiThemePalette } from '@/constants/theme';
import { SAFE_MAJLIS_PINGS, type MajlisRoomItem, type MajlisSafePing, type VisualRiddleItem } from '@/data/majalisCompetitionsData';
import type { RoomParticipantPresence } from '@/types/nafsi';

interface Props {
  activeRoom: MajlisRoomItem;
  activeSeatIndex: number | null;
  roomParticipants: RoomParticipantPresence[];
  lockedSeats: number[];
  lockNotice: string | null;
  canLockSeats: boolean;
  lastHeartbeatAt: number | null;
  lastPingBanner: MajlisSafePing | null;
  currentRiddle: VisualRiddleItem;
  totalRiddles: number;
  masteredCount: number;
  selectedRiddleOpt: number | null;
  theme: NafsiThemePalette;
  onLeave: () => void;
  onSeatPress: (seatIdx: number, occupied: boolean) => void;
  onToggleLockNextEmpty: () => void;
  onSendSafePing: (phrase: string) => void;
  onSyncNextQuestion: () => void;
  onSelectRiddleOpt: (idx: number) => void;
  onOpenInMushaf: (surah: number, ayah: number) => void;
}

export function MajalisActiveRoomView(p: Props) {
  const { theme } = p;
  const modOccupant = p.roomParticipants.find((u) => u.seatIndex === 0);

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.sage }} className="rounded-3xl border p-4 mb-5">
      <View className="flex-row items-center justify-between gap-2 mb-2">
        <View className="flex-1">
          <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right">{p.activeRoom.titleAr}</Text>
          <Text style={{ color: theme.textMuted }} className="text-[11px] text-right">{p.activeRoom.topicAr}</Text>
        </View>
        <View className="flex-row items-center gap-1.5 shrink-0">
          {p.canLockSeats ? (
            <Pressable onPress={p.onToggleLockNextEmpty} style={{ backgroundColor: theme.surfaceElevated, minHeight: 34 }} className="rounded-xl px-2.5 py-1.5 flex-row items-center gap-1">
              <Lock size={12} color={theme.gold} />
              <Text style={{ color: theme.gold }} className="text-[10px] font-bold">قفل/فتح مقعد</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={p.onLeave} style={{ backgroundColor: theme.coralSoftBg, minHeight: 34 }} className="rounded-xl px-3 py-1.5 justify-center">
            <Text style={{ color: theme.coral }} className="text-xs font-bold">مغادرة</Text>
          </Pressable>
        </View>
      </View>

      <View style={{ backgroundColor: theme.sageSoftBg }} className="rounded-xl px-3 py-2 mb-2 flex-row items-center justify-end gap-1.5">
        <Text style={{ color: theme.sage }} className="text-[10px] font-bold text-right">
          مجلس صحبة صالحة منضبط (بدون مايكروفونات وبدون محادثات نصية)
        </Text>
        <ShieldCheck size={14} color={theme.sage} />
      </View>

      <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-2xl p-3 items-center my-1.5">
        <Pressable onPress={() => p.onSeatPress(0, Boolean(modOccupant))} className="items-center gap-1">
          <FacelessSeatAvatar occupied={Boolean(modOccupant)} isModerator isLocked={false} accentColor={theme.gold} bgColor={theme.goldSoftBg} />
          <Text style={{ color: theme.textPrimary }} className="text-xs font-bold">{modOccupant?.displayName ?? 'مقعد المشرف (متاح)'}</Text>
        </Pressable>
      </View>

      <View className="flex-row flex-wrap justify-between gap-y-2.5 my-2">
        {[1, 2, 3, 4, 5, 6].map((seatIdx) => {
          const occupant = p.roomParticipants.find((u) => u.seatIndex === seatIdx);
          const isMine = p.activeSeatIndex === seatIdx;
          const isLocked = p.lockedSeats.includes(seatIdx);
          return (
            <Pressable key={seatIdx} onPress={() => p.onSeatPress(seatIdx, Boolean(occupant))} className="w-[31%] items-center gap-1">
              <FacelessSeatAvatar occupied={Boolean(occupant)} isModerator={false} isLocked={isLocked} accentColor={isMine ? theme.sage : theme.sky} bgColor={theme.sageSoftBg} />
              <Text numberOfLines={1} style={{ color: isLocked ? theme.coral : occupant ? theme.textPrimary : theme.textMuted }} className="text-[11px] font-bold text-center">
                {isLocked ? 'مقفل' : occupant ? occupant.displayName : `مقعد ${seatIdx}`}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {p.lockNotice ? <Text style={{ color: theme.gold }} className="text-[11px] font-bold text-center mb-2">{p.lockNotice}</Text> : null}

      <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 mt-1 gap-2">
        <View className="flex-row items-center justify-between">
          <Pressable onPress={p.onSyncNextQuestion} style={{ backgroundColor: theme.goldSoftBg }} className="rounded-xl px-2.5 py-1">
            <Text style={{ color: theme.gold }} className="text-[10px] font-bold">تحديث سؤال الجماعة</Text>
          </Pressable>
          <View className="flex-row items-center gap-1.5">
            <Text style={{ color: theme.textPrimary }} className="text-xs font-black">تحيات الذكر والتشجيع المغلقة</Text>
            <Sparkles size={13} color={theme.sage} />
          </View>
        </View>
        {p.lastPingBanner ? (
          <View style={{ backgroundColor: theme.surface }} className="rounded-xl px-3 py-2">
            <Text style={{ color: theme.sage }} className="text-[10px] font-bold text-right">{p.lastPingBanner.senderName} • {p.lastPingBanner.sentAt}</Text>
            <Text style={{ color: theme.textPrimary }} className="text-xs font-bold text-right">{p.lastPingBanner.phrase}</Text>
          </View>
        ) : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, flexDirection: 'row-reverse' }}>
          {SAFE_MAJLIS_PINGS.map((phrase) => (
            <Pressable key={phrase} onPress={() => p.onSendSafePing(phrase)} style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-full border px-3 py-1.5">
              <Text style={{ color: theme.textSecondary }} className="text-[10px] font-bold">{phrase}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <VisualRiddleCard riddle={p.currentRiddle} totalCount={p.totalRiddles} masteredCount={p.masteredCount} selectedOption={p.selectedRiddleOpt}
        onSelectOption={p.onSelectRiddleOpt} onNextRiddle={p.onSyncNextQuestion} onOpenInMushaf={p.onOpenInMushaf} theme={theme} />

      <Text style={{ color: theme.textMuted }} className="text-[10px] text-center mt-3">
        مزامنة الحضور النشط ({p.lastHeartbeatAt ? new Date(p.lastHeartbeatAt).toLocaleTimeString('ar-SA') : 'مستقرة'})
      </Text>
    </View>
  );
}
