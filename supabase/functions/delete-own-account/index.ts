// @ts-nocheck
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return Response.json({ error: 'Missing Authorization' }, { status: 401 });

  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { appleAuthorizationCode?: string; appleClientSecret?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const appleClientId = Deno.env.get('APPLE_CLIENT_ID');
  if (body.appleAuthorizationCode && appleClientId && body.appleClientSecret) {
    const form = new URLSearchParams({
      client_id: appleClientId,
      client_secret: body.appleClientSecret,
      token: body.appleAuthorizationCode,
      token_type_hint: 'access_token',
    });
    await fetch('https://appleid.apple.com/auth/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
  }

  const adminClient = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
  await adminClient.from('user_sync_state').delete().eq('user_id', user.id);
  await adminClient.from('room_participants').delete().eq('user_id', user.id);
  const { error: delError } = await adminClient.auth.admin.deleteUser(user.id);
  if (delError) return Response.json({ error: delError.message }, { status: 500 });
  return Response.json({ deleted: true });
});
