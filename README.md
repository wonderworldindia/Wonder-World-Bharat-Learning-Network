# WONDER WORLD – BHARAT LEARNING NETWORK — V4.0.0
Guided by Vishwendra Sir • Vishwa Tech Group

## Package Structure
- `index.html` — Main bilingual (`EN / हिन्दी`) learning platform (`V4.0.0`)
- `manifest.json` — Installable PWA metadata
- `sw.js` — Same-origin offline app-shell cache service worker (`wonder-world-bharat-v4-shell`)
- `icon.svg` — Scalable brand icon
- `README.md` — Project documentation and deployment guide
- `VERSION_HISTORY.md` — Release notes and SHA-256 integrity table
- `TESTING_REPORT.md` — Feature-by-feature audit and test status report
- `Version_Archive/` — Preserved V1, V2, and V3 rollback copies

## GitHub Pages Deployment
1. Extract the ZIP and upload the contents to your repository root (keep `index.html`, `manifest.json`, `sw.js`, `icon.svg`, and `Version_Archive/` together).
2. In GitHub repository **Settings → Pages**, choose branch `main` and folder `/ (root)`, then save.
3. Open the published `https://` URL once while online so the Service Worker caches the app shell (`./`, `./index.html`, `./manifest.json`, `./icon.svg`).
4. On Android Chrome, open the browser menu (`⋮`) and tap **Add to Home screen** or **Install app**.

## Privacy & Offline Scope
- Learner profiles, course completions, bookmarks, quiz/CBT history, revision marks, and daily planner tasks are stored locally in `localStorage` under `WW_BHARAT_PLATFORM_STATE_V4`.
- Export a JSON backup from **Student Dashboard → Export Learner Data (JSON)** before clearing browser data or moving devices.
- Service Worker offline caching covers the app shell and static same-origin files; browser TTS (`speechSynthesis`) depends on OS/browser voice availability.
