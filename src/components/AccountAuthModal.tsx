import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme';
import {
  UserAccountSession,
  sendPasswordResetEmail,
  signInOrRegisterAccount,
  signInWithOAuthProvider,
  signOutAccount,
} from '../services/authAccountService';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

interface AccountAuthModalProps {
  visible: boolean;
  session: UserAccountSession | null;
  onSessionChange: (next: UserAccountSession | null) => void;
  onClose: () => void;
}

const GoogleIconSvg: React.FC = () => (
  <Svg width="19" height="19" viewBox="0 0 24 24">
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

export const AccountAuthModal: React.FC<AccountAuthModalProps> = ({
  visible,
  session,
  onSessionChange,
  onClose,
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
      onSessionChange(res.session);
      setNoteMsg(res.note ?? 'تم تسجيل الدخول بنجاح.');
    }
  };

  const handleSubmit = async (): Promise<void> => {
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
      onSessionChange(res.session);
      setNoteMsg(res.note ?? 'تم حفظ الجلسة بنجاح.');
      setPassword('');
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

  const handleLogout = async (): Promise<void> => {
    setIsBusy(true);
    setErrorMsg(null);
    setNoteMsg(null);
    await signOutAccount();
    onSessionChange(null);
    setIsBusy(false);
    void triggerNafsiSoundAndHaptic('tap', 'tasbih');
    setNoteMsg('تم تسجيل الخروج بأمان مع بقاء أذكارك المحلية محفوظة.');
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]} onPress={onClose} />
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={onClose} activeOpacity={0.75}>
              <Text style={[styles.closeLink, { color: colors.primary }]}>إغلاق</Text>
            </TouchableOpacity>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {session ? 'ملف الحساب والمزامنة' : 'تسجيل الدخول وحساب المجالس'}
            </Text>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            nestedScrollEnabled={true}
            showsVerticalScrollIndicator={true}
            keyboardShouldPersistTaps="handled"
          >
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

            {session ? (
              <View style={[styles.profileBox, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
                <Text style={[styles.profileName, { color: colors.primary }]}>{session.displayName}</Text>
                {session.email.length > 0 && (
                  <Text style={[styles.profileEmail, { color: colors.textSecondary }]}>{session.email}</Text>
                )}
                <View style={styles.statsRow}>
                  <View style={[styles.statItem, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.statVal, { color: colors.primary }]}>{session.totalPoints}</Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>نقاط المعرفة</Text>
                  </View>
                  <View style={[styles.statItem, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.statVal, { color: colors.secondary }]}>{session.gamesWon}</Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>انتصارات</Text>
                  </View>
                  <View style={[styles.statItem, { backgroundColor: colors.surface }]}>
                    <Text style={[styles.statVal, { color: colors.sectionAccents.tahseen }]}>{session.rankTitle}</Text>
                    <Text style={[styles.statLabel, { color: colors.textSecondary }]}>اللقب</Text>
                  </View>
                </View>

                <Text style={[styles.syncBadge, { color: session.isCloudAuthenticated ? colors.secondary : colors.textSecondary }]}>
                  {session.staffRole
                    ? `صلاحية الإدارة: ${session.staffRole === 'owner' ? 'المالك (owner)' : 'مشرف (moderator)'} • `
                    : ''}
                  {session.isCloudAuthenticated ? 'الحساب متصل ومزامن سحابياً' : 'محفوظ محلياً مع جاهزية المزامنة السحابية'}
                </Text>

                <TouchableOpacity
                  style={[styles.logoutBtn, { borderColor: '#EF4444', backgroundColor: colors.background }]}
                  onPress={() => void handleLogout()}
                  disabled={isBusy}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.logoutText, { color: '#EF4444' }]}>
                    {isBusy ? 'جارٍ الخروج...' : 'تسجيل الخروج'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View>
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
                    placeholder="الاسم الظاهر في لوحة الصدارة..."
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
                  onPress={() => void handleSubmit()}
                  disabled={isBusy}
                  activeOpacity={0.84}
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
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 18 },
  card: { width: '100%', maxHeight: '88%', borderRadius: 22, borderWidth: 1.5, padding: 16, flexShrink: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  closeLink: { fontSize: 13, fontWeight: '700' },
  title: { fontSize: 15.5, fontWeight: '700' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  scrollContent: { paddingBottom: 10 },
  alertBox: { borderRadius: 10, borderWidth: 1, padding: 10, marginBottom: 10 },
  alertText: { fontSize: 12, textAlign: 'right', lineHeight: 18 },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 11,
    marginBottom: 8,
  },
  googleBtnText: { fontSize: 13.5, fontWeight: '700', color: '#1E293B' },
  appleBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 11,
    marginBottom: 8,
  },
  appleBtnText: { fontSize: 13.5, fontWeight: '700', color: '#FFFFFF' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 8 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 11, fontWeight: '600' },
  profileBox: { borderRadius: 16, borderWidth: 1, padding: 14, alignItems: 'center' },
  profileName: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
  profileEmail: { fontSize: 12, marginBottom: 12 },
  statsRow: { flexDirection: 'row-reverse', gap: 8, width: '100%', marginBottom: 12 },
  statItem: { flex: 1, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center' },
  statVal: { fontSize: 13.5, fontWeight: '700', textAlign: 'center' },
  statLabel: { fontSize: 10, marginTop: 2 },
  syncBadge: { fontSize: 11.5, fontWeight: '600', marginBottom: 12, textAlign: 'center' },
  logoutBtn: { width: '100%', borderRadius: 12, borderWidth: 1.2, paddingVertical: 10, alignItems: 'center' },
  logoutText: { fontSize: 13, fontWeight: '700' },
  modeRow: { flexDirection: 'row-reverse', gap: 8, marginBottom: 10 },
  modeTab: { flex: 1, paddingVertical: 9, borderRadius: 11, borderWidth: 1, alignItems: 'center' },
  modeTabText: { fontSize: 12.5, fontWeight: '700' },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13.5, marginBottom: 10 },
  forgotLink: { alignSelf: 'flex-start', marginBottom: 8 },
  forgotText: { fontSize: 12, fontWeight: '700' },
  submitBtn: { borderRadius: 13, paddingVertical: 13, alignItems: 'center', marginTop: 4 },
  submitBtnText: { fontSize: 14, fontWeight: '700' },
});
