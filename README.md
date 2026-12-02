# ONLINE SOLUTION — Final Netlify Website

## Correct website entry
- The root URL redirects to the existing customer/service portal at `/portal`.
- The existing portal, login, customer management and service catalogue are retained.
- Do not deploy the repository root or the old project folders. Deploy the contents of this `onlineseva-final` folder.

## One-time Supabase setup
Open Supabase Dashboard → SQL Editor and run these files in this order, if the corresponding setup has not already been completed:

1. `supabase-setup.sql` — profiles, admin role helper and security policies.
2. `username-login-migration.sql` — username/customer ID login fields.
3. `customer-delete-function.sql` — secure customer deletion used by the existing Admin Panel.
4. `cms-setup.sql` — dynamic website content table, access policies and public image storage bucket.

After creating your account through the portal, set your own profile to admin in Supabase SQL Editor. Replace the email with the exact email stored on your profile:

```sql
update public.profiles
set role = 'admin', is_active = true
where email = 'YOUR_ADMIN_EMAIL@example.com';
```

Never put a Supabase service_role key in browser files. The website uses only the publishable/anon key.

## Admin CMS
Log in using your existing Admin account. The Website Content Manager appears below Customer Management. It can update:

- Brand name, tagline, logo text and logo image
- Hero heading and description
- Phone, WhatsApp and email
- Website announcement / notice and optional link
- Footer note
- Existing About section and Founder profile (kept inside About)
- SEO title and meta description
- Service categories and services, including optional `price` or `priceText`, image, icon, description, links and visibility
- Festival / offer banners with title, subtitle, image URL, link URL, start/end dates and enabled status
- Image uploads to the Supabase `site-assets` bucket

Services and banner editors accept JSON arrays. For a service, optional examples are `"price": 100` or `"priceText": "Starting ₹100"`. A banner uses `title`, `subtitle`, `image_url`, `link_url`, `starts_at`, `ends_at` and `enabled`.

## Deployment
This is a static site. No build command is required; Netlify publish directory is this folder. For manual Direct Deploy, extract the ZIP and drag the `onlineseva-final` folder (or its contents, depending on the Netlify upload prompt) into the deploy area.

After the one-time code deployment and Supabase setup, normal content/data changes are saved to Supabase and do not require another deploy. Changes to code, layout or new features still require a deployment.
