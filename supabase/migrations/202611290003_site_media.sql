create table public.homepage_slides (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index homepage_slides_active_order_idx
  on public.homepage_slides (is_active, sort_order);

alter table public.homepage_slides enable row level security;

create policy "Public can read active homepage slides" on public.homepage_slides
  for select to anon, authenticated using (is_active = true);
create policy "Admins can read all homepage slides" on public.homepage_slides
  for select to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()));
create policy "Admins manage homepage slides" on public.homepage_slides
  for all to authenticated
  using (exists (select 1 from public.admin_profiles where user_id = auth.uid()))
  with check (exists (select 1 from public.admin_profiles where user_id = auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can read site assets" on storage.objects
  for select to anon, authenticated using (bucket_id = 'site-assets');
create policy "Admins upload site assets" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'site-assets'
    and exists (select 1 from public.admin_profiles where user_id = auth.uid())
  );
create policy "Admins update site assets" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'site-assets'
    and exists (select 1 from public.admin_profiles where user_id = auth.uid())
  )
  with check (
    bucket_id = 'site-assets'
    and exists (select 1 from public.admin_profiles where user_id = auth.uid())
  );
create policy "Admins delete site assets" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'site-assets'
    and exists (select 1 from public.admin_profiles where user_id = auth.uid())
  );
