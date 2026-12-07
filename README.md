# EVOKE PWA — Prototype v0.1

A mobile-first Progressive Web App prototype for discovering events, writing attendee reviews, and creating magazine-style stories.

## What's included

- Discover screen with search, category filters, featured event, and event cards.
- Event Details screen with reviews and stories associated with an event.
- Review composer with optional star rating, feeling tags, text, photos, and public/private setting.
- Story Creator with Art Diary and Luxury Editorial themes, photos, guided text fields, page layout choices, preview, and PDF export via the browser print dialog.
- My Stories library and demo profile.
- Local persistence in the current browser using `localStorage`.
- PWA manifest, service worker, offline app shell, and install instructions.

## Important prototype limitations

This is a front-end prototype. It does **not** have a backend, user authentication, cloud photo storage, shared reviews, multi-user publishing, moderation service, or a live event directory. Reviews and stories are saved only in the current browser on the current device. Content labelled as sample/demo is not a live event listing. Photo uploads are resized and stored locally; browser storage limits apply.

## Run locally

PWA installation and service workers require `localhost` or HTTPS. Do not open `index.html` directly with `file://`.

### Option A: Python

```bash
cd evoke-pwa
python -m http.server 8000
```

Open `http://localhost:8000` in Chrome, Edge, Safari, or Firefox.

### Option B: Node

```bash
npx serve .
```

Open the local URL shown by the server.

## Install on a phone

For phone testing, the site needs to be deployed to an HTTPS host (for example, a static hosting provider). Then:

- **iPhone:** Open the URL in Safari → Share → Add to Home Screen → Add.
- **Android:** Open the URL in Chrome → browser menu → Install app / Add to Home screen.

The browser's native install prompt is not guaranteed to appear on every device; the manual installation path remains available.

## PDF export

Open a story → Preview story → Export PDF. In the print dialog select **Save as PDF**. Choose background graphics if offered by the browser to preserve the template backgrounds. This prototype renders a four-page sample publication. A production release should use a server-side PDF renderer for consistent, print-ready output.

## Project structure

```text
index.html
styles.css
app.js
manifest.webmanifest
service-worker.js
assets/
  evoke-icon.svg
  evoke-192.png
  evoke-512.png
  evoke-maskable-512.png
```

## Next implementation stage

Connect a backend (for example, PostgreSQL + object storage), authentication, event moderation, content reporting, and server-side PDF generation. Keep `Review` and `Story` as separate entities connected through `event_id` and `user_id`.

### Windows shortcut

Double-click `run-local.bat` (requires Python 3). It starts a local web server and opens the EVOKE preview in your browser. Keep the command window open while using the prototype.

## Version 2 — event directory
Includes source-linked SWMM 2026 (past) and SWMM 2027 (upcoming). Existing examples remain labelled demo. Add an event from Discover; records persist locally and support reviews and stories. No automatic external sync or shared database. Redeploy to the same HTTPS origin to retain local data.

## V3 automatic calendar synchronization

Deploy this version through a Git-connected Netlify project (or Netlify CLI with a production build), not the static drag-and-drop uploader. Keep the existing site URL. Node 20+ is required; Netlify installs package.json dependencies. Build command may be `npm install`; publish directory is `.`. Scheduled function `sync-events` runs at 00:00, 06:00, 12:00, 18:00 UTC and stores the shared snapshot in Netlify Blobs. In the Netlify Functions UI, use the scheduled function's Run now action if available to initialize it. Otherwise wait for the first scheduled run. The public `events` function only reads the snapshot; the app refreshes on opening and every 15 minutes while open. Refresh events reads the latest snapshot, not the upstream site directly. Local static testing does not run these functions.

The adapter reads Manitoba Music's live calendar, not the one-off SWMM article. It imports up to 12 linked detail pages per run, updates by source ID, retains past listings, and leaves manual events and local reviews/stories untouched. Recurring dates on a single listing remain grouped. It does not guarantee full calendar coverage, cancellation detection or cross-source deduplication. Source HTML could change; parser requires a live verification after deployment. Confirm source permission/terms and hosting limits before enabling recurring fetching. Only factual metadata and source links are imported; images are illustrative. No live source or Netlify integration test was possible in the development environment.

V3.1: Featured SWMM 2026, local illustrated fallback, scheduled retrieval of the specific news artwork, network-first app shell. Refresh retrieves stored snapshot; run sync-events in Netlify first. Live source retrieval untested.

## V4 GitHub Pages migration (supersedes Netlify instructions)
Upload project contents to main. Create `.github/workflows/pages.yml` using the included workflow (GitHub browser upload may omit hidden folders). In Settings > Pages choose GitHub Actions. Run EVOKE Pages and event updates from Actions. Allow repository Actions and workflow write access if blocked. The workflow deploys even if upstream import fails, retaining the prior snapshot; inspect the Synchronize events step. Schedule is minute 23 every six hours UTC. Refresh reads events.json; no Netlify needed. New origin means old local drafts do not migrate. Official artwork and source permissions remain unverified. Old Netlify files in an existing repository can be deleted, but are not published by this workflow.

## V4.1 RSS update
The scheduled workflow uses Python 3 (standard library) through Node to read the public live music RSS feed. Event occurrence IDs include the date; exact normalized title/date/venue/city duplicates are skipped. News headlines are not imported as events because the supplied feed has no descriptions. Missing images use illustrative covers. To test offline: `node scripts/sync.mjs /path/to/livemusic.txt`. The included events.json is seeded from the supplied RSS snapshot. Existing historical events are retained for reviews. Live network access must be verified by running the GitHub workflow. Replace the changed files in the existing repository, not the repository itself.
