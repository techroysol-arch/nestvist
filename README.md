# NESVIST

Local dashboard prototype using React, Vite, Express and Node SQLite. Tested on Node 26.13.1.

Run `npm ci` and `npm run dev -- --host 127.0.0.1`. Visit http://127.0.0.1:5173 for the public landing page or http://127.0.0.1:5173/#Dashboard for a per-session demo. The logo links to the public site. Start registration there. Registration creates a fresh profile independent of the demo.

Run `npm run lint`, `npm test` (backend, uses a fake OpenAI server) and `npm run build`. With the development server running, run `npx playwright install chromium` and `npx playwright test`. Vite dev and preview mount the API but do not run daily discovery. `npm run build` then `npm start` serves the site, the API and the daily job on http://127.0.0.1:3000.

## Server configuration

Copy .env.example to .env.local, or export variables in the server shell. Keep credentials out of client code.

- NESVIST_DB sets an absolute SQLite filename outside the web root. The default uses the OS temporary directory and can be cleared.
- SMTP_URL and MAIL_FROM enable verification and reset emails. Without SMTP the development server prints codes to its console. Codes expire in ten minutes.
- GOOGLE_CLIENT_ID enables Google Identity Services. Register the local origin in the Google OAuth client.
- ADMIN_EMAIL grants the corresponding verified account access to publish listings. Use a lowercase address and HTTPS listing links.
- OPENAI_API_KEY enables daily discovery, AI matching and AI drafting. OPENAI_MODEL defaults to gpt-6-luna. OPENAI_SEARCH_MODEL optionally sets a different model for discovery. Without a key the app uses profile rules and a letter template.
- PORT and HOST change where `npm start` listens.

## Daily discovery

`npm start` runs discovery once a day while it is running. It retries an hour after a failed run. `npm run discover` runs it now, and also suits an external cron job.

1. One OpenAI web search per kind: scholarships, fellowships, jobs, grants, travel, accelerators and incubators. Each search gets the most common interests, destinations and nationalities across recent users, without names or emails.
2. Each link must be public HTTPS and must load. It must also appear in the search sources or contain the listing title. Closed listings are dropped.
3. Repeats update the existing listing. Listings without a deadline disappear after 45 days without being found again.
4. Each recent user's top 40 listings are scored against their profile. This sends the profile without the Name field to OpenAI. It repeats when the profile or listings change, including when a user closes the profile form, up to ten times an hour. Profile pictures are never sent.

Accelerators and incubators appear under Grants & Funding. Travel appears under Fellowships. Sample listings disappear for registered users once real ones exist. The runs table records the result of each run.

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
