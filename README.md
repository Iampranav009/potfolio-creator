# FolioLink

**A mobile-first portfolio and link-in-bio builder — by [Sarvana](https://sarvanaa.in).**

Live: **https://foliolink.sarvanaa.in**

FolioLink lets creators build a polished public page at `/u/<handle>` — links, profile, contact card, enquiry form and more — from a phone-friendly studio. Changes stay in a private draft until you hit Publish.

## Features

- **Link-in-bio pages** at `/u/<handle>` with a live phone preview in the editor
- **Draft → Publish workflow** — edits stay private until published
- **Multi-profile** support (Free plan: up to three profiles)
- **Editable form builder** with a customizable submission confirmation
- **Public enquiry form** with a private inbox, CSV enquiry downloads, and optional email alerts via Resend
- **Save contact cards** and avatar link previews for sharing
- **Insights** for profile views and link clicks
- **Operations panel** (`/ops`) for moderation and manual plan assignments
- Optional **Cashfree** billing for Pro plans

## Tech stack

- [Next.js](https://nextjs.org) (website, sessions, public profiles, API routes) + React
- [Svelte](https://svelte.dev) + Bits UI (creator editor and operations panel)
- [Supabase](https://supabase.com) (Postgres, Auth, Vault) — Google sign-in and password recovery
- TypeScript, Zod, Node.js 24

## Local development

1. Install Node.js 24, npm, Docker and the Supabase CLI. Run `npm ci` and `supabase start`.
2. Copy `.env.example` to `.env.local`. For local Supabase, use the API URL, publishable key, and secret key from `supabase status`. Set `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. Set `PORTFOLIO_WEBHOOK_SECRET` to a random secret. **Never commit real keys** — `.env.example` holds placeholders only.
3. Run `npm run dev`. Visit `http://localhost:3000`. Supabase Mailpit displays password-recovery emails locally.
4. Use `npm run build` and `npm start` to run the production build locally. After changing Svelte source during development, run `npm run build:ui` to rebuild the browser bundle.

## Checks

Run `npm test` for profile validation, `npm run build` for the Svelte and Next.js production build, and `psql "<local database URL>" -v ON_ERROR_STOP=1 -f tests/database.sql` against disposable local Supabase data. The SQL checks roll back their fixtures.

## Self-hosting (staging and production)

1. Create separate Supabase projects for staging and production and create separate Vercel projects for staging and production. Set the environment values from `.env.example` for each environment before building. Use the public HTTPS application URL as `NEXT_PUBLIC_SITE_URL`. Keep `SUPABASE_SECRET_KEY`, `PORTFOLIO_WEBHOOK_SECRET`, `RESEND_API_KEY` and `CASHFREE_SECRET_KEY` server-only.
2. Review existing schema and run the versioned migration against staging first. Set Supabase Auth's Site URL and allowlist the application's `/auth/confirm` URL for Google sign-in and password recovery. Enable the Google provider with the project's Google OAuth credentials and turn off **Confirm email** so password signups can enter the studio immediately. Configure the recovery email template from `supabase/templates` and set up production SMTP for password recovery.
3. In Supabase Vault, add `portfolio_webhook_url` pointing to the absolute `/api/webhooks/publish` endpoint and `portfolio_webhook_secret` matching the Next.js secret. Apply `supabase/publish-webhook.sql`. For a local Docker stack, the URL can point to `http://host.docker.internal:3000/api/webhooks/publish`.
4. Sign up the first operator account. Grant the role as a database operator using the verified Auth user UUID. Replace the placeholder in `update public.accounts set is_admin = true where id = '<verified-user-uuid>';`. Verify exactly one row was updated. Open `/ops` as that user.
5. Verify signup and password recovery, profile publishing, link redirects, Insights, and moderation. Verify that the post-publish webhook produces a row in `public.webhook_receipts`. Check the Next.js logs and Supabase `net._http_response` for delivery failures. After staging passes, repeat with the production project and URL.

Creators share published pages at `/u/<handle>`. Changes are saved in a private draft until Publish succeeds. Admin plan assignments are manual.

Optional enquiry alerts require a server-side `RESEND_API_KEY` and `PORTFOLIO_ENQUIRY_FROM` from a verified Resend sending domain. Creators turn on alerts in Studio and publish the setting. Alerts link to the private inbox and omit visitor details. Delivery is best-effort after the enquiry is saved.

### Portfolio enquiries

Apply `supabase/migrations/20261217090000_inline_inquiry.sql` before deployment. Enable the contact form under Studio → Header and publish. Open Studio → Enquiries and select **Download all enquiries (.csv)** to export all submissions for the selected portfolio, including other pages and statuses.

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md). For security issues, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Pranav Shinde. FolioLink is a product of [Sarvana](https://sarvanaa.in).
