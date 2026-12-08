# EVOKE V6.0 — Story Studio

This is a front-end-only update based on the V5.2 application. It retains the existing event directory, importer and artwork integrations. The new Story Studio is inspired by the uploaded My JUNO Art Diary and KaizenMTHDS Cadillac Edition publications. It does not redistribute their photos or copy their logos.

## Install on your existing EVOKE GitHub Pages site

1. Extract EVOKE-V6.0-Story-Studio.zip.
2. In https://github.com/EVOKE89/evoke-app/upload/main, upload the four extracted files to the repository root. Replace app.js, styles.css, service-worker.js. README-V6.md is documentation.
3. Commit: `EVOKE V6.0 - Story Studio and short videos`.
4. Check the existing GitHub Actions workflow and deployment. No workflow changes are required.
5. Open EVOKE on the same origin where you already have your stories. Refresh with Ctrl+F5 (Windows) if needed. The service worker cache version is now evoke-shell-v6.0.

Do NOT replace events.json, the .github workflow, the scripts directory, CNAME, index.html, or manifest.webmanifest. Do not clear browser site data to refresh the application: stories and media are stored there.

## Create a story

- Select Create > Create a story and choose an event; or open an existing story in My Stories.
- Enter the title, subtitle, introduction, highlight and closing reflection.
- Add up to eight photographs. The existing photo compression and photo storage approach is retained.
- Under Motion, add up to three clips (up to 30 seconds and 25 MB per clip). MP4/H.264 or WebM is recommended; a MOV is accepted only when the device's browser can decode it. Edit longer clips on your device before importing. The app does not transcode or trim files.
- Add a caption to each clip. A preview still is captured from the video, and video files are stored in IndexedDB rather than localStorage.
- Choose Art Diary (textured paper, taped photo frames, editorial type, blue and red accents) or Luxury Editorial (full-bleed cover, dark palette, gold details, editorial headlines).
- Choose the highlight layout: editorial split, collage, quote or full-page photo.
- Add up to eight extra pages and choose their headlines, text, photo and layout. Move or remove the extra pages. The app automatically includes a cover, opening, highlight and closing; contents is optional. Remaining photos and clips get their own pages. Videos appear after the photo and extra-page sections.
- Select Preview story. The preview also saves the draft. Navigate with page numbers and play clips with native playback controls. Select Save privately or Publish locally. The public option only makes the story visible on the local event page on the same browser.
- Export PDF opens the browser's print dialog. Use Save as PDF and enable background graphics for the complete design. The print layout substitutes still frames for videos. PDF playback and a portable digital-story file are not supported.

## Storage and privacy

This is a local-first prototype. Story records, photographs and small video preview stills use the existing `evoke.stories.v1` localStorage key; video files are stored in IndexedDB `evoke.storyMedia.v1`. Existing stories remain readable and editable without a destructive migration. Browser storage limits and eviction apply. Saving a story does not upload content to GitHub or make it available to other users. Clearing site data, using a different browser or changing between myevoke.com and evoke89.github.io does not move your existing stories or videos. Keep the original media as a backup. There is no cloud account, device synchronization, public share link or video streaming backend in this release. Video files remain at their original size. Removing a clip and saving the story removes its previously saved video file; unsaved abandoned clips may remain until the local prototype data is cleared. Use Profile > Clear local prototype data only if you intend to delete ALL local stories, reviews and media.

## Verification

- JavaScript syntax checked for app.js and service-worker.js.
- Offline Chromium UI harness: uploaded five synthetic sample images and a two-second WebM clip; confirmed clip playback, rejection of a 31-second clip, eight-page preview with a contents page and custom photo page, print CSS showing a video still instead of the player, switching visual styles, reopening a saved story with its video metadata and page, removing a clip and saving, responsive layout at 390px, legacy story editing.
- The harness used simulated localStorage and IndexedDB because the managed test browser blocked live and localhost navigation. The actual browser media decoder and UI were exercised, but real IndexedDB persistence across page reload, live service-worker installation, browser print-to-PDF pagination, MP4/MOV on iOS, and live GitHub deployment still require testing on the target device.
- Preview images use original synthetic test illustrations and a test video, not real attendee photos or official event artwork.

No new paid API or hosting dependency is introduced. Actual customer-to-customer sharing would require an appropriate backend, authentication, and media hosting.
