WONDER WORLD – UP BOARD CLASS 10 SCIENCE BUNDLE (AUDIT STATUS)
=================================================================

Files in the repository root:
1. wonder_world_class10.html
   - Bilingual chapter browser and practice interface.
   - Loads chapter data from the JSON files below.
   - Quiz answer scoring is intentionally disabled until the answer key is independently reviewed.
2. wonder_world_class10_all_6500_questions.json
   - Master dataset containing 13 chapters and 6,500 records.
3. chapter_01.json to chapter_13.json
   - Individual chapter datasets (500 records each).
4. FIREBASE_SETUP_GUIDE.md
   - Setup notes only; Firebase authentication is not implemented in this HTML app.

IMPORTANT CONTENT AUDIT:
- The repository contains 6,500 records (500 per chapter).
- The current question bank contains template-style prompts and placeholder answers.
- All 3,250 MCQ answer_index values are 0 (Option A); answer scoring is therefore disabled in the app.
- These records are NOT certified authentic NCERT questions or verified UP Board previous-year questions.
- Expert subject review and correction of the complete question bank are required before student assessment or exam use.

DEPLOYMENT:
- GitHub Pages publishes the repository site when the Pages workflow succeeds.
- The app fetches JSON files at runtime, so the HTML and JSON files must remain published together.
