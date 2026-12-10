CREATE TABLE IF NOT EXISTS public.user_sync_state (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  schema_version INTEGER NOT NULL DEFAULT 1,
  state_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  client_updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_sync_state ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_sync_state_own_all" ON public.user_sync_state;
CREATE POLICY "user_sync_state_own_all"
  ON public.user_sync_state
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
