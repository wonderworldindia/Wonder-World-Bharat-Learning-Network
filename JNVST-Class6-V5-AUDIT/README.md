# Wonder World JNVST Class 6 V5 — Audit Plan

**Branch:** `jnvst-class6-v5-audit`  
**Base:** `main`  
**Status:** Audit preparation only — no question data has been modified.

## 1. Source-of-truth status

The repository currently contains the JNVST Class 6 preparation framework in `content-v2/modules/04-entrance-preparation.json`. It defines the Class 6 tracks as Mental Ability Test, Arithmetic Test, and Language Test, and explicitly says that full question banks are to be added in subsequent batches.

The 1,340-question bank described in the supplied audit screenshot has not yet been located as a complete source file in this repository. Therefore its contents, IDs, answer keys, and explanations cannot yet be independently audited.

## 2. Screenshot-reported audit figures (not independently revalidated)

| Metric | Reported value |
|---|---:|
| Total questions | 1,340 |
| Exact duplicate matches | 229 |
| Missing explanations | 503 |
| Invalid answer indices | 0 |

Subject counts shown in the screenshot:

| Subject | Questions |
|---|---:|
| Arithmetic | 498 |
| Language | 492 |
| MAT | 115 |
| Hindi | 190 |
| EVS | 45 |

These subject counts total 1,340. They are recorded here as reported figures only, not as a verified repository inventory. The screenshot also states that the 229 duplicate matches have not been removed and that official NVS answer-key verification remains pending.

## 3. V5 audit sequence

1. Import the original 1,340-question source unchanged into a dedicated V5 source folder.
2. Generate a stable inventory: total records, subject totals, unique IDs, missing fields, and answer-index validity.
3. Review all 229 duplicate candidates. Compare wording, options, correct answer, learning objective, and diagram description. Do not auto-delete near-duplicates.
4. Complete the 503 missing explanations with subject-level review and preserve the original question and answer fields.
5. Verify answer keys against the relevant official NVS material where available. Record the official source URL, notice/publication date, and checked date. Leave unsupported answers marked unverified.
6. Keep JNVST Class 6 separate from Class 9 lateral entry and AISSEE.
7. Add the 2027–28 EVS practice/mock set only as clearly labelled supplementary practice unless an official source confirms it is part of the relevant examination scope.
8. Run regression checks for IDs, duplicate records, option counts, answer indices, bilingual equivalence, and offline app loading.

## 4. Data contract

Use the existing framework's required question fields:
`id`, `examId`, `grade`, `subject`, `topic`, `question`, `options`, `correctOption`, `explanation`, `difficulty`, `language`, `source`, and `reviewStatus`.

Allowed review states: `unverified`, `under-review`, `verified`.

## 5. Safety and preservation rules

- No source questions are deleted during audit preparation.
- No correct answer is changed without traceable evidence.
- No screenshot metric is represented as independently verified.
- Keep the production `main` branch untouched during this preparation.
- Publish V5 only after the original question bank is available and all audit results are reproducible.

## 6. Required next input

Provide the original V5 HTML/JSON/ZIP containing the 1,340 questions, or add its exact path to this branch. Without that source, the duplicate review and explanation completion cannot be performed faithfully.
