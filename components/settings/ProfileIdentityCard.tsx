import { ChevronDown, ChevronUp, Copy, ShieldCheck, Smartphone, User as UserIcon } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, Share, Text, View } from 'react-native';
import { LtrTechBadge } from '@/components/settings/SettingsPrimitives';
import { useNafsiTheme } from '@/constants/theme';
import { getOrCreateDeviceId } from '@/lib/device';

export function ProfileIdentityCard() {
  const theme = useNafsiTheme();
  const [deviceId, setDeviceId] = useState('');
  const [showTech, setShowTech] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  useEffect(() => { void getOrCreateDeviceId().then(setDeviceId).catch(() => {}); }, []);
  const shareDeviceId = async () => {
    if (!deviceId) return;
    try { await Share.share({ message: deviceId, title: 'معرّف جهاز أفق التزكية' }); setCopiedNotice(true); setTimeout(() => setCopiedNotice(false), 2000); } catch {}
  };
  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-4 mb-3.5">
      <View className="flex-row-reverse items-center gap-3">
        <View style={{ backgroundColor: theme.sageSoftBg }} className="w-11 h-11 rounded-2xl items-center justify-center"><UserIcon size={22} color={theme.sage} /></View>
        <View className="flex-1">
          <Text style={{ color: theme.textPrimary }} className="text-base font-black text-right">مستخدم أفق التزكية</Text>
          <Text style={{ color: theme.textSecondary }} className="text-[11px] text-right">يعمل محلياً 100% على جهازك • بدون حسابات أو تسجيل</Text>
        </View>
      </View>
      <Pressable onPress={() => setShowTech((v) => !v)} className="flex-row items-center justify-between pt-3 mt-3 border-t" style={{ borderTopColor: theme.border }}>
        <View className="flex-row items-center gap-1.5"><ShieldCheck size={14} color={theme.sage} /><Text style={{ color: theme.textMuted }} className="text-[11px] font-semibold">خصوصية كاملة • معلومات الدعم الفني</Text></View>
        {showTech ? <ChevronUp size={15} color={theme.textMuted} /> : <ChevronDown size={15} color={theme.textMuted} />}
      </Pressable>
      {showTech ? (
        <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="rounded-2xl border p-3 mt-2.5 gap-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5"><Smartphone size={13} color={theme.textMuted} /><Text style={{ color: theme.textMuted }} className="text-[11px] font-semibold">معرّف الجهاز للدعم</Text></View>
            <Pressable onPress={() => { void shareDeviceId(); }} className="flex-row items-center gap-1"><Copy size={12} color={theme.gold} /><Text style={{ color: theme.gold }} className="text-[11px] font-bold">{copiedNotice ? 'تم ✓' : 'نسخ'}</Text></Pressable>
          </View>
          <LtrTechBadge text={deviceId || 'محلي'} color={theme.textPrimary} />
        </View>
      ) : null}
    </View>
  );
}
