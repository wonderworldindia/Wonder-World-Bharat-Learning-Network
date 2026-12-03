# Wonder World Bharat Learning Network — Content V2

**Guided by Vishwendra Sir · Vishwa Tech Group**

This directory adds a modular content layer. Existing V4.2.0 application files are preserved.

## Build sequence
1. M01 Academic Foundation — curriculum taxonomy and lesson schema.
2. M02 General Knowledge — GK domains and dated current-affairs records.
3. M03 Competitive Exams — exam-wise syllabus maps and preparation paths.
4. M04 Entrance Preparation — JNVST, Sainik School, Army School and other entrance tracks.
5. M05 Higher Education — subject and course maps.
6. M06 Digital Skills & Careers — computer, digital literacy and career skills.
7. M07 Assessment & Question Bank — validated item bank, deduplication and scoring metadata.
8. M08 Teacher Resources — lesson plans, worksheets, rubrics and classroom resources.

## Data quality contract
- Stable IDs for every module, lesson, topic and question.
- English/Hindi fields must carry equivalent meaning.
- One validated correct answer per single-choice question.
- Detect duplicates using normalized question text, answer and learning objective.
- Distinguish official syllabus verification from teacher-created learning material.
- Current affairs and other time-sensitive facts must include an as-of date and source reference.
- Do not invent official syllabus coverage or mark unverified mappings as official.

## Files
- `content-v2/index.json` — module registry.
- `content-v2/modules/01-academic-foundation.json` — Module 01 foundation.
- `content-v2/README.md` — build and validation conventions.

## Integration
The current app is not modified in this foundation commit. Integrate each module only after JSON parsing, schema validation, ID uniqueness and content review.


## Content V2 Library Portal

- **Library portal:** [Open Content V2 Library](./portal.html)
- **Audit report:** [Content V2 audit (2026-12-03)](./audit-report-2026-12-03.json)
- The main homepage navigation now includes **Content V2 Library**.
- The portal reads the registry and module JSON files directly; it does not replace or alter the existing learner app data.
- The 29 starter questions passed structural checks and have balanced answer-key positions, but remain in draft/needs-review status until teacher/editorial source verification is completed.

 
## First detailed lesson batch

- `lesson-banks/M01-G01-MATH-NS-B001.json` adds 10 bilingual Grade 1 Mathematics lessons for Number Sense & Numeration, each with an objective, explanation, example, practice task and answer.
- The batch is linked from the Academic Foundation module and exposed in the Content V2 portal.
- All lessons are original teacher-created drafts and require teacher review before formal classroom or assessment use.


## Second detailed lesson batch

- `lesson-banks/M01-G01-MATH-OP-B002.json` adds 10 bilingual Grade 1 Mathematics lessons for Operations & Calculation: counting on, object addition, addition sentences, adding zero/one, addition within 10, taking away, subtracting zero/one, and simple operation stories.
- The batch is registered in the Academic Foundation module and appears in the Content V2 portal's lesson-batch list.
- The two Grade 1 Mathematics batches now contain 20 lessons and 20 practice items. All are original teacher-created drafts with teacher review pending.


## Third detailed lesson batch

- `lesson-banks/M01-G01-MATH-GE-B003.json` adds 10 bilingual Grade 1 lessons on 2D shapes, sides and corners, solid shapes, position words, comparing length and weight, and repeating shape patterns.
- The batch is registered in Academic Foundation and appears in the Content V2 portal's lesson-batch list.
- The three Grade 1 Mathematics batches now contain 30 lessons and 30 practice items. All are teacher-created drafts requiring teacher review.


## Fourth detailed lesson batch

- `lesson-banks/M01-G01-MATH-MT-B004.json` adds 10 bilingual Grade 1 lessons on non-standard units, centimetres, metres, capacity, litres, days, months, o'clock time, Indian coins and simple money addition.
- The batch is registered in Academic Foundation and appears in the Content V2 portal's lesson-batch list.
- The four Grade 1 Mathematics batches now contain 40 lessons and 40 practice items. All remain teacher-created drafts requiring teacher review.


## Fifth detailed lesson batch

- `lesson-banks/M01-G01-MATH-DH-B005.json` adds 10 bilingual Grade 1 lessons on sorting by colour, shape and size, counting groups, comparing quantities, picture graphs, tally marks and simple repeating patterns.
- The batch is registered in Academic Foundation and appears in the Content V2 portal's lesson-batch list.
- The five Grade 1 Mathematics batches now contain 50 lessons and 50 practice items. All remain teacher-created drafts requiring teacher review.


## Sixth detailed lesson batch

- `lesson-banks/M01-G01-MATH-NS2-B006.json` adds 10 bilingual Grade 1 lessons on tens and ones, teen numbers, number decomposition, number lines, skip counting by 2s and 5s, ordinal numbers, comparing numbers to 20, making ten and estimation.
- The batch is registered in Academic Foundation and appears in the Content V2 portal's lesson-batch list.
- The six Grade 1 Mathematics batches now contain 60 lessons and 60 practice items. All remain teacher-created drafts requiring teacher review.


## Seventh detailed lesson batch

- `lesson-banks/M01-G01-MATH-OP2-B007.json` adds 10 bilingual Grade 1 lessons on addition facts, subtraction facts, turnaround addition, fact families, missing numbers, two-step stories, checking answers and choosing operations.
- The batch is registered in Academic Foundation and appears in the Content V2 portal's lesson-batch list.
- The seven Grade 1 Mathematics batches now contain 70 lessons and 70 practice items. All remain teacher-created drafts requiring teacher review.


## Eighth detailed lesson batch

- `lesson-banks/M01-G01-MATH-GE2-B008.json` adds 10 bilingual Grade 1 lessons on open/closed shapes, straight/curved lines, boundaries, building shapes, symmetry, turns, quarter-turns, grids and describing solid objects.
- The batch is registered in Academic Foundation and appears in the Content V2 portal's lesson-batch list.
- The eight Grade 1 Mathematics batches now contain 80 lessons and 80 practice items. All remain teacher-created drafts requiring teacher review.
