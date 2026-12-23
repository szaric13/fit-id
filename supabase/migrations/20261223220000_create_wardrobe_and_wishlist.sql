-- Wishlist and wardrobe. Names are copied from the product when it is saved,
-- so a piece keeps its name after the product leaves the catalog.

create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  product_name text not null check (char_length(product_name) between 1 and 200),
  brand_name text not null check (char_length(brand_name) between 1 and 100),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

create table public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Empty for pieces that the user described themselves.
  product_id uuid references public.products (id) on delete set null,
  name text not null check (char_length(name) between 1 and 200),
  brand_name text check (char_length(brand_name) between 1 and 100),
  category text not null check (
    category in (
      'outerwear', 'knitwear', 'shirts', 'tshirts', 'dresses', 'trousers', 'shoes', 'other'
    )
  ),
  is_demo boolean not null default false,
  size_label text not null check (char_length(size_label) between 1 and 20),
  color text check (char_length(color) between 1 and 50),
  status text not null default 'owned' check (status in ('ordered', 'owned', 'returned')),
  fit_feedback text check (
    fit_feedback in ('as_expected', 'too_small', 'too_large', 'different')
  ),
  purchased_at date check (purchased_at >= date '1950-01-01'),
  note text check (char_length(note) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index wishlist_items_product_idx on public.wishlist_items (product_id);
create index wardrobe_items_user_idx on public.wardrobe_items (user_id, created_at desc);
create index wardrobe_items_product_idx on public.wardrobe_items (product_id);

create trigger set_updated_at before update on public.wardrobe_items
  for each row execute function public.set_updated_at();

alter table public.wishlist_items enable row level security;
alter table public.wardrobe_items enable row level security;

revoke all on public.wishlist_items, public.wardrobe_items from anon, authenticated;
grant select, insert, delete on public.wishlist_items to authenticated;
grant select, insert, update, delete on public.wardrobe_items to authenticated;

create policy "Users manage their own wishlist"
  on public.wishlist_items for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users manage their own wardrobe"
  on public.wardrobe_items for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
