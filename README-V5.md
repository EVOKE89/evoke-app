# EVOKE V5.0 - Two-source automatic synchronization

This is an update for the existing EVOKE V4.2 GitHub Pages prototype, not a new website. It uses Manitoba Music's RSS feed and Showpass's documented public Discovery API. It needs no new Python or Node dependencies, browser installation, paid API key or local computer running on a schedule.

## Install on GitHub

1. Download a backup of your current repository using Code > Download ZIP. Keep your current `events.json` and the working `.github/workflows/pages.yml`.
2. Extract this update ZIP. Open https://github.com/EVOKE89/evoke-app/upload/main while signed into GitHub.
3. Drag the CONTENTS of the extracted update folder (not its enclosing folder) into the upload page: the three root JavaScript/CSS files, `README-V5.md`, and the `scripts` and `assets` folders. Check the paths before committing. `scripts/sync.mjs`, `scripts/sync_v5.py` and `scripts/sync-settings.json` must all be inside `scripts/`, not at repository root.
4. Commit with message `EVOKE V5.0 - RSS and Showpass synchronization`.
5. The existing Pages workflow runs on a push and approximately every six hours. If it does not start, open Actions > EVOKE Pages and event updates > Run workflow > main. Do not start a second run while the first is running. It should still execute `node scripts/sync.mjs`, save the updated events.json, and publish the site.
6. Open the Synchronize events step. The log shows separate Manitoba Music and Showpass results, including valid records, pages, and failure reasons. A successful deployment is NOT proof that both upstream sources worked. `events.json` has a `sourceStatus` object and `syncStats` summary; the website also reports per-source status. Check that the existing records remain and that any artwork corresponds to its event. If the run reports a 403, do not bypass the block.

Do NOT upload the original database again as part of this patch. It is intentionally not included. Do NOT replace CNAME, index.html, package.json, manifest.webmanifest, the existing workflow or the root README. Your existing reviews and stories are kept in the same browser localStorage keys; they are not cloud-backed. Back up browser data separately if important. This patch is based on the V4.2 archive, so compare app.js and styles.css first if you made further custom edits after V4.2.

## Configuration

Edit `scripts/sync-settings.json` only if you need to change the defaults. The default uses a one-year upcoming window, 10 Manitoba search terms and at most 4 pages of 20 results per term (40 total API requests per run). Showpass search_string is a documented search parameter, not a confirmed geographic filter; the parser independently validates the province on each result. This is a bounded discovery implementation, not a guarantee of every Manitoba event. Increase the query list or page limits only with appropriate permission and after reviewing the logs and provider limits.

- `manitobaMusicEnabled` and `showpassEnabled` independently control network access.
- `showpassArtworkEnabled` controls publication of Showpass API-provided artwork URL references. Confirm your intended use is permitted, especially before commercial deployment. Disable it if permission is not established. No image files are copied or rehosted. Images are not visually verified full posters by this program.
- If a provider responds with 401/403, it is marked `blocked`. Future scheduled runs skip that provider until `retryBlockedSources` is set to true for an authorized retry. Reset the setting to false after the retry. 429 stops further requests to that provider for the current run. Do not use a proxy or alternate identity to evade access controls.
- `approvedArtwork` is a map keyed by existing event ID. Three records from the five-page diagnostic are supplied as unapproved candidates (two distinct image URLs). They remain unpublished unless you change `approved` to true after verifying the artwork and permission to display it. Approved entries override Showpass artwork.

## What the importer does

- Retains previous event IDs and records even when one or both sources fail. It saves updated source statuses atomically with the database, including on an upstream failure. A source outage produces a warning but does not prevent Pages from deploying the retained snapshot.
- Uses Showpass's public event records, local Winnipeg dates/times, source event links, tags/categories, explicit sold-out/cancelled status where supplied, and image/banner/thumbnail fields.
- Matches sources conservatively using exact normalized title or exact title before a Manitoba Music performer suffix, local date, venue and city. A unique match enriches the existing event instead of changing its ID. Ambiguous matches can remain separate for review; missing matches never get an unrelated image. It does not infer a cancellation from absence in a feed. Explicit schedule conflicts are flagged rather than silently changing the existing Manitoba date.
- Uses source-provided artwork before EVOKE's illustrated covers, preserves aspect ratio, displays an original-size image link and multiple provided images in Event details. Failed card artwork falls back to existing illustrated covers; failed gallery images are hidden.
- Retains historical events to preserve links to reviews and stories. Old listings remain in the directory and may need confirmation with the event provider. No automatic deletion or complete cancellation detection is implemented.

## Offline tests (optional)

From the repository root, run `python scripts/test_sync_v5.py` on Windows or `python3 scripts/test_sync_v5.py` on Linux. All unit tests use synthetic Showpass responses, mocked failures and the existing database; they do not make network requests. To replay a saved RSS file safely:

```
node scripts/sync.mjs --rss-file path/to/livemusic.txt --offline --output events.review.json
```

This produces a separate review snapshot. Never commit synthetic fixtures or a test snapshot to your live event database.

## Verification and limits

The development checks passed: 13 Python unit tests, JavaScript syntax checks, original RSS replay (207 records, all existing IDs preserved), and an in-memory Chromium UI smoke test using synthetic data. Live API connectivity, full geographic coverage, real image availability and image-use permission have not been independently established. The first GitHub run is the integration test. The original Manitoba Music 403 may still prevent refresh; Showpass is independent. Automated access and artwork usage must comply with provider terms.

Showpass API: https://dev.showpass.com/
Documented organization and query parameters: https://dev.showpass.com/api/public-api-event-list-by-organization/
Showpass integration reference: https://github.com/showpass/api-docs-guide/blob/master/skills/build-showpass-widgets/references/public-api-to-widget.md
Showpass terms: https://www.showpass.com/sell/terms-of-service
Manitoba Music RSS: https://www.manitobamusic.com/livemusic.rss
GitHub Pages usage restrictions: https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features

GitHub Pages is suitable for the existing static project prototype, but its terms prohibit using it as free hosting to run an online business, an e-commerce site or commercial SaaS. Check hosting and licensing before a commercial launch. There is no newly required paid subscription in this patch.
