# EVOKE V6.1 - Living Magazines

## Install

This update is based on the V6.0 Story Studio, including the Art Diary and Luxury Editorial templates. Upload the four files in this archive to the root of your existing GitHub repository. Replace `app.js`, `styles.css`, and `service-worker.js`; `README-V61.md` contains instructions only. If you have not installed V6.0, these three files include the V6.0 changes. The expected base application is V5.2 or V6.0. No new dependencies are required.

Repository: https://github.com/EVOKE89/evoke-app/upload/main

Commit message: `EVOKE V6.1 - Discover Experience Create and share living magazines`

Wait for your existing GitHub Pages deployment to complete, then refresh EVOKE using Ctrl+F5. Do not clear browser site data because it contains your personal stories and media. The service worker cache is updated to evoke-shell-v6.1.

Do not replace events.json, index.html, manifest.webmanifest, CNAME, assets, synchronization scripts, or the GitHub workflow. The existing synchronization engine is unchanged.

## Customer journey

1. Discover an event in EVOKE. Open its details and select Save event to add it to My Plans inside My Stories. You can remove a saved event later.
2. Experience the event and capture your own photographs and short video clips.
3. Open the saved event or event details and choose Create my magazine / Make magazine. EVOKE prefills the title, venue and city. It resumes an existing unpublished draft linked to the event when available; the general New story action lets you create another story.
4. Add your own introduction, favourite moments, photos, reflection, optional extra pages, and up to three videos. Each clip must be 30 seconds or shorter and 25 MB or less. Select Art Diary or Luxury Editorial. MP4 (H.264) or WebM is recommended. The app does not trim or transcode video.
5. Preview your magazine. Use Share magazine to create a standalone HTML file. Confirm that you are ready to export your writing and media, then select Prepare magazine and Download magazine. Where the browser supports sharing HTML files, a native Share file option is also offered.
6. The recipient can save and open the HTML file in a compatible browser without EVOKE, an account, or an internet connection. Page navigation and native video controls are included. PDF export remains available with a still image in place of each clip.

## Privacy and limitations

Your drafts and clips are stored on your device. This release adds an exportable read-only presentation, not an editable backup, public link, cloud upload, or account synchronization. Anyone receiving the HTML file can retain or redistribute it. Share only media you have permission to share. Original video files may contain metadata; review sensitive content before distributing. Some mail clients, mobile devices, and messaging apps block HTML attachments or local video playback; use a compatible browser, or send a PDF if necessary. Base64 embedding can make a magazine about one-third larger than the original media, plus the layout and repeated images. A neutral EVOKE illustration replaces external event covers in the portable file when no uploaded photo is available. Third-party promotional artwork is not downloaded or embedded by the exporter. An unavailable video stops the export rather than silently dropping the clip.

The local-first architecture avoids adding paid hosting for this version. Do not clear site data unless you intend to delete local content. Keep copies of your original photos and videos.

## Verification

Offline Chromium tests used simulated localStorage and IndexedDB and synthetic test media. They covered saving an event, opening an event-linked story, short-video upload and playback, rejecting a clip over 30 seconds, custom pages, the eight-page magazine preview, export consent, generating self-contained HTML with an embedded video and no scripts or external media URLs, playing the video in a separate offline reader, print still-frame styling, reopening and modifying a story, mobile layout, and legacy story compatibility. The actual browser decoder was used. The managed test environment intercepted the download to inspect the resulting file, rather than performing a live GitHub deployment. Native sharing, real browser storage persistence, mobile/iOS playback, PDF pagination, and actual production deployment remain to be verified on your device.
