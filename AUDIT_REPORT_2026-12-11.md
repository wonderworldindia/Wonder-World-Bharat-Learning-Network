# Wonder World India — Production Audit Report
**Date:** 2026-12-11  
**Repository:** `wonderworldindia/Wonder-World-Bharat-Learning-Network`  
**Production branch reviewed:** `main`  
**Audit branch:** `production-audit-2026-12-11`  
**Reviewed main commit:** `d83d68558f61a772dfeafe425d23f27a541ce80f`

## Executive summary

This is a source-level audit with one verified source correction prepared on the isolated audit branch. It is **not** a complete live-browser, device, Firebase-console, or penetration test. No changes were made to `main`, and no production deployment was initiated.

The repository tree contained 220 tracked files at review time, including 13 HTML files, 21 TypeScript files, 20 TSX files, one CSS file, and structured content/question-bank data. The review included the root learning portal, Navodaya/Vocabulary Master React app, Class 10 Science, JNVST Class 9 MCQ app, Dhanushree Wonder World app, service workers, app configuration, and project documentation.

## Verified finding and correction

### P1 — Deployed Navodaya service worker was one cache version behind
- `Navodaya/src/main.tsx` registers `${import.meta.env.BASE_URL}sw.js`.
- The Pages workflow builds `Navodaya` with Vite; the active service-worker asset is copied from `Navodaya/public/sw.js` into `dist/sw.js`.
- The source copy at `Navodaya/sw.js` declared cache `wonder-world-vocab-v6`, while the deployed public copy declared `wonder-world-vocab-v5`.
- This meant the deployed service worker would not use the intended v6 cache invalidation despite the latest commit being titled as a v6 cache bump.
- **Correction on audit branch:** synchronized `Navodaya/public/sw.js` with the v6 source copy. The update changes only the service-worker asset; it does not touch question banks, learner data, branding, or application features.
- **Verification still required:** the new PR validation workflow checks that `dist/sw.js` exists; after CI, inspect the built `dist/sw.js` cache name and verify update/activation on a real browser/device.

## High-priority architecture/security findings

### P1 — Firebase Authentication / Firestore are not present in the inspected application source
- The repository contains `FIREBASE_SETUP_GUIDE.md`, which is an instruction document.
- The inspected Navodaya `package.json` has no Firebase SDK dependency.
- The repository tree reviewed did not expose Firebase configuration, Firestore rules, Realtime Database rules, or Storage rules.
- The main portal documentation says learner profiles, completions, bookmarks, quiz history, and planner tasks are stored in browser LocalStorage and that no cloud sync is implied.
- **Conclusion:** Firebase Auth and database security cannot be audited as active features from this repository because their implementation/rules were not found in the inspected source. Do not treat the setup guide as proof of an integrated or secured Firebase backend.

### P1 — Navodaya AI Tutor backend is not part of the GitHub Pages deployment
- `Navodaya/src/components/AiTutorView.tsx` posts to relative route `/api/tutor`.
- `Navodaya/server.ts` implements that Express endpoint and reads `GEMINI_API_KEY` from the server environment.
- The Pages workflow builds a static Vite site and deploys the artifact; it does not deploy or run the Express server.
- The client does have an offline tutor fallback for non-OK responses and network failures.
- **Impact:** on the static GitHub Pages deployment, the online AI endpoint is not provided by this workflow; the UI should fall back to the local tutor. A separately hosted backend and correctly configured API base URL would be needed for online AI responses.

### P1 — Express AI endpoint needs hardening before public backend exposure
- `Navodaya/server.ts` validates that `question` is a non-empty string and caps it at 600 characters; JSON body size is capped at 1 MB.
- The inspected endpoint has no authentication/authorization or rate limiting middleware, and returns caught error messages in its JSON response.
- **Impact:** if this Express server is exposed publicly, it could be abused to consume the configured AI quota and may disclose internal error details. Keep it private or add authentication, rate limits, origin policy, safe error responses, and monitoring before public deployment. The API key is read from an environment variable, not embedded in the client code inspected.

## Functional and accessibility observations

### Voice Studio
- A centralized `voiceController` uses the browser Speech Synthesis API, selects English/Hindi voices where available, and implements rate, speak, pause, resume, stop, and repeat.
- The UI has a browser-support fallback message and labels for the Voice Studio dialog and close button.
- Static inspection confirms the implementation exists; actual Hindi/English voice availability, audio output, pause/resume behavior, and Android/iOS browser compatibility remain untested on physical devices.

### Language and learner persistence
- Navodaya persists its application store and onboarding completion in LocalStorage.
- The store migration code creates a pre-migration backup key and merges seeded vocabulary without dropping saved words by ID/word match.
- This is browser/device-local persistence, not account-based cloud backup. Learner data may not follow a student to another device unless exported/imported.

### Accessibility
- The root portal includes a skip link, visible keyboard-focus styling, responsive breakpoints, and reduced-motion handling.
- Navodaya components include several explicit ARIA labels and labelled form controls.
- Multiple legacy/static HTML apps use programmatic `innerHTML` rendering. These sinks require source-to-sink review and keyboard/screen-reader checks; static presence alone does not prove an exploitable injection or accessibility defect.

### Empty file / content preservation
- `hindi-vyakaran/Wonder_World_Master_Hindi_Vyakaran_2700_v3.html` is tracked as a zero-byte file.
- It has **not** been deleted or replaced. Its intended content/source must be confirmed before restoration.
- Existing question banks, lesson banks, HTML snapshots, branding, and educational content were not edited by this audit change.

## Build and CI evidence

- The existing GitHub Actions run for commit `d83d68558f61a772dfeafe425d23f27a541ce80f` completed successfully for the Navodaya Pages build/deployment workflow. All listed workflow steps, including Vite build, production artifact checks, artifact upload, and Pages deployment, reported success.
- This is evidence of a successful CI build/deployment workflow, **not** proof that every route/control works in a real browser or that the deployed site is error-free.
- The existing Pages workflow does not run the package's `npm test` or `npm run lint` scripts.
- **Added on audit branch:** `.github/workflows/audit-validation.yml`, a non-deploying PR/push workflow to run TypeScript checking, existing unit/data-integrity tests, production build, and built service-worker/asset checks. It does not publish to GitHub Pages.

## Verification matrix

| Area | Current evidence | Status |
|---|---|---|
| Repository/file inventory | Recursive Git tree | Reviewed |
| Existing Navodaya build | Latest GitHub Actions run succeeded | Pass (CI build only) |
| Service-worker cache version | Public/deployed copy corrected to v6 on audit branch | Fix prepared; CI/device verification pending |
| Firebase Auth / Firestore rules | No active implementation/rules found in inspected source | Not configured / cannot audit |
| Online AI Tutor | Static Pages workflow does not deploy Express API | Architecture gap |
| AI backend security | Source review of Express endpoint | Hardening required if public |
| Hindi/English language switching | Source implementation present | Device test pending |
| Voice Studio audio | Speech Synthesis implementation present | Device test pending |
| All controls and routes | No automated browser/E2E suite currently found | Not yet verified |
| Mobile/tablet/desktop rendering | Responsive CSS/source inspected | Device/browser test pending |
| SEO | Root and Navodaya metadata present | Full route-level review pending |
| Accessibility | Static ARIA/focus checks only | Keyboard/screen-reader audit pending |
| Legacy HTML injection sinks | Several `innerHTML` sites found | Contextual review pending |
| Content preservation | No content/question-bank file changed | Preserved by this patch |

## Changes in this audit branch

1. `Navodaya/public/sw.js` — synchronized active deployed worker to cache v6.
2. `.github/workflows/audit-validation.yml` — added non-deploying validation workflow for PRs and audit branches.
3. `AUDIT_REPORT_2026-12-11.md` — this report.



### P1 — Parent Dashboard PIN is a local UI lock, not authentication
- `Navodaya/src/components/ParentDashboardView.tsx` stores the 4–6 digit Parent PIN directly in browser LocalStorage under `wonder_world_parent_local_pin_v1`.
- The component itself displays a warning that this is device-only and does not protect data from someone who can inspect browser storage.
- **Impact:** this PIN must not be represented as secure account authentication or as protection for sensitive child records. Anyone with browser storage access can read or reset it.
- **Recommendation:** keep the warning prominent; if parent data is to be private across devices, implement real Firebase Authentication with server-enforced authorization and Firestore rules before storing sensitive information.

### P1 — Class 10 Science question-bank authenticity and answer-key quality are not certified
- The repository's `README.txt` explicitly states that the 6,500 records are template-style prompts with placeholder answers, and that all 3,250 MCQ `answer_index` values are Option A.
- The same README says answer scoring is intentionally disabled pending independent answer-key review and that these records are not certified authentic NCERT or verified UP Board previous-year questions.
- **Impact:** do not market or use this particular dataset as verified authentic past-paper questions or as a scored examination bank until subject experts review and validate the full set.
- **Preservation:** no question content or answer key was altered during this audit.

## Expanded source scan and additional correction

### Repository web-source inventory
The recursive repository inventory identified 18 HTML/CSS/JavaScript source assets (including HTML pages, standalone service workers, and the Navodaya stylesheet). These were fetched and scanned for script tags, inline event handlers, HTML injection sinks, eval/new Function, browser storage, Speech Synthesis, viewport/language metadata, meta descriptions, and ARIA attributes. This is a static inventory/pattern scan, not a formal proof of absence of vulnerabilities.

- No `eval()` or `new Function()` calls were found in the scanned source assets.
- Multiple legacy pages use `innerHTML` and inline event handlers. These require contextual trust-boundary review; their presence alone does not prove exploitability.
- Five scanned HTML pages did not contain a meta description tag: the JNVST Class 9 MCQ page, V1 original snapshot, WonderWorld V8 Science Studio, bilingual JNVST slide quiz, and `wonder_world_class10.html`.
- The Hindi Vyakaran master HTML remains a tracked zero-byte file; no restoration was attempted.

### P1/P2 — Tailwind variant selector escaping in Navodaya theme CSS
- The seven custom selectors in `Navodaya/src/index.css` used a double backslash before the Tailwind variant colon (for example, the hover and dark-mode utility selectors).
- The production build emitted Lightning CSS warnings interpreting those class fragments as invalid pseudo-classes. These warnings meant the intended theme overrides could be ignored by the CSS parser/minifier.
- **Correction on audit branch:** changed the seven selectors to standard single-backslash CSS escaping.
- **Verification pending:** the latest audit workflow must complete a clean production build and Chromium checks before the CSS fix is marked verified.

### Performance — oversized Navodaya JavaScript bundle
- The build log reported a 1,353.13 kB minified JavaScript bundle (378.50 kB gzip) and Vite's warning that the chunk exceeded 500 kB.
- **Recommendation:** lazy-load lower-frequency views and split heavy tools/analytics/teacher modules. This is not yet changed because it requires careful runtime coverage and should not risk breaking the single-app learning flows.

## Browser test expansion
The audit branch now includes a Chromium Playwright smoke suite that assembles a local Pages preview without deploying it. It exercises the main portal navigation and language toggle, Navodaya desktop/mobile shell, Hindi/English selection, Voice Studio drawer controls, and initial rendering of Class 10 Science, JNVST Class 9 MCQ, and Dhanushree modules. It also records uncaught browser errors and same-origin request failures.

The first attempt exposed a workflow working-directory mistake in the preview assembly step; that workflow path was corrected on the audit branch. A subsequent run must pass before browser checks can be considered verified. Browser smoke coverage is not equivalent to exhaustive testing of every control or every screen size.

## Explicitly not done

- No changes to production branch `main`.
- No merge or direct production publish.
- No Firebase Console inspection or rule changes.
- No live browser automation, Android/iOS device test, Lighthouse run, screen-reader test, or authenticated student/teacher flow test.
- No rewriting/deleting of question banks, learner records, legacy snapshots, or the zero-byte Hindi Vyakaran file.
- No claim that every button, link, route, or runtime console error has been tested.

## Next acceptance gates before merge

1. Review and pass the new GitHub Actions audit-validation workflow.
2. Verify deployed preview from the PR branch in desktop and Android mobile browsers; check console/network errors and white-screen recovery.
3. Test all navigation routes, interactive controls, language selector, and Voice Studio (Hindi + English).
4. Run Lighthouse and keyboard/screen-reader checks.
5. Confirm whether Firebase is intended to be part of this release. If yes, provide/locate the actual Firebase project config and security rules; never commit private service-account credentials.
6. Decide the intended source for the zero-byte Hindi Vyakaran HTML before restoring it.
7. Merge only after explicit owner approval. This branch and report do not deploy to production.
