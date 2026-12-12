import { BookOpen, HelpCircle, Plus, Share2, ShieldCheck, Sparkles, Users } from 'lucide-react-native';
import { shareMajlisInviteAsync } from '@/lib/externalShare';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { MajalisTier } from '@/data/majalisQuestionBank';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';
import { useMajalisStatsStore } from '@/store/useMajalisStatsStore';

interface Props {
  myName: string;
  onStartMatchmaking: (tier: MajalisTier, customCode?: string) => void;
}

const TIER_CARDS: readonly {
  id: MajalisTier; title: string; subtitle: string; modeTag: string; bg: string; border: string; badgeBg: string;
}[] = [
  { id: 'beginner', title: 'مبتدئ', subtitle: 'أسئلة القرآن والعقيدة الميسّرة', modeTag: '1v1', bg: '#1B5E4A', border: '#6EE7B7', badgeBg: '#25795F' },
  { id: 'intermediate', title: 'متوسط', subtitle: 'الفقه والسيرة وألغاز الرموز', modeTag: '1v1', bg: '#2A4D7A', border: '#93C5FD', badgeBg: '#35629B' },
  { id: 'team', title: 'منافسة الفريق', subtitle: 'حلقات التدارس وميدان اسأل وتحقق', modeTag: '2v2', bg: '#5B3A7D', border: '#D8B4FE', badgeBg: '#71499C' },
];

export function MajalisLobbyView({ myName, onStartMatchmaking }: Props) {
  const reduceMotion = useAppPrefsStore((s) => s.reduceMotion);
  const totalRounds = useMajalisStatsStore((s) => s.totalRounds);
  const totalQuestions = useMajalisStatsStore((s) => s.totalQuestions);
  const totalCorrect = useMajalisStatsStore((s) => s.totalCorrect);
  const [joinOpen, setJoinOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [roomInput, setRoomInput] = useState('');

  const pct = totalQuestions > 0 ? ((totalCorrect / totalQuestions) * 100).toFixed(1) : '0.0';
  const createRoom = () => onStartMatchmaking('beginner', String(100000 + Math.floor(Math.random() * 899999)));

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }} showsVerticalScrollIndicator={false}>
      <View className="flex-row items-center justify-between">
        <Pressable onPress={() => setHelpOpen(true)} className="w-9 h-9 rounded-full items-center justify-center bg-white/15">
          <HelpCircle size={18} color="#FDE68A" />
        </Pressable>
        <View className="items-end">
          <Text className="text-lg font-black text-white">تحدي المعلومات والمجالس</Text>
          <Text className="text-[11px] font-bold text-amber-200">أهلاً {myName} • نصي بلا ميكروفون</Text>
        </View>
      </View>

      <Animated.View entering={!reduceMotion ? FadeInDown.duration(350) : undefined} className="rounded-3xl bg-white/95 p-4 border border-amber-300/60 gap-3">
        <View className="flex-row-reverse items-center justify-between gap-3">
          <View className="w-14 h-14 rounded-2xl bg-emerald-900/10 border border-amber-400/60 items-center justify-center">
            <BookOpen size={26} color="#0F5132" />
          </View>
          <View className="flex-1 flex-row-reverse justify-around">
            <View className="items-center">
              <Text className="text-[11px] font-bold text-slate-500">إجمالي الجولات</Text>
              <Text className="text-xl font-black text-slate-900">{totalRounds}</Text>
            </View>
            <View className="w-px bg-slate-200" />
            <View className="items-center">
              <Text className="text-[11px] font-bold text-slate-500">نسبة الإتقان</Text>
              <Text className="text-xl font-black text-emerald-700">%{pct}</Text>
            </View>
          </View>
        </View>
        <Pressable onPress={() => { void shareMajlisInviteAsync('NAFSI', 'مجلس التدارس والمسابقات'); }} className="rounded-2xl bg-emerald-50 border border-emerald-200 py-2 px-3 flex-row-reverse items-center justify-center gap-1.5">
          <Share2 size={13} color="#0F5132" />
          <Text className="text-xs font-black text-emerald-900">دعوة صديق لمجالس التدارس والمسابقات</Text>
        </Pressable>
      </Animated.View>

      <View className="gap-3">
        {TIER_CARDS.map((card, i) => (
          <Animated.View key={card.id} entering={!reduceMotion ? FadeInDown.delay(i * 70).duration(340) : undefined}>
            <Pressable
              onPress={() => onStartMatchmaking(card.id)}
              style={{ backgroundColor: card.bg, borderColor: card.border }}
              className="rounded-3xl border-2 p-4 flex-row-reverse items-center justify-between active:opacity-90"
            >
              <View className="flex-1 items-end gap-1 pl-3">
                <Text className="text-2xl font-black text-amber-200">{card.title}</Text>
                <Text className="text-[11px] font-semibold text-white/85 text-right">{card.subtitle}</Text>
                <View style={{ backgroundColor: card.badgeBg }} className="rounded-xl px-3 py-0.5 mt-1">
                  <Text className="text-xs font-black text-white">{card.modeTag} • ابدأ المطابقة</Text>
                </View>
              </View>
              <View style={{ backgroundColor: card.badgeBg }} className="w-16 h-16 rounded-2xl border border-amber-300/60 items-center justify-center">
                <Sparkles size={28} color="#FDE68A" />
              </View>
            </Pressable>
          </Animated.View>
        ))}
      </View>

      <View className="flex-row-reverse gap-2.5 pt-1">
        <Pressable onPress={createRoom} className="flex-1 rounded-2xl bg-indigo-600 border border-indigo-300 py-3.5 flex-row-reverse items-center justify-center gap-1.5">
          <Plus size={16} color="#FFFFFF" />
          <Text className="text-white text-xs font-black">إنشاء غرفة برمز</Text>
        </Pressable>
        <Pressable onPress={() => setJoinOpen(true)} className="flex-1 rounded-2xl bg-amber-500 border border-amber-200 py-3.5 flex-row-reverse items-center justify-center gap-1.5">
          <Users size={16} color="#FFFFFF" />
          <Text className="text-white text-xs font-black">انضمام برمز غرفة</Text>
        </Pressable>
      </View>

      <Modal visible={joinOpen} transparent animationType="fade" onRequestClose={() => setJoinOpen(false)}>
        <View className="flex-1 bg-black/65 justify-center px-6">
          <View className="rounded-3xl bg-slate-900 border border-amber-300 p-5 gap-3">
            <Text className="text-sm font-black text-white text-right">أدخل رمز الغرفة للانضمام</Text>
            <TextInput value={roomInput} onChangeText={setRoomInput} placeholder="مثال: 374581" placeholderTextColor="#94A3B8" keyboardType="number-pad" className="rounded-2xl bg-slate-800 border border-slate-600 px-4 py-3 text-white text-center font-black tracking-widest" />
            <View className="flex-row gap-2">
              <Pressable onPress={() => setJoinOpen(false)} className="flex-1 rounded-xl bg-slate-700 py-2.5 items-center"><Text className="text-white text-xs font-bold">إلغاء</Text></Pressable>
              <Pressable onPress={() => { if (roomInput.trim()) { setJoinOpen(false); onStartMatchmaking('beginner', roomInput.trim()); } }} className="flex-1 rounded-xl bg-emerald-600 py-2.5 items-center"><Text className="text-white text-xs font-black">دخول</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={helpOpen} transparent animationType="fade" onRequestClose={() => setHelpOpen(false)}>
        <View className="flex-1 bg-black/65 justify-center px-6">
          <View className="rounded-3xl bg-slate-900 border border-emerald-400 p-5 gap-2.5">
            <View className="flex-row-reverse items-center gap-2"><ShieldCheck size={18} color="#34D399" /><Text className="text-sm font-black text-white">ضوابط المجالس الشرعية</Text></View>
            <Text className="text-xs text-slate-300 text-right leading-5">• تحديات نصية للتدارس والتثبيت بدون ميكروفون ولا عملات وهمية ولا صور ذوات أرواح.{"\n"}• يمكنك إنشاء غرفة ومشاركة رمزها أو البدء فوراً.</Text>
            <Pressable onPress={() => setHelpOpen(false)} className="rounded-xl bg-emerald-600 py-2.5 items-center mt-1"><Text className="text-white text-xs font-black">حسناً</Text></Pressable>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
