# WONDER WORLD – BHARAT LEARNING NETWORK — V4.1.0
Guided by Vishwendra Sir • Vishwa Tech Group

## Main application files
- `index.html` — Main bilingual learning platform (V4.1.0)
- `manifest.json` — Installable PWA metadata
- `sw.js` — Same-origin offline app-shell cache (V4.1.0 cache namespace)
- `icon.svg` — Scalable brand icon
- `JNVST-Class9-Microorganisms-500-MCQs/` — Separate installable Class 9 practice app and question bank
- `Dhanushree-Wonder-World/` — Separate Wonder World learning app
- `V1_ORIGINAL_UPLOADED.html`, `V2_UPGRADED.html`, `V3_0_0_RELEASE.html` — Root-level historical HTML snapshots
- `VERSION_HISTORY.md` — Release notes
- `TESTING_REPORT.md` — Audit scope, findings and verification limits

## GitHub Pages deployment
1. In repository **Settings → Pages**, select branch `main` and folder `/(root)`.
2. Save and wait for the Pages deployment to complete.
3. Open the HTTPS site while online once so the service worker can install and cache the app shell.
4. On supported Android browsers, use **Install App** in the header or browser menu. On iOS, use **Share → Add to Home Screen**.
5. The Class 9 JNVST app is available from the highlighted home-page link and has its own manifest and service worker.

## Privacy and offline scope
- Learner profiles, course completions, bookmarks, quiz/CBT history, revision marks and planner tasks are stored in this browser's local storage.
- Use **Student Dashboard → Export Learner Data (JSON)** before clearing browser data or moving devices.
- Offline mode depends on a successful first online visit and service-worker installation. Browser speech output depends on available OS/browser voices. No cloud sync is implied.

## Release notes
See `VERSION_HISTORY.md`. Browser-based install, offline, speech and print behavior still require real-device verification; see `TESTING_REPORT.md`.
