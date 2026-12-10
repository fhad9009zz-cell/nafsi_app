import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { completeOAuthCallbackUrl } from '@/lib/auth';
import { useAuthStore } from '@/store/useAuthStore';

export default function AuthCallbackScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const incomingUrl = Linking.useURL();
  const refreshSecurityStatus = useAuthStore((s) => s.refreshSecurityStatus);
  const isPasswordRecovery = useAuthStore((s) => s.isPasswordRecovery);
  const updateRecoveredPassword = useAuthStore((s) => s.updateRecoveredPassword);
  const isAuthenticating = useAuthStore((s) => s.isAuthenticating);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [localMsg, setLocalMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const processCallback = async () => {
      let targetUrl = incomingUrl;
      if (!targetUrl && Platform.OS === 'web' && typeof window !== 'undefined') targetUrl = window.location.href;
      if (!targetUrl) targetUrl = await Linking.getInitialURL();
      if (!targetUrl) {
        if (!active) return;
        if (useAuthStore.getState().isPasswordRecovery) setRecoveryMode(true);
        else router.replace('/(tabs)');
        return;
      }
      const result = await completeOAuthCallbackUrl(targetUrl);
      if (!active) return;
      if (result.error) { setErrorMessage(result.error); return; }
      await refreshSecurityStatus();
      if (!active) return;
      if (result.isRecovery || useAuthStore.getState().isPasswordRecovery) setRecoveryMode(true);
      else router.replace('/(tabs)');
    };
    void processCallback();
    return () => { active = false; };
  }, [incomingUrl, refreshSecurityStatus, router]);

  const handleSaveNewPassword = async () => {
    if (newPassword.length < 6) { setLocalMsg('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.'); return; }
    if (newPassword !== confirmPassword) { setLocalMsg('كلمتا المرور غير متطابقتين.'); return; }
    setLocalMsg(null);
    const res = await updateRecoveredPassword(newPassword);
    if (!res.success) { setLocalMsg(res.error ?? 'تعذر تحديث كلمة المرور.'); return; }
    router.replace('/(tabs)');
  };

  if (recoveryMode || isPasswordRecovery) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
            <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="w-full max-w-sm self-center rounded-3xl border p-6">
              <Text style={{ color: theme.textPrimary }} className="text-lg font-bold text-center mb-2">تعيين كلمة مرور جديدة</Text>
              <Text style={{ color: theme.textSecondary }} className="text-xs text-center mb-4">أدخل كلمة المرور الجديدة لحفظ حسابك والعودة للتطبيق.</Text>
              {localMsg ? <Text style={{ color: theme.coral }} className="text-xs font-semibold text-right mb-3">{localMsg}</Text> : null}
              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2.5 mb-3">
                <Lock size={17} color={theme.textMuted} />
                <TextInput value={newPassword} onChangeText={setNewPassword} placeholder="كلمة المرور الجديدة (6+ أحرف)" placeholderTextColor={theme.textMuted} secureTextEntry={!showPass} style={{ color: theme.textPrimary }} className="flex-1 text-sm text-right" />
                <Pressable onPress={() => setShowPass((p) => !p)}>{showPass ? <EyeOff size={17} color={theme.textMuted} /> : <Eye size={17} color={theme.textMuted} />}</Pressable>
              </View>
              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2.5 mb-4">
                <Lock size={17} color={theme.textMuted} />
                <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="تأكيد كلمة المرور الجديدة" placeholderTextColor={theme.textMuted} secureTextEntry={!showPass} style={{ color: theme.textPrimary }} className="flex-1 text-sm text-right" />
              </View>
              <Pressable onPress={() => { void handleSaveNewPassword(); }} disabled={isAuthenticating} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3.5 items-center">
                {isAuthenticating ? <ActivityIndicator size="small" color="#FFF" /> : <Text className="text-white text-sm font-bold">حفظ والدخول للتطبيق</Text>}
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }}>
      <View className="flex-1 items-center justify-center px-6">
        {errorMessage ? (
          <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="w-full max-w-sm rounded-3xl border p-6 items-center">
            <Text style={{ color: theme.coral }} className="text-base font-bold mb-2 text-center">تعذر إكمال تسجيل الدخول</Text>
            <Text style={{ color: theme.textSecondary }} className="text-sm text-center mb-5">{errorMessage}</Text>
            <Pressable onPress={() => router.replace('/auth')} style={{ backgroundColor: theme.sage }} className="w-full rounded-2xl py-3 items-center"><Text className="text-white font-bold text-sm">العودة لصفحة الدخول</Text></Pressable>
          </View>
        ) : (
          <View className="items-center"><ActivityIndicator size="large" color={theme.sage} /><Text style={{ color: theme.textSecondary }} className="mt-4 text-sm font-semibold">جارٍ توثيق حسابك والعودة إلى «أفق التزكية»...</Text></View>
        )}
      </View>
    </SafeAreaView>
  );
}
