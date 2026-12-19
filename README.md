# ONLINE SOLUTION — Final Netlify Direct Deploy Package

## Deploy this ZIP
- This branch is packaged with the website files at the ZIP root.
- Extract the ZIP, then upload the extracted `netlify-deploy-ready` folder contents (select all files and folders inside it) to Netlify → Deploys → manual deploy.
- Do not upload the nested `onlineseva-final` source folder.
- The root `index.html` redirects to the existing customer/service portal at `/portal`.
- Existing portal design, customer login, admin login, customer management and service catalogue are retained.

## Supabase setup status
The live Supabase database setup has not been independently verified from this repository. Before using CMS or Music Management, check whether `public.site_content`, the `site-assets` bucket, and `public.site_music` exist with the policies defined in the SQL files. If any are missing, run the matching idempotent setup SQL in the Online Seva Supabase SQL Editor. Do not run setup against a different project; verify the project URL first.
The existing Smart Print tables and buckets are separate and were not modified.

The website uses the Supabase project URL and publishable key in `js/supabase-config.js`. Never put a Supabase service_role/secret key in browser files.

## Online Seva dashboard enhancements (Online Seva only)
This branch also adds the authenticated dashboard's animated business-partner banner, horizontal task-based loading overlay, and retailer background-music controls. These files are loaded only by `portal.html`; the SmartPrint repository is not changed.

### Music database setup
Before using Music Management, run `online-seva-music-setup.sql` once in the Online Seva Supabase SQL Editor. The same idempotent table/policy setup is also appended to `cms-setup.sql` for future fresh installations. It creates only the `site_music` settings row/table; it does not upload or store MP3 bytes. Admin writes/deletes are restricted by the existing `public.is_online_seva_admin()` policy helper.

Retailers need a direct HTTPS audio file URL supported by the browser. Browser autoplay rules may require the retailer to tap the banner's Music control once. Their mute choice is stored per signed-in account in that browser. Permanent Delete removes the Online Seva music settings row; it does not delete the file at the external audio host.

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


## Retailer-assisted Government Service Payment Desk

The development branch adds a retailer-only payment workspace, a service payment popup, private official-receipt storage, an admin payment review panel, and admin controls to promote a customer account to the retailer role.

### Setup (development only — not production deployed)

1. Review `service-payment-setup.sql` against the existing Online Seva Supabase project, then run it in that project only after confirming the project URL.
2. The migration extends the profile role check to `customer`, `retailer`, and `admin`; creates retailer shop profiles and service payment records; adds row-level security; creates a private `payment-receipts` storage bucket; and adds the Government Fees & Citizen Services category to the existing CMS if it is not already present.
3. Sign in as an Online Seva admin, open Customer Management, and use **Make Retailer** for an approved account. The retailer then signs in and completes their shop profile.
4. Retailer selects a service marked as payment-enabled, opens the official department/provider portal, pays there using a method accepted by that portal, returns to Online Seva, and submits the transaction reference and optional official receipt file.
5. Admin reviews the official reference/receipt and changes the record status. The retailer can print an Online Seva acknowledgement; it is clearly labelled as not being a Government receipt.

### Legal/payment boundary

This feature is a retailer-assisted payment record and acknowledgement workflow. It does not accept deposits, hold customer balances, operate a stored-value wallet, or claim to be a payment aggregator. Retailers pay on the official department/provider portal. A stored-value wallet or direct payment routing must wait for the required regulated payment partner/authorization and an approved integration. Online Seva acknowledgement is separate from the official department/provider receipt. Full Aadhaar/PAN numbers, OTPs, bank credentials and card details must not be stored.


Payment prompt eligibility: the catalogue contains 13 service entries, but only fee-capable services are marked payment-enabled. Aadhaar, Nirman Shramik, Voter ID, birth/death and ration-card services remain listed without a payment prompt until an applicable fee is confirmed on the selected official transaction. Never assume a fee or collect money for a free service.
