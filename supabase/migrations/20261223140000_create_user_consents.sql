-- Records which legal documents a user accepted, in which version and when.
create table public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  consent_type text not null check (consent_type in ('terms', 'privacy', 'marketing')),
  version text not null check (char_length(version) between 1 and 50),
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz check (withdrawn_at >= granted_at)
);

create index user_consents_user_id_idx on public.user_consents (user_id);

alter table public.user_consents enable row level security;

-- Read-only for the owner. Rows are written by the trigger below, so the
-- history cannot be edited from the browser.
revoke all on public.user_consents from anon, authenticated;
grant select on public.user_consents to authenticated;

create policy "Users can read their own consents"
  on public.user_consents for select
  to authenticated
  using ((select auth.uid()) = user_id);

create function public.record_signup_consents()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  legal_version text := left(new.raw_user_meta_data ->> 'legal_version', 50);
begin
  -- Accounts created outside the sign-up form carry no consent information.
  if coalesce(legal_version, '') = '' then
    return new;
  end if;

  insert into public.user_consents (user_id, consent_type, version)
  values (new.id, 'terms', legal_version), (new.id, 'privacy', legal_version);

  if new.raw_user_meta_data ->> 'marketing_consent' = 'true' then
    insert into public.user_consents (user_id, consent_type, version)
    values (new.id, 'marketing', legal_version);
  end if;

  return new;
end;
$$;

revoke execute on function public.record_signup_consents() from public, anon, authenticated;

create trigger record_signup_consents
  after insert on auth.users
  for each row execute function public.record_signup_consents();
