# Wonder World Bharat Learning Network — V5 Production Upgrade

**Target branch:** `v5-production-upgrade`  
**Baseline:** `main` (kept unchanged)  
**Scope:** audit-first V5 upgrade. Existing learning content, question banks, historical releases, and learner-local data must be preserved.

## Verified baseline

- The root application is a bilingual learning portal with school, university, government-exam, entrance, skills, CBT, planner, revision, and AI Course Studio areas.
- The repository README identifies the current homepage as V4.3.0.
- The README states that learner profiles, completions, bookmarks, quiz/CBT history, and planner tasks are stored in browser LocalStorage; it does not claim cloud sync.
- The README documents Class 10 Science as 13 chapters and 260 questions, and identifies Grade 1 lesson batches as teacher-created drafts pending teacher review.
- The existing production-audit report found no active Firebase SDK/configuration or Firestore security rules in the inspected application source. The Firebase setup guide is documentation, not proof of integration.
- The Navodaya online tutor endpoint is implemented in an Express server, while the GitHub Pages workflow deploys a static site. The public static deployment therefore does not host that Express endpoint.
- The audit report identifies the Parent Dashboard PIN in LocalStorage as a device-local UI lock, not secure authentication.
- The Hindi Vyakaran HTML file was previously found to be zero bytes. Do not replace it without a confirmed source.
- Historical V1/V2/V3 snapshots and existing content/question banks are preservation-sensitive.

## Outstanding CI issue

The audit-validation workflow passed TypeScript, unit/data-integrity tests, production build, app-shell checks, and Pages-preview assembly. The Playwright browser smoke step failed with a 30-second page.waitForFunction timeout after the root portal navigation checks had begun passing. This is a test-harness/browser interaction failure to diagnose; it is not evidence that all application routes are broken.

## V5 work plan

1. **Baseline and backup** — Keep main unchanged; preserve historical release files and JSON banks; inventory empty, duplicate, orphaned, and placeholder assets before cleanup.
2. **CI and regression tests** — Diagnose the Playwright timeout; add deterministic checks for root, Navodaya, Class 10 Science, JNVST Class 9, and Dhanushree routes; test responsive layout, navigation, language, and offline shell without deploying from pull requests.
3. **Application security** — Do not treat LocalStorage PINs as authentication. If cloud accounts are approved, implement Firebase Authentication and server-enforced Firestore rules; never put privileged secrets in client HTML. Harden any separately hosted AI endpoint with authentication, rate limits, origin controls, and safe errors.
4. **Content integrity** — Validate JSON schemas, duplicate IDs, answer indexes, bilingual fields, and chapter/batch coverage. Keep teacher-review status visible for draft content; do not label unverified questions as official or authentic.
5. **PWA and performance** — Verify manifest, icons, service-worker cache versioning, offline fallback, and update activation. Check mobile layout, accessibility, keyboard focus, metadata, and broken internal links.
6. **Release gate** — Run all checks on this branch, publish a V5 audit report and change log, and open a review PR. Do not merge or deploy to production until checks pass and the release is approved.

## Non-goals without explicit approval

- No deletion or bulk renaming of existing files.
- No replacing educational content or answer keys from assumptions.
- No Firebase project creation, billing changes, or production data migration.
- No automatic merge to main and no production deployment during the audit phase.