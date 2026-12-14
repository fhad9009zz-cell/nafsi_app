import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { SUPABASE_CONFIG } from '@/constants/config';
import { getOrCreateDeviceId } from '@/lib/device';

export const TIKTOK_OFFICIAL_URL = 'https://www.tiktok.com/@12rgo4';
export type SupportTicketCategory = 'question' | 'bug' | 'suggestion' | 'report';
export interface SupportTicketItem {
  id: string; serverId?: number; refCode: string; displayName?: string;
  category: SupportTicketCategory; subject: string; message: string;
  status: 'open' | 'replied' | 'closed'; adminReply?: string | null;
  repliedAt?: string | null; createdAt: string; syncedToServer?: boolean;
}
const SECRET_KEY = 'nafsi_support_device_secret_v1';
const ADMIN_KEY = 'nafsi_owner_support_key_v1';

async function getOrCreateSecret(): Promise<string> {
  if (Platform.OS !== 'web') {
    const ex = await SecureStore.getItemAsync(SECRET_KEY).catch(() => null);
    if (ex && ex.length >= 16) return ex;
  } else if (typeof window !== 'undefined' && window.localStorage) {
    const ex = window.localStorage.getItem(SECRET_KEY);
    if (ex && ex.length >= 16) return ex;
  }
  const arr = Crypto.getRandomValues(new Uint8Array(24));
  const sec = Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  if (Platform.OS !== 'web') await SecureStore.setItemAsync(SECRET_KEY, sec).catch(async () => { await AsyncStorage.setItem(SECRET_KEY, sec); });
  else if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(SECRET_KEY, sec);
  return sec;
}

async function callDesk<T>(payload: Record<string, unknown>): Promise<T> {
  const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 12_000);
  try {
    const res = await fetch(`${SUPABASE_CONFIG.url}/functions/v1/support-desk`, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_CONFIG.publishableKey, Authorization: `Bearer ${SUPABASE_CONFIG.publishableKey}` },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as T;
  } finally { clearTimeout(tm); }
}

function mapRow(r: Record<string, unknown>): SupportTicketItem {
  return {
    id: String(r.ref_code ?? r.id ?? ''), serverId: typeof r.id === 'number' ? r.id : undefined,
    refCode: String(r.ref_code ?? ''), displayName: typeof r.display_name === 'string' ? r.display_name : undefined,
    category: (r.category as SupportTicketCategory) ?? 'question', subject: String(r.subject ?? ''), message: String(r.message ?? ''),
    status: (r.status as SupportTicketItem['status']) ?? 'open', adminReply: (r.admin_reply as string | null) ?? null,
    repliedAt: (r.replied_at as string | null) ?? null, createdAt: String(r.created_at ?? new Date().toISOString()), syncedToServer: true,
  };
}

export async function submitSupportTicketAsync(p: { category: SupportTicketCategory; subject: string; message: string; displayName?: string }): Promise<{ ticket: SupportTicketItem; synced: boolean }> {
  const ref = `NF-${Date.now().toString(36).toUpperCase().slice(-5)}`;
  const local: SupportTicketItem = { id: ref, refCode: ref, category: p.category, subject: p.subject, message: p.message, status: 'open', createdAt: new Date().toISOString(), syncedToServer: false };
  try {
    const [deviceId, deviceSecret] = await Promise.all([getOrCreateDeviceId(), getOrCreateSecret()]);
    const res = await callDesk<{ ok?: boolean; ticket?: Record<string, unknown> }>({ action: 'submit', deviceId, deviceSecret, ...p });
    if (res?.ok && res.ticket) return { ticket: mapRow(res.ticket), synced: true };
  } catch {}
  return { ticket: local, synced: false };
}

export async function fetchMySupportTicketsAsync(): Promise<SupportTicketItem[] | null> {
  try {
    const [deviceId, deviceSecret] = await Promise.all([getOrCreateDeviceId(), getOrCreateSecret()]);
    const res = await callDesk<{ ok?: boolean; tickets?: Record<string, unknown>[] }>({ action: 'my_tickets', deviceId, deviceSecret });
    if (res?.ok && Array.isArray(res.tickets)) return res.tickets.map(mapRow);
  } catch {}
  return null;
}

export async function fetchAdminSupportTicketsAsync(adminKey: string): Promise<{ ok: boolean; tickets: SupportTicketItem[]; error?: string }> {
  try {
    const res = await callDesk<{ ok?: boolean; tickets?: Record<string, unknown>[]; error?: string }>({ action: 'admin_list', adminKey });
    if (!res?.ok) return { ok: false, tickets: [], error: res?.error ?? 'تعذر الدخول — تحقق من رمز الإدارة وتفعيل الدالة.' };
    return { ok: true, tickets: (res.tickets ?? []).map(mapRow) };
  } catch { return { ok: false, tickets: [], error: 'تعذر الاتصال بالخادم حالياً.' }; }
}

export async function replySupportTicketAsync(adminKey: string, ticketId: number, replyText: string, status: 'replied' | 'closed' = 'replied'): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await callDesk<{ ok?: boolean; error?: string }>({ action: 'admin_reply', adminKey, ticketId, replyText, status });
    return { ok: Boolean(res?.ok), error: res?.error };
  } catch { return { ok: false, error: 'تعذر إرسال الرد.' }; }
}

export async function saveAdminKeySecureAsync(key: string) { if (Platform.OS !== 'web') await SecureStore.setItemAsync(ADMIN_KEY, key).catch(() => {}); }
export async function loadAdminKeySecureAsync(): Promise<string> { return Platform.OS === 'web' ? '' : (await SecureStore.getItemAsync(ADMIN_KEY).catch(() => null)) ?? ''; }
export async function clearAdminKeySecureAsync() { if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(ADMIN_KEY).catch(() => {}); }
