-- ONLINE SOLUTION Dynamic CMS setup. Run after the existing profile/auth setup.
create table if not exists public.site_content (
 id text primary key check (id = 'main'),
 config jsonb not null default '{}'::jsonb,
 categories jsonb not null default '[]'::jsonb,
 banners jsonb not null default '[]'::jsonb,
 updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
drop policy if exists "Public can read published site content" on public.site_content;
create policy "Public can read published site content" on public.site_content for select to anon,authenticated using (true);
drop policy if exists "Admins can insert site content" on public.site_content;
create policy "Admins can insert site content" on public.site_content for insert to authenticated with check (public.is_online_seva_admin());
drop policy if exists "Admins can update site content" on public.site_content;
create policy "Admins can update site content" on public.site_content for update to authenticated using (public.is_online_seva_admin()) with check (public.is_online_seva_admin());
insert into public.site_content(id) values ('main') on conflict (id) do nothing;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('site-assets','site-assets',true,5242880,array['image/png','image/jpeg','image/webp','image/gif'])
on conflict(id) do update set public=true,file_size_limit=5242880,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Public can view site assets" on storage.objects;
create policy "Public can view site assets" on storage.objects for select to anon,authenticated using (bucket_id='site-assets');
drop policy if exists "Admins can upload site assets" on storage.objects;
create policy "Admins can upload site assets" on storage.objects for insert to authenticated with check (bucket_id='site-assets' and public.is_online_seva_admin());
drop policy if exists "Admins can update site assets" on storage.objects;
create policy "Admins can update site assets" on storage.objects for update to authenticated using (bucket_id='site-assets' and public.is_online_seva_admin()) with check (bucket_id='site-assets' and public.is_online_seva_admin());
drop policy if exists "Admins can delete site assets" on storage.objects;
create policy "Admins can delete site assets" on storage.objects for delete to authenticated using (bucket_id='site-assets' and public.is_online_seva_admin());

-- ONLINE SEVA ONLY: Dynamic background music settings.
-- Stores only the direct audio URL and settings, never the MP3 bytes.
create table if not exists public.site_music (
  id text primary key check (id = 'main'),
  audio_url text,
  enabled boolean not null default false,
  volume numeric(3,2) not null default 0.25 check (volume >= 0 and volume <= 1),
  updated_at timestamptz not null default now()
);
alter table public.site_music enable row level security;
drop policy if exists "Public can read Online Seva music settings" on public.site_music;
create policy "Public can read Online Seva music settings"
  on public.site_music for select to anon, authenticated using (true);
drop policy if exists "Online Seva admins can insert music settings" on public.site_music;
create policy "Online Seva admins can insert music settings"
  on public.site_music for insert to authenticated with check (public.is_online_seva_admin());
drop policy if exists "Online Seva admins can update music settings" on public.site_music;
create policy "Online Seva admins can update music settings"
  on public.site_music for update to authenticated using (public.is_online_seva_admin()) with check (public.is_online_seva_admin());
drop policy if exists "Online Seva admins can delete music settings" on public.site_music;
create policy "Online Seva admins can delete music settings"
  on public.site_music for delete to authenticated using (public.is_online_seva_admin());
insert into public.site_music(id) values ('main') on conflict (id) do nothing;
