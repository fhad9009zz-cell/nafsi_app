import { KeyRound, Lock, Mail, RefreshCw } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { useNafsiTheme } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';

interface Props {
  mode: 'forgot' | 'verify';
  email: string;
  onChangeEmail: (val: string) => void;
  onBackToLogin: () => void;
  onAuthenticated: () => void;
  onNotice: (msg: string | null) => void;
}

export function AuthRecoveryOtpPanel({ mode, email, onChangeEmail, onBackToLogin, onAuthenticated, onNotice }: Props) {
  const theme = useNafsiTheme();
  const isAuthenticating = useAuthStore((s) => s.isAuthenticating);
  const requestPasswordReset = useAuthStore((s) => s.requestPasswordReset);
  const updateRecoveredPassword = useAuthStore((s) => s.updateRecoveredPassword);
  const resendSignupConfirmation = useAuthStore((s) => s.resendSignupConfirmation);
  const verifyEmailOtp = useAuthStore((s) => s.verifyEmailOtp);
  const clearAuthError = useAuthStore((s) => s.clearAuthError);

  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleSendReset = async () => {
    clearAuthError();
    const res = await requestPasswordReset(email);
    if (res.success) {
      setResetSent(true);
      onNotice('تم إرسال رابط/رمز الاستعادة لبريدك. افتح الرابط أو أدخل الرمز أدناه.');
    }
  };

  const handleVerifyRecovery = async () => {
    clearAuthError();
    const v = await verifyEmailOtp(email, otpCode, 'recovery');
    if (!v.success) return;
    if (newPassword.length >= 6) {
      const u = await updateRecoveredPassword(newPassword);
      if (u.success) { onNotice(null); onAuthenticated(); }
    } else {
      onNotice('أدخل كلمة مرور جديدة من 6 أحرف على الأقل لحفظ التغيير.');
    }
  };

  const handleVerifySignupOtp = async () => {
    clearAuthError();
    const v = await verifyEmailOtp(email, otpCode, 'signup');
    if (v.success) { onNotice(null); onAuthenticated(); }
  };

  const handleResendSignup = async () => {
    clearAuthError();
    const r = await resendSignupConfirmation(email);
    if (r.success) onNotice('أُعيد إرسال رسالة التأكيد إلى بريدك الإلكتروني.');
  };

  return (
    <View style={{ backgroundColor: theme.surface, borderColor: theme.border }} className="rounded-3xl border p-5 mb-5 gap-3.5">
      <Text style={{ color: theme.textPrimary }} className="text-base font-bold text-right">
        {mode === 'forgot' ? 'استعادة كلمة المرور' : 'تأكيد البريد الإلكتروني'}
      </Text>
      <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2.5">
        <Mail size={18} color={theme.textMuted} />
        <TextInput value={email} onChangeText={onChangeEmail} placeholder="name@example.com" placeholderTextColor={theme.textMuted} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" style={{ color: theme.textPrimary }} className="flex-1 text-sm text-right" />
      </View>

      {mode === 'forgot' ? (
        <>
          <Pressable onPress={() => { void handleSendReset(); }} disabled={isAuthenticating} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3.5 items-center">
            {isAuthenticating ? <ActivityIndicator size="small" color="#FFF" /> : <Text className="text-white text-sm font-bold">{resetSent ? 'إعادة إرسال رابط الاستعادة' : 'إرسال رابط استعادة كلمة المرور'}</Text>}
          </Pressable>
          {resetSent ? (
            <View className="gap-2.5 pt-2 border-t" style={{ borderColor: theme.border }}>
              <Text style={{ color: theme.textSecondary }} className="text-xs text-right">أو أدخل رمز التحقق وكلمة المرور الجديدة مباشرة:</Text>
              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2.5">
                <KeyRound size={17} color={theme.textMuted} />
                <TextInput value={otpCode} onChangeText={setOtpCode} placeholder="الرمز المكون من 6 أرقام" placeholderTextColor={theme.textMuted} keyboardType="number-pad" style={{ color: theme.textPrimary }} className="flex-1 text-sm text-right" />
              </View>
              <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2.5">
                <Lock size={17} color={theme.textMuted} />
                <TextInput value={newPassword} onChangeText={setNewPassword} placeholder="كلمة المرور الجديدة (6+ أحرف)" placeholderTextColor={theme.textMuted} secureTextEntry style={{ color: theme.textPrimary }} className="flex-1 text-sm text-right" />
              </View>
              <Pressable onPress={() => { void handleVerifyRecovery(); }} disabled={isAuthenticating} style={{ backgroundColor: theme.gold }} className="rounded-2xl py-3 items-center"><Text style={{ color: '#101413' }} className="text-xs font-black">تأكيد الرمز وتغيير كلمة المرور</Text></Pressable>
            </View>
          ) : null}
        </>
      ) : (
        <>
          <View style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2.5">
            <KeyRound size={17} color={theme.textMuted} />
            <TextInput value={otpCode} onChangeText={setOtpCode} placeholder="أدخل رمز التأكيد (6 أرقام)" placeholderTextColor={theme.textMuted} keyboardType="number-pad" style={{ color: theme.textPrimary }} className="flex-1 text-sm text-right" />
          </View>
          <Pressable onPress={() => { void handleVerifySignupOtp(); }} disabled={isAuthenticating} style={{ backgroundColor: theme.sage }} className="rounded-2xl py-3.5 items-center">
            {isAuthenticating ? <ActivityIndicator size="small" color="#FFF" /> : <Text className="text-white text-sm font-bold">تأكيد الرمز والدخول</Text>}
          </Pressable>
          <Pressable onPress={() => { void handleResendSignup(); }} disabled={isAuthenticating} style={{ backgroundColor: theme.surfaceElevated, borderColor: theme.border }} className="flex-row items-center justify-center gap-2 rounded-2xl border py-3">
            <RefreshCw size={14} color={theme.sage} /><Text style={{ color: theme.sage }} className="text-xs font-bold">إعادة إرسال رسالة التأكيد</Text>
          </Pressable>
        </>
      )}

      <Pressable onPress={onBackToLogin} className="py-1.5 items-center"><Text style={{ color: theme.textSecondary }} className="text-xs font-bold underline">العودة إلى تسجيل الدخول</Text></Pressable>
    </View>
  );
}
