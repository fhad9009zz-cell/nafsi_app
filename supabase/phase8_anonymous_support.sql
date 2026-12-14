CREATE TABLE IF NOT EXISTS public.anonymous_support_tickets (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ref_code TEXT NOT NULL,
  device_id TEXT NOT NULL,
  device_secret_hash TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT 'زائر كريم',
  category TEXT NOT NULL CHECK (category IN ('question', 'bug', 'suggestion', 'report')),
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'replied', 'closed')),
  admin_reply TEXT NULL,
  replied_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_anon_tickets_device ON public.anonymous_support_tickets(device_id, created_at DESC);
ALTER TABLE public.anonymous_support_tickets ENABLE ROW LEVEL SECURITY;
