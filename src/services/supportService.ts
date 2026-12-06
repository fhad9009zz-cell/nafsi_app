import AsyncStorage from '@react-native-async-storage/async-storage';
import { CLOUD_CONFIG, NAFSI_CLOUD_TABLES, isCloudConfigured } from '../config/cloudConfig';
import { supabase } from '../lib/supabase';
import type { StaffRole } from '../store/useAuthStore';

const SUPPORT_TICKET_TAG_KEY = '@nafsi/support_ticket_tag_v1';

export interface SupportTicketMessage {
  id: string;
  authorName: string;
  cleanMessage: string;
  createdAt: string;
  ticketTag: string;
  replyToTag: string | null;
  senderDeviceId: string | null;
  isStaffReply: boolean;
}

export const USER_QUICK_REPLIES: readonly string[] = [
  'لدي اقتراح لتطوير تطبيق نفسي',
  'مشكلة في مواقيت الصلاة أو المدينة',
  'استفسار عن صوت الأذان والتنبيهات',
  'بلاغ عن خطأ تقني في التطبيق',
];

export const STAFF_QUICK_REPLIES: readonly string[] = [
  'تم استلام رسالتك وجارٍ المتابعة بإذن الله',
  'شكراً لاقتراحك الطيب، سنأخذه بعين الاعتبار',
  'تم حل المشكلة، يرجى التحديث وإعادة التجربة',
  'تأكد من تفعيل أذونات التنبيهات في إعدادات الجهاز',
];

export async function getOrCreateSupportTicketTag(
  userId?: string,
  deviceId?: string
): Promise<string> {
  if (userId && userId.trim().length >= 6) {
    return userId.trim().slice(0, 8);
  }
  try {
    const existing = await AsyncStorage.getItem(SUPPORT_TICKET_TAG_KEY);
    if (existing && existing.trim().length >= 4) {
      return existing.trim();
    }
    const created =
      deviceId && deviceId.length >= 6
        ? deviceId.slice(-8)
        : Math.random().toString(36).slice(2, 10);
    await AsyncStorage.setItem(SUPPORT_TICKET_TAG_KEY, created);
    return created;
  } catch {
    return 'guest';
  }
}

function parseTaggedMessage(rawMsg: string): {
  ticketTag: string;
  replyToTag: string | null;
  senderDeviceId: string | null;
  cleanMessage: string;
  isStaffReply: boolean;
} {
  let txt = rawMsg ?? '';
  let ticketTag = '';
  let replyToTag: string | null = null;
  let senderDeviceId: string | null = null;
  let isStaffReply = false;

  const refMatch = txt.match(/\[#t:([^\]]+)\]/);
  if (refMatch) {
    ticketTag = refMatch[1];
    txt = txt.replace(refMatch[0], '');
  }

  const replyMatch = txt.match(/\[#r:([^\]]+)\]/);
  if (replyMatch) {
    replyToTag = replyMatch[1];
    isStaffReply = true;
    txt = txt.replace(replyMatch[0], '');
  }

  const devMatch = txt.match(/\[#d:([^\]]+)\]/);
  if (devMatch) {
    senderDeviceId = devMatch[1];
    txt = txt.replace(devMatch[0], '');
  }

  return {
    ticketTag,
    replyToTag,
    senderDeviceId,
    cleanMessage: txt.trim(),
    isStaffReply,
  };
}

export async function fetchPrivateSupportMessages(params: {
  myTicketTag: string;
  staffRole: StaffRole;
}): Promise<SupportTicketMessage[]> {
  if (!isCloudConfigured()) return [];
  try {
    const { data, error } = await supabase
      .from(NAFSI_CLOUD_TABLES.communityPosts)
      .select('id, author_name, category, message, created_at')
      .eq('category', 'support')
      .order('created_at', { ascending: false })
      .limit(80);

    if (error || !data) return [];

    const parsed = data
      .map((row): SupportTicketMessage => {
        const r = row as {
          id: string | number;
          author_name?: string;
          message?: string;
          created_at?: string;
        };
        const info = parseTaggedMessage(String(r.message ?? ''));
        return {
          id: String(r.id),
          authorName: String(r.author_name ?? 'مستفيد'),
          cleanMessage: info.cleanMessage,
          createdAt: String(r.created_at ?? new Date().toISOString()),
          ticketTag: info.ticketTag,
          replyToTag: info.replyToTag,
          senderDeviceId: info.senderDeviceId,
          isStaffReply: info.isStaffReply,
        };
      })
      .filter((m) => m.cleanMessage.length > 0);

    if (params.staffRole === 'owner' || params.staffRole === 'moderator') {
      return parsed;
    }

    return parsed.filter(
      (m) => m.ticketTag === params.myTicketTag || m.replyToTag === params.myTicketTag
    );
  } catch {
    return [];
  }
}

export async function submitSupportMessage(params: {
  authorName: string;
  message: string;
  myTicketTag: string;
  deviceId: string;
  staffRole: StaffRole;
  replyToTag?: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const cleanMsg = params.message.replace(/[<>]/g, '').trim().slice(0, 400);
  if (!cleanMsg) return { ok: false, error: 'اكتب رسالتك أولاً.' };
  if (!isCloudConfigured()) {
    return { ok: false, error: 'السحابة غير متاحة الآن؛ جرب مراسلة البريد الرسمي.' };
  }

  const isStaffReply =
    (params.staffRole === 'owner' || params.staffRole === 'moderator') &&
    Boolean(params.replyToTag);

  const prefix = isStaffReply
    ? `[#r:${params.replyToTag}]`
    : `[#t:${params.myTicketTag}][#d:${params.deviceId}]`;

  const displayAuthor = isStaffReply
    ? params.staffRole === 'owner'
      ? 'إدارة نفسي (المالك)'
      : 'إدارة نفسي (المشرف)'
    : params.authorName.trim() || 'مستفيد نفسي';

  try {
    const { error } = await supabase.from(NAFSI_CLOUD_TABLES.communityPosts).insert({
      author_name: displayAuthor,
      category: 'support',
      message: `${prefix} ${cleanMsg}`,
    });
    if (error) {
      return { ok: false, error: 'تعذر إرسال التذكرة؛ تحقق من الاتصال بالإنترنت.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'لا يوجد اتصال بالإنترنت حالياً.' };
  }
}

export async function deleteSupportTicketByStaff(
  postId: string,
  staffRole: StaffRole,
  accessToken?: string
): Promise<boolean> {
  if (staffRole !== 'owner' && staffRole !== 'moderator') return false;
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const res = await fetch(
      `${baseUrl}/rest/v1/${NAFSI_CLOUD_TABLES.communityPosts}?id=eq.${encodeURIComponent(postId)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: CLOUD_CONFIG.supabaseAnonKey,
          Authorization: `Bearer ${accessToken || CLOUD_CONFIG.supabaseAnonKey}`,
        },
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}

export async function banDeviceByStaff(
  targetDeviceId: string,
  reason: string,
  staffRole: StaffRole,
  accessToken?: string
): Promise<boolean> {
  if (staffRole !== 'owner' && staffRole !== 'moderator') return false;
  if (!targetDeviceId.trim()) return false;
  try {
    const baseUrl = CLOUD_CONFIG.supabaseUrl.replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/rest/v1/${NAFSI_CLOUD_TABLES.bannedDevices}`, {
      method: 'POST',
      headers: {
        apikey: CLOUD_CONFIG.supabaseAnonKey,
        Authorization: `Bearer ${accessToken || CLOUD_CONFIG.supabaseAnonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        device_id: targetDeviceId.trim(),
        reason: reason.trim() || 'مخالفة ضوابط الدعم',
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
