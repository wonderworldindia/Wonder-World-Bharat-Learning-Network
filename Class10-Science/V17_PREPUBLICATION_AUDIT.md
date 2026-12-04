# Wonder World Class 10 Science v17 — Pre-publication Audit

Date: 2026-12-04  
Status: **Audit completed; v17 payload not yet published**

## Source package
- `WonderWorld_v17_1300_Studio.html` — standalone bilingual study/quiz app.
- `WonderWorld_Class10_Science_v17_1300_AuthenticQ.json` — structured question bank.
- `WonderWorld_v17_1300_Authentic_Notes.md` — bilingual notes.

## Verified structural checks
- 13 chapters and 1,300 question records.
- Exactly 100 records per chapter.
- IDs are unique and cover 1–1300.
- Each question has four options and a valid `correctOpt` index (0–3).
- Required Hindi/English question, answer and concept fields are populated.
- Chapter IDs are in the range 1–13.
- Question levels: 300 BASIC, 406 INTERMEDIATE, 594 ADVANCE.
- 201 assertion/reason flags and 204 case-study flags.
- Standalone HTML contains its own question data and has no external HTTP(S) asset references.
- Extracted JavaScript passes `node --check`.

## Content-quality issue — NOT duplicate-free
A normalized exact-text scan found:
- 202 duplicate groups in Hindi question text (278 extra rows).
- 207 duplicate groups in English question text (289 extra rows).
- 195 exact bilingual question-pair duplicate groups (266 extra rows).

Additional pattern analysis:
- None of the exact English or Hindi question-text duplicate groups cross chapter boundaries; the repeats are within the same chapter.
- In English, 130 duplicate groups recur at a 20-question-number interval; another 70 groups include 20- and 40-question-number offsets.
- In Hindi, 123 groups recur at a 20-question-number interval; another 73 groups include 20- and 40-question-number offsets.
- 192 groups (262 extra rows) have identical full question payloads after excluding only the record ID and within-chapter question number. This is strong evidence of repeated records, not merely similar concepts.
- Because some text-only matches may represent intentionally reused prompts with changed distractors or answers, do not delete by text alone. Compare options, correct answer, explanation, level and question type before classifying each group.

## Release recommendation
**Hold v17 publication.** The repetition pattern is systematic and affects the value of a 1,300-question practice bank. First create a reviewed duplicate-resolution sheet, then replace accidental copies with syllabus-aligned, independently checked questions. Retain the 1,300 count only if all replacements are genuinely distinct and verified.

## Publishing status
The three attempted upload paths were created as empty placeholders during an earlier attempt and then removed. No v17 payload was left in the repository by that attempt. Existing production homepage and prior Class10-Science app were not overwritten.

## Next release gates
1. Resolve all 195 exact bilingual duplicate groups, with option/answer/concept comparison.
2. Check near-duplicates and repeated learning objectives separately; exact-text counts do not detect paraphrased repetition.
3. Fix accidental duplicates while preserving 1,300 records only if 1,300 distinct questions can be authored and verified.
4. Upload the three original source files to versioned paths.
5. Update the Class10-Science landing page additively, without replacing the existing app.
6. Test mobile layout, chapter filters, answer feedback, progress persistence, speech controls, timer, random challenge, board sample paper, print and offline behaviour in a real browser.
7. Publish only after uploaded files and the live page are verified.
