-- Online Seva only: dynamic background music settings.
-- Run after the Online Seva profiles/auth setup (supabase-setup.sql).
-- Does not affect SmartPrint or delete existing customer data.

-- Fail clearly if the required profile schema is not installed.
do $$
begin
  if to_regclass('public.profiles') is null then
    raise exception 'Online Seva profiles table is missing. Run supabase-setup.sql first, then rerun this migration.';
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='profiles' and column_name='role'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='profiles' and column_name='is_active'
  ) then
    raise exception 'Online Seva profiles table is missing required role/is_active columns. Apply the current supabase-setup.sql first.';
  end if;
end $$;

-- Ensure the admin-check helper exists and is tied to the authenticated profile.
create or replace function public.is_online_seva_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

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
  on public.site_music for insert to authenticated
  with check (public.is_online_seva_admin());

drop policy if exists "Online Seva admins can update music settings" on public.site_music;
create policy "Online Seva admins can update music settings"
  on public.site_music for update to authenticated
  using (public.is_online_seva_admin())
  with check (public.is_online_seva_admin());

drop policy if exists "Online Seva admins can delete music settings" on public.site_music;
create policy "Online Seva admins can delete music settings"
  on public.site_music for delete to authenticated
  using (public.is_online_seva_admin());

insert into public.site_music(id) values ('main')
on conflict (id) do nothing;
