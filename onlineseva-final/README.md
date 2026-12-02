# ONLINE SOLUTION — Final Netlify Website

## Deploy
This folder is the Netlify publish directory. No build command is required.
The root page redirects visitors to the existing /portal website.

## Dynamic CMS (one-time setup)
1. Open Supabase Dashboard → SQL Editor.
2. Ensure the existing profile/auth setup and username-login migration have been run.
3. Run cms-setup.sql once.
4. Confirm your own profile has role admin and is_active = true.
5. Deploy this folder to Netlify.

## Admin CMS
Log in to the existing portal using your current Admin account. Website Content Manager appears below Customer Management.
Update brand, hero, contact, footer, About/Founder, SEO fields; upload images; edit services/categories JSON; publish festival and offer banners with start/end dates. Changes are stored in Supabase and appear live without redeploy.

Content/data changes do not require redeploy. New features, layout or code changes still require a deploy. Never put a service_role key in browser files.
