-- Online Seva only: dynamic background music settings.
-- Run once in the Online Seva Supabase SQL Editor. Does not affect SmartPrint.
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
