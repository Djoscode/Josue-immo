create table public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_profiles enable row level security;

create policy "Admins can read their own profile" on public.admin_profiles
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "Authenticated menu admin categories" on public.categories;
drop policy if exists "Authenticated menu admin dishes" on public.dishes;
drop policy if exists "Authenticated menu admin settings" on public.restaurant_settings;
drop policy if exists "Authenticated menu admin tables" on public.tables;

create policy "Admins manage categories" on public.categories
  for all to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid()));
create policy "Admins manage dishes" on public.dishes
  for all to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid()));
create policy "Admins manage settings" on public.restaurant_settings
  for all to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid()));
create policy "Admins manage tables" on public.tables
  for all to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid()));

drop policy if exists "Authenticated dish images upload" on storage.objects;
drop policy if exists "Authenticated dish images update" on storage.objects;
drop policy if exists "Authenticated dish images delete" on storage.objects;

create policy "Admins upload dish images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'dish-images'
    and exists (select 1 from public.admin_profiles where user_id = auth.uid())
  );
create policy "Admins update dish images" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'dish-images'
    and exists (select 1 from public.admin_profiles where user_id = auth.uid())
  )
  with check (
    bucket_id = 'dish-images'
    and exists (select 1 from public.admin_profiles where user_id = auth.uid())
  );
create policy "Admins delete dish images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'dish-images'
    and exists (select 1 from public.admin_profiles where user_id = auth.uid())
  );

update storage.buckets
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'dish-images';
