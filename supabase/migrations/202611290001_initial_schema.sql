create extension if not exists "pgcrypto";

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.dishes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  description text not null default '',
  price integer not null check (price >= 0),
  category_id uuid references public.categories(id) on delete set null,
  image_url text,
  available boolean not null default true,
  popular boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.restaurant_settings (
  id integer primary key default 1 check (id = 1),
  name text not null default 'MONICA RESTO',
  slogan text not null default 'Le goût du plaisir',
  description text not null default '',
  phone text,
  address text,
  opening_hours text,
  logo_url text,
  social_links jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.tables (
  id text primary key check (id ~ '^T([0-9]{2})$'),
  created_at timestamptz not null default now()
);

insert into public.restaurant_settings (id) values (1) on conflict (id) do nothing;
insert into public.tables (id)
select 'T' || lpad(generate_series::text, 2, '0') from generate_series(1,20)
on conflict (id) do nothing;

alter table public.categories enable row level security;
alter table public.dishes enable row level security;
alter table public.restaurant_settings enable row level security;
alter table public.tables enable row level security;

create policy "Public menu read" on public.categories for select using (true);
create policy "Public dishes read" on public.dishes for select using (true);
create policy "Public settings read" on public.restaurant_settings for select using (true);
create policy "Public tables read" on public.tables for select using (true);

create policy "Authenticated menu admin categories" on public.categories
  for all to authenticated using (true) with check (true);
create policy "Authenticated menu admin dishes" on public.dishes
  for all to authenticated using (true) with check (true);
create policy "Authenticated menu admin settings" on public.restaurant_settings
  for all to authenticated using (true) with check (true);
create policy "Authenticated menu admin tables" on public.tables
  for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public)
values ('dish-images', 'dish-images', true)
on conflict (id) do nothing;

create policy "Public dish images read" on storage.objects
  for select using (bucket_id = 'dish-images');
create policy "Authenticated dish images upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'dish-images');
create policy "Authenticated dish images update" on storage.objects
  for update to authenticated using (bucket_id = 'dish-images');
create policy "Authenticated dish images delete" on storage.objects
  for delete to authenticated using (bucket_id = 'dish-images');
