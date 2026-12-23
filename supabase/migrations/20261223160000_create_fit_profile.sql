-- My Fit ID: profile, body data and individual measurements.
-- Lengths are stored in centimetres and weight in kilograms. Inches and pounds
-- are converted when they are entered and shown, so units never mix.

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 80),
  units text not null default 'metric' check (units in ('metric', 'imperial')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.body_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  height_cm numeric(5, 2) check (height_cm between 100 and 250),
  weight_kg numeric(5, 2) check (weight_kg between 30 and 300),
  preferred_fit text check (preferred_fit in ('slim', 'regular', 'relaxed', 'oversized')),
  preferred_comfort text check (preferred_comfort in ('closer', 'standard', 'looser')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measurement_type text not null check (
    measurement_type in (
      'chest', 'waist', 'hips', 'inseam', 'shoulder_width',
      'arm_length', 'neck', 'thigh', 'calf'
    )
  ),
  value numeric(5, 2) not null check (value between 10 and 250),
  unit text not null default 'cm' check (unit = 'cm'),
  source text not null default 'manual' check (source in ('manual', 'estimated')),
  confidence text not null check (confidence in ('high', 'medium', 'low')),
  measured_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Also serves as the index for looking up one user's measurements.
  unique (user_id, measurement_type)
);

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.body_profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.body_measurements
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.body_profiles enable row level security;
alter table public.body_measurements enable row level security;

revoke all on public.profiles, public.body_profiles, public.body_measurements
  from anon, authenticated;
grant select, insert, update, delete
  on public.profiles, public.body_profiles, public.body_measurements
  to authenticated;

-- One rule for every operation: a user reaches only rows that carry their id.
create policy "Users manage their own profile"
  on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own body profile"
  on public.body_profiles for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own measurements"
  on public.body_measurements for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
