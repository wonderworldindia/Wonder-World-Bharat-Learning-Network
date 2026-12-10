import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTBOOK_WORDS } from '../data/textbookWords';
import { ADDITIONAL_WORDS } from '../data/additionalWords';
import {
  exportVocabularyToCsv,
  getWordOfTheDay,
  mergeVocabCategories,
  parseBulkVocabulary,
  searchVocabulary,
} from '../data/vocabDatabase';
import { buildRevisionQueue, updateSRSRecord } from './srsEngine';
import {
  evaluateExamResponses,
  generateExamPaper,
  generateMatchPairs,
  generatePracticeQuestions,
} from './quizEngine';
import {
  buildMissingLetterRound,
  buildOddOneOutRound,
  buildWordPuzzleRound,
  buildWordSortingRound,
  pickDailyChallengeWords,
} from './gameEngine';
import { generateOfflineTutorReply } from './offlineTutor';

const REQUIRED_TEXTBOOK_CHECKLIST = [
  'Affection', 'Anguish', 'Abandon', 'Adept', 'Astute', 'Audacious', 'Affluent', 'Abundant', 'Antithesis',
  'Benevolent', 'Brave', 'Brevity', 'Compassion', 'Concur', 'Confine', 'Cease', 'Candid', 'Cynical',
  'Craven', 'Coarse', 'Conspicuous', 'Despair', 'Dexterity', 'Diligent', 'Debilitate', 'Dexterous',
  'Dearth', 'Dismal', 'Diverse', 'Docile', 'Deceit', 'Endeavour', 'Eradicate', 'Exile', 'Erroneous',
  'Eccentric', 'Enormous', 'Feeble', 'Fragile', 'Futile', 'Generous', 'Grudge', 'Haphazard', 'Haughty',
  'Homogeneous', 'Hazard', 'Indignant', 'Impede', 'Implore', 'Incite', 'Insightful', 'Intrepid',
  'Indolent', 'Immaculate', 'Jovial', 'Judicious', 'Keen', 'Liberate', 'Lofty', 'Miserly', 'Meticulous',
  'Neglect', 'Noble', 'Opulent', 'Oblivious', 'Persevere', 'Pragmatic', 'Prudent', 'Quell', 'Remorse',
  'Refute', 'Reluctant', 'Reckless', 'Robust', 'Skeptical', 'Subtle', 'Steadfast', 'Tedious', 'Trite',
  'Usurp', 'Valour', 'Vacant', 'Waive', 'Wary', 'Yield',
];

test('all 85 required textbook entries exist with valid bilingual data and zero duplicates', () => {
  const wordSet = new Set(TEXTBOOK_WORDS.map((w) => w.word));
  assert.equal(wordSet.size, TEXTBOOK_WORDS.length, 'Textbook list must not contain duplicate words');

  for (const required of REQUIRED_TEXTBOOK_CHECKLIST) {
    assert.ok(wordSet.has(required), `Missing required textbook word: ${required}`);
  }

  for (const entry of TEXTBOOK_WORDS) {
    assert.ok(entry.hindiMeaning.trim().length > 0, `Missing Hindi meaning for ${entry.word}`);
    assert.ok(entry.synonyms.length >= 2, `Need >=2 synonyms for ${entry.word}`);
    assert.ok(entry.antonyms.length >= 2, `Need >=2 antonyms for ${entry.word}`);
    assert.equal(entry.sourceType, 'textbook');
  }

  const merged = mergeVocabCategories(TEXTBOOK_WORDS, ADDITIONAL_WORDS, []);
  assert.equal(ADDITIONAL_WORDS.length, 65, 'Upgraded entrance bank must contain 65 words');
  assert.equal(merged.length, 150, 'Merged Wonder World vocabulary bank must contain 150 unique words');
  for (const entry of ADDITIONAL_WORDS) {
    assert.ok(entry.hindiMeaning.trim().length > 0, `Missing Hindi meaning for ${entry.word}`);
    assert.ok(entry.synonyms.length >= 2, `Need >=2 synonyms for ${entry.word}`);
    assert.ok(entry.antonyms.length >= 2, `Need >=2 antonyms for ${entry.word}`);
    assert.equal(entry.sourceType, 'additional');
  }
  assert.ok(searchVocabulary(merged, 'शिखर').some((w) => w.word === 'Zenith'));
  assert.ok(searchVocabulary(merged, 'सुस्पष्ट').some((w) => w.word === 'Lucid'));
});

test('searchVocabulary matches English word, synonyms, and Hindi Devanagari meanings', () => {
  const all = mergeVocabCategories(TEXTBOOK_WORDS, ADDITIONAL_WORDS, []);
  const enMatch = searchVocabulary(all, 'Affection');
  assert.ok(enMatch.some((w) => w.word === 'Affection'));

  const hiMatch = searchVocabulary(all, 'स्नेह');
  assert.ok(hiMatch.some((w) => w.word === 'Affection'));

  const filtered = searchVocabulary(all, '', { letter: 'B', difficulty: 'basic' });
  assert.ok(filtered.every((w) => w.word.startsWith('B') && w.difficulty === 'basic'));
});

test('SRS engine increases intervals on correct answers and resets on wrong answers', () => {
  const now = new Date('2026-12-10T10:00:00Z');
  const first = updateSRSRecord(undefined, 'JNV-001', 'good', now);
  assert.equal(first.intervalDays, 1);
  assert.equal(first.repetitions, 1);

  const second = updateSRSRecord(first, 'JNV-001', 'good', now);
  assert.equal(second.intervalDays, 3);
  assert.equal(second.status, 'learned');

  const wrong = updateSRSRecord(second, 'JNV-001', 'again', now);
  assert.equal(wrong.intervalDays, 0);
  assert.equal(wrong.repetitions, 0);
  assert.equal(wrong.status, 'learning');

  const queue = buildRevisionQueue(TEXTBOOK_WORDS, { 'JNV-001': wrong }, ['JNV-001'], 10, now);
  assert.equal(queue[0].id, 'JNV-001', 'Weak/missed word must be prioritized first');
});

test('Exam generator produces up to 100 completely unique non-repeating questions and evaluates scores', () => {
  const all = mergeVocabCategories(TEXTBOOK_WORDS, ADDITIONAL_WORDS, []);
  const paper = generateExamPaper(
    all,
    { level: 'jnvst-9', questionCount: 100, timeLimitMinutes: 60 },
    [],
    'seed-test-100',
  );
  assert.equal(paper.length, 100);

  const promptSet = new Set(paper.map((q) => `${q.mode}:${q.prompt}:${q.correctAnswer}`));
  assert.equal(promptSet.size, 100, 'Every exam question must be unique');

  const answers: Record<string, string> = {};
  paper.forEach((q, idx) => {
    if (idx < 80) answers[q.id] = q.correctAnswer;
    else if (idx < 90) answers[q.id] = q.options.find((o) => o !== q.correctAnswer) ?? '';
  });

  const result = evaluateExamResponses(paper, answers);
  assert.equal(result.correctCount, 80);
  assert.equal(result.incorrectCount, 10);
  assert.equal(result.unansweredCount, 10);
  assert.equal(result.percentage, 80);
  assert.ok(result.weakWordIds.length > 0);
});

test('Practice and Game generators create valid playable rounds', () => {
  const all = mergeVocabCategories(TEXTBOOK_WORDS, ADDITIONAL_WORDS, []);
  const synQs = generatePracticeQuestions(all, 'synonym', 10, { seed: 'p1' });
  assert.equal(synQs.length, 10);
  synQs.forEach((q) => {
    assert.equal(q.options.length, 4);
    assert.ok(q.options.includes(q.correctAnswer));
  });

  const pairs = generateMatchPairs(all, 5, 'antonym', 'm1');
  assert.equal(pairs.length, 5);

  const missing = buildMissingLetterRound(all[0]);
  assert.ok(missing.missingIndices.length >= 2);
  assert.ok(missing.maskedDisplay.includes('_'));

  const puzzle = buildWordPuzzleRound(all[0]);
  assert.equal(puzzle.scrambled.length, all[0].word.length);

  const odd = buildOddOneOutRound(all[0], all);
  assert.equal(odd.options.length, 4);
  assert.ok(odd.options.includes(odd.oddWord));

  const sorting = buildWordSortingRound(all[0]);
  assert.ok(sorting.items.some((i) => i.bucket === 'synonym'));
  assert.ok(sorting.items.some((i) => i.bucket === 'antonym'));

  const daily = pickDailyChallengeWords(all, 8, new Date('2026-12-10'));
  assert.equal(daily.length, 8);
  assert.ok(getWordOfTheDay(all, new Date('2026-12-10')).word.length > 0);
});

test('Bulk CSV/JSON import detects duplicates and exports valid CSV', () => {
  const all = mergeVocabCategories(TEXTBOOK_WORDS, ADDITIONAL_WORDS, []);
  const csvSample = [
    'word,hindiMeaning,synonyms,antonyms,definition,exampleSentence,difficulty',
    'Affection,स्नेह,Love;Fondness,Hatred;Dislike,Love,Test,basic',
    'Radiant,चमकदार,Bright;Glowing,Dull;Dark,Shining brightly,The radiant sun warmed the valley.,basic',
  ].join('\n');

  const res = parseBulkVocabulary(csvSample, 'csv', all);
  assert.deepEqual(res.duplicates, ['Affection']);
  assert.equal(res.added.length, 1);
  assert.equal(res.added[0].word, 'Radiant');

  const exported = exportVocabularyToCsv(res.added);
  assert.ok(exported.includes('"Radiant"'));
});

test('Offline Tutor handles all 7 study prompt intents accurately', () => {
  const all = mergeVocabCategories(TEXTBOOK_WORDS, ADDITIONAL_WORDS, []);
  const affection = all[0];

  assert.ok(generateOfflineTutorReply('What is the meaning of this word?', all, affection).reply.includes('Affection'));
  assert.ok(generateOfflineTutorReply('Give five synonyms', all, affection).reply.includes('Love'));
  assert.ok(generateOfflineTutorReply('Give five antonyms', all, affection).reply.includes('Hatred'));
  assert.ok(generateOfflineTutorReply('Explain in Hindi', all, affection).reply.includes('स्नेह'));
  assert.ok(generateOfflineTutorReply('Make a sentence', all, affection).reply.includes('Grandmother'));
  assert.ok(generateOfflineTutorReply('How can I remember this word?', all, affection).reply.includes('Trick'));
  assert.ok(generateOfflineTutorReply('Test me on this word', all, affection).reply.includes('Q1'));
});
