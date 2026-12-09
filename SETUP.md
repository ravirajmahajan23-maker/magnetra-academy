# MAGNETRA — setup and deployment guide

This project is separate from the existing TransformerX site. Uploading the frontend files alone is not enough: the database and server functions must also be configured for registration, login, owner security and saved results to work.

## 1. Create the backend project

1. Create a new Supabase project for MAGNETRA. Do not reuse the database of the existing TransformerX site.
2. Open the new project's **SQL Editor**.
3. Open `supabase/migrations/001_initial_schema.sql` from this project, copy the complete file and run it once.
4. Confirm that these tables exist: `profiles`, `site_config`, `practice_results`.
5. Confirm that the `site_config` table has one row with `id = 1` and an empty `owner_user_id`.

The first owner account is created from the website's one-time setup screen. Do not manually create an owner by editing the profile role.

## 2. Create CAPTCHA keys

This project uses Cloudflare Turnstile.

1. Create a Turnstile widget in your Cloudflare dashboard.
2. Add the local development hostname (usually `localhost`) and your eventual website hostname to that widget.
3. Copy its **site key**. This is public and goes in the frontend `.env` as `VITE_TURNSTILE_SITE_KEY`.
4. Copy its **secret key**. This is private and goes only into Supabase Edge Function secrets as `TURNSTILE_SECRET_KEY`.

For local testing only, Cloudflare provides test keys. The `.env.example` includes the documented test site key. Use Cloudflare's matching test secret only as the Edge Function secret during local testing. Replace both with your own keys before public launch.

Turnstile must be validated by the server for registration, owner claim and login. The project does this in `supabase/functions/_shared/captcha.ts`.

## 3. Configure the frontend

1. Copy `.env.example` and name the copy `.env`.
2. Set:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_OR_PUBLISHABLE_KEY
VITE_TURNSTILE_SITE_KEY=YOUR_TURNSTILE_SITE_KEY
```

3. Never add `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY` or `OWNER_SETUP_KEY` to this file. Vite exposes `VITE_` variables to every website visitor.

## 4. Set server-only secrets

Use the Supabase CLI from a computer with Node.js installed. Install the Supabase CLI using the official Supabase instructions, log in, and link this local project to the new MAGNETRA Supabase project.

Set these server-only secrets (replace the example values):

```bash
supabase secrets set TURNSTILE_SECRET_KEY="YOUR_PRIVATE_TURNSTILE_SECRET"
supabase secrets set OWNER_SETUP_KEY="PASTE_A_RANDOM_PRIVATE_KEY_AT_LEAST_32_CHARACTERS_LONG"
```

Supabase injects the project URL and named API key dictionaries into Edge Functions. This project reads the current `SUPABASE_SECRET_KEYS` and `SUPABASE_PUBLISHABLE_KEYS` values, and also supports the legacy service-role/anon environment variables when present. You should only need to set the two custom secrets above. Never paste a secret key into frontend code.

Generate the owner setup key privately and store it somewhere safe. Do not put it in GitHub, a screenshot, or a frontend variable. Only the person setting up the platform should know it. The setup screen will ask for this key once.

## 5. Deploy the server functions

From the project folder, link the Supabase project and deploy:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy owner-status
supabase functions deploy register-student
supabase functions deploy claim-owner
supabase functions deploy login
```

The `supabase/config.toml` file sets these four functions to accept unauthenticated requests at the edge gateway. Each function performs the checks it needs itself. Do not remove the CAPTCHA checks. The public functions must also be protected with appropriate abuse/rate controls before a high-traffic public launch.

## 6. Run the website locally

Install Node.js 20.19+ or 22.12+ (required by the current Vite release), then run:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. Complete the Cloudflare test CAPTCHA. First, open **Owner → First-time owner setup**, enter an owner user ID, password and the private setup key. After the first successful claim, owner registration is permanently closed in the database. Then sign in through **Owner Login**.

Students use **Student → New student? Create an account** and then sign in with the same user ID and password.

## 7. Build and publish the frontend

Run:

```bash
npm run build
```

Vite outputs the production website to `dist/`.

You can deploy the `dist/` folder using Vercel or another static frontend host. Add the same three `VITE_` frontend environment variables in the hosting dashboard, then redeploy. Add your final production hostname to the Cloudflare Turnstile widget.

The Supabase database and Edge Functions remain hosted in Supabase; they are not inside the `dist/` folder.

## 8. Important account behaviour

- Owner setup/registration is allowed once only. After the database records one owner user ID, another owner cannot be claimed through the public setup function.
- Owner **login stays available**. Do not remove it after setup; otherwise the owner could not sign in again on a later visit.
- Students can create accounts and log in independently.
- User IDs are 3–24 characters: lowercase letters, numbers, dot, underscore or hyphen.
- Passwords must be at least 10 characters.
- This first version does not collect student email addresses. Therefore, self-service email password recovery is not available yet. Do not promise students that feature until email collection and verification are added.
- The learning pages and starter quiz are included. The detailed premium, coupons, payment collection, monthly exams, manual/automatic payment approval, content editor and certificates are reserved for later development.

## 9. Before making it public

- Replace all test CAPTCHA keys with production keys.
- Verify the production hostname in Cloudflare Turnstile.
- Review Supabase Auth rate limits and add abuse monitoring/rate limiting for public Edge Functions.
- Test owner claim from two different browsers to confirm that only one succeeds.
- Test student registration, wrong passwords, inactive accounts, CAPTCHA failure, sign-out and login again.
- Test the site on Android and desktop, including slow mobile connections.
- Keep a backup of your database and owner recovery details.
- Have a responsible adult review the hosting accounts, privacy notice, student data collection and any future payment setup.
