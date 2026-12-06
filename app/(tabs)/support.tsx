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

  const { data: messages = [], isLoading } = useQuery({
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
        { event: '*', schema: 'public', table: NAFSI_CLOUD_TABLES.communityPosts },
        () => {
          void qc.invalidateQueries({ queryKey: ['support_tickets'] });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [qc]);

  const handleSend = async (): Promise<void> => {
    const textToSend = messageText.trim();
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
      setMessageText('');
      setReplyTargetTag(null);
      setStatusNote('تم الإرسال بنجاح ✓');
      setTimeout(() => setStatusNote(null), 2500);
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
              setStatusNote('تم تقييد الجهاز.');
            }
          })();
        },
      },
    ]);
  };

  const quickReplies = isStaff ? STAFF_QUICK_REPLIES : USER_QUICK_REPLIES;
  const pageBg = isDark ? colors.background : '#F5F6FA';
  const cardBg = isDark ? colors.surface : '#FFFFFF';

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: pageBg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* شريط الرأس الأبيض النظيف مثل محادثة القاضي/الدعم في WePlay */}
        <View
          style={{
            backgroundColor: cardBg,
            borderBottomColor: isDark ? colors.border : '#EEF2F7',
            borderBottomWidth: 1,
          }}
          className="flex-row-reverse items-center justify-between px-4 py-3"
        >
          <View className="flex-row-reverse items-center gap-2">
            <View
              style={{ backgroundColor: isDark ? colors.surfaceCard : '#E0F2FE' }}
              className="w-8 h-8 rounded-full items-center justify-center"
            >
              <Headphones size={16} color="#0EA5E9" />
            </View>
            <View className="items-end">
              <Text style={{ color: colors.textPrimary }} className="text-sm font-bold">
                فريق دعم نفسي
              </Text>
              <Text style={{ color: colors.textSecondary }} className="text-[10px]">
                {isStaff
                  ? `وضع الإدارة (${staffRole === 'owner' ? 'المالك' : 'المشرف'})`
                  : 'محصور لخدمة العملاء والتطوير فقط'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => {
              void playNafsiInteraction('navigate');
              void Linking.openURL(
                `mailto:${CLOUD_CONFIG.developerEmail}?subject=${encodeURIComponent('دعم تطبيق نفسي')}`
              ).catch(() => undefined);
            }}
            activeOpacity={0.8}
            style={{ backgroundColor: isDark ? colors.surfaceCard : '#F1F5F9' }}
            className="flex-row-reverse items-center gap-1 px-3 py-1.5 rounded-full"
          >
            <Mail size={13} color="#0EA5E9" />
            <Text style={{ color: '#0EA5E9' }} className="text-[11px] font-bold">
              البريد
            </Text>
          </TouchableOpacity>
        </View>

        {/* منطقة المحادثة الوسطى */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 14, gap: 10 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {isBanned && (
            <View className="bg-red-50 rounded-2xl p-3">
              <Text className="text-xs text-red-600 text-right font-bold">
                {banReason || 'تم تقييد هذا الجهاز من إرسال رسائل الدعم.'}
              </Text>
            </View>
          )}

          {statusNote && (
            <View className="self-center bg-slate-200/80 px-3 py-1 rounded-full">
              <Text className="text-[11px] text-slate-700 font-semibold">{statusNote}</Text>
            </View>
          )}

          {/* رسالة ترحيبية رسمية مشابهة لتنسيق البطاقة في WePlay */}
          <View
            style={{ backgroundColor: cardBg }}
            className="rounded-2xl p-3.5 self-end max-w-[90%]"
          >
            <View className="flex-row-reverse items-center gap-1.5 mb-1">
              <ShieldCheck size={14} color="#0EA5E9" />
              <Text style={{ color: '#0EA5E9' }} className="text-xs font-bold">
                قناة الدعم الرسمية
              </Text>
            </View>
            <Text style={{ color: colors.textPrimary }} className="text-xs text-right leading-5">
              أهلاً بك! هذه القناة محصورة للتواصل المباشر مع المالك والمشرفين لحل المشاكل أو استقبال مقترحات التطوير (يُمنع الدردشة العامة أو التعارف).
            </Text>
          </View>

          {isLoading ? (
            <ActivityIndicator size="small" color="#0EA5E9" />
          ) : (
            messages.map((msg) => {
              const timeLabel = (() => {
                try {
                  return new Date(msg.createdAt).toLocaleTimeString('ar-SA', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                } catch {
                  return '';
                }
              })();

              return (
                <View key={msg.id} className="gap-1.5">
                  {timeLabel ? (
                    <View className="self-center bg-slate-200/70 px-2.5 py-0.5 rounded-full">
                      <Text className="text-[10px] text-slate-500">{timeLabel}</Text>
                    </View>
                  ) : null}

                  <View
                    style={{
                      backgroundColor: msg.isStaffReply
                        ? cardBg
                        : isDark
                          ? colors.surfaceCard
                          : '#E0F2FE',
                    }}
                    className={`rounded-2xl p-3.5 max-w-[88%] ${
                      msg.isStaffReply ? 'self-end' : 'self-start'
                    }`}
                  >
                    <View className="flex-row-reverse items-center justify-between gap-3 mb-1">
                      <Text
                        style={{
                          color: msg.isStaffReply ? '#0EA5E9' : colors.textSecondary,
                        }}
                        className="text-[11px] font-bold"
                      >
                        {msg.authorName}
                      </Text>

                      {isStaff && (
                        <View className="flex-row gap-2">
                          {!msg.isStaffReply && msg.ticketTag ? (
                            <TouchableOpacity
                              onPress={() => setReplyTargetTag(msg.ticketTag)}
                              className="flex-row-reverse items-center gap-0.5"
                            >
                              <Reply size={12} color="#0EA5E9" />
                              <Text className="text-[10.5px] font-bold text-sky-500">رد</Text>
                            </TouchableOpacity>
                          ) : null}
                          {msg.senderDeviceId ? (
                            <TouchableOpacity onPress={() => handleBanDevice(msg)}>
                              <Ban size={12} color="#F97316" />
                            </TouchableOpacity>
                          ) : null}
                          <TouchableOpacity onPress={() => handleDelete(msg)}>
                            <Trash2 size={12} color="#EF4444" />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>

                    <Text
                      style={{ color: colors.textPrimary }}
                      className="text-xs text-right leading-5"
                    >
                      {msg.cleanMessage}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* الشريط السفلي المثبت: ردود سريعة أفقية + خانة كتابة دائرية مثل WePlay */}
        <View
          style={{
            backgroundColor: cardBg,
            borderTopColor: isDark ? colors.border : '#EEF2F7',
            borderTopWidth: 1,
          }}
          className="px-3 pt-2.5 pb-2 gap-2"
        >
          {isStaff && replyTargetTag && (
            <View className="flex-row items-center justify-between bg-sky-50 rounded-xl px-3 py-1">
              <TouchableOpacity onPress={() => setReplyTargetTag(null)}>
                <Text className="text-[11px] font-bold text-red-500">إلغاء</Text>
              </TouchableOpacity>
              <Text className="text-[11px] font-bold text-sky-600">
                {`الرد المباشر على #${replyTargetTag}`}
              </Text>
            </View>
          )}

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
                  backgroundColor: isDark ? colors.surfaceCard : '#F8FAFC',
                  borderColor: isDark ? colors.border : '#E2E8F0',
                  borderWidth: 1,
                }}
                className="px-3 py-1.5 rounded-full"
              >
                <Text style={{ color: colors.textPrimary }} className="text-[11px] font-semibold">
                  {qr}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => void handleSend()}
              disabled={!messageText.trim() || isSending || isBanned}
              activeOpacity={0.85}
              style={{
                backgroundColor:
                  messageText.trim() && !isBanned ? '#0EA5E9' : isDark ? colors.surfaceCard : '#E2E8F0',
              }}
              className="w-10 h-10 rounded-full items-center justify-center"
            >
              {isSending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Send
                  size={17}
                  color={messageText.trim() && !isBanned ? '#FFFFFF' : colors.textMuted}
                />
              )}
            </TouchableOpacity>

            <TextInput
              value={messageText}
              onChangeText={setMessageText}
              placeholder="اكتب رسالتك لفريق الدعم..."
              placeholderTextColor={colors.textMuted}
              maxLength={400}
              style={{
                backgroundColor: isDark ? colors.surfaceCard : '#F1F5F9',
                color: colors.textPrimary,
              }}
              className="flex-1 rounded-full px-4 py-2.5 text-xs text-right"
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
