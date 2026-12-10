import * as LocalAuthentication from 'expo-local-authentication';
import { Lock, ShieldCheck } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { useAppPrefsStore } from '@/store/useAppPrefsStore';

export function BiometricLockGate({ children }: { children: React.ReactNode }) {
  const theme = useNafsiTheme();
  const biometricLockEnabled = useAppPrefsStore((s) => s.biometricLockEnabled);
  const [unlocked, setUnlocked] = useState(!biometricLockEnabled || Platform.OS === 'web');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const tryAuth = useCallback(async () => {
    if (!biometricLockEnabled || Platform.OS === 'web') { setUnlocked(true); return; }
    try {
      const okHw = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!okHw || !enrolled) { setUnlocked(true); return; }
      const res = await LocalAuthentication.authenticateAsync({ promptMessage: 'التحقق لحماية خصوصيتك في «أفق التزكية»', fallbackLabel: 'استخدام رمز الجهاز', cancelLabel: 'إلغاء' });
      if (res.success) { setUnlocked(true); setStatusMsg(null); } else setStatusMsg('تعذر التحقق؛ أعد المحاولة لفتح التطبيق.');
    } catch { setUnlocked(true); }
  }, [biometricLockEnabled]);

  useEffect(() => {
    if (biometricLockEnabled && Platform.OS !== 'web') { setUnlocked(false); void tryAuth(); } else setUnlocked(true);
  }, [biometricLockEnabled, tryAuth]);

  if (unlocked) return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }} className="items-center justify-center px-6">
      <View style={{ backgroundColor: theme.surface, borderColor: theme.gold }} className="w-full max-w-sm rounded-3xl border p-6 items-center gap-4">
        <View style={{ backgroundColor: theme.goldSoftBg }} className="w-16 h-16 rounded-3xl items-center justify-center"><Lock size={28} color={theme.gold} /></View>
        <Text style={{ color: theme.textPrimary }} className="text-lg font-black text-center">قفل الخصوصية مفعّل</Text>
        <Text style={{ color: theme.textSecondary }} className="text-xs text-center leading-5">لحماية سجل المحاسبة السري وأقسام العفة وغض البصر، افتح التطبيق بالبصمة أو رمز الجهاز.</Text>
        {statusMsg ? <Text style={{ color: theme.coral }} className="text-xs text-center">{statusMsg}</Text> : null}
        <Pressable onPress={() => { void tryAuth(); }} style={{ backgroundColor: theme.sage }} className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3.5">
          <ShieldCheck size={16} color={theme.onSage} />
          <Text style={{ color: theme.onSage }} className="text-sm font-bold">فتح بالبصمة / رمز الجهاز</Text>
        </Pressable>
      </View>
    </View>
  );
}
