import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTBOOK_WORDS } from '../data/textbookWords';
import { ADDITIONAL_WORDS } from '../data/additionalWords';
import {
  ALL_ADDITIONAL_WORDS,
  mergeVocabCategories,
} from '../data/vocabDatabase';
import {
  bankQuestionToPracticeQuestion,
  buildBuiltInQuestionBank,
  CLASS_LEVEL_META,
  COMPETITIVE_TRACK_META,
  exportQuestionsToCsv,
  exportQuestionsToJson,
  filterBankQuestions,
  mergeQuestionBank,
  parseBulkQuestions,
  QUESTION_TOPICS,
  selectDailyChallengeQuestions,
  selectSmartTestQuestions,
  validateQuestionBank,
} from '../data/questionBank';
import { evaluateExamResponses, getExamLevelLabel } from './quizEngine';
import { BACKUP_KEY, createInitialStore, mergeSeededWordsSafe } from './storage';

const allWords = mergeVocabCategories(TEXTBOOK_WORDS, ALL_ADDITIONAL_WORDS, []);
const builtInBank = buildBuiltInQuestionBank(allWords);
const validation = validateQuestionBank(builtInBank);

test('1. Vocabulary database contains >= 650 unique words and preserves all 150 V1 words', () => {
  assert.ok(allWords.length >= 650, `Expected >= 650 unique words, got ${allWords.length}`);
  assert.equal(TEXTBOOK_WORDS.length, 85, 'All 85 Chapter 11 textbook words must be preserved');
  assert.equal(ADDITIONAL_WORDS.length, 65, 'All 65 V1 additional words must be preserved');

  const idSet = new Set(allWords.map((w) => w.id));
  const wordSet = new Set(allWords.map((w) => w.word.trim().toLowerCase()));
  assert.equal(idSet.size, allWords.length, 'Zero duplicate word IDs allowed');
  assert.equal(wordSet.size, allWords.length, 'Zero duplicate English words allowed');

  // Verify every original V1 word is present in merged default list
  for (const orig of [...TEXTBOOK_WORDS, ...ADDITIONAL_WORDS]) {
    assert.ok(
      wordSet.has(orig.word.trim().toLowerCase()),
      `Original V1 word missing: ${orig.word}`,
    );
  }
});

test('2. Every vocabulary entry has complete bilingual fields, >=3 synonyms, >=3 antonyms, and 2 example sentences', () => {
  for (const w of allWords) {
    assert.ok(w.word.trim().length > 0, `${w.id}: missing word`);
    assert.ok(w.hindiMeaning.trim().length > 0, `${w.id}: missing hindiMeaning`);
    assert.ok(w.synonyms.length >= 3, `${w.id} (${w.word}): expected >=3 synonyms, got ${w.synonyms.length}`);
    assert.ok(w.antonyms.length >= 3, `${w.id} (${w.word}): expected >=3 antonyms, got ${w.antonyms.length}`);
    assert.ok(w.pronunciation.trim().length > 0, `${w.id}: missing pronunciation`);
    assert.ok(w.definition.trim().length > 0, `${w.id}: missing definition`);
    assert.ok(w.hindiExplanation.trim().length > 0, `${w.id}: missing hindiExplanation`);
    assert.ok(w.exampleSentence.trim().length > 0, `${w.id}: missing exampleSentence 1`);
    assert.ok(w.exampleHindi.trim().length > 0, `${w.id}: missing exampleHindi 1`);
    assert.ok(
      typeof w.secondExampleSentence === 'string' && w.secondExampleSentence.trim().length > 0,
      `${w.id}: missing secondExampleSentence`,
    );
    assert.ok(
      typeof w.secondExampleHindi === 'string' && w.secondExampleHindi.trim().length > 0,
      `${w.id}: missing secondExampleHindi`,
    );
    assert.ok(w.memoryTrick.trim().length > 0, `${w.id}: missing memoryTrick`);
    assert.ok(w.classLevel, `${w.id}: missing classLevel`);
  }
});

test('3. Question bank contains >= 1,000 unique validated questions matching exact A-J distribution', () => {
  assert.ok(builtInBank.length >= 1000, `Expected >=1000 questions, got ${builtInBank.length}`);
  assert.equal(validation.total, builtInBank.length);
  assert.equal(validation.validCount, builtInBank.length, `Invalid questions: ${JSON.stringify(validation.invalidItems.slice(0, 5))}`);
  assert.equal(validation.invalidItems.length, 0);
  assert.equal(validation.duplicateIds.length, 0, 'Zero duplicate question IDs allowed');
  assert.equal(validation.duplicatePrompts.length, 0, 'Zero duplicate question prompts allowed');

  for (const topic of QUESTION_TOPICS) {
    assert.equal(
      validation.topicCounts[topic.id],
      topic.targetCount,
      `Topic ${topic.code} (${topic.id}) expected ${topic.targetCount}, got ${validation.topicCounts[topic.id]}`,
    );
  }
});

test('4. Distinct Class 3-10 collections (non-duplicated) and all 5 competitive exam tracks populated', () => {
  const seenAcrossClasses = new Set<string>();
  let totalAcrossClasses = 0;

  for (const cls of CLASS_LEVEL_META) {
    const clsQuestions = filterBankQuestions(builtInBank, { classLevel: cls.id });
    assert.ok(clsQuestions.length >= 50, `${cls.id} should have >=50 distinct questions, got ${clsQuestions.length}`);
    for (const q of clsQuestions) {
      assert.ok(!seenAcrossClasses.has(q.id), `Question ${q.id} duplicated across classes`);
      seenAcrossClasses.add(q.id);
    }
    totalAcrossClasses += clsQuestions.length;
  }
  assert.equal(totalAcrossClasses, builtInBank.length);

  for (const track of COMPETITIVE_TRACK_META) {
    const trackQuestions = filterBankQuestions(builtInBank, { examTrack: track.id });
    assert.ok(
      trackQuestions.length >= 100,
      `Track ${track.id} should have >=100 questions, got ${trackQuestions.length}`,
    );
  }
});

test('5. Smart Practice Test Generator returns exact 10, 20, 25, 50, 100 non-repeating questions', () => {
  for (const count of [10, 20, 25, 50, 100] as const) {
    const picked = selectSmartTestQuestions(builtInBank, { count });
    assert.equal(picked.length, count);
    const uniqueIds = new Set(picked.map((q) => q.id));
    assert.equal(uniqueIds.size, count, `Duplicate detected in ${count}-question test`);
  }

  // Filtered by class + topic
  const class9Syns = selectSmartTestQuestions(builtInBank, {
    classLevel: 'Class 9',
    topic: 'synonyms-mcq',
    count: 10,
  });
  assert.equal(class9Syns.length, 10);
  assert.equal(new Set(class9Syns.map((q) => q.id)).size, 10);
});

test('6. Daily Vocabulary Challenge serves exact 5 Synonyms + 5 Antonyms and avoids completed IDs', () => {
  const day1 = selectDailyChallengeQuestions(builtInBank, [], '2026-12-10');
  assert.equal(day1.length, 10);
  assert.equal(day1.filter((q) => q.topic === 'synonyms-mcq').length, 5);
  assert.equal(day1.filter((q) => q.topic === 'antonyms-mcq').length, 5);

  const completedIds = day1.map((q) => q.id);
  const day2 = selectDailyChallengeQuestions(builtInBank, completedIds, '2026-12-11');
  assert.equal(day2.length, 10);
  assert.equal(day2.filter((q) => q.topic === 'synonyms-mcq').length, 5);
  assert.equal(day2.filter((q) => q.topic === 'antonyms-mcq').length, 5);
  for (const q of day2) {
    assert.ok(!completedIds.includes(q.id), `Completed daily question repeated: ${q.id}`);
  }
});

test('7. Exam evaluation computes exact score, percentage, weak words, and topic breakdown', () => {
  const sample = selectSmartTestQuestions(builtInBank, { count: 10 }).map(bankQuestionToPracticeQuestion);
  const responses: Record<string, string> = {};
  sample.forEach((q, idx) => {
    if (idx < 7) responses[q.id] = q.correctAnswer;
    else if (idx < 9) responses[q.id] = q.options.find((o) => o !== q.correctAnswer) ?? 'wrong';
    // idx === 9 left unanswered
  });

  const evalRes = evaluateExamResponses(sample, responses);
  assert.equal(evalRes.totalQuestions, 10);
  assert.equal(evalRes.correctCount, 7);
  assert.equal(evalRes.incorrectCount, 2);
  assert.equal(evalRes.unansweredCount, 1);
  assert.equal(evalRes.percentage, 70);
  assert.ok(Object.keys(evalRes.byTopic).length > 0);
  assert.equal(getExamLevelLabel('jnvst-6'), 'JNVST Class 6 Mock Test');
  assert.equal(getExamLevelLabel('jnvst-9'), 'JNVST Class 9 Mock Test');
  assert.equal(getExamLevelLabel('sainik'), 'Sainik School Entrance Mock Test');
  assert.equal(getExamLevelLabel('army'), 'Army School Entrance Mock Test');
  assert.equal(getExamLevelLabel('cbse-9-10'), 'CBSE Class 9–10 Vocabulary Test');
});

test('8. Teacher Admin bulk import (JSON & CSV), duplicate rejection, overrides, deletion, and export', () => {
  const sampleJson = JSON.stringify([
    {
      prompt: 'Custom Audit Question: Choose the synonym of Luminous:',
      options: ['Radiant', 'Dark', 'Dull', 'Heavy'],
      correctAnswer: 'Radiant',
      topic: 'synonyms-mcq',
      classLevel: 'Class 8',
      difficulty: 'basic',
    },
    {
      prompt: builtInBank[0].prompt, // Intentional duplicate of existing built-in question
      options: [...builtInBank[0].options],
      correctAnswer: builtInBank[0].correctAnswer,
    },
  ]);

  const jsonRes = parseBulkQuestions(sampleJson, 'json', builtInBank);
  assert.equal(jsonRes.added.length, 1);
  assert.equal(jsonRes.duplicates.length, 1);
  assert.equal(jsonRes.errors.length, 0);

  const sampleCsv = [
    'prompt,optionA,optionB,optionC,optionD,correctAnswer,topic,classLevel,difficulty',
    '"Custom CSV Audit: Opposite of Triumph",Defeat,Victory,Glory,Success,Defeat,antonyms-mcq,Class 7,basic',
  ].join('\n');
  const csvRes = parseBulkQuestions(sampleCsv, 'csv', builtInBank);
  assert.equal(csvRes.added.length, 1);
  assert.equal(csvRes.errors.length, 0);

  // Test mergeQuestionBank with override and deletion
  const editedBank = mergeQuestionBank(
    builtInBank,
    [...jsonRes.added, ...csvRes.added],
    { [builtInBank[0].id]: { prompt: 'Updated Prompt Text' } },
    [builtInBank[1].id],
  );
  assert.equal(editedBank.length, builtInBank.length + 2 - 1);
  assert.equal(editedBank.find((q) => q.id === builtInBank[0].id)?.prompt, 'Updated Prompt Text');
  assert.equal(editedBank.find((q) => q.id === builtInBank[1].id), undefined);

  // Verify JSON & CSV exporters produce parseable output
  const exportedJson = JSON.parse(exportQuestionsToJson(builtInBank.slice(0, 5))) as { totalQuestions: number };
  assert.equal(exportedJson.totalQuestions, 5);
  const exportedCsvLines = exportQuestionsToCsv(builtInBank.slice(0, 5)).split('\n');
  assert.equal(exportedCsvLines.length, 6); // header + 5 rows
});

test('9. Data safety: V1->V2 migration preserves custom/saved entries without overwriting or creating duplicates', () => {
  assert.equal(BACKUP_KEY, 'wonder_world_vocab_master_backup_v1');
  const initial = createInitialStore();
  assert.equal(initial.version, 2);
  const merged = mergeVocabCategories(initial.textbookWords, initial.additionalWords, initial.studentWords);
  assert.equal(merged.length, allWords.length);

  // Simulate V1 saved additionalWords (only first 65 words) merged with V2 ALL_ADDITIONAL_WORDS
  const v1Saved = ADDITIONAL_WORDS.slice(0, 65);
  const upgraded = mergeSeededWordsSafe(v1Saved, ALL_ADDITIONAL_WORDS);
  assert.equal(upgraded.length, ALL_ADDITIONAL_WORDS.length);
  assert.equal(new Set(upgraded.map((w) => w.word.toLowerCase())).size, upgraded.length);
});
