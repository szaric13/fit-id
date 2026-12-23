-- Smart Size: the latest suggestion per product, and how the garment really fit.

create table public.fit_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  -- Empty when no size of the product fits.
  recommended_size text check (char_length(recommended_size) between 1 and 20),
  confidence text check (confidence in ('high', 'medium', 'low')),
  -- Codes for what was compared and what was missing. No body measurements.
  explanation jsonb not null default '{}' check (jsonb_typeof(explanation) = 'object'),
  rules_version integer not null check (rules_version > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id),
  check ((recommended_size is null) = (confidence is null))
);

create table public.fit_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  size_label text not null check (char_length(size_label) between 1 and 20),
  outcome text not null check (
    outcome in ('as_expected', 'too_small', 'too_large', 'different')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id, size_label)
);

create index fit_recommendations_product_idx on public.fit_recommendations (product_id);
create index fit_feedback_product_idx on public.fit_feedback (product_id);

create trigger set_updated_at before update on public.fit_recommendations
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.fit_feedback
  for each row execute function public.set_updated_at();

alter table public.fit_recommendations enable row level security;
alter table public.fit_feedback enable row level security;

revoke all on public.fit_recommendations, public.fit_feedback from anon, authenticated;
grant select, insert, update, delete
  on public.fit_recommendations, public.fit_feedback to authenticated;

create policy "Users manage their own recommendations"
  on public.fit_recommendations for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own fit feedback"
  on public.fit_feedback for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
