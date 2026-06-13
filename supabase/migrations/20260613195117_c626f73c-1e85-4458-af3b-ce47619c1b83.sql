
-- Roles
create type public.app_role as enum ('admin', 'user');
create type public.pet_species as enum ('dog', 'cat');
create type public.application_type as enum ('adopt', 'foster');
create type public.application_status as enum ('new', 'reviewing', 'approved', 'rejected', 'archived');

-- Admin allowlist
create table public.admin_allowlist (
  email text primary key,
  created_at timestamptz not null default now()
);
grant select on public.admin_allowlist to authenticated;
grant all on public.admin_allowlist to service_role;
alter table public.admin_allowlist enable row level security;
create policy "authenticated can read allowlist" on public.admin_allowlist
  for select to authenticated using (true);

insert into public.admin_allowlist (email) values
  ('angelang1201@gmail.com'),
  ('nagham.badawi@gmail.com');

-- Profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "users read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "users update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- User roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "users see own roles" on public.user_roles
  for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- Admins can read all profiles
create policy "admins read all profiles" on public.profiles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "admins read all roles" on public.user_roles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

-- New user trigger: create profile + grant role based on allowlist
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', new.email)
  )
  on conflict (id) do nothing;

  if exists (select 1 from public.admin_allowlist where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'admin')
      on conflict do nothing;
  end if;

  insert into public.user_roles (user_id, role) values (new.id, 'user')
    on conflict do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- updated_at helper
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

-- Pets
create table public.pets (
  id uuid primary key default gen_random_uuid(),
  species pet_species not null default 'dog',
  name text not null,
  sex text,
  age_label text,
  age_years numeric,
  breed text,
  weight_kg numeric,
  energy int check (energy between 1 and 5),
  good_with_kids boolean not null default false,
  good_with_dogs boolean not null default false,
  good_with_cats boolean not null default false,
  owner_experience boolean not null default false,
  vaccinated boolean not null default true,
  neutered boolean not null default false,
  medical text,
  bio text,
  story text,
  bonded_with text,
  location text default 'Furkids Sanctuary, Qatar',
  cover_photo text,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.pets to anon, authenticated;
grant insert, update, delete on public.pets to authenticated;
grant all on public.pets to service_role;
alter table public.pets enable row level security;
create policy "anyone reads published pets" on public.pets
  for select to anon, authenticated
  using (published = true or public.has_role(auth.uid(), 'admin'));
create policy "admins insert pets" on public.pets
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "admins update pets" on public.pets
  for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "admins delete pets" on public.pets
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));
create trigger pets_touch before update on public.pets
  for each row execute function public.touch_updated_at();

-- Pet photos
create table public.pet_photos (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets(id) on delete cascade,
  url text not null,
  position int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.pet_photos to anon, authenticated;
grant insert, update, delete on public.pet_photos to authenticated;
grant all on public.pet_photos to service_role;
alter table public.pet_photos enable row level security;
create policy "anyone reads pet photos" on public.pet_photos
  for select to anon, authenticated using (true);
create policy "admins insert pet photos" on public.pet_photos
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "admins update pet photos" on public.pet_photos
  for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "admins delete pet photos" on public.pet_photos
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Applications
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid references public.pets(id) on delete set null,
  pet_name text,
  type application_type not null,
  status application_status not null default 'new',
  full_name text not null,
  email text not null,
  phone text,
  adopter_profile jsonb not null default '{}'::jsonb,
  message text,
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
grant insert on public.applications to anon, authenticated;
grant select, update, delete on public.applications to authenticated;
grant all on public.applications to service_role;
alter table public.applications enable row level security;
create policy "anyone submits applications" on public.applications
  for insert to anon, authenticated with check (true);
create policy "admins read applications" on public.applications
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "users read own applications" on public.applications
  for select to authenticated using (auth.uid() = user_id);
create policy "admins update applications" on public.applications
  for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "admins delete applications" on public.applications
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));
