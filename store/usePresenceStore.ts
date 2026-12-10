import type { RealtimeChannel } from '@supabase/supabase-js';
import { AppState, Platform, type AppStateStatus } from 'react-native';
import { create } from 'zustand';
import { PRESENCE_ENGINE_CONFIG } from '@/constants/config';
import { supabase } from '@/lib/supabase';
import type {
  PresenceStoreState,
  RoomParticipantPresence,
} from '@/types/nafsi';

let activeChannel: RealtimeChannel | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let lastTrackSentAt = 0;
let heartbeatTickCount = 0;
const heartbeatSeenMap = new Map<string, number>();

let activeMeta: {
  roomId: string;
  userId: string;
  displayName: string;
  deviceId: string;
  seatIndex: number | null;
} | null = null;

function clearHeartbeatTimer(): void {
  if (heartbeatTimer !== null) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}

async function syncDbParticipantUpsert(payload: {
  roomId: string;
  userId: string;
  displayName: string;
  deviceId: string;
  seatIndex: number | null;
}): Promise<void> {
  try {
    await supabase.from('room_participants').upsert(
      {
        room_id: payload.roomId,
        user_id: payload.userId,
        display_name: payload.displayName,
        device_id: payload.deviceId,
        seat_index: payload.seatIndex,
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: 'room_id,user_id' }
    );
  } catch {
    // تجاهل صامت عند عدم الاتصال
  }
}

async function syncDbParticipantDelete(
  roomId: string,
  userId: string
): Promise<void> {
  try {
    await supabase
      .from('room_participants')
      .delete()
      .eq('room_id', roomId)
      .eq('user_id', userId);
  } catch {
    // تنظيف مرن بدون تعليق
  }
}

function parsePresenceEntries(
  rawState: Record<string, unknown[]>
): RoomParticipantPresence[] {
  const now = Date.now();
  const list: RoomParticipantPresence[] = [];

  for (const key of Object.keys(rawState)) {
    const entries = rawState[key];
    if (!Array.isArray(entries) || entries.length === 0) continue;

    const latest = entries[entries.length - 1];
    if (typeof latest !== 'object' || latest === null) continue;

    const record = latest as Record<string, unknown>;
    const userId = typeof record.userId === 'string' ? record.userId : key;
    const displayName =
      typeof record.displayName === 'string' ? record.displayName : 'مشارك';
    const seatIndex =
      typeof record.seatIndex === 'number' ? record.seatIndex : null;
    const deviceId =
      typeof record.deviceId === 'string' ? record.deviceId : '';
    const initialBeat =
      typeof record.lastHeartbeatAt === 'number'
        ? record.lastHeartbeatAt
        : now;

    const seenAt = Math.max(initialBeat, heartbeatSeenMap.get(userId) ?? 0);
    heartbeatSeenMap.set(userId, seenAt);

    if (now - seenAt <= PRESENCE_ENGINE_CONFIG.ghostTimeoutMs) {
      list.push({
        userId,
        displayName,
        seatIndex,
        deviceId,
        lastHeartbeatAt: seenAt,
      });
    }
  }

  return list;
}

export const usePresenceStore = create<PresenceStoreState>()((set, get) => ({
  activeRoomId: null,
  activeSeatIndex: null,
  connectionStatus: 'idle',
  roomParticipants: [],
  onlineCount: 0,
  lastHeartbeatAt: null,
  lastCleanupReason: null,

  joinRoomPresence: async ({
    roomId,
    userId,
    displayName,
    deviceId,
    seatIndex = null,
  }) => {
    await get().leaveRoomPresence('تبديل الغرفة');

    heartbeatSeenMap.clear();
    heartbeatTickCount = 0;

    activeMeta = {
      roomId,
      userId,
      displayName,
      deviceId,
      seatIndex,
    };

    set({
      activeRoomId: roomId,
      activeSeatIndex: seatIndex,
      connectionStatus: 'connecting',
      lastCleanupReason: null,
    });

    const channel = supabase.channel(`room-presence:${roomId}`, {
      config: {
        presence: {
          key: userId,
        },
      },
    });

    activeChannel = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        if (activeChannel !== channel) return;
        const state = channel.presenceState() as Record<string, unknown[]>;
        const participants = parsePresenceEntries(state);
        set({
          roomParticipants: participants,
          onlineCount: participants.length,
        });
      })
      .on('broadcast', { event: 'hb' }, ({ payload }) => {
        if (activeChannel !== channel) return;
        const data = payload as { userId?: string; ts?: number };
        if (typeof data.userId === 'string' && typeof data.ts === 'number') {
          heartbeatSeenMap.set(data.userId, data.ts);
        }
      });

    channel.subscribe((status) => {
      if (activeChannel !== channel) return;

      if (status === 'SUBSCRIBED') {
        const now = Date.now();
        lastTrackSentAt = now;
        heartbeatSeenMap.set(userId, now);

        void channel.track({
          userId,
          displayName,
          seatIndex,
          deviceId,
          lastHeartbeatAt: now,
        });
        void syncDbParticipantUpsert({
          roomId,
          userId,
          displayName,
          deviceId,
          seatIndex,
        });
        set({
          connectionStatus: 'connected',
          lastHeartbeatAt: now,
        });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        set({ connectionStatus: 'reconnecting' });
      }
    });

    // إرسال نبض الحياة عبر Broadcast دون استهلاك حد Presence (5 تحديثات/30 ثانية)
    heartbeatTimer = setInterval(() => {
      if (!activeChannel || activeChannel !== channel || !activeMeta) {
        clearHeartbeatTimer();
        return;
      }

      const now = Date.now();
      const metaSnapshot = activeMeta;
      heartbeatSeenMap.set(metaSnapshot.userId, now);
      heartbeatTickCount += 1;

      void channel.send({
        type: 'broadcast',
        event: 'hb',
        payload: { userId: metaSnapshot.userId, ts: now },
      });

      if (heartbeatTickCount % 2 === 0) {
        void syncDbParticipantUpsert(metaSnapshot);
      }

      const filtered = get()
        .roomParticipants.map((p) => ({
          ...p,
          lastHeartbeatAt: Math.max(
            p.lastHeartbeatAt,
            heartbeatSeenMap.get(p.userId) ?? 0
          ),
        }))
        .filter(
          (p) => now - p.lastHeartbeatAt <= PRESENCE_ENGINE_CONFIG.ghostTimeoutMs
        );

      set({
        lastHeartbeatAt: now,
        roomParticipants: filtered,
        onlineCount: filtered.length,
      });
    }, PRESENCE_ENGINE_CONFIG.heartbeatIntervalMs);
  },

  updateSeatInPresence: async (seatIndex) => {
    if (!activeChannel || !activeMeta) return;
    activeMeta = {
      ...activeMeta,
      seatIndex,
    };
    const now = Date.now();
    set({ activeSeatIndex: seatIndex, lastHeartbeatAt: now });

    // حارس يمنع إغلاق القناة إذا نقر المستخدم بسرعة متتالية على المقاعد
    if (now - lastTrackSentAt >= 6500) {
      lastTrackSentAt = now;
      await activeChannel.track({
        userId: activeMeta.userId,
        displayName: activeMeta.displayName,
        seatIndex,
        deviceId: activeMeta.deviceId,
        lastHeartbeatAt: now,
      });
    }

    await syncDbParticipantUpsert(activeMeta);
  },

  leaveRoomPresence: async (reason = 'مغادرة يدوية') => {
    clearHeartbeatTimer();
    heartbeatSeenMap.clear();
    heartbeatTickCount = 0;

    const channelToClean = activeChannel;
    const metaToClean = activeMeta;

    activeChannel = null;
    activeMeta = null;

    set({
      activeRoomId: null,
      activeSeatIndex: null,
      connectionStatus: 'idle',
      roomParticipants: [],
      onlineCount: 0,
      lastCleanupReason: reason,
    });

    if (channelToClean) {
      try {
        await channelToClean.untrack();
      } catch {
        // تجاهل آمن
      }
      try {
        await supabase.removeChannel(channelToClean);
      } catch {
        // تنظيف القناة بصمت
      }
    }

    if (metaToClean) {
      await syncDbParticipantDelete(metaToClean.roomId, metaToClean.userId);
    }
  },

  initializePresenceLifecycle: () => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        if (activeChannel || activeMeta) {
          void get().leaveRoomPresence(
            'تمت مغادرة المجلس تلقائياً عند تصغير التطبيق'
          );
        }
      }
    };

    const appStateSubscription = AppState.addEventListener(
      'change',
      handleAppStateChange
    );

    let removeWebListeners: (() => void) | null = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const handleWebExit = () => {
        if (activeChannel || activeMeta) {
          void get().leaveRoomPresence('إغلاق نافذة المتصفح');
        }
      };
      window.addEventListener('beforeunload', handleWebExit);
      window.addEventListener('pagehide', handleWebExit);
      removeWebListeners = () => {
        window.removeEventListener('beforeunload', handleWebExit);
        window.removeEventListener('pagehide', handleWebExit);
      };
    }

    return () => {
      appStateSubscription.remove();
      if (removeWebListeners) {
        removeWebListeners();
      }
      if (activeChannel || activeMeta) {
        void get().leaveRoomPresence('تم إغلاق الجلسة بأمان');
      }
    };
  },
}));
