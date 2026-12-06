export const CLOUD_CONFIG = {
  supabaseUrl: 'https://lutldduwmhyzoieburuj.supabase.co',
  supabaseAnonKey: 'sb_publishable_jp2Dh_Cah40MPMQKZazr2Q_iQaLjvA6',
  developerEmail: 'nafsicloud1@gmail.com',
  projectId: 'lutldduwmhyzoieburuj',
  region: 'ap-northeast-1',
};

export const GOOGLE_OAUTH_CONFIG = {
  webClientId:
    '473747323503-f3ikanm0a9u9t5j2b54c1mukh35j6d3g.apps.googleusercontent.com',
  supabaseCallbackUrl:
    'https://lutldduwmhyzoieburuj.supabase.co/auth/v1/callback',
  appRedirectScheme: 'nafsi://auth-callback',
  webRedirectUrl: 'http://localhost:3000/**',
} as const;

export function isCloudConfigured(): boolean {
  return Boolean(
    CLOUD_CONFIG.supabaseUrl.trim().length > 0 &&
      CLOUD_CONFIG.supabaseAnonKey.trim().length > 0
  );
}

export const SUPPORT_EMAIL = 'nafsicloud1@gmail.com';
export const DEVELOPER_TEAM_COUNT = 2;
export const NAFSI_SUPPORT_EMAIL = 'nafsicloud1@gmail.com';

export const NAFSI_ADMIN_EMAILS = [
  'fhad9009zz@gmail.com',
  'nafsicloud1@gmail.com',
  'nafsicloud2@gmail.com',
] as const;

export const NAFSI_MODERATION_PERMISSIONS = [
  'mute_chat',
  'manage_posts',
  'ban_device',
] as const;

export const NAFSI_CLOUD_TABLES = {
  staffRoles: 'staff_roles',
  communityPosts: 'community_posts',
  bannedDevices: 'banned_devices',
} as const;

export const NAFSI_STAFF_ACCOUNTS = [
  {
    email: 'fhad9009zz@gmail.com',
    uid: 'ffa4e715-236b-413b-939c-5a17564f6087',
    role: 'owner' as const,
    alias: 'owner',
  },
  {
    email: 'nafsicloud1@gmail.com',
    uid: '16785863-83b3-4e48-ab30-8c1014e3b862',
    role: 'owner' as const,
    alias: 'owner',
  },
  {
    email: 'nafsicloud2@gmail.com',
    uid: 'c321c3a2-135d-45b7-8569-087d2c6a004c',
    role: 'moderator' as const,
    alias: 'moderator',
  },
] as const;
