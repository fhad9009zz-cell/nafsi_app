import * as AppleAuthentication from 'expo-apple-authentication';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthRecoveryOtpPanel } from '@/components/auth/AuthRecoveryOtpPanel';
import { isGoogleAuthAvailableOnDevice } from '@/lib/auth';
import { useNafsiTheme } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';

export default function AuthScreen() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [googleAvailable, setGoogleAvailable] = useState(Platform.OS !== 'android');

  const isAuthenticating = useAuthStore((s) => s.isAuthenticating);
  const authError = useAuthStore((s) => s.authError);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signInWithApple = useAuthStore((s) => s.signInWithApple);
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const signUpWithEmail = useAuthStore((s) => s.signUpWithEmail);
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);
  const clearAuthError = useAuthStore((s) => s.clearAuthError);

  const [mode, setMode] = useState<'login' | 'register' | 'forgot' | 'verify'>('login');
  useEffect(() => { let ok = true; void isGoogleAuthAvailableOnDevice().then((v) => { if (ok) setGoogleAvailable(v); }); return () => { ok = false; }; }, []);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);

  const navigateAfterAuth = () => {
    router.replace('/(tabs)');
  };
  const navigateBackOrHome = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleApplePress = async () => {
    clearAuthError();
    setInfoNotice(null);
    const ok = await signInWithApple();
    if (ok) navigateAfterAuth();
  };

  const handleGooglePress = async () => {
    clearAuthError();
    setInfoNotice(null);
    const ok = await signInWithGoogle();
    if (ok && Platform.OS !== 'web') {
      navigateAfterAuth();
    }
  };

  const handleEmailSubmit = async () => {
    clearAuthError();
    setInfoNotice(null);

    if (mode === 'login') {
      const ok = await signInWithEmail(email, password);
      if (ok) { navigateAfterAuth(); }
      else if ((useAuthStore.getState().authError ?? '').includes('لم يُؤكَّد')) {
        setInfoNotice('أدخل رمز التأكيد المرسل لبريدك أو أعد إرساله أدناه.');
        setMode('verify');
      }
      return;
    }
    const res = await signUpWithEmail(email, password, displayName);
    if (res.success && res.needsConfirmation) {
      setInfoNotice('تم إرسال التأكيد إلى بريدك. أدخل الرمز أدناه أو فعّل الرابط.');
      setMode('verify');
    } else if (res.success) { navigateAfterAuth(); }
  };

  const handleGuestPress = () => {
    clearAuthError();
    continueAsGuest();
    navigateAfterAuth();
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: Math.max(28, insets.bottom + 16),
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-row items-center justify-between mb-6">
            <Pressable
              onPress={navigateBackOrHome}
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.border,
              }}
              className="flex-row items-center gap-1.5 rounded-2xl border px-3.5 py-2"
            >
              <ArrowRight size={16} color={theme.textPrimary} />
              <Text
                style={{ color: theme.textPrimary }}
                className="text-xs font-semibold"
              >
                رجوع
              </Text>
            </Pressable>

            <View
              style={{ backgroundColor: theme.sageSoftBg }}
              className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
            >
              <ShieldCheck size={14} color={theme.sage} />
              <Text
                style={{ color: theme.sage }}
                className="text-xs font-bold"
              >
                دخول آمن ومشفّر
              </Text>
            </View>
          </View>

          <View className="items-center mb-7">
            <View
              style={{ backgroundColor: theme.sageSoftBg }}
              className="w-16 h-16 rounded-3xl items-center justify-center mb-3"
            >
              <Sparkles size={30} color={theme.sage} />
            </View>
            <Text
              style={{ color: theme.textPrimary }}
              className="text-2xl font-bold text-center"
            >
              أهلاً بك في «أفق التزكية»
            </Text>
            <Text
              style={{ color: theme.textSecondary }}
              className="text-sm text-center mt-1.5 leading-6 max-w-sm"
            >
              سجّل دخولك لمزامنة أورادك والحفاظ على تقدمك في الختمة وأسئلة المعرفة
              وفريق الدعم المباشر.
            </Text>
          </View>

          {authError ? (
            <View
              style={{
                backgroundColor: theme.coralSoftBg,
                borderColor: theme.coral,
              }}
              className="flex-row items-center gap-2.5 rounded-2xl border p-3.5 mb-4"
            >
              <AlertTriangle size={18} color={theme.coral} />
              <Text
                style={{ color: theme.coral }}
                className="flex-1 text-xs font-semibold text-right leading-5"
              >
                {authError}
              </Text>
            </View>
          ) : null}

          {infoNotice ? (
            <View
              style={{
                backgroundColor: theme.sageSoftBg,
                borderColor: theme.sage,
              }}
              className="rounded-2xl border p-3.5 mb-4"
            >
              <Text
                style={{ color: theme.sage }}
                className="text-xs font-semibold text-right leading-5"
              >
                {infoNotice}
              </Text>
            </View>
          ) : null}

          {Platform.OS === 'ios' ? (
            <View className="mb-3">
              <AppleAuthentication.AppleAuthenticationButton
                buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
                buttonStyle={
                  theme.isDark
                    ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                    : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
                }
                cornerRadius={16}
                style={{ width: '100%', height: 52 }}
                onPress={() => { void handleApplePress(); }}
              />
            </View>
          ) : null}

          {googleAvailable ? (
          <Pressable
            onPress={() => {
              void handleGooglePress();
            }}
            disabled={isAuthenticating}
            style={{
              backgroundColor: theme.goldSoftBg,
              borderColor: theme.gold,
              borderWidth: 1.5,
            }}
            className="w-full flex-row items-center justify-center gap-3 rounded-2xl border py-4 px-5 mb-5 active:opacity-80"
          >
            {isAuthenticating ? (
              <ActivityIndicator size="small" color={theme.sage} />
            ) : (
              <>
                <View
                  style={{ backgroundColor: theme.goldSoftBg }}
                  className="w-7 h-7 rounded-full items-center justify-center"
                >
                  <Text
                    style={{ color: theme.gold }}
                    className="text-sm font-black"
                  >
                    G
                  </Text>
                </View>
                <Text
                  style={{ color: theme.textPrimary }}
                  className="text-base font-bold"
                >
                  التسجيل السريع بحساب جوجل (Google)
                </Text>
              </>
            )}
          </Pressable>
          ) : null}

          <View className="flex-row items-center gap-3 mb-5">
            <View
              style={{ backgroundColor: theme.border }}
              className="flex-1 h-px"
            />
            <Text
              style={{ color: theme.textMuted }}
              className="text-xs font-medium"
            >
              أو بالبريد الإلكتروني
            </Text>
            <View
              style={{ backgroundColor: theme.border }}
              className="flex-1 h-px"
            />
          </View>

          {mode === 'forgot' || mode === 'verify' ? (
            <AuthRecoveryOtpPanel mode={mode} email={email} onChangeEmail={setEmail} onBackToLogin={() => { clearAuthError(); setInfoNotice(null); setMode('login'); }} onAuthenticated={navigateAfterAuth} onNotice={setInfoNotice} />
          ) : (
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-5 mb-5"
          >
            <View
              style={{ backgroundColor: theme.surfaceElevated }}
              className="flex-row rounded-2xl p-1 mb-5"
            >
              <Pressable
                onPress={() => {
                  clearAuthError();
                  setMode('login');
                }}
                style={{
                  backgroundColor:
                    mode === 'login' ? theme.surface : 'transparent',
                }}
                className="flex-1 rounded-xl py-2.5 items-center"
              >
                <Text
                  style={{
                    color:
                      mode === 'login' ? theme.textPrimary : theme.textMuted,
                  }}
                  className="text-xs font-bold"
                >
                  تسجيل الدخول
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  clearAuthError();
                  setMode('register');
                }}
                style={{
                  backgroundColor:
                    mode === 'register' ? theme.surface : 'transparent',
                }}
                className="flex-1 rounded-xl py-2.5 items-center"
              >
                <Text
                  style={{
                    color:
                      mode === 'register'
                        ? theme.textPrimary
                        : theme.textMuted,
                  }}
                  className="text-xs font-bold"
                >
                  حساب جديد
                </Text>
              </Pressable>
            </View>

            {mode === 'register' ? (
              <View className="mb-3.5">
                <Text
                  style={{ color: theme.textSecondary }}
                  className="text-xs font-semibold text-right mb-1.5"
                >
                  الاسم المعروض
                </Text>
                <View
                  style={{
                    backgroundColor: theme.surfaceElevated,
                    borderColor: theme.border,
                  }}
                  className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2.5"
                >
                  <UserIcon size={18} color={theme.textMuted} />
                  <TextInput
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="اكتب اسمك"
                    placeholderTextColor={theme.textMuted}
                    style={{ color: theme.textPrimary }}
                    className="flex-1 text-sm text-right"
                  />
                </View>
              </View>
            ) : null}

            <View className="mb-3.5">
              <Text
                style={{ color: theme.textSecondary }}
                className="text-xs font-semibold text-right mb-1.5"
              >
                البريد الإلكتروني
              </Text>
              <View
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                }}
                className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2.5"
              >
                <Mail size={18} color={theme.textMuted} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@example.com"
                  placeholderTextColor={theme.textMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={{ color: theme.textPrimary }}
                  className="flex-1 text-sm text-right"
                />
              </View>
            </View>

            <View className="mb-5">
              <Text
                style={{ color: theme.textSecondary }}
                className="text-xs font-semibold text-right mb-1.5"
              >
                كلمة المرور
              </Text>
              <View
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                }}
                className="flex-row items-center rounded-2xl border px-3.5 py-2.5 gap-2.5"
              >
                <Lock size={18} color={theme.textMuted} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={theme.textMuted}
                  secureTextEntry={!showPassword}
                  style={{ color: theme.textPrimary }}
                  className="flex-1 text-sm text-right"
                />
                <Pressable onPress={() => setShowPassword((prev) => !prev)}>
                  {showPassword ? (
                    <EyeOff size={18} color={theme.textMuted} />
                  ) : (
                    <Eye size={18} color={theme.textMuted} />
                  )}
                </Pressable>
              </View>
            </View>

            {mode === 'login' ? (
              <Pressable onPress={() => { clearAuthError(); setInfoNotice(null); setMode('forgot'); }} className="py-1 mb-3.5">
                <Text style={{ color: theme.sage }} className="text-xs font-bold text-right underline">نسيت كلمة المرور؟</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => {
                void handleEmailSubmit();
              }}
              disabled={isAuthenticating}
              style={{ backgroundColor: theme.sage }}
              className="w-full rounded-2xl py-3.5 items-center active:opacity-85"
            >
              {isAuthenticating ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="text-white text-sm font-bold">
                  {mode === 'login' ? 'دخول بالبريد' : 'إنشاء حساب جديد'}
                </Text>
              )}
            </Pressable>
          </View>
          )}

          <Pressable
            onPress={handleGuestPress}
            className="py-3 items-center active:opacity-75"
          >
            <Text
              style={{ color: theme.textSecondary }}
              className="text-sm font-semibold underline"
            >
              المتابعة كضيف (تصفح المصحف والأذكار بدون إنترنت)
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
