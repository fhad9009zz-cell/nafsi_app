-- ============================================================================
-- نفسي (Nafsi) - المرحلة 1: تأسيس الأمان، الصلاحيات الحصرية، ومنع اللاعب الشبح
-- نفّذ هذا السكربت مرة واحدة داخل Supabase -> SQL Editor
-- ============================================================================

-- 1) جدول صلاحيات فريق العمل (المالك والمشرف فقط)
CREATE TABLE IF NOT EXISTS public.staff_roles (
  user_id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'moderator')),
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.staff_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_roles_read_own" ON public.staff_roles;
CREATE POLICY "staff_roles_read_own"
  ON public.staff_roles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- إدراج حسابي المطورين الحصريين المعتمدين
INSERT INTO public.staff_roles (user_id, email, role, display_name)
VALUES
  ('16785863-83b3-4e48-ab30-8c1014e3b862', 'nafsicloud1@gmail.com', 'owner', 'مطور نفسي 1'),
  ('c321c3a2-135d-45b7-8569-087d2c6a004c', 'nafsicloud2@gmail.com', 'moderator', 'مطور نفسي 2')
ON CONFLICT (user_id) DO UPDATE
SET email = EXCLUDED.email,
    role = EXCLUDED.role,
    display_name = EXCLUDED.display_name;

-- 2) جدول حظر الأجهزة المخالفة (banned_devices)
CREATE TABLE IF NOT EXISTS public.banned_devices (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  device_id TEXT NOT NULL,
  user_id UUID NULL,
  reason TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ NULL,
  banned_by UUID NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.banned_devices
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS banned_by UUID NULL;

CREATE INDEX IF NOT EXISTS idx_banned_devices_device_id
  ON public.banned_devices (device_id);

ALTER TABLE public.banned_devices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "banned_devices_public_read" ON public.banned_devices;
CREATE POLICY "banned_devices_public_read"
  ON public.banned_devices
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "banned_devices_staff_manage" ON public.banned_devices;
CREATE POLICY "banned_devices_staff_manage"
  ON public.banned_devices
  FOR ALL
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

-- 3) جدول المشاركين الحي في المجالس (داعم لمحرك منع اللاعب الشبح)
CREATE TABLE IF NOT EXISTS public.room_participants (
  room_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  device_id TEXT NOT NULL,
  seat_index INTEGER NULL,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, user_id)
);

ALTER TABLE public.room_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "room_participants_read_all" ON public.room_participants;
CREATE POLICY "room_participants_read_all"
  ON public.room_participants
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "room_participants_write_auth" ON public.room_participants;
CREATE POLICY "room_participants_write_auth"
  ON public.room_participants
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid()::text)
  WITH CHECK (user_id = auth.uid()::text);
