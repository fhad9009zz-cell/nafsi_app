import { useRouter } from 'expo-router';
import { Radio, Users, Wifi, WifiOff } from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNafsiTheme } from '@/constants/theme';
import { useAuthStore } from '@/store/useAuthStore';
import { usePresenceStore } from '@/store/usePresenceStore';

const TEST_ROOM_ID = 'nafsi-phase1-presence-check';

export default function MajalisTab() {
  const theme = useNafsiTheme();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const deviceId = useAuthStore((s) => s.deviceId);

  const activeRoomId = usePresenceStore((s) => s.activeRoomId);
  const connectionStatus = usePresenceStore((s) => s.connectionStatus);
  const onlineCount = usePresenceStore((s) => s.onlineCount);
  const roomParticipants = usePresenceStore((s) => s.roomParticipants);
  const lastHeartbeatAt = usePresenceStore((s) => s.lastHeartbeatAt);
  const lastCleanupReason = usePresenceStore((s) => s.lastCleanupReason);
  const joinRoomPresence = usePresenceStore((s) => s.joinRoomPresence);
  const leaveRoomPresence = usePresenceStore((s) => s.leaveRoomPresence);

  const isInRoom = activeRoomId === TEST_ROOM_ID;

  const handleTogglePresence = async () => {
    if (isInRoom) {
      await leaveRoomPresence('خروج يدوي من مجلس الاختبار');
      return;
    }

    const effectiveUserId = user?.id ?? `guest-${deviceId || 'local'}`;
    const effectiveName = profile?.displayName ?? 'ضيف نفسي';

    await joinRoomPresence({
      roomId: TEST_ROOM_ID,
      userId: effectiveUserId,
      displayName: effectiveName,
      deviceId: deviceId || 'local-device',
      seatIndex: 0,
    });
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.background }}
      edges={['top', 'left', 'right']}
    >
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}>
        <View className="flex-row items-center justify-between mb-6">
          <View
            style={{
              backgroundColor:
                connectionStatus === 'connected'
                  ? theme.sageSoftBg
                  : theme.surfaceElevated,
            }}
            className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
          >
            {connectionStatus === 'connected' ? (
              <Wifi size={14} color={theme.sage} />
            ) : (
              <WifiOff size={14} color={theme.textMuted} />
            )}
            <Text
              style={{
                color:
                  connectionStatus === 'connected'
                    ? theme.sage
                    : theme.textMuted,
              }}
              className="text-xs font-bold"
            >
              {connectionStatus === 'connected'
                ? `متصل (${onlineCount})`
                : connectionStatus === 'connecting'
                  ? 'جارٍ الاتصال...'
                  : 'غير منضم'}
            </Text>
          </View>

          <Text
            style={{ color: theme.textPrimary }}
            className="text-2xl font-black"
          >
            المجالس
          </Text>
        </View>

        <View
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
          }}
          className="rounded-3xl border p-5 mb-5"
        >
          <View className="flex-row items-center justify-end gap-2.5 mb-2">
            <Text
              style={{ color: theme.textPrimary }}
              className="text-base font-bold"
            >
              اختبار محرك منع اللاعب الشبح (المرحلة 1)
            </Text>
            <Users size={20} color={theme.sage} />
          </View>

          <Text
            style={{ color: theme.textSecondary }}
            className="text-xs text-right leading-5 mb-4"
          >
            يرسل هذا المحرك نبض اتصال كل 15 ثانية، ويطرد أي جلسة صامتة بعد 35
            ثانية، وينظف المقعد فوراً عند الخروج أو تصغير التطبيق لمنع اللاعب
            الشبح.
          </Text>

          {!user ? (
            <Pressable
              onPress={() => router.push('/auth')}
              style={{ backgroundColor: theme.goldSoftBg }}
              className="rounded-2xl p-3 mb-3 items-center"
            >
              <Text style={{ color: theme.gold }} className="text-xs font-bold">
                ملاحظة: سجّل الدخول بحساب جوجل لتجربة المزامنة الموثقة الكاملة
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => {
              void handleTogglePresence();
            }}
            style={{
              backgroundColor: isInRoom ? theme.coral : theme.sage,
            }}
            className="w-full flex-row items-center justify-center gap-2 rounded-2xl py-3.5 active:opacity-85"
          >
            <Radio size={18} color="#FFFFFF" />
            <Text className="text-white text-sm font-bold">
              {isInRoom
                ? 'مغادرة مجلس الاختبار فوراً'
                : 'دخول مجلس الاختبار الحي (Heartbeat 15s)'}
            </Text>
          </Pressable>

          {lastHeartbeatAt ? (
            <Text
              style={{ color: theme.textMuted }}
              className="text-[11px] text-center mt-3"
            >
              آخر نبض حي:{' '}
              {new Date(lastHeartbeatAt).toLocaleTimeString('ar-SA')}
            </Text>
          ) : null}

          {lastCleanupReason && !isInRoom ? (
            <Text
              style={{ color: theme.gold }}
              className="text-[11px] text-center mt-2 font-semibold"
            >
              حالة التنظيف الأخير: {lastCleanupReason}
            </Text>
          ) : null}
        </View>

        {roomParticipants.length > 0 ? (
          <View
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
            }}
            className="rounded-3xl border p-5"
          >
            <Text
              style={{ color: theme.textPrimary }}
              className="text-sm font-bold text-right mb-3"
            >
              المتواجدون الآن ({roomParticipants.length})
            </Text>
            <View className="gap-2">
              {roomParticipants.map((participant) => (
                <View
                  key={participant.userId}
                  style={{ backgroundColor: theme.surfaceElevated }}
                  className="flex-row items-center justify-between rounded-2xl px-3.5 py-2.5"
                >
                  <Text
                    style={{ color: theme.sage }}
                    className="text-xs font-semibold"
                  >
                    مقعد {participant.seatIndex ?? 0}
                  </Text>
                  <Text
                    style={{ color: theme.textPrimary }}
                    className="text-xs font-bold"
                  >
                    {participant.displayName}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
