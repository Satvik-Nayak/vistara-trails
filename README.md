# Vistara Trails | Booking platform — latest source snapshot (v2.3)

**Your Journey, Our Responsibility.**  
Operations from Ankola and Gokarna, Uttara Kannada, Karnataka, India.

A full-stack React/Vite website and real booking-enquiry application. The same server API runs on a local Node.js SQLite database for development and on a Cloudflare Pages advanced-mode Function backed by D1 for deployment. This archive contains the latest workspace source and its prebuilt Cloudflare Pages output. Creating or extracting the archive does not change the published site or its database.

## What's implemented

- Responsive luxury navy, white and gold home page, authentic coastal hero, animated headings, Lenis/ScrollTrigger motion with reduced-motion fallback, search form, service cards and travel styles.
- 74 destinations across eight regions (the 73 requested places plus Honnavar), searchable filters, individual routes with location, description and metadata.
- Six editable sample packages (1, 2, 3, 4, 7 days and custom). Suggested itineraries are planning examples, not verified operating schedules; all starting prices are deliberately null. All costs are quote-on-request until entered by an administrator.
- Separate Tour Offers directory with admin-defined package names and tiers (Standard, Premium, or custom), explicit days/nights and places, per-person INR rate, optional departure, group-size limits, pickup/drop-off, vehicle, hotel, room type/sharing, meals, itinerary, inclusions/exclusions and terms. Every package field is optional, including name, tier, rate, dates, duration and itinerary. A blank price displays Quote on request, and a customer can choose the return date when duration is unspecified. Administrators may set exact total prices per traveller count, with automatically calculated per-person rates. Unlisted group sizes use the optional standard per-person rate or display Quote on request. Enquiries preserve a server-calculated pricing snapshot. Trip categories, including School & College Trip, can be added, edited or hidden by the administrator. Existing regular tour packages and custom trip functionality remain separate.
- Custom multi-destination route planner, reordering, dates, people, vehicle, hotel preference, requests and contact details. Vehicle and institutional group requests and contact messages use the same genuine enquiry database.
- Real booking ID plus private random tracking key, received status, quotation, payment-status management, day-wise itinerary from the travel team and tracking updates. No payment processing, automatic reservation or fake availability.
- WhatsApp message preparation after the enquiry is saved; a verified business number is required. Customers click the prepared link and send the message themselves.
- Admin login, session protection, catalogue CRUD (safe soft deletion), photograph upload, pricing, vehicle requests, booking status, customer-visible itinerary, moderation of reviews only for completed bookings, overview statistics, editable brand and contact information.
- Kannada navigation, primary headings, destination names and key form labels, with a bundled Kannada font. English remains the primary language; detailed destination descriptions, itineraries, policy and administrative content have not all been translated.
- Accessible buttons, validation and error handling; SEO titles, canonical URLs, XML sitemap, robots rules and individual destination routes. No unconfirmed contacts or reviews invented.

## Local setup on Windows / macOS / Linux

1. Install Node.js 24 LTS (22.13+ also supported). Extract this archive into a folder and open a terminal there.
2. Run:
   ```sh
   npm ci
   npm run build
   npm test
   ```
3. Run `npm start`, then open **http://127.0.0.1:4173/**. This creates **data/vistara.sqlite** with the actual schema and catalogue. Local data persists across restarts. No default administrator password is supplied.
4. Choose a strong unique password (at least 20 characters; random password recommended). Generate its salted PBKDF2 hash without putting the password in this project's source. In PowerShell 7:
   ```powershell
   $password = Read-Host "Choose a strong admin password" -MaskInput
   $hash = $password | node scripts/hash-password.mjs
   Remove-Variable password
   $env:ADMIN_EMAIL = Read-Host "Administrator email"
   $env:ADMIN_PASSWORD_HASH = $hash
   Remove-Variable hash
   npm start
   ```
   In Bash use `read -rsp 'Admin password: ' password`; then `export ADMIN_PASSWORD_HASH="$(printf '%s' "$password" | node scripts/hash-password.mjs)"`; then `unset password`; set `ADMIN_EMAIL` to your chosen administrator email and start the server.
5. Admin login path: **http://127.0.0.1:4173/admin**. Sign in with the email and original password you chose. In **Brand & contacts**, upload the approved logo, set confirmed phone/email/WhatsApp and save. In Destinations / Packages / Vehicles, upload missing photographs and review the data.

The hash is a credential and should still be kept private. Never commit or share your password, hash, real customer data, database file, .env files or Cloudflare API tokens. There are no release credentials or test database records in the archive.

## Cloudflare Pages deployment

This project is designed for the company's existing Pages site and uses its supported advanced-mode Function (`dist/_worker.js`) with D1. The bundled `dist/` is build output, not a static-only application: uploading only index.html or drag-and-drop dashboard upload will not enable the server. The existing page is **https://vistara-trails.pages.dev** ; this source export does not deploy anything.

See **DEPLOYMENT.md** for exact preview/production steps, D1 bindings, admin secrets, launch checklist and rollback.

## Database and verification

Schema is in migrations/0001_schema.sql, seed data in 0002_catalogue.sql, customer-visible itinerary addition in 0003_trip_itinerary.sql, pre-planned packages + booking snapshots in 0004_pretrip_packages.sql, optional package fields in 0005_optional_pretrip_fields.sql, and group-size pricing plus editable trip categories in 0006_tour_offer_group_pricing.sql. For a new database, apply migrations 0001 through 0006 in order. For an existing database, back it up and apply only migrations that are not already present. Do not repeatedly run the ALTER migration or overwrite a real database with development fixtures. Local migration bookkeeping prevents repeat application automatically.

- `npm test` runs 20 automated checks on a real disposable in-memory SQLite DB (no live customer records).
- Optional Cloudflare runtime smoke test: `npm install --no-save --package-lock=false miniflare@5.20261217.1` then `node tests/d1-smoke.mjs`. This locally uses workerd and its D1 binding, applies every migration, and tests actual enquiries, administrator login, status, tracking, image BLOBs, and destination SEO HTML. This optional emulator check was performed during earlier development; the current archive has a fresh 20-test local verification.
- `tests/browser.py` exercises a local running server: destination filtering, trip form, actual enquiry storage, tracking, authenticated admin update/logout, mobile layout, Kannada switch. Install Python Playwright and a supported Chromium executable if needed; set CHROMIUM_PATH for an alternate Chromium. The integration login is test-only and must never be configured in a live instance.
- `npm run seed` regenerates the initial catalogue from scripts/destinations.tsv and verified photo attribution; it does not update existing records. Edit published records using the administrator interface instead.
- Uploads are compressed in the browser when large and limited to JPEG / PNG / WebP, 1 MB per image on the server. Store only images you are entitled to use. D1 BLOB storage avoids a separate bucket in this version; for a larger photo catalogue, migrate uploads to R2.

## Launch readiness

The approved asset and official contacts were not supplied and no prices or fleet availability have been assumed. The catalogue has licensed, locally stored photos for 32 of the 74 destinations; the remaining destinations and vehicle types have explicit photograph placeholders until source images are added. See PHOTO_CREDITS.md for attribution and sourcing notes. No AI illustrations are presented as real destinations. Prototype package examples, vehicle capacity guides, company policy, privacy text, travel conditions and all inclusions must be reviewed by the travel operator before public sales. This export does not change the published website. No payment gateway or auto email/SMS is enabled. Real enquiries remain in the database and tracking is available using the booking ID and private tracking key; follow up manually using the administrator dashboard.

## Main source folders

- src/ — React pages, admin workspace, brand styling, motion, constants.
- server/ — backend API, authorization, Cloudflare routing, SQLite local adapter.
- migrations/ — D1-compatible SQL.
- public/photos/ — optimised destination images, local assets and licenses.
- scripts/ — build, seed and password-hash helpers.
- dist/ — prebuilt release with worker bundle.

Official technical references are listed in DEPLOYMENT.md.
