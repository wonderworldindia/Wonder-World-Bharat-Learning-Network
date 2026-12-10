import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTBOOK_WORDS } from '../data/textbookWords';
import { ALL_ADDITIONAL_WORDS, mergeVocabCategories } from '../data/vocabDatabase';
import {
  AI_TEACHER_AVATARS,
  buildWordVideoScript,
  getNarrationForMode,
  getSceneAtTime,
  PRELOADED_VIDEO_LESSONS,
  resolvePreloadedLessonWords,
} from './aiVideoEngine';

const ALL_WORDS = mergeVocabCategories(TEXTBOOK_WORDS, ALL_ADDITIONAL_WORDS, []);

test('buildWordVideoScript generates 6 contiguous scenes for every word in the 881-word database', () => {
  assert.ok(ALL_WORDS.length >= 650);
  for (const w of ALL_WORDS) {
    const script = buildWordVideoScript(w);
    assert.equal(script.scenes.length, 6, `Word ${w.word} must have 6 scenes`);
    assert.ok(script.totalDurationSec >= 25, `Duration should be >= 25s for ${w.word}`);
    for (let i = 0; i < script.scenes.length; i++) {
      const s = script.scenes[i];
      assert.ok(s.narrationEn.length > 10);
      assert.ok(s.narrationHi.length > 10);
      assert.ok(s.narrationBoth.length > 10);
      if (i > 0) {
        assert.equal(s.startSec, script.scenes[i - 1].endSec);
      }
    }
    assert.equal(script.scenes[script.scenes.length - 1].endSec, script.totalDurationSec);
  }
});

test('getSceneAtTime returns accurate scene index and bounded localProgress', () => {
  const script = buildWordVideoScript(ALL_WORDS[0]);
  const atStart = getSceneAtTime(script.scenes, 0);
  assert.equal(atStart.sceneIndex, 0);
  assert.equal(atStart.scene.id, 'intro');
  assert.equal(atStart.localProgress, 0);

  const midWrite = getSceneAtTime(script.scenes, script.scenes[1].startSec + 2.5);
  assert.equal(midWrite.sceneIndex, 1);
  assert.equal(midWrite.scene.id, 'word-write');
  assert.ok(midWrite.localProgress > 0.4 && midWrite.localProgress < 0.6);

  const beyondEnd = getSceneAtTime(script.scenes, 999);
  assert.equal(beyondEnd.sceneIndex, 5);
  assert.equal(beyondEnd.scene.id, 'trick-recap');
  assert.equal(beyondEnd.localProgress, 1);
});

test('PRELOADED_VIDEO_LESSONS resolve to valid database words and valid avatars', () => {
  assert.ok(PRELOADED_VIDEO_LESSONS.length >= 6);
  for (const lesson of PRELOADED_VIDEO_LESSONS) {
    assert.ok(AI_TEACHER_AVATARS[lesson.avatar], `Valid avatar for ${lesson.id}`);
    const resolved = resolvePreloadedLessonWords(lesson, ALL_WORDS);
    assert.ok(resolved.length >= 4, `Lesson ${lesson.id} resolved ${resolved.length} words`);
  }
});

test('getNarrationForMode switches cleanly between English, Hindi, and Bilingual narration', () => {
  const script = buildWordVideoScript(ALL_WORDS[0]);
  const en = getNarrationForMode(script.scenes[0], 'en');
  const hi = getNarrationForMode(script.scenes[0], 'hi');
  const both = getNarrationForMode(script.scenes[0], 'both');
  assert.equal(en.lang, 'en');
  assert.equal(hi.lang, 'hi');
  assert.ok(both.text.includes(ALL_WORDS[0].word));
});
