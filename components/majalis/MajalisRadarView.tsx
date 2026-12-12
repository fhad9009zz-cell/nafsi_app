import { ArrowRight, BookOpen, Share2, Users } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { MajalisTier } from '@/data/majalisQuestionBank';
import { shareMajlisInviteAsync } from '@/lib/externalShare';
import type { MajalisMemberState } from '@/lib/majalisEngine';

interface Props {
  tier: MajalisTier;
  roomCode: string;
  myName: string;
  members: MajalisMemberState[];
  isConnected: boolean;
  onStartNow: () => void;
  onCancel: () => void;
}

const TIER_NAMES: Record<MajalisTier, string> = {
  beginner: 'مبتدئ | 1v1',
  intermediate: 'متوسط | 1v1',
  team: 'منافسة الفريق | 2v2',
};

export function MajalisRadarView({ tier, roomCode, myName, members, isConnected, onStartNow, onCancel }: Props) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const pulseScale = useSharedValue(0.8);
  const pulseOpacity = useSharedValue(0.8);

  useEffect(() => {
    const t = setInterval(() => setElapsedSec((v) => v + 1), 1000);
    pulseScale.value = withRepeat(withTiming(1.55, { duration: 1500, easing: Easing.out(Easing.ease) }), -1, false);
    pulseOpacity.value = withRepeat(withTiming(0.05, { duration: 1500, easing: Easing.out(Easing.ease) }), -1, false);
    return () => clearInterval(t);
  }, [pulseOpacity, pulseScale]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');
  const partnerCount = Math.max(0, members.length - 1);

  const shareRoom = async (preferWhatsApp = false) => {
    await shareMajlisInviteAsync(roomCode, TIER_NAMES[tier], preferWhatsApp);
  };

  return (
    <View className="flex-1 px-5 py-4 justify-between">
      <View className="flex-row items-center justify-between">
        <Pressable onPress={onCancel} className="rounded-xl bg-white/15 px-3 py-2 flex-row items-center gap-1">
          <ArrowRight size={15} color="#FFFFFF" />
          <Text className="text-white text-xs font-bold">رجوع</Text>
        </Pressable>
        <Text className="text-sm font-black text-amber-200">{TIER_NAMES[tier]}</Text>
        <Pressable onPress={() => { void shareRoom(); }} className="rounded-xl bg-amber-500/25 border border-amber-300/60 px-2.5 py-1.5 flex-row items-center gap-1">
          <Share2 size={13} color="#FDE68A" />
          <Text className="text-amber-100 text-[11px] font-bold">#{roomCode}</Text>
        </Pressable>
      </View>

      <View className="items-center gap-3">
        <Text className="text-lg font-black text-white">جاري المطابقة...</Text>
        <Text className="text-3xl font-black text-amber-400 tracking-widest">{mm}:{ss}</Text>
        <Text className="text-xs text-white/75">
          {isConnected ? (partnerCount > 0 ? `انضم ${partnerCount} مشارك معك!` : 'متصل بالرادار • شارك الرمز أو ابدأ فوراً') : 'جاهز لبدء جولة التحدي المباشر'}
        </Text>
      </View>

      <View className="items-center justify-center my-4" style={{ height: 220 }}>
        <Animated.View style={ringStyle} className="absolute w-44 h-44 rounded-full border-2 border-amber-300/60" />
        <View className="w-56 h-56 rounded-full border border-white/20 items-center justify-center bg-white/5">
          <View className="flex-row items-center justify-between w-full px-3">
            <View className="items-center gap-1.5">
              <View className="w-14 h-14 rounded-full bg-slate-700/80 border border-white/30 items-center justify-center">
                <Users size={22} color="#CBD5E1" />
              </View>
              <Text className="text-[11px] font-bold text-slate-300">{partnerCount > 0 ? members.find((m) => m.displayName !== myName)?.displayName ?? 'منافس' : 'بانتظار مشارك'}</Text>
            </View>
            <Text className="text-3xl font-black text-amber-300">VS</Text>
            <View className="items-center gap-1.5">
              <View className="w-14 h-14 rounded-full bg-emerald-700 border-2 border-amber-300 items-center justify-center">
                <BookOpen size={22} color="#FDE68A" />
              </View>
              <Text className="text-[11px] font-black text-white" numberOfLines={1}>{myName}</Text>
            </View>
          </View>
        </View>
      </View>

      <View className="gap-2.5">
        <Pressable onPress={() => { void shareRoom(true); }} className="rounded-2xl bg-amber-500/20 border border-amber-300/60 py-3 items-center flex-row justify-center gap-2">
          <Share2 size={15} color="#FDE68A" />
          <Text className="text-amber-100 text-xs font-black">دعوة صديق عبر واتساب (#{roomCode})</Text>
        </Pressable>
        <Pressable onPress={onStartNow} className="rounded-2xl bg-emerald-600 border border-emerald-300 py-4 items-center">
          <Text className="text-white text-sm font-black">ابدأ الجولة الآن (مباشر 5 أسئلة)</Text>
        </Pressable>
        <Pressable onPress={onCancel} className="py-2 items-center"><Text className="text-xs font-bold text-white/65">إلغاء المطابقة</Text></Pressable>
      </View>
    </View>
  );
}
