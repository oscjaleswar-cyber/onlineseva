-- Online Seva Central Government-Service Payment Register
-- Run ONLY in the Online Seva Supabase project after reviewing the schema.
-- This migration does NOT create a stored-value wallet or hold customer funds.
-- Retailers pay on the relevant official portal using their own authorized payment method,
-- then submit the official transaction reference/receipt for verification.

begin;

-- Extend the existing profile role model without changing existing customer/admin rows.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('customer', 'retailer', 'admin'));

create table if not exists public.retailer_shops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  shop_name text not null,
  phone text,
  address text,
  status text not null default 'active' check (status in ('active', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_online_seva_retailer()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'retailer' and is_active = true
  );
$$;

alter table public.retailer_shops enable row level security;

drop policy if exists "Retailers can read own shop" on public.retailer_shops;
create policy "Retailers can read own shop" on public.retailer_shops
for select to authenticated using (user_id = auth.uid() and public.is_online_seva_retailer());

drop policy if exists "Admins can manage retailer shops" on public.retailer_shops;
create policy "Admins can manage retailer shops" on public.retailer_shops
for all to authenticated using (public.is_online_seva_admin())
with check (public.is_online_seva_admin());

drop policy if exists "Retailers can create own shop profile" on public.retailer_shops;
create policy "Retailers can create own shop profile" on public.retailer_shops
for insert to authenticated with check (
  user_id = auth.uid() and public.is_online_seva_retailer() and status = 'active'
);

drop policy if exists "Retailers can update own active shop details" on public.retailer_shops;
create policy "Retailers can update own active shop details" on public.retailer_shops
for update to authenticated using (
  user_id = auth.uid() and public.is_online_seva_retailer() and status = 'active'
) with check (
  user_id = auth.uid() and public.is_online_seva_retailer() and status = 'active'
);

create table if not exists public.service_payments (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique,
  retailer_id uuid not null references public.profiles(id),
  shop_id uuid references public.retailer_shops(id),
  customer_name text not null,
  customer_phone text,
  service_code text not null,
  service_name text not null,
  department_name text,
  official_portal_url text,
  -- Store only a masked applicant reference (for example, ******1234).
  -- Never store full Aadhaar, PAN, bank, card, OTP, or authentication credentials.
  applicant_reference_masked text,
  government_fee numeric(12,2) not null default 0 check (government_fee >= 0),
  service_charge numeric(12,2) not null default 0 check (service_charge >= 0),
  total_amount numeric(12,2) generated always as (government_fee + service_charge) stored,
  payment_method text not null check (payment_method in ('upi','cash','card','net_banking','other')),
  payment_reference text,
  government_receipt_number text,
  official_receipt_path text,
  status text not null default 'draft'
    check (status in ('draft','submitted','verified','failed','refund_pending','refunded')),
  retailer_note text,
  admin_note text,
  submitted_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint service_payments_official_url_http
    check (official_portal_url is null or official_portal_url ~* '^https?://')
);

comment on table public.service_payments is
  'Retailer-assisted government service payment register. Not a wallet, bank account, escrow, or government receipt issuer.';
comment on column public.service_payments.official_receipt_path is
  'Private Storage path to the official department/provider receipt uploaded by the retailer.';
comment on column public.service_payments.applicant_reference_masked is
  'Masked reference only; never store full Aadhaar/PAN or other sensitive identity numbers.';

create or replace function public.assign_online_seva_receipt_number()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.receipt_number is null or btrim(new.receipt_number) = '' then
    new.receipt_number := 'OS-' || to_char(now(), 'YYYYMMDD') || '-' ||
      upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists service_payments_assign_receipt on public.service_payments;
create trigger service_payments_assign_receipt
before insert on public.service_payments
for each row execute function public.assign_online_seva_receipt_number();

create index if not exists service_payments_retailer_created_idx
  on public.service_payments (retailer_id, created_at desc);
create index if not exists service_payments_status_created_idx
  on public.service_payments (status, created_at desc);

alter table public.service_payments enable row level security;

drop policy if exists "Retailers can read own service payments" on public.service_payments;
create policy "Retailers can read own service payments" on public.service_payments
for select to authenticated using (
  retailer_id = auth.uid() and public.is_online_seva_retailer()
);

drop policy if exists "Admins can read all service payments" on public.service_payments;
create policy "Admins can read all service payments" on public.service_payments
for select to authenticated using (public.is_online_seva_admin());

drop policy if exists "Retailers can create own payment drafts" on public.service_payments;
create policy "Retailers can create own payment drafts" on public.service_payments
for insert to authenticated with check (
  retailer_id = auth.uid()
  and public.is_online_seva_retailer()
  and status = 'draft'
);

drop policy if exists "Retailers can submit own draft payments" on public.service_payments;
create policy "Retailers can submit own draft payments" on public.service_payments
for update to authenticated using (
  retailer_id = auth.uid()
  and public.is_online_seva_retailer()
  and status = 'draft'
) with check (
  retailer_id = auth.uid()
  and public.is_online_seva_retailer()
  and status in ('draft','submitted')
);

drop policy if exists "Admins can review service payments" on public.service_payments;
create policy "Admins can review service payments" on public.service_payments
for update to authenticated using (public.is_online_seva_admin())
with check (public.is_online_seva_admin());

drop policy if exists "Retailers can delete own unsubmitted drafts" on public.service_payments;
create policy "Retailers can delete own unsubmitted drafts" on public.service_payments
for delete to authenticated using (
  retailer_id = auth.uid()
  and public.is_online_seva_retailer()
  and status = 'draft'
);

-- Official receipt files stay private. Paths must begin with the authenticated retailer UUID.
insert into storage.buckets (id, name, public)
values ('payment-receipts', 'payment-receipts', false)
on conflict (id) do update set public = false;

drop policy if exists "Retailers can upload own payment receipts" on storage.objects;
create policy "Retailers can upload own payment receipts" on storage.objects
for insert to authenticated with check (
  bucket_id = 'payment-receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.is_online_seva_retailer()
);

drop policy if exists "Retailers and admins can read payment receipts" on storage.objects;
create policy "Retailers and admins can read payment receipts" on storage.objects
for select to authenticated using (
  bucket_id = 'payment-receipts'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_online_seva_admin()
  )
);

drop policy if exists "Retailers can replace own payment receipt files" on storage.objects;
create policy "Retailers can replace own payment receipt files" on storage.objects
for update to authenticated using (
  bucket_id = 'payment-receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.is_online_seva_retailer()
) with check (
  bucket_id = 'payment-receipts'
  and (storage.foldername(name))[1] = auth.uid()::text
  and public.is_online_seva_retailer()
);

commit;
