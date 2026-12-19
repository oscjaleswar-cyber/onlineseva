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
  and exists (
    select 1 from public.retailer_shops s
    where s.id = shop_id and s.user_id = auth.uid() and s.status = 'active'
  )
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
  and exists (
    select 1 from public.retailer_shops s
    where s.id = shop_id and s.user_id = auth.uid() and s.status = 'active'
  )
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

-- Add the Government Fees & Citizen Services directory to the live CMS without
-- overwriting any categories already customized by the administrator.
do $online_seva_services$
declare
  new_category jsonb := $category_json${"id":"government-payments","title":"Government Fees & Citizen Services","subtitle":"Official portals for government applications, bills and payments","accent":"#0d6efd","services":[{"id":"epauti-land-revenue","name":"Pauti / Land Revenue Payment","icon":"🏡","description":"Odisha e-Pauti portal for land revenue payment, payment status and receipt download.","department":"Revenue & Disaster Management Department, Odisha","officialUrl":"https://odishalandrevenue.nic.in/","paymentEnabled":true,"accent":"#0d6efd","badge":"official","image":"","enabled":true,"tags":["Pauti","Khajana","Land Revenue","Odisha"],"whatsappMessage":"Hello Online Seva, I need help with e-Pauti / land revenue payment."},{"id":"odisha-land-records","name":"Land Records / Bhulekh","icon":"🗺️","description":"View Odisha land records and Record of Rights through the official Bhulekh portal.","department":"Revenue & Disaster Management Department, Odisha","officialUrl":"https://bhulekh.ori.nic.in/","paymentEnabled":false,"accent":"#0d6efd","image":"","enabled":true,"tags":["Bhulekh","RoR","Khata","Plot","Land Record"],"whatsappMessage":"Hello Online Seva, I need help with Odisha land records."},{"id":"odisha-certificates","name":"Certificate Services","icon":"📜","description":"Income, caste, residence and other eligible certificates through Odisha eDistrict.","department":"eDistrict Odisha","officialUrl":"https://edistrict.odisha.gov.in/","paymentEnabled":true,"accent":"#0d6efd","image":"","enabled":true,"tags":["Income Certificate","Caste Certificate","Residence Certificate","Legal Heir"],"whatsappMessage":"Hello Online Seva, I need help with an Odisha certificate."},{"id":"government-tax-payments","name":"Government Tax Payments","icon":"🧾","description":"Open the official GST or Income Tax portal and check the exact payable amount there before payment.","department":"GST / Income Tax Department","officialUrl":"https://www.gst.gov.in/","paymentEnabled":true,"accent":"#0d6efd","image":"","enabled":true,"tags":["GST","Income Tax","Tax","Challan"],"whatsappMessage":"Hello Online Seva, I need help with a government tax payment."},{"id":"electricity-water-bills","name":"Electricity / Water Bills","icon":"💡","description":"Use Odisha One to select the supported utility provider/service and confirm the bill amount.","department":"Odisha One / Utility Provider","officialUrl":"https://odishaone.gov.in/","paymentEnabled":true,"accent":"#0d6efd","image":"","enabled":true,"tags":["Electricity","Water Bill","TPCODL","TPNODL","TPWODL","TPSODL"],"whatsappMessage":"Hello Online Seva, I need help with an electricity or water bill."},{"id":"transport-fees","name":"Transport Services & Fees","icon":"🚘","description":"Driving licence, vehicle registration, road tax and e-Challan services through official Parivahan portals.","department":"Ministry of Road Transport & Highways","officialUrl":"https://parivahan.gov.in/","paymentEnabled":true,"accent":"#0d6efd","image":"","enabled":true,"tags":["Driving Licence","RC","Road Tax","Challan","Parivahan"],"whatsappMessage":"Hello Online Seva, I need help with a transport service or fee."},{"id":"aadhaar-services-payment","name":"Aadhaar Services","icon":"🪪","description":"Access UIDAI / myAadhaar services. Any applicable fee must be confirmed on the official portal. Payment is enabled only if the official portal shows a fee for the selected transaction.","department":"UIDAI","officialUrl":"https://myaadhaar.uidai.gov.in/","paymentEnabled":false,"accent":"#0d6efd","image":"","enabled":true,"tags":["Aadhaar","UIDAI","Update","PVC","e-Aadhaar"],"whatsappMessage":"Hello Online Seva, I need help with an Aadhaar service."},{"id":"nirman-shramik-services","name":"Nirman Shramik / Labour Services","icon":"👷","description":"Odisha Building & Other Construction Workers Welfare Board services, registration and eligible contributions. Payment is enabled only if the official portal shows a fee for the selected transaction.","department":"Odisha Building & Other Construction Workers Welfare Board","officialUrl":"https://nirmanshramik.odisha.gov.in/website/welcome","paymentEnabled":false,"accent":"#0d6efd","image":"","enabled":true,"tags":["Nirman Shramik","Labour Card","Construction Worker","Renewal"],"whatsappMessage":"Hello Online Seva, I need help with Nirman Shramik / Labour services."},{"id":"voter-id-services-payment","name":"Voter ID Services","icon":"🗳️","description":"New voter registration, correction, address shift, e-EPIC and application tracking via ECI. Payment is enabled only if the official portal shows a fee for the selected transaction.","department":"Election Commission of India","officialUrl":"https://voters.eci.gov.in/","paymentEnabled":false,"accent":"#0d6efd","image":"","enabled":true,"tags":["Voter ID","EPIC","Form 6","Form 8","Election Commission"],"whatsappMessage":"Hello Online Seva, I need help with a Voter ID service."},{"id":"pan-card-services-payment","name":"PAN Card Services","icon":"💳","description":"PAN application, correction, reprint and status through the authorized Protean PAN service portal.","department":"Income Tax Department / Protean","officialUrl":"https://tinpan.proteantech.in/","paymentEnabled":true,"accent":"#0d6efd","image":"","enabled":true,"tags":["PAN","Protean","NSDL","Correction","Reprint"],"whatsappMessage":"Hello Online Seva, I need help with a PAN Card service."},{"id":"birth-death-certificate-payment","name":"Birth / Death Certificate","icon":"📄","description":"Odisha birth and death registration and certificate services. Payment is enabled only if the official portal shows a fee for the selected transaction.","department":"Government of Odisha","officialUrl":"https://www.birthdeath.odisha.gov.in/","paymentEnabled":false,"accent":"#0d6efd","image":"","enabled":true,"tags":["Birth Certificate","Death Certificate","Registration"],"whatsappMessage":"Hello Online Seva, I need help with a birth or death certificate."},{"id":"ration-card-services-payment","name":"Ration Card Services","icon":"🍚","description":"Odisha Food Supplies citizen services for eligible ration-card applications and updates. Payment is enabled only if the official portal shows a fee for the selected transaction.","department":"Food Supplies & Consumer Welfare Department, Odisha","officialUrl":"https://www.foododisha.in/citizenservice.asp?GL=eservice&lnk=29","paymentEnabled":false,"accent":"#0d6efd","image":"","enabled":true,"tags":["Ration Card","Food Odisha","Name Add","Correction"],"whatsappMessage":"Hello Online Seva, I need help with a Ration Card service."},{"id":"other-government-fees","name":"Other Government Fees","icon":"🏛️","description":"Retailer-assisted payment record for other official fees. Open the relevant department portal and confirm the fee there.","department":"Relevant Government Department","officialUrl":"https://odishaone.gov.in/","paymentEnabled":true,"accent":"#0d6efd","image":"","enabled":true,"tags":["Government Fees","Application Fee","Registration Fee","Other Department"],"whatsappMessage":"Hello Online Seva, I need help with another government fee."}]}$category_json$::jsonb;
begin
  if to_regclass('public.site_content') is not null then
    update public.site_content
    set categories =
      (case when jsonb_typeof(categories) = 'array' then categories else '[]'::jsonb end)
      || jsonb_build_array(new_category),
      updated_at = now()
    where id = 'main'
      and not exists (
        select 1
        from jsonb_array_elements(case when jsonb_typeof(categories) = 'array' then categories else '[]'::jsonb end) as existing_category(value)
        where existing_category.value->>'id' = 'government-payments'
      );
  end if;
end;
$online_seva_services$;

create or replace function public.touch_online_seva_payment_updated_at()
returns trigger language plpgsql set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists service_payments_touch_updated_at on public.service_payments;
create trigger service_payments_touch_updated_at
before update on public.service_payments
for each row execute function public.touch_online_seva_payment_updated_at();

commit;
