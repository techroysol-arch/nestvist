# NESVIST

Local dashboard prototype using React, Vite, Express and Node SQLite. Tested on Node 26.13.1.

Run `npm ci` and `npm run dev -- --host 127.0.0.1`. Visit http://127.0.0.1:5173 for the public landing page or http://127.0.0.1:5173/#Dashboard for a per-session demo. The logo links to the public site. Start registration there. Registration creates a fresh profile independent of the demo.

Run `npm run lint`, `npm test` (backend, uses a fake OpenAI server) and `npm run build`. With the development server running, run `npx playwright install chromium` and `npx playwright test`. Vite dev and preview mount the API but do not run scheduled discovery. `npm run build` then `npm start` serves the site, the API and the scheduled jobs on http://127.0.0.1:3000.

## Server configuration

Copy .env.example to .env.local, or export variables in the server shell. Keep credentials out of client code.

- NESVIST_DB sets an absolute SQLite filename outside the web root. The default uses the OS temporary directory and can be cleared.
- SMTP_URL and MAIL_FROM enable verification and reset emails. Without SMTP the development server prints codes to its console. Codes expire in ten minutes.
- GOOGLE_CLIENT_ID enables Google Identity Services. Create a Web application in Google Auth Platform → Clients. Register http://localhost:5173 and http://127.0.0.1:5173 as authorized JavaScript origins for development and add the exact HTTPS origin for deployment. Set GOOGLE_CLIENT_ID in .env.local to the public client ID ending in .apps.googleusercontent.com and restart the server. The Google button uses the credential callback and requires no client secret. Gmail and verified Workspace accounts can sign in without an email code.
- ADMIN_EMAIL grants the corresponding verified account the Administration page.
- OPENAI_API_KEY enables weekly discovery, AI matching and AI drafting. OPENAI_MODEL defaults to gpt-6-luna. OPENAI_SEARCH_MODEL optionally sets a different model for discovery. Without a key the app uses profile rules and a letter template.
- PORT and HOST change where `npm start` listens.

## Weekly discovery

`npm start` runs discovery once a week while it is running. The Himalayas job import is free and runs daily. It retries an hour after a failed run. `npm run discover` runs it now, and also suits an external cron job.

1. Three OpenAI web searches per kind: scholarships, fellowships, jobs abroad, internships, grants, travel, accelerators and incubators. Each covers one region. Africa is always one and the other six take turns, two a week. With eight kinds that is 24 searches of up to 8 web calls each. Each search gets the most common interests, destinations and nationalities across recent users, without names or emails.
2. Each link must be public HTTPS and must load. It must also appear in the search sources or contain the listing title. Closed listings are dropped.
3. Repeats update the existing listing. Listings without a deadline disappear after 45 days without being found again.
4. Up to 40 new remote jobs come from the Himalayas API, chosen by users' interests and countries of residence. Their terms require their apply link unchanged, a visible link back, and removal of closed jobs. So these jobs are never locked behind credits or edited, and each run checks that stored ones are still open.
5. Each recent user's top 40 listings are scored against their profile. This sends the profile without the Name field to OpenAI. It repeats when the profile or listings change, including when a user closes the profile form, up to ten times an hour. Profile pictures are never sent.

Accelerators and incubators appear under Grants & Funding. Travel appears under Fellowships. Sample listings disappear for registered users once real ones exist. The runs table records the result of each run.

## Listings added by people

The ADMIN_EMAIL account can add, edit and remove listings in Administration. These go live at once. Registered users can suggest listings in Share an Opportunity. Suggestions stay hidden until the admin approves them, with corrections if needed, or declines them with a reason the user can see. The admin sees who sent a suggestion. Other users do not.

Links to missing pages and opportunities already listed are refused, and each user can have ten suggestions waiting. Discovery does not overwrite a person's listing while it is open, and does not bring back a removed one. Listings without a deadline stay until removed.

## Opportunity access

The dashboard shows the highest ranked live listings up to the account limit. Saved and unlocked items stay accessible when rankings change. The first application unlocks are free per account. Unlocking reveals the provider link and enables tracking. Submission happens externally. Previously tracked live applications count as unlocked. Samples do not consume slots or unlocks.

Configure allowances in server/plans.mjs and rebuild. One shared credit buys an increase to the match limit, another application unlock, one AI assistant response or one CV draft. These allowances have no monthly reset. Failed AI responses refund their credit.

## CV Writer and credits

Registered users write a brief and get a CV they can edit and save as a PDF from the browser's print window. One credit writes one CV. Editing, downloading and deleting are free. A failed or interrupted CV returns its credit. Name, email, phone, location and links are added on the server and are not sent to OpenAI. The rest of the brief is.

Free credits, packs and currency are in server/plans.mjs. PAYSTACK_SECRET_KEY turns on buying. Use an sk_test_ key first. In the Paystack dashboard set the webhook URL to SITE_URL followed by /api/paystack. Credits are added only after Paystack confirms the reference, amount and currency, and only once per payment. The credits table is a ledger, so a balance is the sum of its rows. Refunds made in Paystack do not remove credits.

## Scope

Seed listings, dates, demo ranking adjustments and sparkline shapes are illustrative. Dashboard counts derive from stored records. The calendar is an agenda. Notifications are in-app only. Application stages are self-reported. Provider submissions happen externally. No real testimonials are included.

Use sample data only. This is a local prototype. Before public deployment add a production API host, request throttling, secure document storage and scanning, session and data retention controls, provider verification and monitoring. Files are currently embedded in SQLite user JSON. Each login replaces the previous session. The demo avatar comes from Random User and provider icons from Google's favicon service.

The globe illustration uses public-domain [Natural Earth land data](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/).

## Search, deployment and traffic reports

Serve the production build through `npm start`. Set `SITE_URL` to the canonical HTTPS origin, for example `https://example.org`. If omitted the server uses the request origin. Configure a trusted reverse proxy on loopback to enforce the public host and HTTPS and replace forwarded headers. Set `NESVIST_DB` outside the served files on persistent storage. Keep the project root and environment files private. A static-only deployment omits the API, runtime metadata, crawler routes and HTTP status handling.

Only the public homepage has an indexable URL. Hash navigation stays within that document. The server generates `/robots.txt`, `/sitemap.xml`, canonical and sharing URLs, and WebSite structured data. It serves a custom 404 with noindex for unknown paths. After deployment, verify the public domain in Search Console and submit the sitemap. Social previews use `/social.png`.

Sign in with the verified email configured in `ADMIN_EMAIL` and open Administration → Site visits. Configure SMTP or Google sign-in before provisioning a production account. Restart after changing server settings. A server operator can run `npm run analytics -- 30` without registering an admin. Choose 7, 30 or 90 UTC days. The local and deployed databases report separately.

The client counts a visit on the first page view in a tab or after 30 minutes without a page view. A reload adds a view. Changing homepage anchors and visiting Administration do not count as additional views. The report stores daily counts by area only, without identifiers, referrer, IP, URL parameters or search text. Session storage holds a last-view timestamp. DNT, Global Privacy Control and common crawler user agents are skipped. No historical traffic is imported. Visits are estimates, not unique people. Counts require JavaScript, browser storage and a valid app session. Describe this measurement in your privacy notice before launch.

The API applies per-process, per-address request limits. Use shared edge limits for multi-instance deployments. Anonymous sessions expire after seven days and expired demo rows are removed daily. Production refuses to log verification codes when email delivery is unavailable.

## Publishing nestvist.vercel.app

The default Vercel deployment builds just the public site with `npm run build:landing` and serves `dist`. It includes sample previews, robots.txt and the sitemap. No connection to a database, Google, analytics, or a payment processor is needed. Set SITE_URL for a different public origin. Leave NESVIST_MODE unset. Use the project root and remove dashboard build command overrides.

### Checking the Supabase backend

Run `node --test test/supabase.test.mjs` for an offline check of both migrations, account linking and file policies. It uses embedded Postgres with simulated Auth and Storage.

For a new, empty hosted project, use `npm run check:supabase -- --initialize` after setting the variables below. This applies both migrations in one transaction and refuses to overwrite an existing schema, bucket or document policies. Skip initialization if you already applied the SQL files. Preserve your local SQLite path separately, clear `NESVIST_DB` and set `NESVIST_PG_URL`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the gitignored `.env.local`. Use the standard hosted project URL and an `sb_publishable_` key. Run `npm run check:supabase`. This checks configuration format and reads database metadata in a read-only transaction. It does not sign in, validate the key against Auth, transfer data or enable production. Keep database credentials out of chat and source control.

### Activating Supabase

1. Create a Supabase project and apply the SQL files under `supabase/migrations` in numerical order once. Keep the nesvist schema private. Use a new project with mandatory email confirmation. Enable Google in Supabase Auth and register the Supabase callback URL displayed there in Google Cloud. Set the Auth site URL to https://nestvist.vercel.app and allow its root as a redirect. Enable email links and configure SMTP for production email.
2. To carry over the local records, back up the SQLite file and pause writes. Run `node server/migrate.mjs` to inspect counts. Set NESVIST_PG_URL in your local shell to the Supabase pooler URI with a URL-encoded password. Run `node server/migrate.mjs --apply` once before accepting traffic. NESVIST_DB can designate the local source file for this command only. It refuses nonempty target tables. The import omits demo and unverified accounts, passwords, sessions, and codes. Verified users link with the same confirmed email on first login. Existing inline attachments should be downloaded and removed before migration, then uploaded to private Storage after login.
3. Set Vercel production variables SITE_URL=https://nestvist.vercel.app, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, and server-only NESVIST_PG_URL (transaction pooler, port 6543). Never put an elevated key or database password in a VITE_ variable. Leave NESVIST_DB empty. Add backend provider credentials as needed. Set NESVIST_MODE=app last, reset the build override to default, then redeploy. The application uses Vercel functions for /api, Supabase Auth for Google and email links, a private documents bucket and Postgres. Remove NESVIST_MODE and redeploy to return to preview.
4. Check the deployment with two test accounts, verifying that each can only access its own profile, files and credits. Keep payment keys in test mode until webhook verification works. Set the OpenAI model and search model to models available on your account before enabling paid searches.
5. Optional discovery automation uses a long random CRON_SECRET in the backend and Supabase Vault. Use Supabase Cron to POST to https://nestvist.vercel.app/api/refresh with an Authorization header containing Bearer followed by a space and the secret. An hourly invocation imports remote jobs when due and otherwise handles one region and opportunity type at a time, up to 24 searches per week. Search calls can incur charges. Monitor timeouts and failed runs. Profile matching remains available on request. Do not run the standalone scheduler at the same time.

The older SQLite instructions above apply to local development or an independent persistent Node host. The full local app uses `npm run dev`. The production landing build can be tested with a static file server.
