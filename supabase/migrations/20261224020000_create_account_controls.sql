-- Account controls: marketing consent and account deletion.

-- At most one active marketing consent per user.
create unique index user_consents_active_marketing_idx on public.user_consents (user_id)
  where consent_type = 'marketing' and withdrawn_at is null;

create function public.set_marketing_consent(p_granted boolean, p_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if p_granted then
    insert into public.user_consents (user_id, consent_type, version)
    values (auth.uid(), 'marketing', p_version)
    on conflict (user_id) where consent_type = 'marketing' and withdrawn_at is null do nothing;
  else
    update public.user_consents
    set withdrawn_at = now()
    where user_id = auth.uid() and consent_type = 'marketing' and withdrawn_at is null;
  end if;
end;
$$;

-- Deletes the account of the caller. Every table refers to auth.users with
-- "on delete cascade", so all data of the user goes with it.
create function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  -- A stolen or forgotten session is not enough: the password must have been
  -- entered during the last five minutes.
  if not exists (
    select 1
    from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) as step
    where step ->> 'method' = 'password'
      and to_timestamp((step ->> 'timestamp')::bigint) > now() - interval '5 minutes'
  ) then
    raise exception 'Password is needed again' using errcode = 'FT010';
  end if;
  -- Rows can be deleted here, but files only through the storage service.
  if exists (
    select 1 from storage.objects
    where bucket_id = 'try-on' and split_part(name, '/', 1) = v_user::text
  ) then
    raise exception 'Files must be deleted first' using errcode = 'FT011';
  end if;
  delete from auth.users where id = v_user;
end;
$$;

revoke execute on function public.set_marketing_consent(boolean, text) from public, anon;
revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.set_marketing_consent(boolean, text) to authenticated;
grant execute on function public.delete_own_account() to authenticated;
