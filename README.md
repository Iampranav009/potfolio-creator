# Portfolio Link

A mobile-first portfolio and link-in-bio editor. Next.js serves the website, sessions, public profiles and API routes. The creator editor and operations panel use Svelte and Bits UI.

## Local development

1. Install Node.js 24, npm, Docker and the Supabase CLI. Run `npm ci` and `supabase start`.
2. Copy `.env.example` to `.env.local`. For local Supabase, use the API URL, publishable key, and secret key from `supabase status`. Set `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. Set `PORTFOLIO_WEBHOOK_SECRET` to a random secret.
3. Run `npm run dev`. Visit `http://localhost:3000`. Supabase Mailpit displays password-recovery emails locally.
4. Use `npm run build` and `npm start` to run the production build locally. After changing Svelte source during development, run `npm run build:ui` to rebuild the browser bundle.

## Checks

Run `npm test` for profile validation, `npm run build` for the Svelte and Next.js production build, and `psql "<local database URL>" -v ON_ERROR_STOP=1 -f tests/database.sql` against disposable local Supabase data. The SQL checks roll back their fixtures.

## Staging and production

1. Create separate Supabase projects for staging and production and create separate Vercel projects for staging and production. Set the five environment values above for each environment before building. Use the public HTTPS application URL as `NEXT_PUBLIC_SITE_URL`. Keep `SUPABASE_SECRET_KEY` and `PORTFOLIO_WEBHOOK_SECRET` server-only.
2. Review existing schema and run the versioned migration against staging first. Set Supabase Auth's Site URL and allowlist the application's `/auth/confirm` URL for Google sign-in and password recovery. Enable the Google provider with the project's Google OAuth credentials and turn off **Confirm email** so password signups can enter the studio immediately. Configure the recovery email template from `supabase/templates` and set up production SMTP for password recovery.
3. In Supabase Vault, add `portfolio_webhook_url` pointing to the absolute `/api/webhooks/publish` endpoint and `portfolio_webhook_secret` matching the Next.js secret. Apply `supabase/publish-webhook.sql`. For a local Docker stack, the URL can point to `http://host.docker.internal:3000/api/webhooks/publish`.
4. Sign up the first operator account. Grant the role as a database operator using the verified Auth user UUID. Replace the placeholder in `update public.accounts set is_admin = true where id = '<verified-user-uuid>';`. Verify exactly one row was updated. Open `/ops` as that user.
5. Verify signup and password recovery, profile publishing, link redirects, Insights, and moderation. Verify that the post-publish webhook produces a row in `public.webhook_receipts`. Check the Next.js logs and Supabase `net._http_response` for delivery failures. After staging passes, repeat with the production project and URL.

Creators share published pages at `/u/<handle>`. Changes are saved in a private draft until Publish succeeds. Admin plan assignments are manual.

Optional enquiry alerts require a server-side `RESEND_API_KEY` and `PORTFOLIO_ENQUIRY_FROM` from a verified Resend sending domain. Creators turn on alerts in Studio and publish the setting. Alerts link to the private inbox and omit visitor details. Delivery is best-effort after the enquiry is saved.

### Staging release check

Use a dedicated test creator. Sign up, claim a handle, add a visible link, and publish. Reload Studio after reopening the browser and verify that the session persists. Save a draft edit and confirm that the public page only changes after publishing again.

Run `node tests/smoke.mjs <site> <published-test-handle> <link-uuid> <link-destination>`. Copy the link UUID from the public link's `?link=` query parameter. The script sends the opt-out cookie and checks public rendering and routing. To verify that opt-out is honored in storage, record the Insights totals before and after running it on the dedicated profile. Then enable analytics in a browser, visit the page, follow the link, and confirm the view and click totals increase.

## Portfolio enquiries

Apply supabase/migrations/20261217090000_inline_inquiry.sql before deployment. Enable the contact form under Studio → Header and publish. Open Studio → Enquiries and select **Download all enquiries (.csv)** to export all submissions for the selected portfolio, including other pages and statuses.
