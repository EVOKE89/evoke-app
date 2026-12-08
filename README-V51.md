# EVOKE V5.1 - Artwork matching and customer experience

This update is based on the V5.0 package already deployed to EVOKE89/evoke-app. It uses the same free-source prototype architecture: Manitoba Music RSS, Showpass Discovery API, and the existing GitHub Pages workflow. It introduces no dependencies or API keys. Save a ZIP backup of your current repository first.

## Install

1. Extract the V5.1 ZIP. Upload the contents, preserving paths, to https://github.com/EVOKE89/evoke-app/upload/main (signed in).
2. Replace `app.js`, `styles.css`, `service-worker.js`, `scripts/sync_v5.py`. Add `scripts/mb_artwork.py`, `scripts/test_sync_v51.py` and this README. Do not upload the enclosing folder as a new directory. The old `scripts/sync.mjs` already points to `sync_v5.py` and should not be changed.
3. Commit `EVOKE V5.1 - artwork matching and compact event cards`.
4. Open Actions and inspect the next `EVOKE Pages and event updates` run. If it does not start, use Run workflow on main. Check the Synchronize events log, including `Showpass targeted artwork`, `reconciledDuplicates`, `visibleTotal`, and `eventArtwork`. `reconciledDuplicates` counts linked duplicate records on that run, not necessarily newly found ones. `total` and `sourceCounts` include retained source records; `visibleTotal` excludes linked duplicate records; `eventArtwork` counts records with artwork references among those visible records, including historical records. Actual displayed upcoming counts differ.
5. Open https://evoke89.github.io/evoke-app/ and refresh (Ctrl+F5). Select All dates to inspect historical/cancelled events, and Artwork first to sort by source artwork. Do not clear browser site data, because existing reviews, stories and local photos are stored there.

**Do not replace `events.json`, `scripts/sync-settings.json`, `scripts/rss.py`, `scripts/sync.mjs`, `.github/workflows/pages.yml`, `CNAME`, or `index.html`.** They are intentionally absent from this update. No live repository changes were made by the developer. If custom V5.0 source changes exist, compare them before replacing files.

## Improvements

- Exact date, title (including the existing event-title-before-performer rule), city, venue and known time matching. A leading `The` in a venue name no longer prevents a match. Already stored, uniquely matched cross-source records are linked with `duplicateOf`; their IDs remain in the database, and the interface resolves reviews/stories saved against either ID to the canonical event. Different sessions and ambiguous matches stay separate. No deletion of source records.
- Existing Showpass comedy records are reclassified from Film when explicit comedy indicators are present; Comedy is a discover filter and a manual-event category.
- Uniform 4:3 image areas on cards, preserving complete artwork within the area, compact date/venue/category metadata, full description in Event details, primary and alternate artwork, original-size source image links, illustrative fallback for unavailable images. Upcoming is the default view; all/past views retain historical event access. Sorting by date gives artwork preference within the same day; optional artwork-first sorting prioritizes source artwork globally. Provider image references may be artist photographs, banners or posters, not guaranteed textual posters.
- Additional targeted Showpass title searches for unmatched Manitoba events with missing artwork. Six requests per successful broad sync by default, bounded to 12, rotating through missing events using `artworkSearchCursor` in the snapshot. Only unambiguous date/venue/city/title matches from an uncapped result page are considered; no unrelated artwork is attached. Existing settings remain unchanged. Set `targetedArtworkSearchesPerRun` to 0 in `scripts/sync-settings.json` to disable these extra requests; increase only with provider permission. On HTTP 403 stop/pause that source; on other errors stop targeted lookups for the run. No promises of complete poster coverage.

## Optional authorized Manitoba Music event artwork

The new `scripts/mb_artwork.py` can read exact event-specific artwork references from Manitoba Music event pages only after authorized access and permission to display the artwork have been established. It is OFF by default. The five-page local test and successful RSS fetch are not evidence of bulk page access permission. After obtaining permission, add these two properties to the existing `scripts/sync-settings.json` (inside its existing outer JSON object, comma-separated):

```json
"manitobaMusicArtworkEnabled": true,
"manitobaMusicArtworkPagesPerRun": 6
```

The scanner verifies robots.txt, scans only the known event URLs, requires event ID, event title, local date and venue match, and accepts only event_primary_photo files for the exact ID. Organization photos and sponsor graphics are excluded. It checks at most six distinct pages per run by default, remembers its cursor, and stops on denial or challenges. If denied, leave it paused until explicitly authorized to retry; do not use alternate routes to bypass a block. Turning the setting off removes artwork assigned automatically by this source on the next sync. It does not download/rehost images or visually certify their content.

## Organizer artwork review

Retain the existing `approvedArtwork` configuration in `scripts/sync-settings.json`. It already contains unapproved candidates from your parser test for Perpetual Motion and the JP Hoe Holiday Show. They become public only when you confirm the match and permission and change `approved` to true. A further verified organizer listing for Candlelight: Christmas Classics (Crescent Arts Centre, Dec 17-19, 2026) is https://feverup.com/m/249965 ; its images are not automatically imported by this patch. For other organizers, review an exact event-specific image and source URL, then add an approved mapping keyed by the event ID. The update does not perform general web search or automatic parsing of all organizer sites.

## Development checks and limitations

- 23 Python regression tests passed (original 13 plus 10 new), no live network calls. Run `python3 -m unittest discover -s scripts -p 'test_sync_v5*.py' -v` from the repository root, or `python` on Windows. The exact Park Theatre duplicate was tested with reproduced title/date/venue/IDs and synthetic API artwork, not a downloaded live database. The test also verifies no incorrect merge of different sessions, targeted search bounds, access-denial handling and exact Manitoba artwork matching.
- JavaScript syntax checked. Desktop/mobile Chromium smoke test with in-memory synthetic data passed: hidden duplicate, review preserved under original ID, Comedy filter, equal poster heights, artwork gallery and mobile overflow check. Localhost navigation was blocked by the development browser environment, so this is not an end-to-end live website test.
- Live sync, the number of new matches, image availability and image-use rights must be verified. No paid dependency introduced; provider terms, quotas and GitHub Pages commercial-use restrictions remain applicable. The project is still a static local-first prototype, not a shared-account commercial service.
