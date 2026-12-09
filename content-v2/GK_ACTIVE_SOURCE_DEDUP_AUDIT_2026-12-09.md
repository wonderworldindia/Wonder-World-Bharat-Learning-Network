# WONDER WORLD — Active GK Source Deduplication Audit
Date: 2026-12-09
Branch: main

## Active source mapping
- The root `index.html` links to `content-v2/portal.html`.
- `content-v2/portal.html` loads the module registry from `content-v2/index.json`, then fetches each registered module JSON.
- The published General Knowledge module is `content-v2/modules/02-general-knowledge.json` (24 starter questions).
- The published Assessment & Question Bank module is `content-v2/modules/07-assessment-question-bank.json` (67 starter questions).
- Root `index.html` also contains a separate four-question `CBT_BANK`. It is not the same data source as the Content V2 module question banks.
- The Class 1–3 text question-bank files under `content-v2/gk-question-bank/` are not directly loaded by the Content V2 portal code inspected in this audit.

## Backup
Before editing, the original M07 module was copied without changes to:
`content-v2/backups/07-assessment-question-bank.before-gk-dedup-2026-12-09.json`

## Replacements made in active M07 module
The question count and IDs were retained; four repetitive concepts were replaced with distinct GK questions:
- `WW-G03-GK-0222`: Godavari / Dakshin Ganga repeat adjacent to Q0221 (longest river in India) → Yamuna flows through Delhi.
- `WW-G03-GK-0231`: repeated Equator / Northern-Southern Hemispheres concept already present as M02 `GK-011` → Keibul Lamjao National Park is in Manipur.
- `WW-G03-GK-0266`: repeated tennis “love” scoring concept already present as M02 `GK-020` → ice hockey uses a puck.
- `WW-G03-GK-0272`: second chess-focused item alongside Q0264 (checkmate) → number of stumps at each end of a cricket pitch.

## Validation after update
- M07 starter questions: 67.
- Unique M07 question IDs: 67.
- Exact duplicate English stems within M07: 0.
- Exact duplicate English stems between M07 and M02: 0.
- All 67 M07 items passed structural checks: bilingual stems and explanations present, four options, and answer ID matches an option.
- Original M07 backup still contains the pre-edit versions of all four replaced items.

## Related concepts intentionally retained
- Q0252 (first woman to climb Mount Everest) and Q0253 (first Indian woman to climb Mount Everest) are related but ask two distinct historical facts; retained as a useful comparison pair.
- The separate four-item CBT bank in root `index.html` was not changed in this pass.

## Scope and limitations
This audit verifies repository source files and the Content V2 loader path. It does not claim a browser-level end-to-end quiz test or confirm the GitHub Pages deployment has finished publishing. No original Class 1–3 text-bank files were edited.
