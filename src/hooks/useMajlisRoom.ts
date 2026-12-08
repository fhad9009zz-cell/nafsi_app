import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../services/supabaseClient';

export interface MajlisParticipant {
  userId: string;
  displayName: string;
  seatNumber: number;
  role: 'moderator' | 'reciter' | 'listener';
}

export function useMajlisRoom(
  roomId: string,
  userId: string,
  displayName: string,
  seatNumber: number,
  role: 'moderator' | 'reciter' | 'listener'
) {
  const [participants, setParticipants] = useState<MajlisParticipant[]>([]);
  const [speakingUsers, setSpeakingUsers] = useState<Record<string, boolean>>({});

  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscribedRef = useRef(false);
  const lastPresenceUpdateRef = useRef(0);

  const leaveCleanly = useCallback(async () => {
    const ch = channelRef.current;
    subscribedRef.current = false;
    channelRef.current = null;
    if (!ch) return;

    try {
      await ch.untrack();
    } catch {
      // تجاهل أخطاء التنظيف عند انقطاع الشبكة مسبقاً
    }
    await supabase.removeChannel(ch);
  }, []);

  useEffect(() => {
    if (!roomId || !userId || subscribedRef.current) return;
    subscribedRef.current = true;

    const channel = supabase.channel(`majlis:${roomId}`, {
      config: { presence: { key: userId } },
    });
    channelRef.current = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<MajlisParticipant>();
        const activeList: MajlisParticipant[] = [];
        for (const entries of Object.values(state)) {
          if (entries[0]) activeList.push(entries[0]);
        }
        activeList.sort((a, b) => a.seatNumber - b.seatNumber);
        setParticipants(activeList);
      })
      // فصل مؤشرات الصوت السريعة في Broadcast لتجنب حد Presence (5 تحديثات/30 ثانية)
      .on('broadcast', { event: 'speaking' }, ({ payload }) => {
        const { speakerId, isSpeaking } = payload as {
          speakerId: string;
          isSpeaking: boolean;
        };
        setSpeakingUsers((prev) => {
          if (prev[speakerId] === isSpeaking) return prev;
          return { ...prev, [speakerId]: isSpeaking };
        });
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          lastPresenceUpdateRef.current = Date.now();
          await channel.track({ userId, displayName, seatNumber, role });
        }
      });

    // الخروج الفوري أو إعادة المزامنة عند وضع التطبيق بالخلفية لمنع الأشباح
    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        void channel.untrack();
      } else if (state === 'active') {
        const now = Date.now();
        if (now - lastPresenceUpdateRef.current >= 6500) {
          lastPresenceUpdateRef.current = now;
          void channel.track({ userId, displayName, seatNumber, role });
        }
      }
    });

    return () => {
      appStateSub.remove();
      void leaveCleanly();
    };
  }, [displayName, leaveCleanly, role, roomId, seatNumber, userId]);

  // إرسال مؤشر التحدث عبر Broadcast دون الضغط على Presence
  const emitSpeakingState = useCallback(
    (isSpeaking: boolean) => {
      const ch = channelRef.current;
      if (!ch) return;
      void ch.send({
        type: 'broadcast',
        event: 'speaking',
        payload: { speakerId: userId, isSpeaking },
      });
    },
    [userId]
  );

  return { participants, speakingUsers, emitSpeakingState };
}
