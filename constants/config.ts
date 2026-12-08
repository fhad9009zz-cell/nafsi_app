import type { StaffAccountDefinition } from '@/types/nafsi';

export const SUPABASE_CONFIG = {
  projectId: 'lutldduwmhyzoieburuj',
  url: 'https://lutldduwmhyzoieburuj.supabase.co',
  publishableKey: 'sb_publishable_jp2Dh_Cah40MPMQKZazr2Q_iQaLjvA6',
} as const;

export const GOOGLE_OAUTH_CONFIG = {
  webClientId:
    '473747323503-f3ikanm0a9u9t5j2b54c1mukh35j6d3g.apps.googleusercontent.com',
  callbackPath: 'auth-callback',
} as const;

export const EXCLUSIVE_STAFF_ACCOUNTS: readonly StaffAccountDefinition[] = [
  {
    uid: '16785863-83b3-4e48-ab30-8c1014e3b862',
    email: 'nafsicloud1@gmail.com',
    role: 'owner',
    labelAr: 'المالك الأساسي (مطور نفسي 1)',
  },
  {
    uid: 'c321c3a2-135d-45b7-8569-087d2c6a004c',
    email: 'nafsicloud2@gmail.com',
    role: 'moderator',
    labelAr: 'المشرف العام (مطور نفسي 2)',
  },
] as const;

export const PRESENCE_ENGINE_CONFIG = {
  heartbeatIntervalMs: 25_000,
  ghostTimeoutMs: 60_000,
} as const;
