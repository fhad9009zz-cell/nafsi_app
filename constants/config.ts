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

export const PRESENCE_ENGINE_CONFIG = {
  heartbeatIntervalMs: 25_000,
  ghostTimeoutMs: 60_000,
} as const;