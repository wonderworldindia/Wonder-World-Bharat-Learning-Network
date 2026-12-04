# WONDER WORLD – BHARAT LEARNING NETWORK — V4.3.0
Guided by Vishwendra Sir • Vishwa Tech Group

## Main application files
- `index.html` — Main bilingual learning platform with colourful V4.3.0 home dashboard
- `manifest.json` — Installable PWA metadata
- `sw.js` — Same-origin offline app-shell cache
- `icon.svg` — Scalable brand icon
- `JNVST-Class9-Microorganisms-500-MCQs/` — Separate installable Class 9 practice app and question bank
- `Dhanushree-Wonder-World/` — Separate Wonder World learning app
- `Class10-Science/` — Bilingual Class 10 Science practice studio (13 chapters, 260 questions) powered by `WonderWorld_Class10_Science_v8_All13Chapters.json`
- Historical V1/V2/V3 HTML snapshots — preserved in the repository

## V4.3.0 home page
- Colourful responsive hero panel with brand attribution and learner progress
- One-click cards for School, Government Exams, Entrance, Higher Education, Skills and CBT
- Featured JNVST Class 9 app highlight with direct open/install link
- Featured Class 10 Science Studio card with chapter-wise practice, bilingual explanations and question-bank access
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


## Class 10 Science Studio
- Open `Class10-Science/` from the homepage featured card.
- The studio loads the root question-bank JSON file and supports chapter and difficulty filters, Learn/Test modes, bilingual question and explanation display, and session scoring.
- Current uploaded bank contains **260 questions across 13 chapters** (not 6,500).

## Content V2 — Grade 1 Mathematics lesson batches
- Batch 09: `content-v2/lesson-banks/M01-G01-MATH-MT2-B009.json` — 10 bilingual practice lessons on estimating and comparing measurements, choosing tools, duration, half-past time, calendar dates, coin combinations, change and shopping totals.
- Grade 1 Mathematics lesson inventory in this sequence: **90 lessons across 9 batches**. Lessons are original teacher-created drafts and remain pending teacher review; structural checks do not certify board-wise syllabus alignment.

- Batch 10: `content-v2/lesson-banks/M01-G01-MATH-MIX-B010.json` — 10 bilingual real-life application lessons combining number stories, equal sharing, addition/subtraction, shapes, measurement, time, shopping and picture graphs.
- Grade 1 Mathematics lesson inventory in this sequence: **100 lessons across 10 batches**. Lessons remain teacher-created drafts pending teacher review and official syllabus alignment checks.

- Batch 11: `content-v2/lesson-banks/M01-G01-MATH-MM-B011.json` — 10 bilingual lessons on make-ten facts, doubles, near doubles, missing addends, counting patterns, odd/even pairs, comparing sums, shape reasoning and number riddles.
- Grade 1 Mathematics lesson inventory in this sequence: **110 lessons across 11 batches**. All remain teacher-created drafts pending teacher review and official syllabus alignment checks.

- Batch 12: `content-v2/lesson-banks/M01-G01-MATH-OY-B012.json` — 10 bilingual Olympiad-foundation lessons on number order, hidden totals, changing patterns, equal sums, shape sequences, comparison clues and number/shape riddles.
- Grade 1 Mathematics lesson inventory in this sequence: **120 lessons across 12 batches**. Lessons are teacher-created drafts pending teacher review and official syllabus alignment checks.

- Batch 13: `content-v2/lesson-banks/M01-G01-MATH-NO-B013.json` — 10 bilingual lessons on flexible addition, splitting numbers, counting-up subtraction, inverse checks, three-addend sums, missing subtrahends and two-step stories.
- Grade 1 Mathematics lesson inventory in this sequence: **130 lessons across 13 batches**. Lessons are teacher-created drafts pending teacher review and official syllabus alignment checks.

- Batch 14: `content-v2/lesson-banks/M01-G01-MATH-FR-B014.json` — 10 bilingual introductory lessons on whole and parts, equal/unequal parts, halves, folding, fair sharing and picture-based fraction recognition.
- Grade 1 Mathematics lesson inventory in this sequence: **140 lessons across 14 batches**. Batch 14 is introductory readiness content; confirm its grade placement against the selected board syllabus before formal adoption. All lessons remain teacher-review pending.

- Batch 15: `content-v2/lesson-banks/M01-G01-MATH-SR-B015.json` — 10 bilingual measurement, shape and spatial-reasoning challenge lessons.
- Grade 1 Mathematics lesson inventory in this sequence: **150 lessons across 15 batches**. Batch 15 is challenge/enrichment content; confirm grade placement and measurement conventions against the selected board syllabus. All lessons remain teacher-review pending.

- Batch 16: `content-v2/lesson-banks/M01-G01-MATH-DH-B016.json` — 10 bilingual lessons on picture-chart reading, comparing groups, tally checks, estimating, sorting by clues and interpreting simple data.
- Grade 1 Mathematics lesson inventory in this sequence: **160 lessons across 16 batches**. Batch 16 is data reasoning/enrichment content; confirm grade placement and chart conventions against the selected board syllabus. All lessons remain teacher-review pending.

- Batch 17: `content-v2/lesson-banks/M01-G01-MATH-PS-B017.json` — 10 bilingual lessons on translating stories into number sentences, choosing relevant information, adding groups, checking answers and explaining solution steps.
- Grade 1 Mathematics lesson inventory in this sequence: **170 lessons across 17 batches**. Batch 17 is problem-solving enrichment content; confirm grade placement and progression against the selected board syllabus. All lessons remain teacher-review pending.

- Batch 18: `content-v2/lesson-banks/M01-G01-MATH-NR-B018.json` — 10 bilingual lessons on representing numbers, matching pictures to numerals, checking number claims and explaining reasoning.
- Grade 1 Mathematics lesson inventory in this sequence: **180 lessons across 18 batches**. Batch 18 is number-representation and reasoning enrichment; confirm grade placement and terminology against the selected board syllabus. All lessons remain teacher-review pending.
