-- Virtual Try-On: consent, private photos, picture requests and cost limits.

-- 1. Consent. Users cannot write this table directly, so its history holds.
alter table public.user_consents drop constraint user_consents_consent_type_check;
alter table public.user_consents add constraint user_consents_consent_type_check
  check (consent_type in ('terms', 'privacy', 'marketing', 'try_on'));

-- At most one active try-on consent per user.
create unique index user_consents_active_try_on_idx on public.user_consents (user_id)
  where consent_type = 'try_on' and withdrawn_at is null;

create function public.withdraw_try_on_consent()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.user_consents
  set withdrawn_at = now()
  where user_id = (select auth.uid()) and consent_type = 'try_on' and withdrawn_at is null;
$$;

create function public.grant_try_on_consent(p_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  -- Agreeing to a new text ends the agreement to the old one.
  update public.user_consents
  set withdrawn_at = now()
  where user_id = auth.uid() and consent_type = 'try_on' and withdrawn_at is null
    and version <> p_version;
  insert into public.user_consents (user_id, consent_type, version)
  values (auth.uid(), 'try_on', p_version)
  on conflict (user_id) where consent_type = 'try_on' and withdrawn_at is null do nothing;
end;
$$;

-- 2. Permission to process a product image, separate from showing it.
alter table public.product_images
  add column allows_try_on boolean not null default false;

-- 3. Limits. Only the service key can change them.
create table public.try_on_settings (
  id boolean primary key default true check (id),
  enabled boolean not null default true,
  daily_user_limit integer not null default 5 check (daily_user_limit >= 0),
  daily_total_limit integer not null default 40 check (daily_total_limit >= 0)
);
insert into public.try_on_settings default values;

-- Kept apart from the sessions: deleting a picture must not give back a try.
create table public.try_on_usage (
  day date not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  used integer not null check (used > 0),
  primary key (day, user_id)
);
create index try_on_usage_user_idx on public.try_on_usage (user_id);

-- 4. One row for each requested picture.
create table public.try_on_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  brand_name text not null,
  is_demo boolean not null,
  status text not null default 'processing'
    check (status in ('processing', 'succeeded', 'failed')),
  -- The service that makes the picture. 'demo' means that no AI was used.
  provider text not null check (char_length(provider) between 1 and 40),
  provider_job text check (char_length(provider_job) <= 500),
  error_code text check (error_code ~ '^[a-z_]{1,40}$'),
  -- Pictures that the user did not choose to keep are deleted automatically.
  kept boolean not null default false,
  created_at timestamptz not null default now(),
  finished_at timestamptz,
  check ((status = 'failed') = (error_code is not null))
);
create index try_on_sessions_user_idx on public.try_on_sessions (user_id, created_at desc);
create index try_on_sessions_product_idx on public.try_on_sessions (product_id);

alter table public.try_on_settings enable row level security;
alter table public.try_on_usage enable row level security;
alter table public.try_on_sessions enable row level security;

revoke all on public.try_on_settings, public.try_on_usage, public.try_on_sessions
  from anon, authenticated;
-- No insert right: sessions start only through the function below.
grant select, delete on public.try_on_sessions to authenticated;
grant update (status, provider_job, error_code, kept, finished_at)
  on public.try_on_sessions to authenticated;
grant select, update on public.try_on_settings to service_role;
grant select on public.try_on_usage to service_role;
grant select, update, delete on public.try_on_sessions to service_role;

create policy "Users manage their own try-on sessions"
  on public.try_on_sessions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 5. Private files: <user id>/photo.jpg and <user id>/results/<session id>.jpg.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('try-on', 'try-on', false, 5242880, array['image/jpeg']);

create function public.is_own_try_on_file(p_name text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select split_part(p_name, '/', 1) = (select auth.uid())::text;
$$;

-- Fixed names keep one person from filling the storage.
create function public.can_write_try_on_file(p_name text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.user_consents c
    where c.user_id = (select auth.uid())
      and c.consent_type = 'try_on'
      and c.withdrawn_at is null
  ) and (
    p_name = (select auth.uid())::text || '/photo.jpg'
    or exists (
      select 1 from public.try_on_sessions s
      where s.user_id = (select auth.uid())
        and s.status = 'processing'
        and p_name = s.user_id::text || '/results/' || s.id::text || '.jpg'
    )
  );
$$;

create policy "Users read their own try-on files"
  on storage.objects for select to authenticated
  using (bucket_id = 'try-on' and public.is_own_try_on_file(name));
create policy "Users add their own try-on files"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'try-on' and public.can_write_try_on_file(name));
create policy "Users replace their own try-on files"
  on storage.objects for update to authenticated
  using (bucket_id = 'try-on' and public.is_own_try_on_file(name))
  with check (bucket_id = 'try-on' and public.can_write_try_on_file(name));
create policy "Users delete their own try-on files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'try-on' and public.is_own_try_on_file(name));

-- 6. Starting a picture. Every rule that protects people or money is checked
-- here, in one transaction, so that no other route can skip it.
create function public.start_try_on(p_product_id uuid, p_provider text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_today date := (now() at time zone 'utc')::date;
  v_settings public.try_on_settings%rowtype;
  v_used integer;
  v_total integer;
  v_session uuid;
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  -- One at a time, so simultaneous requests cannot slip past the limits.
  perform pg_advisory_xact_lock(hashtext('try_on'));

  select * into v_settings from public.try_on_settings;
  if not coalesce(v_settings.enabled, false) then
    raise exception 'Try-on is switched off' using errcode = 'FT001';
  end if;
  if not exists (
    select 1 from public.user_consents
    where user_id = v_user and consent_type = 'try_on' and withdrawn_at is null
  ) then
    raise exception 'Consent is missing' using errcode = 'FT002';
  end if;
  if not exists (
    select 1 from storage.objects
    where bucket_id = 'try-on' and name = v_user::text || '/photo.jpg'
  ) then
    raise exception 'Photo is missing' using errcode = 'FT003';
  end if;

  select coalesce(sum(used), 0), coalesce(sum(used) filter (where user_id = v_user), 0)
  into v_total, v_used
  from public.try_on_usage where day = v_today;
  if v_used >= v_settings.daily_user_limit then
    raise exception 'Daily limit of the user reached' using errcode = 'FT004';
  end if;
  if v_total >= v_settings.daily_total_limit then
    raise exception 'Daily limit of the service reached' using errcode = 'FT005';
  end if;

  insert into public.try_on_sessions (
    user_id, product_id, product_name, brand_name, is_demo, provider
  )
  select v_user, p.id, p.name, b.name, b.is_demo, p_provider
  from public.products p
  join public.brands b on b.id = p.brand_id
  where p.id = p_product_id
    and p.is_active
    and b.status = 'active'
    and p.category <> 'shoes'
    and exists (
      select 1 from public.product_images i
      where i.product_id = p.id and i.allows_try_on
    )
  returning id into v_session;
  if v_session is null then
    raise exception 'Product cannot be tried on' using errcode = 'FT006';
  end if;

  insert into public.try_on_usage (day, user_id, used) values (v_today, v_user, 1)
  on conflict (day, user_id) do update set used = public.try_on_usage.used + 1;
  return v_session;
end;
$$;

-- 7. Files whose time has passed. The cleanup command removes them through the
-- storage service, because deleting rows here would leave the files behind.
create function public.expired_try_on_files()
returns table (name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.name
  from storage.objects o
  left join auth.users u on u.id::text = split_part(o.name, '/', 1)
  left join public.try_on_sessions s
    on o.name = s.user_id::text || '/results/' || s.id::text || '.jpg'
  where o.bucket_id = 'try-on' and (
    u.id is null
    or not exists (
      select 1 from public.user_consents c
      where c.user_id = u.id and c.consent_type = 'try_on' and c.withdrawn_at is null
    )
    or (
      split_part(o.name, '/', 2) = 'results'
      and (s.id is null or (not s.kept and s.created_at < now() - interval '7 days'))
    )
    or (
      o.name = u.id::text || '/photo.jpg'
      and o.updated_at < now() - interval '30 days'
      and not exists (
        select 1 from public.try_on_sessions r
        where r.user_id = u.id and r.created_at > now() - interval '30 days'
      )
    )
  )
  limit 1000;
$$;

revoke execute on function public.withdraw_try_on_consent() from public, anon;
revoke execute on function public.grant_try_on_consent(text) from public, anon;
revoke execute on function public.start_try_on(uuid, text) from public, anon;
revoke execute on function public.is_own_try_on_file(text) from public, anon;
revoke execute on function public.can_write_try_on_file(text) from public, anon;
revoke execute on function public.expired_try_on_files() from public, anon, authenticated;
grant execute on function public.withdraw_try_on_consent() to authenticated;
grant execute on function public.grant_try_on_consent(text) to authenticated;
grant execute on function public.start_try_on(uuid, text) to authenticated;
grant execute on function public.is_own_try_on_file(text) to authenticated;
grant execute on function public.can_write_try_on_file(text) to authenticated;
grant execute on function public.expired_try_on_files() to service_role;

-- 8. The import, unchanged except that it keeps the new permission of images.
create or replace function public.import_catalog(
  p_brand text,
  p_market text,
  p_products jsonb,
  p_deactivate_missing boolean default false
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_brand public.brands%rowtype;
  v_source text;
  v_item jsonb;
  v_variant jsonb;
  v_image jsonb;
  v_product_id uuid;
  v_variant_id uuid;
  v_products integer := 0;
  v_variants integer := 0;
  v_deactivated integer := 0;
begin
  select * into v_brand from public.brands where slug = p_brand;
  if not found then
    raise exception 'Unknown brand: %', p_brand;
  end if;
  if v_brand.status <> 'active' then
    raise exception 'Brand % is not active. Activate it only with an authorized source.', p_brand;
  end if;
  v_source := case when v_brand.is_demo then 'demo' else 'csv' end;

  for v_item in select * from jsonb_array_elements(p_products) loop
    insert into public.products as p (
      brand_id, external_product_id, market, name, description, category,
      department, cut, material, stretch, product_url, source, is_active,
      source_updated_at, last_synced_at
    )
    values (
      v_brand.id, v_item ->> 'externalId', p_market, v_item ->> 'name',
      v_item ->> 'description', v_item ->> 'category', v_item ->> 'department',
      v_item ->> 'cut', v_item ->> 'material', v_item ->> 'stretch',
      v_item ->> 'productUrl', v_source, true,
      (v_item ->> 'sourceUpdatedAt')::timestamptz, now()
    )
    on conflict (brand_id, market, external_product_id) do update set
      name = excluded.name,
      description = excluded.description,
      category = excluded.category,
      department = excluded.department,
      cut = excluded.cut,
      material = excluded.material,
      stretch = excluded.stretch,
      product_url = excluded.product_url,
      source = excluded.source,
      is_active = true,
      source_updated_at = excluded.source_updated_at,
      last_synced_at = excluded.last_synced_at
    returning p.id into v_product_id;
    v_products := v_products + 1;

    delete from public.product_images where product_id = v_product_id;
    for v_image in select * from jsonb_array_elements(v_item -> 'images') loop
      insert into public.product_images (product_id, image_url, alt, rights, allows_try_on)
      values (
        v_product_id, v_image ->> 'url', v_image ->> 'alt', v_image ->> 'rights',
        coalesce((v_image ->> 'allowsTryOn')::boolean, false)
      );
    end loop;

    -- Sizes that disappeared stay in the database: a wardrobe may use them.
    update public.product_variants set is_active = false
    where product_id = v_product_id
      and sku not in (
        select value ->> 'sku' from jsonb_array_elements(v_item -> 'variants')
      );

    for v_variant in select * from jsonb_array_elements(v_item -> 'variants') loop
      insert into public.product_variants as v (
        product_id, sku, size_label, color, price, currency, availability, position, is_active
      )
      values (
        v_product_id, v_variant ->> 'sku', v_variant ->> 'size', v_variant ->> 'color',
        (v_variant ->> 'price')::numeric, v_variant ->> 'currency',
        v_variant ->> 'availability', (v_variant ->> 'position')::integer, true
      )
      on conflict (product_id, sku) do update set
        size_label = excluded.size_label,
        color = excluded.color,
        price = excluded.price,
        currency = excluded.currency,
        availability = excluded.availability,
        position = excluded.position,
        is_active = true
      returning v.id into v_variant_id;
      v_variants := v_variants + 1;

      delete from public.product_measurements where variant_id = v_variant_id;
      insert into public.product_measurements (variant_id, measurement_type, value)
      select v_variant_id, key, value::numeric
      from jsonb_each_text(v_variant -> 'measurements');
    end loop;
  end loop;

  if p_deactivate_missing then
    update public.products set is_active = false
    where brand_id = v_brand.id
      and market = p_market
      and is_active
      and external_product_id not in (
        select value ->> 'externalId' from jsonb_array_elements(p_products)
      );
    get diagnostics v_deactivated = row_count;
  end if;

  insert into public.sync_jobs (
    brand_id, market, source, status, products_count, variants_count, deactivated_count
  )
  values (v_brand.id, p_market, v_source, 'succeeded', v_products, v_variants, v_deactivated);

  return jsonb_build_object(
    'products', v_products, 'variants', v_variants, 'deactivated', v_deactivated
  );
end;
$$;
