import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../theme';
import {
  UserAccountSession,
  markAuthGateSkipped,
  sendPasswordResetEmail,
  signInOrRegisterAccount,
  signInWithOAuthProvider,
} from '../services/authAccountService';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

interface WelcomeAuthGateProps {
  visible: boolean;
  onAuthenticated: (session: UserAccountSession) => void;
  onSkipAsGuest: () => void;
}

const GoogleIconSvg: React.FC = () => (
  <Svg width="20" height="20" viewBox="0 0 24 24">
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

export const WelcomeAuthGate: React.FC<WelcomeAuthGateProps> = ({
  visible,
  onAuthenticated,
  onSkipAsGuest,
}) => {
  const { colors, isDark } = useTheme();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noteMsg, setNoteMsg] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  const handleOAuth = async (provider: 'google' | 'apple'): Promise<void> => {
    if (isBusy) return;
    void triggerNafsiSoundAndHaptic('tap', 'journey');
    setIsBusy(true);
    setErrorMsg(null);
    setNoteMsg(null);
    const res = await signInWithOAuthProvider(provider);
    setIsBusy(false);
    if (res.error) {
      void triggerNafsiSoundAndHaptic('wrong', 'community');
      setErrorMsg(res.error);
      return;
    }
    if (res.session) {
      void triggerNafsiSoundAndHaptic('success', 'journey');
      onAuthenticated(res.session);
    }
  };

  const handleEmailSubmit = async (): Promise<void> => {
    if (isBusy) return;
    setIsBusy(true);
    setErrorMsg(null);
    setNoteMsg(null);
    const res = await signInOrRegisterAccount(mode, email, password, displayName);
    setIsBusy(false);
    if (res.error) {
      void triggerNafsiSoundAndHaptic('wrong', 'community');
      setErrorMsg(res.error);
      return;
    }
    if (res.session) {
      void triggerNafsiSoundAndHaptic('success', 'journey');
      onAuthenticated(res.session);
    }
  };

  const handleForgotPassword = async (): Promise<void> => {
    if (isBusy) return;
    setIsBusy(true);
    setErrorMsg(null);
    setNoteMsg(null);
    const res = await sendPasswordResetEmail(email);
    setIsBusy(false);
    if (res.ok) {
      void triggerNafsiSoundAndHaptic('success', 'journey');
      setNoteMsg(res.message);
    } else {
      void triggerNafsiSoundAndHaptic('wrong', 'community');
      setErrorMsg(res.message);
    }
  };

  const handleSkip = async (): Promise<void> => {
    void triggerNafsiSoundAndHaptic('tap', 'tasbih');
    await markAuthGateSkipped();
    onSkipAsGuest();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => void handleSkip()}>
      <View style={[styles.backdrop, { backgroundColor: colors.background }]}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.logoBadge, { borderColor: colors.primary, backgroundColor: colors.surface }]}>
            <Svg width="44" height="44" viewBox="0 0 24 24">
              <Path
                d="M 14.5 4 A 7.5 7.5 0 1 0 20 16.5 A 6 6 0 1 1 14.5 4 Z"
                fill={colors.primary}
              />
              <Circle cx="17" cy="7" r="1.4" fill={colors.secondary} />
            </Svg>
          </View>

          <Text style={[styles.appName, { color: colors.primary }]}>نَفْسِي</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            سجّل دخولك لحفظ أورادك ونقاطك في المسابقات ومزامنتها عبر جميع أجهزتك
          </Text>

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
            {errorMsg && (
              <View style={[styles.alertBox, { backgroundColor: colors.surfaceCard, borderColor: '#EF4444' }]}>
                <Text style={[styles.alertText, { color: '#EF4444' }]}>{errorMsg}</Text>
              </View>
            )}

            {noteMsg && (
              <View style={[styles.alertBox, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}>
                <Text style={[styles.alertText, { color: colors.secondary }]}>{noteMsg}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.googleBtn, { backgroundColor: '#FFFFFF', borderColor: colors.border }]}
              onPress={() => void handleOAuth('google')}
              disabled={isBusy}
              activeOpacity={0.85}
            >
              <GoogleIconSvg />
              <Text style={styles.googleBtnText}>المتابعة بحساب Google</Text>
            </TouchableOpacity>

            {Platform.OS === 'ios' && (
              <TouchableOpacity
                style={[styles.appleBtn, { backgroundColor: '#000000', borderColor: colors.border }]}
                onPress={() => void handleOAuth('apple')}
                disabled={isBusy}
                activeOpacity={0.85}
              >
                <Text style={styles.appleBtnText}>المتابعة بحساب Apple</Text>
              </TouchableOpacity>
            )}

            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              <Text style={[styles.dividerText, { color: colors.textSecondary }]}>أو بالبريد الإلكتروني</Text>
              <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            </View>

            <View style={styles.modeRow}>
              {[
                { key: 'login' as const, label: 'تسجيل الدخول' },
                { key: 'register' as const, label: 'إنشاء حساب جديد' },
              ].map((tab) => {
                const active = mode === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[
                      styles.modeTab,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceCard,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => {
                      setMode(tab.key);
                      setErrorMsg(null);
                      setNoteMsg(null);
                    }}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.modeTabText,
                        { color: active ? (isDark ? '#050914' : '#FFFFFF') : colors.textPrimary },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {mode === 'register' && (
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="الاسم الظاهر في المجالس..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.surfaceCard, borderColor: colors.border, color: colors.textPrimary }]}
                textAlign="right"
              />
            )}

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="البريد الإلكتروني..."
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.input, { backgroundColor: colors.surfaceCard, borderColor: colors.border, color: colors.textPrimary }]}
              textAlign="right"
            />

            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="كلمة المرور (6 أحرف فأكثر)..."
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              style={[styles.input, { backgroundColor: colors.surfaceCard, borderColor: colors.border, color: colors.textPrimary }]}
              textAlign="right"
            />

            {mode === 'login' && (
              <TouchableOpacity
                onPress={() => void handleForgotPassword()}
                style={styles.forgotLink}
                activeOpacity={0.75}
              >
                <Text style={[styles.forgotText, { color: colors.secondary }]}>نسيت كلمة المرور؟</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.submitBtn, { backgroundColor: colors.primary }]}
              onPress={() => void handleEmailSubmit()}
              disabled={isBusy}
              activeOpacity={0.85}
            >
              {isBusy ? (
                <ActivityIndicator size="small" color={isDark ? '#050914' : '#FFFFFF'} />
              ) : (
                <Text style={[styles.submitBtnText, { color: isDark ? '#050914' : '#FFFFFF' }]}>
                  {mode === 'login' ? 'دخول ومزامنة النقاط' : 'إنشاء الحساب والبدء'}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => void handleSkip()} style={styles.skipBtn} activeOpacity={0.75}>
            <Text style={[styles.skipText, { color: colors.textSecondary }]}>
              تخطي الآن والدخول كضيف (يمكنك التسجيل لاحقاً)
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    paddingVertical: 34,
  },
  logoBadge: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  appName: { fontSize: 30, fontWeight: '700', marginBottom: 4 },
  subtitle: { fontSize: 13, textAlign: 'center', lineHeight: 20, marginBottom: 18, maxWidth: 340 },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 16,
  },
  alertBox: { borderRadius: 10, borderWidth: 1, padding: 10, marginBottom: 10 },
  alertText: { fontSize: 12, textAlign: 'right', lineHeight: 18 },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 12,
    marginBottom: 8,
  },
  googleBtnText: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  appleBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderWidth: 1,
    paddingVertical: 12,
    marginBottom: 8,
  },
  appleBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 10 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 11.5, fontWeight: '600' },
  modeRow: { flexDirection: 'row-reverse', gap: 8, marginBottom: 10 },
  modeTab: { flex: 1, paddingVertical: 9, borderRadius: 11, borderWidth: 1, alignItems: 'center' },
  modeTabText: { fontSize: 12.5, fontWeight: '700' },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    marginBottom: 9,
  },
  forgotLink: { alignSelf: 'flex-start', marginBottom: 8 },
  forgotText: { fontSize: 12, fontWeight: '700' },
  submitBtn: { borderRadius: 13, paddingVertical: 13, alignItems: 'center', marginTop: 2 },
  submitBtnText: { fontSize: 14, fontWeight: '700' },
  skipBtn: { marginTop: 16, paddingVertical: 10, paddingHorizontal: 14 },
  skipText: { fontSize: 12.5, fontWeight: '600', textDecorationLine: 'underline', textAlign: 'center' },
});
