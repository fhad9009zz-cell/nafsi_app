import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { Lock, Mail, ShieldAlert, User } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useAuthStore } from '../../src/store/useAuthStore';

function GoogleLogoSvg(): React.JSX.Element {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-1 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.3z"
        fill="#4285F4"
      />
      <Path
        d="M12 22c2.7 0 5-.9 6.7-2.5l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.6C4.6 19.7 8 22 12 22z"
        fill="#34A853"
      />
      <Path
        d="M6.2 13.7c-.2-.6-.3-1.2-.3-1.7s.1-1.1.3-1.7V7.7H2.9C2.3 9 2 10.5 2 12s.3 3 .9 4.3l3.3-2.6z"
        fill="#FBBC05"
      />
      <Path
        d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8 2 4.6 4.3 2.9 7.7l3.3 2.6C7 7.8 9.3 6 12 6z"
        fill="#EA4335"
      />
    </Svg>
  );
}

export default function LoginScreen(): React.JSX.Element {
  const { colors, isDark } = useTheme();
  const isBusy = useAuthStore((s) => s.isBusy);
  const authError = useAuthStore((s) => s.authError);
  const authNotice = useAuthStore((s) => s.authNotice);
  const isBanned = useAuthStore((s) => s.isBanned);
  const banReason = useAuthStore((s) => s.banReason);
  const deviceId = useAuthStore((s) => s.deviceId);

  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const registerWithEmail = useAuthStore((s) => s.registerWithEmail);
  const sendPasswordReset = useAuthStore((s) => s.sendPasswordReset);
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);
  const clearMessages = useAuthStore((s) => s.clearMessages);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');

  if (isBanned) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View className="flex-1 items-center justify-center px-6">
          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: '#EF4444',
              borderWidth: 1.5,
            }}
            className="w-full max-w-md rounded-3xl p-6 items-center"
          >
            <ShieldAlert size={42} color="#EF4444" />
            <Text
              style={{ color: '#EF4444' }}
              className="mt-3 text-lg font-bold text-center"
            >
              الجهاز مقيد من الوصول
            </Text>
            <Text
              style={{ color: colors.textSecondary }}
              className="mt-2 text-sm text-center leading-6"
            >
              {banReason}
            </Text>
            <Text
              style={{ color: colors.textMuted }}
              className="mt-4 text-xs text-center"
            >
              {`معرّف الجهاز: ${deviceId}`}
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const handleSubmit = async (): Promise<void> => {
    if (mode === 'login') {
      await signInWithEmail(email, password);
    } else {
      await registerWithEmail(email, password, displayName);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 20,
            paddingVertical: 28,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center mb-5">
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.primary,
                borderWidth: 1.5,
              }}
              className="w-16 h-16 rounded-full items-center justify-center mb-3"
            >
              <Svg width={34} height={34} viewBox="0 0 24 24">
                <Path
                  d="M 14.5 4 A 7.5 7.5 0 1 0 20 16.5 A 6 6 0 1 1 14.5 4 Z"
                  fill={colors.primary}
                />
                <Circle cx="17" cy="7" r="1.4" fill={colors.secondary} />
              </Svg>
            </View>
            <Text
              style={{ color: colors.primary }}
              className="text-3xl font-bold text-center"
            >
              نَفْسِي
            </Text>
            <Text
              style={{ color: colors.textSecondary }}
              className="text-xs text-center mt-1 leading-5 max-w-xs"
            >
              رفيقك اليومي لتهذيب النفس وضبط الجدول النبوي والسكينة
            </Text>
          </View>

          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1.2,
            }}
            className="w-full max-w-md self-center rounded-3xl p-5"
          >
            {authError ? (
              <View
                style={{
                  backgroundColor: colors.surfaceCard,
                  borderColor: '#EF4444',
                  borderWidth: 1,
                }}
                className="rounded-xl p-3 mb-3"
              >
                <Text style={{ color: '#EF4444' }} className="text-xs text-right leading-5">
                  {authError}
                </Text>
              </View>
            ) : null}

            {authNotice ? (
              <View
                style={{
                  backgroundColor: colors.surfaceCard,
                  borderColor: colors.secondary,
                  borderWidth: 1,
                }}
                className="rounded-xl p-3 mb-3"
              >
                <Text
                  style={{ color: colors.secondary }}
                  className="text-xs text-right leading-5"
                >
                  {authNotice}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              onPress={() => void signInWithGoogle()}
              disabled={isBusy}
              activeOpacity={0.85}
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="flex-row items-center justify-center gap-3 rounded-2xl py-3.5 mb-3"
            >
              <GoogleLogoSvg />
              <Text className="text-sm font-bold text-slate-800">
                المتابعة بحساب Google
              </Text>
            </TouchableOpacity>

            <View className="flex-row items-center gap-2 my-3">
              <View style={{ backgroundColor: colors.border }} className="flex-1 h-px" />
              <Text style={{ color: colors.textMuted }} className="text-xs">
                أو بالبريد الإلكتروني
              </Text>
              <View style={{ backgroundColor: colors.border }} className="flex-1 h-px" />
            </View>

            <View className="flex-row-reverse gap-2 mb-3">
              {(
                [
                  { key: 'login', label: 'تسجيل الدخول' },
                  { key: 'register', label: 'حساب جديد' },
                ] as const
              ).map((tab) => {
                const active = mode === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    onPress={() => {
                      setMode(tab.key);
                      clearMessages();
                    }}
                    activeOpacity={0.85}
                    style={{
                      backgroundColor: active ? colors.primary : colors.surfaceCard,
                      borderColor: active ? colors.primary : colors.border,
                      borderWidth: 1,
                    }}
                    className="flex-1 py-2.5 rounded-xl items-center"
                  >
                    <Text
                      style={{
                        color: active
                          ? isDark
                            ? '#050914'
                            : '#FFFFFF'
                          : colors.textPrimary,
                      }}
                      className="text-xs font-bold"
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {mode === 'register' && (
              <View
                style={{
                  backgroundColor: colors.surfaceCard,
                  borderColor: colors.border,
                  borderWidth: 1,
                }}
                className="flex-row-reverse items-center rounded-xl px-3 mb-2.5"
              >
                <User size={16} color={colors.textMuted} />
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="الاسم الظاهر..."
                  placeholderTextColor={colors.textMuted}
                  style={{ color: colors.textPrimary }}
                  className="flex-1 py-3 px-2 text-sm text-right"
                />
              </View>
            )}

            <View
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="flex-row-reverse items-center rounded-xl px-3 mb-2.5"
            >
              <Mail size={16} color={colors.textMuted} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="البريد الإلكتروني..."
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                style={{ color: colors.textPrimary }}
                className="flex-1 py-3 px-2 text-sm text-right"
              />
            </View>

            <View
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="flex-row-reverse items-center rounded-xl px-3 mb-2"
            >
              <Lock size={16} color={colors.textMuted} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="كلمة المرور..."
                placeholderTextColor={colors.textMuted}
                secureTextEntry
                style={{ color: colors.textPrimary }}
                className="flex-1 py-3 px-2 text-sm text-right"
              />
            </View>

            {mode === 'login' && (
              <TouchableOpacity
                onPress={() => void sendPasswordReset(email)}
                className="self-start mb-3"
                activeOpacity={0.75}
              >
                <Text style={{ color: colors.secondary }} className="text-xs font-bold">
                  نسيت كلمة المرور؟
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => void handleSubmit()}
              disabled={isBusy}
              activeOpacity={0.85}
              style={{ backgroundColor: colors.primary }}
              className="rounded-2xl py-3.5 items-center mt-1"
            >
              {isBusy ? (
                <ActivityIndicator
                  size="small"
                  color={isDark ? '#050914' : '#FFFFFF'}
                />
              ) : (
                <Text
                  style={{ color: isDark ? '#050914' : '#FFFFFF' }}
                  className="text-sm font-bold"
                >
                  {mode === 'login' ? 'تسجيل الدخول' : 'إنشاء الحساب'}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => void continueAsGuest()}
            disabled={isBusy}
            activeOpacity={0.75}
            className="mt-5 py-2.5 items-center"
          >
            <Text style={{ color: colors.textSecondary }} className="text-xs font-semibold">
              تخطي الآن والدخول كضيف (يمكنك التسجيل لاحقاً)
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
