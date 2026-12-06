import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  Headphones,
  Mail,
  Reply,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { CLOUD_CONFIG, NAFSI_CLOUD_TABLES } from '../../src/config/cloudConfig';
import { useAuthStore } from '../../src/store/useAuthStore';
import { supabase } from '../../src/lib/supabase';
import { playNafsiInteraction } from '../../src/services/soundEngine';
import {
  STAFF_QUICK_REPLIES,
  type SupportTicketMessage,
  USER_QUICK_REPLIES,
  banDeviceByStaff,
  deleteSupportTicketByStaff,
  fetchPrivateSupportMessages,
  getOrCreateSupportTicketTag,
  submitSupportMessage,
} from '../../src/services/supportService';

export default function SupportTab(): React.JSX.Element {
  const { colors, isDark } = useTheme();
  const qc = useQueryClient();

  const user = useAuthStore((s) => s.user);
  const session = useAuthStore((s) => s.session);
  const displayName = useAuthStore((s) => s.displayName);
  const staffRole = useAuthStore((s) => s.staffRole);
  const deviceId = useAuthStore((s) => s.deviceId);
  const isBanned = useAuthStore((s) => s.isBanned);
  const banReason = useAuthStore((s) => s.banReason);

  const isStaff = staffRole === 'owner' || staffRole === 'moderator';
  const [ticketTag, setTicketTag] = useState<string>('');
  const [messageText, setMessageText] = useState<string>('');
  const [replyTargetTag, setReplyTargetTag] = useState<string | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    void getOrCreateSupportTicketTag(user?.id, deviceId).then(setTicketTag);
  }, [user?.id, deviceId]);

  const {
    data: messages = [],
    isLoading,
  } = useQuery({
    queryKey: ['support_tickets', ticketTag, staffRole],
    enabled: Boolean(ticketTag),
    queryFn: () =>
      fetchPrivateSupportMessages({
        myTicketTag: ticketTag,
        staffRole,
      }),
  });

  useEffect(() => {
    const channel = supabase
      .channel('nafsi-support-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: NAFSI_CLOUD_TABLES.communityPosts,
        },
        () => {
          void qc.invalidateQueries({ queryKey: ['support_tickets'] });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc]);

  const handleSend = async (presetText?: string): Promise<void> => {
    const textToSend = (presetText ?? messageText).trim();
    if (!textToSend || isSending || isBanned || !ticketTag) return;

    setIsSending(true);
    setStatusNote(null);
    const res = await submitSupportMessage({
      authorName: displayName,
      message: textToSend,
      myTicketTag: ticketTag,
      deviceId,
      staffRole,
      replyToTag: isStaff ? replyTargetTag : null,
    });
    setIsSending(false);

    if (res.ok) {
      void playNafsiInteraction('send');
      if (!presetText) setMessageText('');
      setReplyTargetTag(null);
      setStatusNote('تم إرسال رسالتك إلى فريق الدعم بنجاح.');
      void qc.invalidateQueries({ queryKey: ['support_tickets'] });
    } else {
      void playNafsiInteraction('wrong');
      setStatusNote(res.error ?? 'تعذر الإرسال.');
    }
  };

  const handleDelete = (msg: SupportTicketMessage): void => {
    if (!isStaff) return;
    Alert.alert('حذف الرسالة', 'هل تريد حذف هذه الرسالة من سجل الدعم؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            const ok = await deleteSupportTicketByStaff(
              msg.id,
              staffRole,
              session?.access_token
            );
            if (ok) {
              void playNafsiInteraction('alert');
              void qc.invalidateQueries({ queryKey: ['support_tickets'] });
            }
          })();
        },
      },
    ]);
  };

  const handleBanDevice = (msg: SupportTicketMessage): void => {
    if (!isStaff || !msg.senderDeviceId) return;
    const dev = msg.senderDeviceId;
    Alert.alert('حظر الجهاز', 'هل تريد حظر هذا الجهاز من التواصل والمجالس؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حظر',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            const ok = await banDeviceByStaff(
              dev,
              'مخالفة ضوابط خدمة الدعم',
              staffRole,
              session?.access_token
            );
            if (ok) {
              void playNafsiInteraction('alert');
              setStatusNote('تم تقييد الجهاز في قائمة المحظورين.');
            }
          })();
        },
      },
    ]);
  };

  const quickReplies = isStaff ? STAFF_QUICK_REPLIES : USER_QUICK_REPLIES;
  const activeBtnText = isDark ? '#050914' : '#FFFFFF';

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 34, gap: 12 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row-reverse items-center justify-between">
            <View className="flex-row-reverse items-center gap-2">
              <Headphones size={22} color={colors.secondary} />
              <Text style={{ color: colors.primary }} className="text-xl font-bold">
                الدعم وخدمة المستفيدين
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => {
                void playNafsiInteraction('navigate');
                void Linking.openURL(
                  `mailto:${CLOUD_CONFIG.developerEmail}?subject=${encodeURIComponent('دعم تطبيق نفسي')}`
                ).catch(() => undefined);
              }}
              activeOpacity={0.8}
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="flex-row-reverse items-center gap-1.5 px-3 py-1.5 rounded-full"
            >
              <Mail size={13} color={colors.secondary} />
              <Text style={{ color: colors.secondary }} className="text-xs font-bold">
                البريد
              </Text>
            </TouchableOpacity>
          </View>

          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: isStaff ? colors.primary : colors.border,
              borderWidth: 1.2,
            }}
            className="rounded-2xl p-3.5 items-end gap-1"
          >
            {isStaff ? (
              <View className="flex-row-reverse items-center gap-2">
                <ShieldCheck size={16} color={colors.primary} />
                <Text style={{ color: colors.primary }} className="text-xs font-bold">
                  {`لوحة الإدارة (${staffRole === 'owner' ? 'المالك' : 'المشرف'}) — تذاكر المستفيدين`}
                </Text>
              </View>
            ) : (
              <Text style={{ color: colors.textSecondary }} className="text-xs text-right leading-5">
                قناة خاصة للتواصل المباشر مع المالك والمشرفين فقط (محصور لخدمة الدعم وتطوير التطبيق، ويُمنع فيها التعارف أو الدردشة العامة).
              </Text>
            )}
          </View>

          {isBanned && (
            <View
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: '#EF4444',
                borderWidth: 1,
              }}
              className="rounded-xl p-3"
            >
              <Text style={{ color: '#EF4444' }} className="text-xs text-right font-bold">
                {banReason || 'تم تقييد هذا الجهاز من إرسال رسائل الدعم.'}
              </Text>
            </View>
          )}

          {statusNote && (
            <View
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: colors.secondary,
                borderWidth: 1,
              }}
              className="rounded-xl p-2.5"
            >
              <Text style={{ color: colors.secondary }} className="text-xs text-right font-bold">
                {statusNote}
              </Text>
            </View>
          )}

          <View
            style={{
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1.2,
            }}
            className="rounded-3xl p-4 gap-2.5"
          >
            {isStaff && replyTargetTag && (
              <View
                style={{ backgroundColor: colors.surfaceCard }}
                className="flex-row items-center justify-between rounded-xl px-3 py-1.5"
              >
                <TouchableOpacity onPress={() => setReplyTargetTag(null)}>
                  <Text style={{ color: '#EF4444' }} className="text-xs font-bold">
                    إلغاء الرد
                  </Text>
                </TouchableOpacity>
                <Text style={{ color: colors.primary }} className="text-xs font-bold">
                  {`الرد المباشر على التذكرة #${replyTargetTag}`}
                </Text>
              </View>
            )}

            <Text style={{ color: colors.textSecondary }} className="text-[11px] font-bold text-right">
              ردود سريعة (اضغط للتعبئة السريعة):
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, flexDirection: 'row-reverse' }}
            >
              {quickReplies.map((qr) => (
                <TouchableOpacity
                  key={qr}
                  onPress={() => {
                    void playNafsiInteraction('navigate');
                    setMessageText(qr);
                  }}
                  activeOpacity={0.8}
                  style={{
                    backgroundColor: colors.surfaceCard,
                    borderColor: colors.border,
                    borderWidth: 1,
                  }}
                  className="px-3 py-1.5 rounded-full"
                >
                  <Text style={{ color: colors.primary }} className="text-[11px] font-bold">
                    {qr}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TextInput
              value={messageText}
              onChangeText={setMessageText}
              placeholder={
                isStaff
                  ? 'اكتب رد الإدارة أو اختر من الردود السريعة...'
                  : 'اكتب استفسارك أو مقترحك لفريق التطوير...'
              }
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={400}
              style={{
                backgroundColor: colors.surfaceCard,
                borderColor: colors.border,
                borderWidth: 1,
                color: colors.textPrimary,
                minHeight: 74,
              }}
              className="rounded-2xl p-3 text-xs text-right"
              textAlignVertical="top"
            />

            <TouchableOpacity
              onPress={() => void handleSend()}
              disabled={!messageText.trim() || isSending || isBanned}
              activeOpacity={0.85}
              style={{
                backgroundColor:
                  messageText.trim() && !isBanned ? colors.primary : colors.surfaceCard,
              }}
              className="py-3 rounded-2xl flex-row-reverse items-center justify-center gap-2"
            >
              {isSending ? (
                <ActivityIndicator size="small" color={activeBtnText} />
              ) : (
                <>
                  <Send
                    size={16}
                    color={messageText.trim() && !isBanned ? activeBtnText : colors.textMuted}
                  />
                  <Text
                    style={{
                      color:
                        messageText.trim() && !isBanned ? activeBtnText : colors.textMuted,
                    }}
                    className="text-xs font-bold"
                  >
                    {isStaff && replyTargetTag ? 'إرسال الرد للمستفيد' : 'إرسال لفريق الدعم'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <Text style={{ color: colors.textPrimary }} className="text-sm font-bold text-right">
            {isStaff
              ? `الرسائل الواردة (${messages.length})`
              : `تذاكرك الخاصة وردود الإدارة (${messages.length})`}
          </Text>

          {isLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : messages.length === 0 ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
              }}
              className="rounded-2xl p-5 items-center"
            >
              <Text style={{ color: colors.textSecondary }} className="text-xs text-center">
                لا توجد رسائل دعم بعد؛ اكتب استفسارك أو اختر رداً سريعاً بالأعلى.
              </Text>
            </View>
          ) : (
            messages.map((msg) => (
              <View
                key={msg.id}
                style={{
                  backgroundColor: colors.surface,
                  borderColor: msg.isStaffReply ? colors.primary : colors.border,
                  borderRightColor: msg.isStaffReply ? colors.primary : colors.secondary,
                  borderWidth: 1,
                  borderRightWidth: 4,
                }}
                className="rounded-2xl p-3.5 items-end gap-1.5"
              >
                <View className="w-full flex-row items-center justify-between">
                  <View className="flex-row gap-2">
                    {isStaff && !msg.isStaffReply && msg.ticketTag ? (
                      <TouchableOpacity
                        onPress={() => setReplyTargetTag(msg.ticketTag)}
                        className="flex-row-reverse items-center gap-1"
                      >
                        <Reply size={13} color={colors.primary} />
                        <Text style={{ color: colors.primary }} className="text-[11px] font-bold">
                          رد
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    {isStaff && msg.senderDeviceId ? (
                      <TouchableOpacity
                        onPress={() => handleBanDevice(msg)}
                        className="flex-row-reverse items-center gap-1"
                      >
                        <Ban size={13} color="#FB923C" />
                        <Text style={{ color: '#FB923C' }} className="text-[11px] font-bold">
                          حظر
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    {isStaff ? (
                      <TouchableOpacity onPress={() => handleDelete(msg)}>
                        <Trash2 size={13} color="#EF4444" />
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  <Text
                    style={{ color: msg.isStaffReply ? colors.primary : colors.textPrimary }}
                    className="text-xs font-bold"
                  >
                    {msg.authorName}
                  </Text>
                </View>

                <Text style={{ color: colors.textPrimary }} className="text-xs text-right leading-5">
                  {msg.cleanMessage}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
