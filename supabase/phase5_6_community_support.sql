CREATE TABLE IF NOT EXISTS public.support_tickets (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id UUID NOT NULL,
  device_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('question', 'bug', 'suggestion', 'report')),
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'replied')),
  admin_reply TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tickets_user_insert" ON public.support_tickets;
CREATE POLICY "tickets_user_insert"
  ON public.support_tickets
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "tickets_read_own_or_staff" ON public.support_tickets;
CREATE POLICY "tickets_read_own_or_staff"
  ON public.support_tickets
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.staff_roles sr
      WHERE sr.user_id = auth.uid()
        AND sr.role IN ('owner', 'moderator')
    )
  );

DROP POLICY IF EXISTS "tickets_staff_update" ON public.support_tickets;
CREATE POLICY "tickets_staff_update"
  ON public.support_tickets
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.staff_roles sr
      WHERE sr.user_id = auth.uid()
        AND sr.role IN ('owner', 'moderator')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.staff_roles sr
      WHERE sr.user_id = auth.uid()
        AND sr.role IN ('owner', 'moderator')
    )
  );

CREATE TABLE IF NOT EXISTS public.majlis_rooms (
  id TEXT PRIMARY KEY,
  title_ar TEXT NOT NULL,
  topic_ar TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('quran', 'quiz', 'family')),
  owner_id TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  max_seats INTEGER NOT NULL DEFAULT 7,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.majlis_rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "majlis_rooms_read" ON public.majlis_rooms;
CREATE POLICY "majlis_rooms_read"
  ON public.majlis_rooms
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "majlis_rooms_insert_auth" ON public.majlis_rooms;
CREATE POLICY "majlis_rooms_insert_auth"
  ON public.majlis_rooms
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = auth.uid()::text);
