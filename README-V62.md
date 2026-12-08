# EVOKE V6.2 - Advanced Story Studio

Discover events, experience them, and transform those experiences into beautiful living magazines.

## Install on your existing EVOKE site

This patch contains the cumulative V6.1 and V6.2 front-end changes. Upload the four files in the ZIP to the root of your existing GitHub repository: https://github.com/EVOKE89/evoke-app/upload/main . Replace app.js, styles.css, and service-worker.js. README-V62.md is documentation only. Commit: `EVOKE V6.2 - Advanced Story Studio and six collections`.

The existing V5.2 event and artwork synchronization, events.json, assets, workflow, index.html, manifest, and CNAME are not modified. Keep those files. After GitHub Pages deploys, refresh with Ctrl+F5. The service worker cache is named evoke-shell-v6.2. Do not clear browser site data, since local stories, plans, reviews and videos are saved on your device.

## Create a living magazine

1. Open a saved event or an existing draft in My Stories. Start a new magazine, write its story, and add up to eight personal photographs and three short video clips.
2. Choose a collection. All six share the same content model, so switching styles does not remove or rewrite the story. Art Diary and Luxury Editorial are retained; Travel Journal, Sound & Culture, Taste & Experience and Professional Edition add distinctive cover layouts, typography, colour systems and photo treatments.
3. Set the highlight layout. Add up to eight extra pages; each supports editorial split, full-page photograph, photo collage, quote/reflection, text/essay or photo + caption. The + button beside an extra page duplicates that page's text, selected photo and style. Change the duplicated page as needed.
4. Scroll to Page Designer. Select a page to see its preview. Cover photograph selection applies to the actual magazine. Choose an uploaded photo or the event-cover fallback. Interior pages can move earlier or later; the cover, optional contents and closing stay in place. Contents and page numbers are recalculated. Extra-page text and headlines are edited in the Extra Pages section. Other interior headings and the closing heading can be customized in Page Designer. Choose light or dark tone on eligible non-cover/non-full-bleed pages; select the photo framing (default crop, contain, top, or bottom). Reset page styling restores the selected page's defaults. Gallery pages are generated automatically from the photo list; changes to that list may change which photos they contain.
5. Save draft or Preview story. The editor preview shows video stills; the full reader plays the actual video. The existing limit is three clips, 30 seconds or less and 25 MB per clip. MP4 (H.264) or WebM is recommended. Video trimming and transcoding are not included.
6. Export a portable living magazine as in V6.1. Confirm export consent and prepare the file, then download the HTML or share it if your browser supports native file sharing. Uploaded photographs and videos are embedded. The recipient can open it in a compatible browser without an account or connection. The portable file is read-only. PDF export uses still frames for video; pagination depends on content and print settings.

## Data, privacy and limitations

The existing browser storage keys remain unchanged. V6.2 adds optional page IDs, page order, cover selection and style settings to local story records. Older drafts are normalized when reopened. Keep originals of your media and do not clear site data. There is no new hosting subscription, backend, account sync, public magazine link or editable backup. Sharing an HTML file gives the recipient a copy; they can redistribute it. Use only material you are allowed to share. Some browsers and messaging apps restrict HTML attachments and local video playback. The sample uses synthetic test artwork and an illustrative clip, not real attendee media.

## Verification

Baseline V6.1 offline browser regression suite passed all ten checks before the final editor-specific polish. The new offline checks covered all six collection covers, cover selection and fit, custom headings, page tone, reordering (including video), chapter duplication, caption and essay layouts, ordered reader, standalone export with playable embedded video, reopening page settings, reset and mobile-width checks. The final CSS revision was visually checked on all six covers and the targeted export/reopen test passed again. Tests used Chromium's actual media decoder but mocked localStorage and IndexedDB and intercepted the HTML download; actual persistent browser storage, iPhone playback, native sharing, PDF pagination, and deployment to the live website remain to be verified. No GitHub changes were made directly.
