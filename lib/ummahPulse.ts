import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { supabase } from '@/lib/supabase';

export interface UmmahPulseState {
  activeCount: number;
  isLiveConnected: boolean;
}

const PULSE_CHANNEL_NAME = 'nafsi-ummah-global-pulse';
let activePulseChannel: RealtimeChannel | null = null;
let pulseOpQueue: Promise<void> = Promise.resolve();

function enqueuePulseOp(task: () => Promise<void>): void {
  pulseOpQueue = pulseOpQueue.then(task, task).catch(() => {});
}

async function teardownPulseChannelAsync(): Promise<void> {
  const target = activePulseChannel;
  activePulseChannel = null;
  if (target) {
    try { await target.untrack(); } catch {}
    try { await supabase.removeChannel(target); } catch {}
  }
  if (typeof supabase.getChannels === 'function') {
    const stale = supabase.getChannels().filter(
      (c) => c.topic === PULSE_CHANNEL_NAME || c.topic === `realtime:${PULSE_CHANNEL_NAME}`
    );
    for (const c of stale) {
      try { await c.untrack(); } catch {}
      try { await supabase.removeChannel(c); } catch {}
    }
  }
}

export function useUmmahPulse(deviceId: string, enabled = true): UmmahPulseState {
  const [state, setState] = useState<UmmahPulseState>({ activeCount: 1, isLiveConnected: false });

  useEffect(() => {
    if (!enabled || !deviceId) {
      enqueuePulseOp(teardownPulseChannelAsync);
      setState({ activeCount: 1, isLiveConnected: false });
      return undefined;
    }

    let isMounted = true;
    const pulseKey = `pulse-${deviceId.slice(0, 12)}`;

    const connectPulse = () => {
      enqueuePulseOp(async () => {
        await teardownPulseChannelAsync();
        if (!isMounted) return;
        try {
          const nextChannel = supabase.channel(PULSE_CHANNEL_NAME, {
            config: { presence: { key: pulseKey } },
          });
          const rawState = (nextChannel as unknown as { state?: string; joinedOnce?: boolean });
          if (rawState.joinedOnce || (rawState.state && rawState.state !== 'closed')) {
            try { await supabase.removeChannel(nextChannel); } catch {}
            return;
          }
          activePulseChannel = nextChannel;

          nextChannel.on('presence', { event: 'sync' }, () => {
            if (!isMounted || activePulseChannel !== nextChannel) return;
            const presenceMap = nextChannel.presenceState();
            const total = Math.max(1, Object.keys(presenceMap).length);
            setState({ activeCount: total, isLiveConnected: true });
          });

          nextChannel.subscribe((status) => {
            if (!isMounted || activePulseChannel !== nextChannel) return;
            if (status === 'SUBSCRIBED') {
              void nextChannel.track({ active: true }).catch(() => {});
              setState((prev) => ({ ...prev, isLiveConnected: true }));
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
              setState((prev) => ({ ...prev, isLiveConnected: false }));
            }
          });
        } catch {
          if (isMounted) setState((prev) => ({ ...prev, isLiveConnected: false }));
        }
      });
    };

    connectPulse();

    const appSub = AppState.addEventListener('change', (nextStatus: AppStateStatus) => {
      if (nextStatus === 'background' || nextStatus === 'inactive') {
        enqueuePulseOp(teardownPulseChannelAsync);
      } else if (nextStatus === 'active' && isMounted) {
        connectPulse();
      }
    });

    return () => {
      isMounted = false;
      appSub.remove();
      enqueuePulseOp(teardownPulseChannelAsync);
    };
  }, [deviceId, enabled]);

  return state;
}
