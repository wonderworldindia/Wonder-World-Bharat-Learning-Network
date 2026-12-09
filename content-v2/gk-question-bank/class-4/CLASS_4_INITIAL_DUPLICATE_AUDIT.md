# Class 4 GK – Initial Cross-Set Duplicate Audit

**Scope:** All 500 questions in the ten set files under `content-v2/gk-question-bank/class-4/`.  
**Method:** Compare the English question stem before the first question mark after normalising case, punctuation and whitespace. Hindi translations are excluded from this exact-stem check.

## Structural verification

- 10 set files fetched from GitHub.
- 50 question markers in each file.
- Q001–Q500 coverage: 500 questions.
- Unique question numbers: 500.
- Missing question numbers: 0.
- Repeated question numbers: 0.
- Every set contains 50 Answer markers and 50 Explanation markers.
- Q399 is present in the integrated Set 08 file with the wording supplied by the user.

## Exact repeated English question stems

The following 11 groups were detected:

| Question numbers | Repeated stem |
|---|---|
| Q022, Q321 | Which part of a plant absorbs water from the soil? |
| Q105, Q308 | Which Indian state is famous for the Hornbill Festival? |
| Q113, Q416 | Which is the largest hot desert in the world? |
| Q129, Q480 | Which nutrient is the body's main source of energy? |
| Q141, Q484 | What is the smallest prime number? |
| Q157, Q309 | Which city is famous for the Golden Temple? |
| Q196, Q347 | Which sport is associated with the term 'checkmate'? |
| Q219, Q313 | Which country has the city of Istanbul? |
| Q256, Q454 | Which Indian state is famous for the Rann of Kutch? |
| Q276, Q425 | What is the unit of electric current? |
| Q324, Q364 | Which material is attracted by a magnet? |

## Additional near-duplicate / concept review flags

- Valley of Flowers location appears in more than one question (Q255, Q360 and Q452).
- Living root bridges / Meghalaya appears in Q215 and Q451.
- Several sets ask similar state-and-landmark location questions. These are not all exact stem duplicates but should be considered during a semantic review.
- Similar science facts (plant roots, photosynthesis, energy, magnetism and human-body functions) recur across sets. A complete semantic audit is still required before publishing a clean edition.

## Quality limitations

This is an initial automated structural and exact-stem audit, not a full independent fact-check of all 500 questions. A separate review should check:
1. Similar concepts even when wording differs.
2. Answer-option correctness and whether only one option is correct.
3. English-Hindi translation accuracy.
4. Age suitability and ambiguous wording.
5. Formatting consistency, especially in previously supplied Sets 07 and 09.

## Preservation

No existing source set was overwritten or deleted. Newly generated ranges use filenames ending in `_REGENERATED`. The Q399 addendum remains in the folder, while the integrated Set 08 file is the complete Q351–400 range.
