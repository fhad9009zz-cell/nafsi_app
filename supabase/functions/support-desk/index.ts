// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Content-Type': 'application/json' };
async function sha256(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
function eqSafe(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const body = await req.json() as Record<string, string>;
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const adminSecret = Deno.env.get('NAFSI_ADMIN_SECRET') ?? '';
    if (body.action === 'submit') {
      const ref = 'NF-' + Date.now().toString(36).toUpperCase().slice(-5);
      const hash = await sha256(String(body.deviceSecret || ''));
      const { data, error } = await db.from('anonymous_support_tickets').insert({
        ref_code: ref, device_id: String(body.deviceId || '').slice(0, 80), device_secret_hash: hash,
        display_name: String(body.displayName || 'زائر كريم').slice(0, 60), category: body.category || 'question',
        subject: String(body.subject || '').slice(0, 140), message: String(body.message || '').slice(0, 2000),
      }).select('id, ref_code, category, subject, message, status, admin_reply, replied_at, created_at').single();
      if (error) return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 400, headers: CORS });
      return new Response(JSON.stringify({ ok: true, ticket: data }), { headers: CORS });
    }
    if (body.action === 'my_tickets') {
      const hash = await sha256(String(body.deviceSecret || ''));
      const { data, error } = await db.from('anonymous_support_tickets').select('id, ref_code, category, subject, message, status, admin_reply, replied_at, created_at')
        .eq('device_id', String(body.deviceId || '')).eq('device_secret_hash', hash).order('created_at', { ascending: false }).limit(30);
      if (error) return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 400, headers: CORS });
      return new Response(JSON.stringify({ ok: true, tickets: data ?? [] }), { headers: CORS });
    }
    if (!adminSecret || !eqSafe(String(body.adminKey || ''), adminSecret)) {
      return new Response(JSON.stringify({ ok: false, error: 'رمز الإدارة غير صحيح' }), { status: 401, headers: CORS });
    }
    if (body.action === 'admin_list') {
      const { data, error } = await db.from('anonymous_support_tickets').select('id, ref_code, display_name, category, subject, message, status, admin_reply, replied_at, created_at')
        .order('created_at', { ascending: false }).limit(100);
      if (error) return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 400, headers: CORS });
      return new Response(JSON.stringify({ ok: true, tickets: data ?? [] }), { headers: CORS });
    }
    if (body.action === 'admin_reply') {
      const { error } = await db.from('anonymous_support_tickets').update({
        admin_reply: String(body.replyText || '').slice(0, 2000), status: body.status === 'closed' ? 'closed' : 'replied', replied_at: new Date().toISOString(),
      }).eq('id', Number(body.ticketId));
      if (error) return new Response(JSON.stringify({ ok: false, error: error.message }), { status: 400, headers: CORS });
      return new Response(JSON.stringify({ ok: true }), { headers: CORS });
    }
    return new Response(JSON.stringify({ ok: false, error: 'طلب غير معروف' }), { status: 400, headers: CORS });
  } catch (e) { return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500, headers: CORS }); }
});
