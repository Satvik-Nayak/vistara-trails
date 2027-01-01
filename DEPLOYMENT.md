# Deploy Vistara Trails v2.3 on Cloudflare Pages + D1

## 0. Preserve the existing live site

The existing Pages project is **vistara-trails** at https://vistara-trails.pages.dev. This is a source archive, not a database backup. Preserve existing D1 data, secrets and bindings, and test changes in a preview environment with an independent test database. Do not connect a test environment to production customer records.

This is an upgrade to an existing Pages project, not a new Workers application. Cloudflare Pages advanced-mode Functions run the compiled worker in dist/_worker.js; D1 binds via the Pages project's settings. Dashboard drag-and-drop for static assets is not enough for this Function. Use the supported Pages CLI deployment route.

## 1. Build

In the extracted project folder:
```sh
npm ci
npm run build
npm test
npx wrangler login
```
Use the connected Cloudflare account that owns the existing project. Confirm with `npx wrangler pages project list`. Wrangler commands shown are for the existing Pages project; review official docs if CLI output differs.

## 2. Create a preview database

```sh
npx wrangler d1 create vistara-trails-preview
npx wrangler d1 execute vistara-trails-preview --remote --file=migrations/0001_schema.sql
npx wrangler d1 execute vistara-trails-preview --remote --file=migrations/0002_catalogue.sql
npx wrangler d1 execute vistara-trails-preview --remote --file=migrations/0003_trip_itinerary.sql
npx wrangler d1 execute vistara-trails-preview --remote --file=migrations/0004_pretrip_packages.sql
npx wrangler d1 execute vistara-trails-preview --remote --file=migrations/0005_optional_pretrip_fields.sql
npx wrangler d1 execute vistara-trails-preview --remote --file=migrations/0006_tour_offer_group_pricing.sql
```
Apply the six SQL files **once and in order**, against a newly created empty database. For an existing D1 database, do not rerun the seed or migrations already applied. Inspect its schema and back up data first; apply only missing migrations. Save its database ID. The seed intentionally has NULL pricing and blank contact settings. The local data is not imported into the cloud database.

In Cloudflare dashboard: **Workers & Pages → vistara-trails → Settings → Bindings**. Choose Preview and add the D1 binding **DB** pointing to the preview database. Under Variables and Secrets add:
- **ADMIN_EMAIL** — the authorised staff member's email.
- **ADMIN_PASSWORD_HASH** — encrypted secret, generated from the original strong, unique admin password using `node scripts/hash-password.mjs` (see README for private password entry).
- **RATE_SALT** — encrypted random unique value, e.g. generated locally using `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
- Optional **PUBLIC_URL** — the canonical preview URL or leave unset.
Do not expose secrets in the frontend or store them in GitHub. For additional launch protection, apply Cloudflare Access to /admin and /api/admin/* if available and appropriate; add bot protection such as Turnstile or a managed rate limiting rule for public forms. The app's login already uses a PBKDF2 salt, high-entropy password recommendation, expiring HttpOnly/SameSite cookies, origin check and server-side IP-based throttling.

## 3. Deploy preview

```sh
npx wrangler pages deploy dist --project-name=vistara-trails --branch=booking-v2-preview
```

Inspect the preview URL printed by the CLI. It should be a branch alias or deployment URL for the Pages project, not the production URL. Verify /api/health returns {"ok":true}, catalogue pages load, forms store real preview DB rows, admin login works over HTTPS, and the private tracking key retrieves your test booking. Upload the approved logo and configure actual contacts in preview admin before review. Check phone and WhatsApp links, package details, Kannada labels, map links and vehicle details. Review the photo placeholders and replace with licensed real images. Confirm no test user data is copied into production.

## 4. Preserve or create production database and bind

If production already has a functioning D1 binding, preserve that database and its secrets, back it up and apply only missing migrations after testing in preview. For a completely new installation, repeat Step 2 using a fresh production database instead of **vistara-trails-preview**. Set Production DB binding named **DB**, configure independent production ADMIN_EMAIL, ADMIN_PASSWORD_HASH, RATE_SALT, and PUBLIC_URL=https://vistara-trails.pages.dev. Never reuse preview credentials or databases. The credentials are not present in source. Before public launch consider an access policy, bot protection, IP throttling, monitoring, data retention/backup procedures, privacy/legal review, and company-specific terms.

Deploy the production build:
```sh
npx wrangler pages deploy dist --project-name=vistara-trails --branch=main
```

The actual public URL is the existing Pages hostname if using that project. If the project has a different production branch, use the configured production branch instead. Sign in to /admin on the production URL, set the logo and contact details, review and upload images, and enter approved pricing and package, hotel, meal, vehicle and cancellation details. Confirm support arrangements. Test one internal enquiry, follow it through admin and tracking, and confirm the submitted form is not a reservation until the staff chooses Confirmed. Avoid accepting payment until actual business process and quote have been verified.

## 5. Manage and maintain

- Update catalogue and brand through /admin. Customer data persists in D1.
- The current direct-upload workflow does not auto-publish GitHub commits. Rebuild and run the deployment command after code edits.
- Apply future schema changes as explicit new migrations, never drop customer data.
- Export and back up D1 before changes. Restrict D1 and Cloudflare account access to authorised staff. The current admin view lists the latest 500 enquiries and latest 500 reviews; stats are computed on all records. Plan pagination, retention and backup handling as real volumes grow.
- Rotate ADMIN_PASSWORD_HASH and revoke old sessions by replacing the secret. Maintain a recovery procedure.
- Use Pages deployment history to revert code to the last known-good deployment if needed. Keep the D1 database; reverting code does not erase booked records. Verify that an older application can safely read a newer schema before rollback.
- No payment gateway, live vehicle/hotel inventory, automated email/SMS, or legal cancellation/booking policy has been configured. On-demand staff review is deliberate.
- For long-term image hosting at scale, move uploads from D1 to R2, and maintain the image attribution records.

## Official Cloudflare documentation

- Pages Functions advanced mode: https://developers.cloudflare.com/pages/functions/advanced-mode/
- Pages Functions bindings (includes D1 and secrets): https://developers.cloudflare.com/pages/functions/bindings/
- Pages Functions deployment: https://developers.cloudflare.com/pages/functions/get-started/
- Pages Direct Upload and previews: https://developers.cloudflare.com/pages/get-started/direct-upload/
- D1 CLI (create and execute): https://developers.cloudflare.com/d1/cli-commands/
- D1 local development: https://developers.cloudflare.com/d1/best-practices/local-development/
- Cloudflare Access: https://developers.cloudflare.com/cloudflare-one/access-controls/
- Turnstile: https://developers.cloudflare.com/turnstile/
