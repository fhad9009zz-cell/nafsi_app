import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { MajalisGameMode } from '@/data/majalisQuestionBank';

export interface MajalisMemberState {
  userId: string;
  displayName: string;
  lastPage: number;
  doneToday: boolean;
}

export type MajalisBroadcastEvent =
  | { kind: 'round_start'; questionId: string; mode: MajalisGameMode; hostName: string }
  | { kind: 'answer_submit'; userId: string; displayName: string; questionId: string; isCorrect: boolean }
  | { kind: 'chat_phrase'; userId: string; displayName: string; textAr: string; ts: number }
  | { kind: 'wird_nudge'; fromName: string; messageAr: string; ts: number }
  | { kind: 'report_item'; reporterId: string; itemId: string; reason: string };

let activeMajalisChannel: RealtimeChannel | null = null;

export async function connectMajalisChannel(params: {
  roomCode: string;
  member: MajalisMemberState;
  onMembersSync: (members: MajalisMemberState[]) => void;
  onBroadcastEvent: (evt: MajalisBroadcastEvent) => void;
  onStatusChange: (status: 'connected' | 'reconnecting' | 'idle') => void;
}): Promise<() => Promise<void>> {
  await disconnectMajalisChannel();

  const cleanRoom = params.roomCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'GENERAL';
  const channel = supabase.channel(`nafsi-majalis:${cleanRoom}`, {
    config: { presence: { key: params.member.userId } },
  });
  activeMajalisChannel = channel;

  channel
    .on('presence', { event: 'sync' }, () => {
      if (activeMajalisChannel !== channel) return;
      const raw = channel.presenceState() as Record<string, unknown[]>;
      const list: MajalisMemberState[] = [];
      for (const key of Object.keys(raw)) {
        const arr = raw[key];
        const top = Array.isArray(arr) && arr.length > 0 ? (arr[arr.length - 1] as Record<string, unknown>) : null;
        if (!top) continue;
        list.push({
          userId: typeof top.userId === 'string' ? top.userId : key,
          displayName: typeof top.displayName === 'string' ? top.displayName : 'مشارك كريم',
          lastPage: typeof top.lastPage === 'number' ? top.lastPage : 1,
          doneToday: Boolean(top.doneToday),
        });
      }
      params.onMembersSync(list);
    })
    .on('broadcast', { event: 'majalis_evt' }, ({ payload }) => {
      if (activeMajalisChannel !== channel || !payload) return;
      params.onBroadcastEvent(payload as MajalisBroadcastEvent);
    });

  channel.subscribe((status) => {
    if (activeMajalisChannel !== channel) return;
    if (status === 'SUBSCRIBED') {
      void channel.track(params.member);
      params.onStatusChange('connected');
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
      params.onStatusChange('reconnecting');
    }
  });

  return disconnectMajalisChannel;
}

export async function sendMajalisEvent(evt: MajalisBroadcastEvent): Promise<boolean> {
  if (!activeMajalisChannel) return false;
  try {
    await activeMajalisChannel.send({ type: 'broadcast', event: 'majalis_evt', payload: evt });
    return true;
  } catch {
    return false;
  }
}

export async function updateMajalisPresenceMember(member: MajalisMemberState): Promise<void> {
  if (!activeMajalisChannel) return;
  try {
    await activeMajalisChannel.track(member);
  } catch {
    // تجاهل آمن عند انقطاع الشبكة
  }
}

export async function disconnectMajalisChannel(): Promise<void> {
  const ch = activeMajalisChannel;
  activeMajalisChannel = null;
  if (!ch) return;
  try { await ch.untrack(); } catch {}
  try { await supabase.removeChannel(ch); } catch {}
}

export function electDeterministicHost(members: readonly MajalisMemberState[]): MajalisMemberState | null {
  if (members.length === 0) return null;
  return [...members].sort((a, b) => a.userId.localeCompare(b.userId))[0] ?? null;
}

export function autoStartWhenTeamReady(tier: 'beginner' | 'intermediate' | 'team', membersCount: number): boolean {
  return tier === 'team' ? membersCount >= 4 : membersCount >= 2;
}

export function scheduleNextQuestionTick(onTick: () => void, delayMs = 2200): () => void {
  const timer = setTimeout(onTick, delayMs);
  return () => clearTimeout(timer);
}

export function computeMatchProgressBar(myScore: number, opponentScore: number, totalQuestions: number) {
  const total = Math.max(1, totalQuestions);
  const myPct = Math.min(100, Math.round((myScore / total) * 100));
  const opponentPct = Math.min(100, Math.round((opponentScore / total) * 100));
  const leader = myScore > opponentScore ? 'me' : opponentScore > myScore ? 'opponent' : 'tie';
  return { myScore, opponentScore, myPct, opponentPct, leader };
}
