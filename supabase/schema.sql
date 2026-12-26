-- ============================================================================
-- BAILE DE FINALISTAS 2027 - ESCOLA SECUNDÁRIA D. AFONSO SANCHES
-- Complete PostgreSQL / Supabase Schema, RLS Policies & Atomic RPCs
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Clean slate for initial setup
DROP TABLE IF EXISTS public.audit_logs, public.admin_roles, public.photos, public.photo_albums, public.faqs, public.event_content, public.notifications, public.check_ins, public.tickets, public.payments, public.registrations, public.event_settings, public.invitations, public.attendees, public.students, public.profiles CASCADE;

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE participant_type AS ENUM ('student', 'companion');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE registration_status AS ENUM ('awaiting_validation', 'pending', 'approved', 'rejected', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('pending', 'awaiting_confirmation', 'paid', 'rejected', 'refunded');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('mbway', 'bank_transfer', 'in_person', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE admin_role_type AS ENUM ('superadmin', 'admin', 'payments_team', 'checkin_team');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- ----------------------------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------------------------

-- Profiles (1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  birth_date DATE,
  participant_type participant_type NOT NULL,
  gdpr_consent BOOLEAN NOT NULL DEFAULT FALSE,
  guardian_consent BOOLEAN NOT NULL DEFAULT FALSE,
  photo_consent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Students
CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_number TEXT UNIQUE NOT NULL,
  class_name TEXT,
  is_school_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_by UUID REFERENCES public.profiles(id),
  verified_at TIMESTAMPTZ
);

-- Attendees (Companions)
CREATE TABLE IF NOT EXISTS public.attendees (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  invited_by_student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE RESTRICT,
  invitation_code TEXT NOT NULL,
  dietary_restrictions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Invitations
CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  max_uses INTEGER NOT NULL DEFAULT 1,
  uses_count INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Event Settings (Singleton configuration)
CREATE TABLE IF NOT EXISTS public.event_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  event_name TEXT NOT NULL DEFAULT 'Baile de Finalistas',
  school_year TEXT NOT NULL DEFAULT '9.º ano',
  school_name TEXT NOT NULL DEFAULT 'Escola Secundária D. Afonso Sanches',
  venue_name TEXT NOT NULL DEFAULT 'Aquário, Vila do Conde',
  venue_address TEXT NOT NULL DEFAULT 'Av. Brasil, 4480-665 Vila do Conde',
  event_date TIMESTAMPTZ NOT NULL DEFAULT '2027-06-09T20:00:00+01:00',
  schedule_text TEXT NOT NULL DEFAULT 'Por anunciar',
  dress_code TEXT NOT NULL DEFAULT 'Por anunciar',
  student_price NUMERIC(10, 2) NOT NULL DEFAULT 60.00,
  companion_price NUMERIC(10, 2), -- NULL means "Preço a anunciar"
  max_participants INTEGER NOT NULL DEFAULT 300,
  max_companions_per_student INTEGER NOT NULL DEFAULT 2,
  companion_min_age INTEGER NOT NULL DEFAULT 14,
  registrations_open BOOLEAN NOT NULL DEFAULT TRUE,
  photos_published BOOLEAN NOT NULL DEFAULT FALSE,
  enabled_payment_methods JSONB NOT NULL DEFAULT '["mbway", "bank_transfer", "in_person"]'::jsonb,
  payment_instructions TEXT NOT NULL DEFAULT 'Após a confirmação da inscrição, efetue o pagamento através de MB WAY, transferência bancária ou presencialmente junto da comissão de finalistas.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Registrations (Independent per participant)
CREATE TABLE IF NOT EXISTS public.registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  participant_type participant_type NOT NULL,
  status registration_status NOT NULL DEFAULT 'awaiting_validation',
  applied_price NUMERIC(10, 2), -- Locked at registration/confirmation time
  notes TEXT,
  confirmed_by_user BOOLEAN NOT NULL DEFAULT FALSE,
  confirmed_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Payments (Independent per participant)
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id UUID UNIQUE NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  participant_type participant_type NOT NULL,
  amount NUMERIC(10, 2),
  method payment_method NOT NULL DEFAULT 'mbway',
  status payment_status NOT NULL DEFAULT 'pending',
  reference_code TEXT,
  proof_url TEXT,
  confirmed_by UUID REFERENCES public.profiles(id),
  confirmed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tickets (Issued only after registration approved AND payment paid)
CREATE TABLE IF NOT EXISTS public.tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code TEXT UNIQUE NOT NULL,
  qr_token TEXT UNIQUE NOT NULL,
  registration_id UUID UNIQUE NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  participant_type participant_type NOT NULL,
  is_valid BOOLEAN NOT NULL DEFAULT TRUE,
  is_used BOOLEAN NOT NULL DEFAULT FALSE,
  used_at TIMESTAMPTZ,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Check-ins
CREATE TABLE IF NOT EXISTS public.check_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  staff_id UUID NOT NULL REFERENCES public.profiles(id),
  status TEXT NOT NULL, -- 'authorized', 'already_used', 'rejected'
  notes TEXT,
  checked_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Notifications & Announcements
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE, -- NULL = global announcement
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  is_announcement BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Event Content (Editable sections: experiences, program, announcements)
CREATE TABLE IF NOT EXISTS public.event_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_key TEXT NOT NULL, -- 'experience', 'program', 'announcement'
  title TEXT NOT NULL,
  description TEXT,
  time_label TEXT DEFAULT 'Por anunciar',
  icon_name TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- FAQs
CREATE TABLE IF NOT EXISTS public.faqs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Photo Albums & Photos
CREATE TABLE IF NOT EXISTS public.photo_albums (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  album_id UUID NOT NULL REFERENCES public.photo_albums(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  caption TEXT,
  allow_download BOOLEAN NOT NULL DEFAULT TRUE,
  uploaded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Admin Roles
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID UNIQUE NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role admin_role_type NOT NULL,
  assigned_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id),
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. SECURITY DEFINER HELPER FUNCTIONS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_admin_role(p_user_id UUID, p_roles admin_role_type[])
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_roles
    WHERE profile_id = p_user_id
      AND role = ANY(p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_any_admin(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_roles WHERE profile_id = p_user_id
  );
$$;

-- ----------------------------------------------------------------------------
-- 4. ATOMIC RPC FUNCTIONS
-- ----------------------------------------------------------------------------

-- Atomic registration completion (works even before email confirmation)
CREATE OR REPLACE FUNCTION public.complete_registration(
  p_user_id UUID,
  p_full_name TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_birth_date DATE,
  p_participant_type participant_type,
  p_gdpr_consent BOOLEAN,
  p_guardian_consent BOOLEAN,
  p_photo_consent BOOLEAN,
  p_student_number TEXT DEFAULT NULL,
  p_class_name TEXT DEFAULT NULL,
  p_invitation_code TEXT DEFAULT NULL,
  p_dietary_restrictions TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_inv RECORD;
  v_settings RECORD;
  v_price NUMERIC(10, 2);
  v_reg_id UUID;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'Utilizador inválido.';
  END IF;

  SELECT * INTO v_settings FROM public.event_settings WHERE id = 1;
  IF p_participant_type = 'student' THEN
    v_price := COALESCE(v_settings.student_price, 60.00);
  ELSE
    v_price := v_settings.companion_price;
  END IF;

  INSERT INTO public.profiles (id, full_name, email, phone, birth_date, participant_type, gdpr_consent, guardian_consent, photo_consent)
  VALUES (p_user_id, p_full_name, p_email, p_phone, p_birth_date, p_participant_type, p_gdpr_consent, p_guardian_consent, p_photo_consent);

  IF p_participant_type = 'student' THEN
    INSERT INTO public.students (id, student_number, class_name)
    VALUES (p_user_id, p_student_number, p_class_name);
  ELSE
    SELECT * INTO v_inv FROM public.invitations
    WHERE code = UPPER(p_invitation_code) AND is_active = TRUE AND uses_count < max_uses
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Código de convite inválido ou já utilizado.';
    END IF;

    INSERT INTO public.attendees (id, invited_by_student_id, invitation_code, dietary_restrictions)
    VALUES (p_user_id, v_inv.student_id, UPPER(p_invitation_code), p_dietary_restrictions);

    UPDATE public.invitations SET uses_count = uses_count + 1 WHERE id = v_inv.id;
  END IF;

  INSERT INTO public.registrations (profile_id, participant_type, status, applied_price, confirmed_by_user, confirmed_at)
  VALUES (p_user_id, p_participant_type, 'awaiting_validation', v_price, TRUE, NOW())
  RETURNING id INTO v_reg_id;

  INSERT INTO public.payments (registration_id, profile_id, participant_type, amount, method, status)
  VALUES (v_reg_id, p_user_id, p_participant_type, v_price, 'mbway', 'pending');
END;
$$;

-- Issue ticket only when registration is approved AND payment is paid
CREATE OR REPLACE FUNCTION public.issue_ticket_for_registration(p_registration_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_reg RECORD;
  v_pay RECORD;
  v_ticket_id UUID;
  v_code TEXT;
  v_token TEXT;
BEGIN
  IF NOT public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin', 'payments_team']::admin_role_type[]) THEN
    RAISE EXCEPTION 'Sem permissão para emitir bilhetes.';
  END IF;

  SELECT * INTO v_reg FROM public.registrations WHERE id = p_registration_id;
  IF NOT FOUND OR v_reg.status <> 'approved' THEN
    RAISE EXCEPTION 'A inscrição precisa de estar aprovada.';
  END IF;

  SELECT * INTO v_pay FROM public.payments WHERE registration_id = p_registration_id;
  IF NOT FOUND OR v_pay.status <> 'paid' THEN
    RAISE EXCEPTION 'O pagamento precisa de estar confirmado.';
  END IF;

  SELECT id INTO v_ticket_id FROM public.tickets WHERE registration_id = p_registration_id;
  IF FOUND THEN
    RETURN v_ticket_id;
  END IF;

  v_code := 'BF27-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::text, '-', ''), 1, 8));
  v_token := encode(gen_random_bytes(24), 'hex');

  INSERT INTO public.tickets (ticket_code, qr_token, registration_id, profile_id, participant_type)
  VALUES (v_code, v_token, p_registration_id, v_reg.profile_id, v_reg.participant_type)
  RETURNING id INTO v_ticket_id;

  INSERT INTO public.notifications (profile_id, title, message, category)
  VALUES (
    v_reg.profile_id,
    'Bilhete Digital Disponível',
    'O teu bilhete digital com QR Code para o Baile de Finalistas 2027 já foi emitido e está disponível na tua área pessoal.',
    'ticket'
  );

  RETURN v_ticket_id;
END;
$$;

-- Atomic QR Check-in validation (prevents race conditions across multiple scanners)
CREATE OR REPLACE FUNCTION public.validate_and_checkin_ticket(p_qr_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_ticket RECORD;
  v_profile RECORD;
  v_payment RECORD;
BEGIN
  IF NOT public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin', 'checkin_team']::admin_role_type[]) THEN
    RETURN jsonb_build_object('status', 'RED', 'message', 'Sem permissão para validar entradas.');
  END IF;

  SELECT * INTO v_ticket
  FROM public.tickets
  WHERE qr_token = p_qr_token OR ticket_code = p_qr_token
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'RED', 'message', 'Bilhete inválido ou não encontrado.');
  END IF;

  SELECT full_name, participant_type INTO v_profile FROM public.profiles WHERE id = v_ticket.profile_id;
  SELECT status INTO v_payment FROM public.payments WHERE registration_id = v_ticket.registration_id;

  IF NOT v_ticket.is_valid OR v_payment.status <> 'paid' THEN
    INSERT INTO public.check_ins (ticket_id, profile_id, staff_id, status, notes)
    VALUES (v_ticket.id, v_ticket.profile_id, auth.uid(), 'rejected', 'Bilhete inválido ou pagamento não confirmado');

    RETURN jsonb_build_object(
      'status', 'RED',
      'message', 'Entrada recusada — pagamento ou bilhete inválido.',
      'participant_name', v_profile.full_name,
      'participant_type', v_profile.participant_type,
      'payment_status', v_payment.status,
      'ticket_code', v_ticket.ticket_code
    );
  END IF;

  IF v_ticket.is_used THEN
    INSERT INTO public.check_ins (ticket_id, profile_id, staff_id, status, notes)
    VALUES (v_ticket.id, v_ticket.profile_id, auth.uid(), 'already_used', 'Tentativa de reutilização');

    RETURN jsonb_build_object(
      'status', 'ORANGE',
      'message', 'Bilhete já utilizado às ' || to_char(v_ticket.used_at AT TIME ZONE 'Europe/Lisbon', 'HH24:MI'),
      'participant_name', v_profile.full_name,
      'participant_type', v_profile.participant_type,
      'payment_status', v_payment.status,
      'ticket_code', v_ticket.ticket_code
    );
  END IF;

  UPDATE public.tickets
  SET is_used = TRUE, used_at = NOW()
  WHERE id = v_ticket.id;

  INSERT INTO public.check_ins (ticket_id, profile_id, staff_id, status, notes)
  VALUES (v_ticket.id, v_ticket.profile_id, auth.uid(), 'authorized', 'Entrada validada com sucesso');

  RETURN jsonb_build_object(
    'status', 'GREEN',
    'message', 'Entrada autorizada!',
    'participant_name', v_profile.full_name,
    'participant_type', v_profile.participant_type,
    'payment_status', v_payment.status,
    'ticket_code', v_ticket.ticket_code
  );
END;
$$;

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photo_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read for event_settings, event_content, faqs
CREATE POLICY "Public read event_settings" ON public.event_settings FOR SELECT USING (true);
CREATE POLICY "Admins update event_settings" ON public.event_settings FOR UPDATE USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));

CREATE POLICY "Public read event_content" ON public.event_content FOR SELECT USING (true);
CREATE POLICY "Admins manage event_content" ON public.event_content FOR ALL USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));

CREATE POLICY "Public read faqs" ON public.faqs FOR SELECT USING (true);
CREATE POLICY "Admins manage faqs" ON public.faqs FOR ALL USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));

-- Profiles
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_any_admin(auth.uid()));
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id OR public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));

-- Students
CREATE POLICY "Students read own" ON public.students FOR SELECT USING (auth.uid() = id OR public.is_any_admin(auth.uid()));
CREATE POLICY "Students insert own" ON public.students FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Admins update students" ON public.students FOR UPDATE USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));

-- Attendees (Companions)
CREATE POLICY "Attendees read own or inviting student" ON public.attendees FOR SELECT USING (auth.uid() = id OR invited_by_student_id = auth.uid() OR public.is_any_admin(auth.uid()));
CREATE POLICY "Attendees insert own" ON public.attendees FOR INSERT WITH CHECK (auth.uid() = id);

-- Invitations
CREATE POLICY "Students manage own invitations" ON public.invitations FOR ALL USING (student_id = auth.uid() OR public.is_any_admin(auth.uid()));
CREATE POLICY "Authenticated read active invitation by code" ON public.invitations FOR SELECT USING (is_active = true AND auth.role() = 'authenticated');

-- Registrations
CREATE POLICY "Users read own registration" ON public.registrations FOR SELECT USING (profile_id = auth.uid() OR public.is_any_admin(auth.uid()));
CREATE POLICY "Users insert own registration" ON public.registrations FOR INSERT WITH CHECK (profile_id = auth.uid());
CREATE POLICY "Admins update registrations" ON public.registrations FOR UPDATE USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));

-- Payments (Users can read own, NEVER update status)
CREATE POLICY "Users read own payments" ON public.payments FOR SELECT USING (profile_id = auth.uid() OR public.is_any_admin(auth.uid()));
CREATE POLICY "Users insert own pending payment" ON public.payments FOR INSERT WITH CHECK (profile_id = auth.uid() AND status = 'pending');
CREATE POLICY "Admins manage payments" ON public.payments FOR UPDATE USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin', 'payments_team']::admin_role_type[]));

-- Tickets (Users can read own, NEVER insert/update)
CREATE POLICY "Users read own tickets" ON public.tickets FOR SELECT USING (profile_id = auth.uid() OR public.is_any_admin(auth.uid()));

-- Check-ins
CREATE POLICY "Checkin team and admins read/write" ON public.check_ins FOR SELECT USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin', 'checkin_team']::admin_role_type[]));

-- Notifications
CREATE POLICY "Users read own or global notifications" ON public.notifications FOR SELECT USING (profile_id = auth.uid() OR profile_id IS NULL OR public.is_any_admin(auth.uid()));
CREATE POLICY "Users insert own support tickets" ON public.notifications FOR INSERT WITH CHECK (profile_id = auth.uid() AND category = 'support_ticket');
CREATE POLICY "Users mark own notifications read" ON public.notifications FOR UPDATE USING (profile_id = auth.uid());
CREATE POLICY "Admins manage notifications" ON public.notifications FOR ALL USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));

-- Photos & Albums
CREATE POLICY "Public read published albums" ON public.photo_albums FOR SELECT USING (is_public = true OR public.is_any_admin(auth.uid()));
CREATE POLICY "Admins manage albums" ON public.photo_albums FOR ALL USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));

CREATE POLICY "Read photos of public albums" ON public.photos FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.photo_albums a WHERE a.id = album_id AND a.is_public = true)
  OR public.is_any_admin(auth.uid())
);
CREATE POLICY "Admins manage photos" ON public.photos FOR ALL USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));

-- Admin Roles & Audit Logs
CREATE POLICY "Admins read roles" ON public.admin_roles FOR SELECT USING (profile_id = auth.uid() OR public.has_admin_role(auth.uid(), ARRAY['superadmin']::admin_role_type[]));
CREATE POLICY "Superadmin manage roles" ON public.admin_roles FOR ALL USING (public.has_admin_role(auth.uid(), ARRAY['superadmin']::admin_role_type[]));
CREATE POLICY "Admins read audit logs" ON public.audit_logs FOR SELECT USING (public.has_admin_role(auth.uid(), ARRAY['superadmin', 'admin']::admin_role_type[]));
CREATE POLICY "Admins insert audit logs" ON public.audit_logs FOR INSERT WITH CHECK (public.is_any_admin(auth.uid()));
