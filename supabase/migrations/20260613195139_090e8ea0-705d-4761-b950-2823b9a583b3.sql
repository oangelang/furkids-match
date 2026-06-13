
-- Add search_path to touch_updated_at
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end;
$$;

-- Lock down handle_new_user (trigger-only)
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- has_role: only authenticated needs it (policies evaluate as caller role)
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
