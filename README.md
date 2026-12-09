# MAGNETRA Engineering Academy

A separate React + Vite learning website project. It does not modify or depend on the existing TransformerX calculator website.

## Included in this first version

- Dark navy / cyan responsive interface.
- Animated Three.js transformer model, pointer-controlled rotation and floating motion.
- Student registration using user ID + password + CAPTCHA.
- Student and owner login screens.
- One-time owner account claim protected by a server-only setup key.
- Owner registration closes after the first successful claim; owner login remains available for future sign-ins.
- Course dashboard with six transformer learning categories and topic detail pages.
- A starter self-paced practice quiz with saved student results.
- Owner student list with suspend/reactivate controls.
- Supabase SQL schema, Row Level Security policies and Edge Functions.

## Not included yet

Payment collection, premium subscriptions, coupons, monthly exam scheduling, certificates, email verification and self-service password recovery are intentionally not active in this first build. We can plan those after the basic learning site is deployed and tested. The current username-only account model uses a non-routable internal login email, so students cannot receive password-reset emails. Keep the owner credentials safe; owner account recovery would require an administrator to use the Supabase project dashboard.

## Quick start

1. Read `SETUP.md` completely.
2. Create a Supabase project and run `supabase/migrations/001_initial_schema.sql` in its SQL Editor.
3. Configure Cloudflare Turnstile and the Supabase Edge Function secrets.
4. Copy `.env.example` to `.env` and add the Supabase URL, public key and Turnstile site key.
5. Install dependencies with `npm install`.
6. Run locally with `npm run dev` or build with `npm run build`.
7. Deploy the Edge Functions and frontend using the steps in `SETUP.md`.

## Security notes

- Never put the Supabase service-role key, Turnstile secret or owner setup key in `.env` files prefixed with `VITE_`, frontend code or a public GitHub repository.
- Only the Supabase public/anon key belongs in the browser.
- CAPTCHA is checked by the Edge Functions using Cloudflare Siteverify. A browser-only CAPTCHA check is not sufficient.
- The owner claim is stored in the database and protected by a transaction lock. Hiding the setup button alone would not be secure.
- Do not use a demo/test CAPTCHA secret on a public production website.
- This code is a deployable starter project, not a substitute for security review and testing before public launch.
