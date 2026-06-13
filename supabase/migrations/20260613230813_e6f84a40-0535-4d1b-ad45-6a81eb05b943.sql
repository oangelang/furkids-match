
-- ============ adopter_profiles ============
CREATE TABLE IF NOT EXISTS public.adopter_profiles (
  email text PRIMARY KEY,
  profile jsonb NOT NULL DEFAULT '{}'::jsonb,
  resume_token uuid NOT NULL DEFAULT gen_random_uuid(),
  last_link_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- The edge function uses the service_role; clients never read this table directly.
GRANT ALL ON public.adopter_profiles TO service_role;

ALTER TABLE public.adopter_profiles ENABLE ROW LEVEL SECURITY;

-- No anon/authenticated policies on purpose: all access goes through the
-- send-resume-link / resume-profile edge functions which use the service role.

CREATE TRIGGER adopter_profiles_touch
BEFORE UPDATE ON public.adopter_profiles
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ============ admin_allowlist policies ============
-- Admins can manage the allowlist via the app.
DROP POLICY IF EXISTS "admins can insert allowlist" ON public.admin_allowlist;
CREATE POLICY "admins can insert allowlist"
ON public.admin_allowlist FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "admins can delete allowlist" ON public.admin_allowlist;
CREATE POLICY "admins can delete allowlist"
ON public.admin_allowlist FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- When an email is added to the allowlist, immediately promote any existing
-- user with that email to admin.
CREATE OR REPLACE FUNCTION public.promote_allowlisted_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  SELECT u.id, 'admin'::app_role
  FROM auth.users u
  WHERE lower(u.email) = lower(NEW.email)
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS admin_allowlist_promote ON public.admin_allowlist;
CREATE TRIGGER admin_allowlist_promote
AFTER INSERT ON public.admin_allowlist
FOR EACH ROW EXECUTE FUNCTION public.promote_allowlisted_user();

-- When an email is removed from the allowlist, demote the matching user(s).
CREATE OR REPLACE FUNCTION public.demote_removed_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.user_roles ur
  USING auth.users u
  WHERE ur.user_id = u.id
    AND ur.role = 'admin'::app_role
    AND lower(u.email) = lower(OLD.email);
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS admin_allowlist_demote ON public.admin_allowlist;
CREATE TRIGGER admin_allowlist_demote
AFTER DELETE ON public.admin_allowlist
FOR EACH ROW EXECUTE FUNCTION public.demote_removed_admin();
