import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { supabase } from '@/lib/supabase';

export interface UmmahPulseState {
  activeCount: number;
  isLiveConnected: boolean;
}

export function useUmmahPulse(deviceId: string, enabled = true): UmmahPulseState {
  const [state, setState] = useState<UmmahPulseState>({
    activeCount: 1,
    isLiveConnected: false,
  });

  useEffect(() => {
    if (!enabled) { setState({ activeCount: 1, isLiveConnected: false }); return undefined; }
    let isMounted = true;
    let channel: RealtimeChannel | null = null;
    const pulseKey = deviceId
      ? `pulse-${deviceId.slice(0, 12)}`
      : `pulse-${Math.floor(Math.random() * 1_000_000)}`;

    const cleanupChannel = () => {
      const target = channel;
      channel = null;
      if (!target) return;
      void target.untrack().catch(() => {});
      void supabase.removeChannel(target).catch(() => {});
    };

    const connectPulse = () => {
      cleanupChannel();

      const nextChannel = supabase.channel('nafsi-ummah-global-pulse', {
        config: {
          presence: {
            key: pulseKey,
          },
        },
      });

      channel = nextChannel;

      nextChannel.on('presence', { event: 'sync' }, () => {
        if (!isMounted || channel !== nextChannel) return;
        const presenceMap = nextChannel.presenceState();
        const total = Math.max(1, Object.keys(presenceMap).length);
        setState({
          activeCount: total,
          isLiveConnected: true,
        });
      });

      nextChannel.subscribe((status) => {
        if (!isMounted || channel !== nextChannel) return;
        if (status === 'SUBSCRIBED') {
          void nextChannel.track({ active: true });
          setState((prev) => ({
            ...prev,
            isLiveConnected: true,
          }));
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setState((prev) => ({
            ...prev,
            isLiveConnected: false,
          }));
        }
      });
    };

    connectPulse();

    const appSub = AppState.addEventListener(
      'change',
      (nextStatus: AppStateStatus) => {
        if (nextStatus === 'background' || nextStatus === 'inactive') {
          cleanupChannel();
        } else if (nextStatus === 'active' && isMounted && !channel) {
          connectPulse();
        }
      }
    );

    return () => {
      isMounted = false;
      appSub.remove();
      cleanupChannel();
    };
  }, [deviceId, enabled]);

  return state;
}
