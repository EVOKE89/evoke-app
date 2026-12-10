# EVOKE V7.0 — Private Cloud Library

Discover events, experience them, and transform those experiences into beautiful living magazines.

This cumulative front-end update is based on the V6.2 Advanced Story Studio. It preserves the six collections, page designer, personal plans, review editor, 30-second videos, portable HTML magazines and PDF export. It adds optional Supabase authentication and a private cloud magazine library. Event synchronization, the existing event database, artwork adapters, GitHub workflow, domain and application manifest remain unchanged.

**Release status: private pilot, not production-ready.** Cloud access is disabled until you configure a real Supabase project. All cloud operations have been tested against a simulated backend, not a live Supabase project. Do not invite customers or upload sensitive material until the two-account live test below passes. No changes were made to your repository or any external account by the developer of this patch.

## A. Install the front-end patch on GitHub

1. Download and extract `EVOKE-V7.0-Private-Cloud-Library.zip`. Keep a local backup of your current GitHub repository and any important story media. Export your important magazines before updating. Do not clear browser site data.
2. Open https://github.com/EVOKE89/evoke-app/upload/main . Upload these files and folders, keeping their paths exactly as shown:

```
app.js                         replace
styles.css                     replace
index.html                     replace
service-worker.js              replace
assets/cloud-config.js         new, initially disabled
assets/cloud-v7.js             new
README-V70.md                  documentation
backend/setup.sql              optional repository copy; run in Supabase
backend/verify.sql             optional repository copy; run in Supabase
```

The `tests/` directory is for local testing only; it is not needed on GitHub. Do not replace or delete `events.json`, `CNAME`, `manifest.webmanifest`, `.github/workflows/pages.yml`, the existing event-importer scripts, or any of the existing `assets/` files. The current workflow already copies `index.html`, `app.js`, `styles.css`, `service-worker.js`, and `assets/` to the published site; the two new JS files therefore deploy automatically. Merge the `assets` folder, do not delete the old covers and icons.

3. Commit: `EVOKE V7.0 - private cloud magazine library`. Check both build and deploy in GitHub Actions. Open your usual EVOKE site and refresh with Ctrl+F5. The Profile page should show `EVOKE CLOUD · NOT CONNECTED`. Existing guest stories, videos, reviews, plans and locally added events remain on their original browser origin. No media is uploaded by installing the patch.

## B. Set up your own backend (one-time)

1. Visit https://supabase.com/dashboard and sign in or create a Supabase account. Create a new project called `EVOKE`. Select the Free plan and a region appropriate to your customers (prefer a Canadian region if available for your project; verify region and privacy requirements before production). Set a strong database password and keep it in your password manager. It is not needed in EVOKE's front end.
2. Open **SQL Editor**, create a new query, paste the complete contents of `backend/setup.sql`, and click Run. Use a new dedicated project; do not run it in a project that already contains unrelated production data without reviewing the schema and permissions first. This creates `public.evoke_magazines`, a private bucket `evoke-private-media`, and owner-scoped database and storage access policies. It is transactional and intended to be rerunnable for this EVOKE-specific schema. Do not change the bucket to public.
3. Run `backend/verify.sql` in SQL Editor. Check the returned policies, private bucket and grants. These checks are a configuration inspection only, not a live security test. In the Data API integrations settings, confirm that the public schema and EVOKE table are accessible to the Data API; the SQL grants access to the authenticated role only.
4. Open **Authentication → URL Configuration**. Set Site URL to the actual HTTPS origin/path you use, e.g. `https://myevoke.com/`. Add the exact live URLs you intend to use to Redirect URLs: `https://myevoke.com/` and `https://evoke89.github.io/evoke-app/` if both are active. Open EVOKE from the same origin when requesting and following an email confirmation/reset link. This app uses the SDK PKCE flow.
5. Under Authentication settings, keep Confirm email enabled, leave anonymous sign-ins disabled, and disable public new-user sign-ups for the initial pilot. Create two test users in Authentication → Users using the dashboard's administrative add-user option. Use test emails you control, strong unique passwords and confirmed test accounts. The default email service is restricted to project team addresses and a small sending quota; for real customer self-registration or password recovery you must configure a proper custom SMTP provider. Do not turn email confirmation off just to avoid SMTP setup. Once ready, separately enable the provider's new-user registration setting and `allowSignup` in the front-end config. The UI toggle alone is NOT a security control.
6. In the project Connect dialog or Settings → API Keys, copy your **Project URL** (normally `https://YOUR_PROJECT_REF.supabase.co`) and **publishable key** (`sb_publishable_...`; a legacy anon key is also supported). The publishable/anon key is intended for browser clients when RLS is correctly configured. Never expose a database password, secret key (`sb_secret_...`), legacy `service_role` key, personal access token or SMTP password. The new adapter rejects secret keys but cannot protect a secret that you accidentally commit to a public repository.

## C. Connect EVOKE to Supabase

In GitHub, open `assets/cloud-config.js`, click Edit, and replace the example values with your own Project URL and publishable key. Leave allowSignup false during the pilot:

```js
window.EVOKE_CLOUD_CONFIG = Object.freeze({
  enabled: true,
  allowSignup: false,
  url: 'https://YOUR_PROJECT_REF.supabase.co',
  publishableKey: 'YOUR_SB_PUBLISHABLE_KEY'
});
```

Commit the change and let GitHub Pages deploy. Refresh EVOKE using the same browser origin you used before. A configured account screen should appear under Profile. The SDK is loaded only when the cloud feature is configured, from a version-pinned official Supabase JS package served by jsDelivr (`@supabase/supabase-js@2.120.0`). Internet access and the CDN are required to sign in or sync. The CDN script is not bundled or independently fetched/tested here. The app has an explicit Content Security Policy allowing the required SDK, Supabase connection, existing event imagery and locally generated media. For a production release, bundle the pinned SDK with a reviewed dependency lock and implement further security review.

If the cloud feature is unavailable, you may continue in guest mode; account-specific cached drafts are intentionally not shown until the account has been verified online. Do not clear local data to troubleshoot. If necessary set `enabled: false` to disable cloud access again; guest content and account-scoped saved caches are not erased by this change.

## D. Make, save and open a living magazine

1. Sign in from Profile with your pilot account. The signed-in browser has its own local story/review/plan space. Guest data remains separately stored on the device. Do not use shared/public computers for private memories.
2. To migrate a V6.x story, open My Stories, expand `Copy existing guest stories` and copy a draft. The editor preserves the text, collection, photos, chapter order, page styles and available local videos; it creates new story/video IDs where needed and retains the original guest draft. If a clip is missing or the browser is out of space, the copy fails instead of silently omitting that clip. Old guest reviews and plans are not transferred automatically.
3. Edit a story in Story Studio. Use Save draft for a device-only save. Press `Save to cloud` in the editor/preview or the device-draft list, and confirm the upload. Photos, short-video clips and video stills are sent to the private bucket; the story's metadata and media references are saved in the database. Third-party event cover images are not uploaded; the restored cloud story uses an EVOKE fallback cover when no personal photo is chosen.
4. Open EVOKE on another device or a fresh browser using the same account. Go to My Stories and refresh the private cloud library. Select `Open / edit`. This downloads the magazine and media into an account-scoped device draft. Make changes, then explicitly save to cloud again. There is no background auto-save or real-time multi-device merge.
5. If another device has saved a newer version, your stale draft cannot overwrite it silently. Open the cloud version (the app asks before replacing an existing local copy), or Duplicate your device draft to a new magazine ID and save the copy. A failed transfer preserves the last saved cloud version whenever possible. New media is uploaded before the cloud metadata switches to the new version.
6. `Remove device copy` removes that local story and unreferenced local videos; any cloud copy remains. `Delete cloud copy` removes the selected cloud record and attempts to remove that version's media; a local copy remains if one exists. Interrupted or ambiguous network failures can leave unreferenced cloud media, so review bucket usage in the dashboard and clean up confirmed orphan versions manually. Never delete an active version folder. Account deletion, retention, automated orphan cleanup and data-access request handling are not included; an administrator must delete an account's media before deleting the Auth user.
7. Sign out from Profile. The app hides the account's local drafts and returns to guest mode; the signed-in account cache is not erased and is not encrypted. Guest originals remain visible to users of that browser, so copy/remove guest drafts if they are private. Public links and online community publishing are intentionally not part of V7.0. Portable HTML and PDF export continue working with restored local media.

## E. Live acceptance test — do before inviting customers

- Use two confirmed test accounts, A and B, and non-sensitive synthetic photographs/video. Sign in as A on a phone or desktop and save a magazine with photos, a clip and a custom page style. Verify the cloud row and private objects appear in Supabase. Sign in to A on a different browser/device; open the magazine and confirm playback, photo display, page order, edit and export.
- Keep an old copy open on one device; save a changed copy on the other. Attempt to save the old copy; confirm the conflict is reported and the newer cloud copy remains. Duplicate the stale copy if you need both.
- Sign out and sign in as B. Confirm A's account-scoped local drafts and cloud list are absent. Using B's authenticated test session, try to query A's story by owner_id and download A's known media path; both must be denied or return no row. Verify an anonymous browser cannot read the row or media either. Do not use a secret/service-role key for this test: those keys bypass RLS. A should still be able to restore and play their story.
- Delete a cloud test copy and verify B cannot delete A's records/files, the selected row disappears and only the selected version's media is removed. Confirm a separate device draft remains. Test interrupted upload/retry, insufficient browser space and sign-out while another tab is open. Check Supabase logs and storage usage. Test actual signup/email confirmation/password recovery after SMTP is configured. Test iOS Safari and Android Chrome.

## F. Cost and operational limits (checked 8 December 2026)

Supabase Free currently lists 500 MB database size, 1 GB file storage, 5 GB uncached egress plus 5 GB cached egress and 50,000 monthly active users; free projects may pause after one week of inactivity. See https://supabase.com/pricing . The project-wide storage and bandwidth, not the user count, will normally be the limiting factors for EVOKE's video-heavy magazines. The pilot supports up to 8 uploaded photographs, 3 clips of up to 30 seconds and 25 MiB each, and a client-side media budget of 80 MiB per magazine. The bucket enforces 25 MiB per file; there is no server-enforced per-account storage quota yet. Limit access to a few test users and monitor quota usage. A full-size 80 MiB story consumes about 8% of a 1 GB storage allowance. Saving a new version temporarily needs space for both versions. Supabase recommends resumable uploads above 6 MB; this first pilot uses standard uploads, which can fail on unstable mobile connections and must be retried. No paid plan was provisioned.

Important production limitations: Supabase's default email service cannot support general customer signup; custom SMTP may have costs or limits. There is no automatic cloud backup on the free plan, no public sharing link, no server-side video transcoding or content moderation, no account deletion UI, no automated server-side per-user quota or retention policy, and no commercial hosting migration yet. Keep original media and independent exported backups. GitHub Pages is suitable for the existing prototype showcase but GitHub's terms prohibit using it to run a commercial SaaS business; choose suitable hosting and complete the privacy/security review before a commercial launch. Do not treat this pilot as a fully deployed production service.

References: https://supabase.com/docs/guides/storage/security/access-control ; https://supabase.com/docs/guides/auth/auth-smtp ; https://supabase.com/docs/guides/auth/redirect-urls ; https://supabase.com/docs/guides/storage/uploads/standard-uploads ; https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features .

## G. Verification performed

- JavaScript syntax checks passed for app.js, cloud-v7.js and service-worker.js.
- 11/11 Node unit/in-memory integration tests passed: manifest validation, secret-key rejection, media roundtrip, simulated account isolation, stale-version conflict, upload failure, conditional-update conflict, lost commit response and deletion.
- Seven Chromium browser smoke checks passed with a mock backend, mock localStorage/IndexedDB, and real video decoding: guest plan/story creation, photo/video import, explicit migration, cloud save, simulated second-device restore, page-design retention, standalone export, account switch and mobile layout. A pre-existing text-field blur issue that could drop a custom page headline was fixed. Preview screenshots use fictional test accounts and synthetic media.
- The tests do not exercise live Supabase authentication or SQL RLS, real network upload, actual device storage persistence, CSP enforcement, native mobile sharing or iPhone video decoding. Browser smoke tests strip external links and the CSP for their offline test harness. Database SQL has not been executed against Supabase. Run the live acceptance test before real use.

Optional local developer tests: `node --test tests/cloud.test.cjs` (Node 22+). `python tests/browser-test.py --screenshots .` uses Python Playwright, Linux Chromium at `/usr/bin/chromium`, synthetic fixtures in `tests/fixtures`, and mock browser storage. Adjust Chromium executable path for other environments. No test accounts/passwords are real, and the mock is not part of the production web app.
