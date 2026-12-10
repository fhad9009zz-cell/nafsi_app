import { BookOpen, Crown, Home, Lock, Radio, Sparkles, Users } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { NafsiThemePalette } from '@/constants/theme';
import type { MajlisRoomItem } from '@/data/majalisCompetitionsData';

export * from '@/data/majalisCompetitionsData';

export function FacelessSeatAvatar({
  occupied,
  isModerator,
  isLocked,
  accentColor,
  bgColor,
}: {
  occupied: boolean;
  isModerator: boolean;
  isLocked: boolean;
  accentColor: string;
  bgColor: string;
}) {
  return (
    <View
      style={{
        backgroundColor: occupied ? bgColor : 'transparent',
        borderColor: isLocked ? '#C26D5B' : occupied ? accentColor : 'rgba(148,163,184,0.35)',
        borderWidth: occupied ? 2 : 1.5,
      }}
      className="w-12 h-12 rounded-full items-center justify-center overflow-hidden"
    >
      {isLocked ? (
        <Lock size={16} color="#C26D5B" />
      ) : occupied ? (
        <View className="items-center justify-end w-full h-full pt-1.5">
          <View style={{ backgroundColor: accentColor }} className="w-3.5 h-3.5 rounded-full mb-0.5" />
          <View style={{ backgroundColor: accentColor }} className="w-7 h-5 rounded-t-full opacity-90" />
        </View>
      ) : (
        <Users size={16} color="rgba(148,163,184,0.65)" />
      )}
      {isModerator && occupied ? (
        <View style={{ backgroundColor: '#B8924A' }} className="absolute -top-0.5 right-0 w-4 h-4 rounded-full items-center justify-center">
          <Crown size={9} color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
}

export function MajlisRoomCard({
  room,
  isJoined,
  onJoin,
  theme,
}: {
  room: MajlisRoomItem;
  isJoined: boolean;
  onJoin: (room: MajlisRoomItem) => void;
  theme: NafsiThemePalette;
}) {
  return (
    <View style={{ backgroundColor: theme.surface, borderColor: isJoined ? theme.sage : theme.border }} className="rounded-3xl border p-4">
      <View className="flex-row items-center justify-between gap-2 mb-1.5">
        <Text style={{ color: theme.textPrimary }} className="text-sm font-black text-right flex-1">{room.titleAr}</Text>
        <View style={{ backgroundColor: theme.surfaceElevated }} className="rounded-full px-2.5 py-1 flex-row items-center gap-1 shrink-0">
          {room.category === 'quran' ? <BookOpen size={12} color={theme.sage} /> : room.category === 'quiz' ? <Sparkles size={12} color={theme.gold} /> : <Home size={12} color={theme.sky} />}
          <Text style={{ color: theme.textSecondary }} className="text-[10px] font-bold">
            {room.category === 'quran' ? 'قرآن وتلاوة' : room.category === 'quiz' ? 'مسابقات وعلم' : 'مجلس العائلة'}
          </Text>
        </View>
      </View>
      <Text style={{ color: theme.textSecondary }} className="text-xs text-right leading-5 mb-3">{room.topicAr}</Text>
      <View className="flex-row items-center justify-between gap-2">
        <Text style={{ color: theme.textMuted }} className="text-[11px] text-right flex-1">
          المشرف: {room.ownerName} • {room.maxSeats} مقاعد صحبة
        </Text>
        <Pressable onPress={() => onJoin(room)} style={{ backgroundColor: isJoined ? theme.gold : theme.sage, minHeight: 38 }} className="flex-row items-center justify-center gap-1.5 rounded-2xl px-4 py-2 shrink-0">
          <Radio size={14} color="#FFFFFF" />
          <Text className="text-white text-xs font-bold">{isJoined ? 'أنت داخل المجلس' : 'دخول المجلس'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
