# WONDER WORLD – BHARAT LEARNING NETWORK — V4.2.0
Guided by Vishwendra Sir • Vishwa Tech Group

## Main application files
- `index.html` — Main bilingual learning platform with colourful V4.2.0 home dashboard
- `manifest.json` — Installable PWA metadata
- `sw.js` — Same-origin offline app-shell cache (V4.2.0 cache namespace)
- `icon.svg` — Scalable brand icon
- `JNVST-Class9-Microorganisms-500-MCQs/` — Separate installable Class 9 practice app and question bank
- `Dhanushree-Wonder-World/` — Separate Wonder World learning app
- Historical V1/V2/V3 HTML snapshots — preserved in the repository

## V4.2.0 home page
- Colourful responsive hero panel with brand attribution and learner progress
- One-click cards for School, Government Exams, Entrance, Higher Education, Skills and CBT
- Featured JNVST Class 9 app highlight with direct open/install link
- Quick access to revision, planner, AI Course Studio and board tracker
- Smart course finder and existing lesson player retained
- Mobile and tablet responsive layouts with visible keyboard focus states

## GitHub Pages deployment
1. In repository **Settings → Pages**, select branch `main` and folder `/(root)`.
2. Save and wait for the Pages deployment to complete.
3. Open the HTTPS site while online once so the service worker can install and cache the app shell.
4. On supported Android browsers, use **Install App** in the header or browser menu. On iOS, use **Share → Add to Home Screen**.
5. The Class 9 JNVST app is available from the highlighted home-page link and has its own manifest and service worker.

## Privacy and offline scope
Learner profiles, course completions, bookmarks, quiz/CBT history, revision marks and planner tasks are stored in this browser's local storage. Export learner data from Student Dashboard before clearing browser data or changing devices. Offline mode depends on a successful first online visit and service-worker installation. Browser speech output depends on OS/browser voices. No cloud sync is implied.
