# ONLINE SOLUTION — Final Netlify Direct Deploy Package

## Deploy this ZIP
- This branch is packaged with the website files at the ZIP root.
- Extract the ZIP, then upload the extracted `netlify-deploy-ready` folder contents (select all files and folders inside it) to Netlify → Deploys → manual deploy.
- Do not upload the nested `onlineseva-final` source folder.
- The root `index.html` redirects to the existing customer/service portal at `/portal`.
- Existing portal design, customer login, admin login, customer management and service catalogue are retained.

## Supabase setup status
The ONLINE SOLUTION Supabase project already has the separate CMS table `public.site_content`, the `site-assets` public image bucket, and the associated RLS policies installed. No need to rerun `cms-setup.sql`.
The existing Smart Print tables and buckets are separate and were not modified.

The website uses the Supabase project URL and publishable key in `js/supabase-config.js`. Never put a Supabase service_role/secret key in browser files.

## Admin CMS
Log in using your existing active Admin account. The Website Content Manager appears below Customer Management. It can update:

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

## No-deploy content updates
Once this code package is deployed, changes saved from the Website Content Manager are stored in Supabase and appear on the site without another Netlify deploy. Code, layout, or new feature changes still require a new deploy.
