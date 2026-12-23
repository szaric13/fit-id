-- Normalized product catalog. Every source is mapped into these tables.

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 100),
  website text check (website ~ '^https://'),
  -- 'active' is only for brands with an authorized, working product source.
  status text not null default 'coming_soon'
    check (status in ('active', 'coming_soon', 'inactive')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete restrict,
  external_product_id text not null check (char_length(external_product_id) between 1 and 100),
  market text not null check (market ~ '^[A-Z]{2}$'),
  name text not null check (char_length(name) between 1 and 200),
  description text check (char_length(description) <= 5000),
  category text not null check (
    category in ('outerwear', 'knitwear', 'shirts', 'tshirts', 'dresses', 'trousers', 'shoes')
  ),
  department text not null check (department in ('women', 'men', 'unisex')),
  cut text check (cut in ('slim', 'regular', 'relaxed', 'oversized')),
  material text check (char_length(material) <= 300),
  stretch text check (stretch in ('none', 'low', 'medium', 'high')),
  product_url text check (product_url ~ '^https://'),
  source text not null check (source in ('demo', 'csv', 'feed', 'api')),
  is_active boolean not null default true,
  source_updated_at timestamptz,
  last_synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, market, external_product_id)
);

create index products_browse_idx on public.products (market, category) where is_active;

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  image_url text not null check (image_url ~ '^https://'),
  alt text not null check (char_length(alt) between 1 and 300),
  -- Who permits FIT ID to show the image, and on what terms.
  rights text not null check (char_length(rights) between 1 and 300),
  position integer not null default 0,
  unique (product_id, image_url)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null check (char_length(sku) between 1 and 100),
  size_label text not null check (char_length(size_label) between 1 and 20),
  color text check (char_length(color) <= 50),
  price numeric(12, 2) check (price >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  availability text not null default 'unknown'
    check (availability in ('in_stock', 'out_of_stock', 'unknown')),
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, sku),
  check ((price is null) = (currency is null))
);

-- Finished garment measurements exactly as the source supplied them.
create table public.product_measurements (
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  measurement_type text not null check (
    measurement_type in (
      'chest', 'waist', 'hips', 'inseam', 'shoulder_width',
      'sleeve_length', 'neck', 'thigh', 'length'
    )
  ),
  value numeric(5, 2) not null check (value between 5 and 300),
  unit text not null default 'cm' check (unit = 'cm'),
  primary key (variant_id, measurement_type)
);

create table public.sync_jobs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid references public.brands (id) on delete set null,
  market text not null,
  source text not null,
  status text not null check (status in ('succeeded', 'failed')),
  products_count integer not null default 0,
  variants_count integer not null default 0,
  deactivated_count integer not null default 0,
  error_summary text check (char_length(error_summary) <= 2000),
  started_at timestamptz not null default now(),
  finished_at timestamptz not null default now()
);

create index sync_jobs_brand_idx on public.sync_jobs (brand_id, started_at desc);

create trigger set_updated_at before update on public.brands
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

-- Access: signed-in users read approved data, only the import key writes.
alter table public.brands enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_measurements enable row level security;
alter table public.sync_jobs enable row level security;

revoke all on public.brands, public.products, public.product_images,
  public.product_variants, public.product_measurements, public.sync_jobs
  from anon, authenticated;
grant select on public.brands, public.products, public.product_images,
  public.product_variants, public.product_measurements
  to authenticated;
grant select, insert, update, delete on public.brands, public.products,
  public.product_images, public.product_variants, public.product_measurements,
  public.sync_jobs
  to service_role;

create policy "Brands are visible unless inactive"
  on public.brands for select to authenticated
  using (status <> 'inactive');

create policy "Active products of active brands are visible"
  on public.products for select to authenticated
  using (
    is_active and exists (
      select 1 from public.brands b
      where b.id = brand_id and b.status = 'active'
    )
  );

-- These follow the product: its own policy decides what the subquery can see.
create policy "Images of visible products are visible"
  on public.product_images for select to authenticated
  using (exists (select 1 from public.products p where p.id = product_id));

create policy "Active variants of visible products are visible"
  on public.product_variants for select to authenticated
  using (is_active and exists (select 1 from public.products p where p.id = product_id));

create policy "Measurements of visible variants are visible"
  on public.product_measurements for select to authenticated
  using (exists (select 1 from public.product_variants v where v.id = variant_id));

-- Search. Size, color, price and stock must match on the same variant.
create function public.search_products(
  p_market text,
  p_brand text default null,
  p_department text default null,
  p_category text default null,
  p_cut text default null,
  p_size text default null,
  p_color text default null,
  p_max_price numeric default null,
  p_in_stock boolean default false,
  p_sort text default 'newest',
  p_limit integer default 12,
  p_offset integer default 0
)
returns table (
  id uuid,
  name text,
  category text,
  brand_name text,
  is_demo boolean,
  price_from numeric,
  price_to numeric,
  currency text,
  in_stock boolean,
  image_url text,
  image_alt text,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with matches as (
    select
      p.id, p.name, p.category, b.name as brand_name, b.is_demo, p.created_at,
      min(v.price) as price_from,
      max(v.price) as price_to,
      min(v.currency) as currency,
      bool_or(v.availability = 'in_stock') as in_stock
    from public.products p
    join public.brands b on b.id = p.brand_id
    join public.product_variants v on v.product_id = p.id and v.is_active
    where p.is_active
      and p.market = p_market
      and (p_brand is null or b.slug = p_brand)
      and (p_department is null or p.department in (p_department, 'unisex'))
      and (p_category is null or p.category = p_category)
      and (p_cut is null or p.cut = p_cut)
      and (p_size is null or v.size_label = p_size)
      and (p_color is null or v.color = p_color)
      and (p_max_price is null or v.price <= p_max_price)
      and (not p_in_stock or v.availability = 'in_stock')
    group by p.id, b.id
  )
  select
    m.id, m.name, m.category, m.brand_name, m.is_demo, m.price_from, m.price_to,
    m.currency, m.in_stock, i.image_url, i.alt, count(*) over ()
  from matches m
  left join lateral (
    select image_url, alt from public.product_images
    where product_id = m.id order by position limit 1
  ) i on true
  order by
    case when p_sort = 'price_asc' then m.price_from end asc nulls last,
    case when p_sort = 'price_desc' then m.price_from end desc nulls last,
    case when p_sort = 'newest' then m.created_at end desc,
    m.name, m.id
  limit least(greatest(p_limit, 1), 48)
  offset greatest(p_offset, 0);
$$;

create function public.catalog_facets(p_market text)
returns table (sizes text[], colors text[], currency text)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    coalesce(array_agg(distinct v.size_label), '{}'),
    coalesce(array_agg(distinct v.color) filter (where v.color is not null), '{}'),
    min(v.currency)
  from public.products p
  join public.product_variants v on v.product_id = p.id and v.is_active
  where p.is_active and p.market = p_market;
$$;

-- Import. One call is one transaction, so a failed import changes nothing.
create function public.import_catalog(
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
      insert into public.product_images (product_id, image_url, alt, rights)
      values (v_product_id, v_image ->> 'url', v_image ->> 'alt', v_image ->> 'rights');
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

revoke execute on function public.search_products(text, text, text, text, text, text, text, numeric, boolean, text, integer, integer) from public, anon;
revoke execute on function public.catalog_facets(text) from public, anon;
revoke execute on function public.import_catalog(text, text, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.search_products(text, text, text, text, text, text, text, numeric, boolean, text, integer, integer) to authenticated;
grant execute on function public.catalog_facets(text) to authenticated;
grant execute on function public.import_catalog(text, text, jsonb, boolean) to service_role;

-- Two invented brands for demo products, and the brands we hope to work with.
insert into public.brands (slug, name, status, is_demo) values
  ('demo-atelier', 'Demo Atelier', 'active', true),
  ('demo-studio', 'Demo Studio', 'active', true),
  ('zara', 'Zara', 'coming_soon', false),
  ('massimo-dutti', 'Massimo Dutti', 'coming_soon', false),
  ('hm', 'H&M', 'coming_soon', false),
  ('reserved', 'Reserved', 'coming_soon', false),
  ('cos', 'COS', 'coming_soon', false);
