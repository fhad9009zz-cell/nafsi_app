import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Alert,
} from 'react-native';
import { useTheme } from '../theme';
import { useResponsive } from '../utils/responsive';
import { CLOUD_CONFIG, isCloudConfigured } from '../config/cloudConfig';
import { StaffRoleType, loadAccountSession } from '../services/authAccountService';
import {
  CommunityPost,
  PostCategory,
  canModerateCommunityChat,
  checkDeviceBanStatus,
  deleteCommunityPostByModerator,
  fetchCommunityPosts,
  hydrateMutedParticipants,
  muteChatParticipant,
  submitCommunityPost,
  unmuteChatParticipant,
} from '../services/communityService';
import { flushOutboxTasks } from '../services/cloudOutboxService';
import { triggerNafsiSoundAndHaptic } from '../utils/soundEffects';

type FilterType = 'all' | PostCategory;

const CATEGORY_META: Record<
  PostCategory,
  { label: string; symbol: string; colorKey: 'secondary' | 'accentCalm' | 'primary' }
> = {
  reflection: { label: 'فائدة وتدبر', symbol: '✦', colorKey: 'secondary' },
  suggestion: { label: 'اقتراح تطوير', symbol: '❖', colorKey: 'accentCalm' },
  support: { label: 'بلاغ خطأ / دعم', symbol: '◈', colorKey: 'primary' },
};

export const CommunityScreen: React.FC = () => {
  const { colors, isDark } = useTheme();
  const { moderateScale } = useResponsive();

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [sourceMode, setSourceMode] = useState<'cloud' | 'local'>('local');
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSending, setIsSending] = useState<boolean>(false);

  const [authorName, setAuthorName] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<PostCategory>('reflection');
  const [messageText, setMessageText] = useState<string>('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [moderatorEmail, setModeratorEmail] = useState<string>('');
  const [staffRole, setStaffRole] = useState<StaffRoleType>(null);
  const [accessToken, setAccessToken] = useState<string>('');
  const [mutedParticipants, setMutedParticipants] = useState<Record<string, boolean>>({});
  const [banInfo, setBanInfo] = useState<{ banned: boolean; reason?: string }>({ banned: false });

  const isAdminModerator = canModerateCommunityChat(moderatorEmail, staffRole);
  const cloudReady = isCloudConfigured();

  const loadPosts = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setStatusError(null);
    await flushOutboxTasks().catch(() => undefined);
    const [res, banCheck] = await Promise.all([
      fetchCommunityPosts(),
      checkDeviceBanStatus(),
    ]);
    setPosts(res.posts);
    setSourceMode(res.source);
    setBanInfo({ banned: banCheck.banned, reason: banCheck.reason });
    if (res.error) {
      setStatusError(res.error);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadPosts();
    void (async () => {
      const [session, hydratedMutes] = await Promise.all([
        loadAccountSession(),
        hydrateMutedParticipants(),
      ]);
      setMutedParticipants(hydratedMutes);
      if (session?.email) {
        setModeratorEmail(session.email);
      }
      if (session?.staffRole) {
        setStaffRole(session.staffRole);
      }
      if (session?.accessToken) {
        setAccessToken(session.accessToken);
      }
    })();
  }, [loadPosts]);

  const handleSendPost = async (): Promise<void> => {
    const trimmed = messageText.trim();
    if (!trimmed || isSending) {
      return;
    }

    setIsSending(true);
    setStatusError(null);
    const res = await submitCommunityPost(authorName, selectedCategory, trimmed);
    setPosts(res.posts);
    if (res.error) {
      setStatusError(res.error);
      void triggerNafsiSoundAndHaptic(res.syncedToCloud ? 'success' : 'wrong', 'community');
    } else {
      setMessageText('');
      void triggerNafsiSoundAndHaptic('success', 'community');
    }
    if (!res.error || res.posts.length > posts.length) {
      setMessageText('');
    }
    setIsSending(false);
  };

  const handleDirectEmailSupport = async (): Promise<void> => {
    void triggerNafsiSoundAndHaptic('tap', 'community');
    const subject = encodeURIComponent(`ملاحظة / اقتراح في تطبيق نفسي (${CATEGORY_META[selectedCategory].label})`);
    const body = encodeURIComponent(
      messageText.trim() || 'السلام عليكم، لدي اقتراح أو ملاحظة بخصوص تطبيق نفسي:'
    );
    const mailUrl = `mailto:${CLOUD_CONFIG.developerEmail}?subject=${subject}&body=${body}`;
    try {
      await Linking.openURL(mailUrl);
    } catch {
      setStatusError(`تعذّر فتح تطبيق البريد؛ يمكنك مراسلة المطور على: ${CLOUD_CONFIG.developerEmail}`);
    }
  };

  const handleToggleMute = (participantName: string): void => {
    if (!isAdminModerator || !participantName.trim()) return;
    const currentlyMuted = Boolean(mutedParticipants[participantName]);
    const res = currentlyMuted
      ? unmuteChatParticipant(participantName, moderatorEmail, staffRole)
      : muteChatParticipant(participantName, moderatorEmail, staffRole);
    if (res) {
      void triggerNafsiSoundAndHaptic('alert', 'community');
      setMutedParticipants((prev) => ({ ...prev, [participantName]: !currentlyMuted }));
    } else {
      void triggerNafsiSoundAndHaptic('wrong', 'community');
      setStatusError('تعذر تحديث حالة الكتم؛ تأكد من صلاحية الحساب الإداري.');
    }
  };

  const handleDeletePost = (postId: string): void => {
    if (!isAdminModerator) return;
    Alert.alert('حذف المشاركة', 'هل تريد حذف هذه المشاركة من المجلس؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            const res = await deleteCommunityPostByModerator(
              postId,
              moderatorEmail,
              accessToken
            );
            setPosts(res.posts);
            if (res.error) {
              setStatusError(res.error);
            }
            void triggerNafsiSoundAndHaptic('alert', 'community');
          })();
        },
      },
    ]);
  };

  const filteredPosts = useMemo<CommunityPost[]>(() => {
    if (filter === 'all') {
      return posts;
    }
    return posts.filter((p) => p.category === filter);
  }, [posts, filter]);

  const formatTime = (iso: string): string => {
    try {
      const d = new Date(iso);
      return `${d.toLocaleDateString('ar-SA')} • ${d.toLocaleTimeString('ar-SA', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    } catch {
      return '';
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { padding: moderateScale(18) }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: colors.primary }]}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>✦ مجلس الفوائد وتطوير التطبيق ✦</Text>
        <Text style={[styles.headerDesc, { color: colors.textSecondary }]}>
          شارك فائدة أو مقترحاً لتطوير المشروع مستقبلاً أو راسل المطور مباشرة
        </Text>
        <View style={[styles.modePill, { backgroundColor: colors.surfaceCard, borderColor: colors.border }]}>
          <Text style={[styles.modePillText, { color: sourceMode === 'cloud' ? colors.secondary : colors.textSecondary }]}>
            {sourceMode === 'cloud'
              ? '● متصل بسحابة نفسي المشتركة'
              : cloudReady
                ? '○ وضع محلي مؤقت (ستتم المزامنة تلقائياً)'
                : '○ وضع محلي على الجهاز'}
          </Text>
        </View>
      </View>

      {banInfo.banned && (
        <View style={[styles.errorBanner, { backgroundColor: colors.surfaceCard, borderColor: '#EF4444' }]}>
          <Text style={[styles.errorText, { color: '#EF4444' }]}>
            {banInfo.reason || 'تم تقييد هذا الجهاز من النشر في المجلس.'}
          </Text>
        </View>
      )}

      {statusError && (
        <View style={[styles.errorBanner, { backgroundColor: colors.surfaceCard, borderColor: colors.accentGold }]}>
          <Text style={[styles.errorText, { color: colors.textPrimary }]}>{statusError}</Text>
        </View>
      )}

      {isAdminModerator && (
        <View style={[styles.modePill, { backgroundColor: colors.surface, borderColor: colors.primary, marginBottom: 12 }]}>
          <Text style={[styles.modePillText, { color: colors.primary }]}>
            {`★ وضع إدارة نفسي مفعّل (${staffRole ?? 'admin'} • ${moderatorEmail}) • الكتم والحذف نشطان`}
          </Text>
        </View>
      )}

      <View style={[styles.composerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.composerTitle, { color: colors.textPrimary }]}>✦ اكتب مشاركةً أو رسالة دعم:</Text>

        <View style={styles.catRow}>
          {(['reflection', 'suggestion', 'support'] as PostCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const accent = colors[meta.colorKey];
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? accent : colors.surfaceCard,
                    borderColor: active ? accent : colors.border,
                  },
                ]}
                onPress={() => {
                  void triggerNafsiSoundAndHaptic('tap', 'community');
                  setSelectedCategory(cat);
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.catChipText,
                    { color: active ? (isDark ? '#06140E' : '#FFFFFF') : colors.textPrimary },
                  ]}
                >
                  {`${meta.symbol} ${meta.label}`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInput
          value={authorName}
          onChangeText={setAuthorName}
          placeholder="الاسم أو الكنية (اختياري)..."
          placeholderTextColor={colors.textMuted}
          maxLength={35}
          style={[styles.input, { backgroundColor: colors.surfaceCard, borderColor: colors.border, color: colors.textPrimary }]}
          textAlign="right"
        />

        <TextInput
          value={messageText}
          onChangeText={setMessageText}
          placeholder="اكتب فائدةً قرآنية أو اقتراحاً أو صف أي خطأ واجهته..."
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={400}
          style={[styles.textArea, { backgroundColor: colors.surfaceCard, borderColor: colors.border, color: colors.textPrimary }]}
          textAlign="right"
          textAlignVertical="top"
        />

        <View style={styles.composerActions}>
          <TouchableOpacity
            style={[
              styles.sendButton,
              { backgroundColor: messageText.trim().length > 0 && !banInfo.banned ? colors.primary : colors.surfaceCard },
            ]}
            onPress={() => void handleSendPost()}
            disabled={messageText.trim().length === 0 || isSending || banInfo.banned}
            activeOpacity={0.82}
          >
            <Text
              style={[
                styles.sendButtonText,
                { color: messageText.trim().length > 0 && !banInfo.banned ? (isDark ? '#06140E' : '#FFFFFF') : colors.textMuted },
              ]}
            >
              {isSending ? 'جارٍ الإرسال...' : '✦ نشر المشاركة'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.emailButton, { backgroundColor: colors.surfaceCard, borderColor: colors.secondary }]}
            onPress={() => void handleDirectEmailSupport()}
            activeOpacity={0.8}
          >
            <Text style={[styles.emailButtonText, { color: colors.secondary }]}>
              ❖ مراسلة المطور مباشرة
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.filterHeader}>
        <TouchableOpacity
          onPress={() => {
            void triggerNafsiSoundAndHaptic('tap', 'community');
            void loadPosts();
          }}
          activeOpacity={0.75}
        >
          <Text style={[styles.refreshText, { color: colors.primary }]}>↻ تحديث</Text>
        </TouchableOpacity>
        <Text style={[styles.feedTitle, { color: colors.textPrimary }]}>
          {`❖ المشاركات (${filteredPosts.length})`}
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {[
          { key: 'all' as FilterType, label: 'الكل' },
          { key: 'reflection' as FilterType, label: '✦ الفوائد' },
          { key: 'suggestion' as FilterType, label: '❖ المقترحات' },
          { key: 'support' as FilterType, label: '◈ الدعم الفني' },
        ].map((f) => {
          const active = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? colors.secondary : colors.surfaceCard,
                  borderColor: active ? colors.secondary : colors.border,
                },
              ]}
              onPress={() => {
                void triggerNafsiSoundAndHaptic('tap', 'community');
                setFilter(f.key);
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterChipText, { color: active ? (isDark ? '#06140E' : '#FFFFFF') : colors.textPrimary }]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      ) : filteredPosts.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.primary }]}>✦ لا توجد مشاركات في هذا القسم بعد ✦</Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            كن أول من يكتب خاطرةً طيبةً أو اقتراحاً لتطوير تطبيق «نفسي».
          </Text>
        </View>
      ) : (
        filteredPosts.map((post) => {
          const meta = CATEGORY_META[post.category];
          const accent = colors[meta.colorKey];
          return (
            <View
              key={post.id}
              style={[
                styles.postCard,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRightColor: accent },
              ]}
            >
              <View style={styles.postHeader}>
                <View style={[styles.postBadge, { backgroundColor: colors.surfaceCard, borderColor: accent }]}>
                  <Text style={[styles.postBadgeText, { color: accent }]}>{`${meta.symbol} ${meta.label}`}</Text>
                </View>
                <View style={styles.authorActionRow}>
                  {isAdminModerator && (
                    <>
                      <TouchableOpacity
                        style={[
                          styles.muteChip,
                          { backgroundColor: colors.surfaceCard, borderColor: '#EF4444' },
                        ]}
                        onPress={() => handleDeletePost(post.id)}
                        activeOpacity={0.8}
                      >
                        <Text style={[styles.muteChipText, { color: '#EF4444' }]}>حذف</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.muteChip,
                          {
                            backgroundColor: mutedParticipants[post.authorName] ? colors.primary : colors.surfaceCard,
                            borderColor: colors.primary,
                          },
                        ]}
                        onPress={() => handleToggleMute(post.authorName)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.muteChipText,
                            { color: mutedParticipants[post.authorName] ? (isDark ? '#06140E' : '#FFFFFF') : colors.primary },
                          ]}
                        >
                          {mutedParticipants[post.authorName] ? 'فك الكتم' : 'كتم'}
                        </Text>
                      </TouchableOpacity>
                    </>
                  )}
                  <Text style={[styles.postAuthor, { color: colors.textPrimary }]}>{post.authorName}</Text>
                </View>
              </View>
              <Text style={[styles.postBody, { color: colors.textPrimary }]}>{post.message}</Text>
              <View style={styles.postFooter}>
                <Text style={[styles.syncTag, { color: post.syncedToCloud ? colors.secondary : colors.textMuted }]}>
                  {post.syncedToCloud ? '● سحابي مشترك' : '○ محفوظ محلياً'}
                </Text>
                <Text style={[styles.postDate, { color: colors.textSecondary }]}>{formatTime(post.createdAt)}</Text>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 34 },
  headerCard: { borderRadius: 20, borderWidth: 1.5, padding: 16, alignItems: 'center', marginBottom: 12 },
  headerTitle: { fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  headerDesc: { fontSize: 12, textAlign: 'center', lineHeight: 20, marginBottom: 10 },
  modePill: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 6 },
  modePillText: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  errorBanner: { borderRadius: 12, borderWidth: 1, padding: 10, marginBottom: 12 },
  errorText: { fontSize: 12, textAlign: 'center', lineHeight: 19 },
  composerCard: { borderRadius: 18, borderWidth: 1.2, padding: 14, marginBottom: 16 },
  composerTitle: { fontSize: 14, fontWeight: '700', textAlign: 'right', marginBottom: 10 },
  catRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  catChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, borderWidth: 1 },
  catChipText: { fontSize: 11, fontWeight: '700' },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, marginBottom: 8 },
  textArea: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, minHeight: 78, marginBottom: 10 },
  composerActions: { flexDirection: 'row-reverse', gap: 8 },
  sendButton: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  sendButtonText: { fontSize: 13, fontWeight: '700' },
  emailButton: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1.2, alignItems: 'center' },
  emailButtonText: { fontSize: 12, fontWeight: '700' },
  filterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  feedTitle: { fontSize: 15, fontWeight: '700' },
  refreshText: { fontSize: 13, fontWeight: '700' },
  filterRow: { flexDirection: 'row-reverse', paddingBottom: 12 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1, marginLeft: 8 },
  filterChipText: { fontSize: 12, fontWeight: '700' },
  loadingBox: { paddingVertical: 20, alignItems: 'center' },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 20, alignItems: 'center' },
  emptyTitle: { fontSize: 15, fontWeight: '700', marginBottom: 4, textAlign: 'center' },
  emptyDesc: { fontSize: 12, textAlign: 'center', lineHeight: 19 },
  postCard: { borderRadius: 16, borderWidth: 1, borderRightWidth: 4, padding: 14, marginBottom: 10 },
  postHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  authorActionRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  muteChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  muteChipText: { fontSize: 10, fontWeight: '700' },
  postAuthor: { fontSize: 14, fontWeight: '700' },
  postBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
  postBadgeText: { fontSize: 10, fontWeight: '700' },
  postBody: { fontSize: 14, textAlign: 'right', lineHeight: 22, marginBottom: 8 },
  postFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  postDate: { fontSize: 11 },
  syncTag: { fontSize: 11, fontWeight: '600' },
});
