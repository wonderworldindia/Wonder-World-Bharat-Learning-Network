# Wonder World Class 10 Science — v17.1 Candidate Audit

Date: 2026-12-04  
Status: **v17.1 candidate generated locally; not yet published to GitHub Pages**

## v17.0 baseline
The supplied v17.0 bank contained 1,300 records across 13 chapters (100 per chapter). The initial normalized scan found 195 exact bilingual question-pair duplicate groups.

## v17.1 candidate changes
- Created a versioned candidate without overwriting the supplied v17.0 originals.
- Replaced 17 repeated records in Chapters 3 and 4: IDs 283, 294, 300, 386, 388–400.
- Preserved the 1,300-record count, continuous IDs 1–1300, chapter numbering, question numbering, difficulty levels and question-type flags.
- Added new bilingual questions with four options, answer keys and concept explanations.

## Validation completed
- 1,300 unique and continuous record IDs.
- Every record has four options and a valid correctOpt index (0–3).
- Standalone HTML embeds the same question array as the separate v17.1 JSON.
- Extracted JavaScript passes `node --check`.
- Exact bilingual duplicate groups reduced from 195 to 178.
- Remaining duplicates are not automatically removed; each needs review for answer, option, concept and difficulty differences.

## Files generated locally
- `WonderWorld_v17_1_Studio_Candidate.html`
- `WonderWorld_Class10_Science_v17_1_1300Q.json`
- `WonderWorld_v17_1_Release_Notes.md`

## Important limitations
- These v17.1 candidate files have not been uploaded to this repository.
- No real-browser, mobile-device, accessibility, or live GitHub Pages test has been completed.
- The 17 new questions are model-authored from the chapter themes and standard Class 10 Science concepts; teacher review is recommended before classroom or examination use.
- Do not describe the bank as duplicate-free: 178 exact bilingual duplicate groups remain.

## Next release gates
1. Review and resolve the remaining 178 duplicate groups.
2. Independently verify all new and existing answer keys and explanations.
3. Upload the three versioned candidate files.
4. Update the Class10-Science landing page additively, retaining the existing app.
5. Test the published page in a real browser and on mobile before declaring release.
