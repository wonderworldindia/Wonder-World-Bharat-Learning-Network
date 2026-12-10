import {
  CustomQuestion,
  DifficultyLevel,
  ExamConfig,
  ExamLevel,
  MatchPairItem,
  PracticeModeId,
  PracticeQuestion,
  VocabWord,
  WordCategory,
} from '../types/vocab';

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickUniqueDistractors(
  correct: string,
  pool: string[],
  count: number,
  rng: () => number,
): string[] {
  const normCorrect = correct.trim().toLowerCase();
  const unique = Array.from(
    new Map(
      pool
        .filter((item) => item && item.trim().toLowerCase() !== normCorrect)
        .map((item) => [item.trim().toLowerCase(), item.trim()]),
    ).values(),
  );
  return shuffleArray(unique, rng).slice(0, count);
}

function maskWordInSentence(sentence: string, word: string): string {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\b${escaped}[a-z]*\\b`, 'i');
  if (regex.test(sentence)) {
    return sentence.replace(regex, '________');
  }
  return `Choose the word that fits best: "${sentence}" (Target blank: ________)`;
}

function buildQuestionForWord(
  word: VocabWord,
  mode: Exclude<PracticeModeId, 'match' | 'mixed'>,
  allWords: VocabWord[],
  rng: () => number,
  variantIndex = 0,
): PracticeQuestion | null {
  const allSynTerms = allWords.flatMap((w) => w.synonyms.map((s) => s.word));
  const allAntTerms = allWords.flatMap((w) => w.antonyms.map((a) => a.word));
  const allWordNames = allWords.map((w) => w.word);
  const allHindiMeanings = allWords.map((w) => w.hindiMeaning);
  const allDefs = allWords.map((w) => w.definition);

  const primarySyn = word.synonyms[variantIndex % Math.max(1, word.synonyms.length)]?.word;
  const primaryAnt = word.antonyms[variantIndex % Math.max(1, word.antonyms.length)]?.word;

  if (mode === 'synonym') {
    if (!primarySyn) return null;
    const forbidden = new Set([
      word.word.toLowerCase(),
      ...word.synonyms.map((s) => s.word.toLowerCase()),
    ]);
    const distractorPool = [
      ...word.antonyms.map((a) => a.word),
      ...allSynTerms.filter((t) => !forbidden.has(t.toLowerCase())),
    ];
    const distractors = pickUniqueDistractors(primarySyn, distractorPool, 3, rng);
    if (distractors.length < 3) return null;
    return {
      id: `syn-${word.id}-${variantIndex}`,
      wordId: word.id,
      mode: 'synonym',
      prompt: `Choose the correct SYNONYM (similar meaning) of "${word.word}":`,
      promptHindi: `"${word.word}" (${word.hindiMeaning}) का सही समानार्थी (Synonym) चुनें:`,
      targetWord: word.word,
      options: shuffleArray([primarySyn, ...distractors], rng),
      correctAnswer: primarySyn,
      explanationEn: `"${primarySyn}" is a synonym of "${word.word}" — ${word.definition}`,
      explanationHi: `"${word.word}" का अर्थ "${word.hindiMeaning}" है, इसलिए इसका समानार्थी "${primarySyn}" है।`,
      difficulty: word.difficulty,
      category: word.category,
    };
  }

  if (mode === 'antonym') {
    if (!primaryAnt) return null;
    const forbidden = new Set([
      word.word.toLowerCase(),
      ...word.antonyms.map((a) => a.word.toLowerCase()),
    ]);
    const distractorPool = [
      ...word.synonyms.map((s) => s.word),
      ...allAntTerms.filter((t) => !forbidden.has(t.toLowerCase())),
    ];
    const distractors = pickUniqueDistractors(primaryAnt, distractorPool, 3, rng);
    if (distractors.length < 3) return null;
    return {
      id: `ant-${word.id}-${variantIndex}`,
      wordId: word.id,
      mode: 'antonym',
      prompt: `Choose the correct ANTONYM (opposite meaning) of "${word.word}":`,
      promptHindi: `"${word.word}" (${word.hindiMeaning}) का सही विलोम (Antonym) चुनें:`,
      targetWord: word.word,
      options: shuffleArray([primaryAnt, ...distractors], rng),
      correctAnswer: primaryAnt,
      explanationEn: `"${primaryAnt}" is the opposite of "${word.word}" (${word.definition}).`,
      explanationHi: `"${word.word}" (${word.hindiMeaning}) का विलोम शब्द "${primaryAnt}" है।`,
      difficulty: word.difficulty,
      category: word.category,
    };
  }

  if (mode === 'word-meaning') {
    const correct = word.hindiMeaning;
    const distractors = pickUniqueDistractors(correct, allHindiMeanings, 3, rng);
    if (distractors.length < 3) return null;
    return {
      id: `wm-${word.id}-${variantIndex}`,
      wordId: word.id,
      mode: 'word-meaning',
      prompt: `Select the correct Hindi meaning of "${word.word}":`,
      promptHindi: `"${word.word}" का सही हिंदी अर्थ चुनें:`,
      targetWord: word.word,
      options: shuffleArray([correct, ...distractors], rng),
      correctAnswer: correct,
      explanationEn: `"${word.word}" (${word.partOfSpeech}) means: ${word.definition}`,
      explanationHi: `"${word.word}" का अर्थ "${word.hindiMeaning}" है। ${word.hindiExplanation}`,
      difficulty: word.difficulty,
      category: word.category,
    };
  }

  if (mode === 'mcq') {
    const correct = word.definition;
    const distractors = pickUniqueDistractors(correct, allDefs, 3, rng);
    if (distractors.length < 3) return null;
    return {
      id: `mcq-${word.id}-${variantIndex}`,
      wordId: word.id,
      mode: 'mcq',
      prompt: `What is the best meaning of "${word.word}"?`,
      promptHindi: `"${word.word}" की सही अंग्रेज़ी परिभाषा चुनें:`,
      targetWord: word.word,
      options: shuffleArray([correct, ...distractors], rng),
      correctAnswer: correct,
      explanationEn: `"${word.word}" means: ${word.definition}`,
      explanationHi: `"${word.word}" (${word.hindiMeaning}) — ${word.hindiExplanation}`,
      difficulty: word.difficulty,
      category: word.category,
    };
  }

  if (mode === 'fill-blank' || mode === 'sentence-completion') {
    const blanked = maskWordInSentence(word.exampleSentence, word.word);
    const distractors = pickUniqueDistractors(word.word, allWordNames, 3, rng);
    if (distractors.length < 3) return null;
    return {
      id: `${mode}-${word.id}-${variantIndex}`,
      wordId: word.id,
      mode,
      prompt:
        mode === 'fill-blank'
          ? `Fill in the blank: ${blanked}`
          : `Complete the sentence accurately: ${blanked}`,
      promptHindi: `रिक्त स्थान भरें (${word.hindiMeaning}):`,
      targetWord: word.word,
      options: shuffleArray([word.word, ...distractors], rng),
      correctAnswer: word.word,
      explanationEn: `Complete sentence: "${word.exampleSentence}"`,
      explanationHi: `अनुवाद: ${word.exampleHindi}`,
      difficulty: word.difficulty,
      category: word.category,
    };
  }

  if (mode === 'incorrect-pair') {
    // 3 valid Synonym pairs + 1 incorrect pair (word paired with its antonym!)
    if (!primaryAnt) return null;
    const wrongPair = `${word.word} — ${primaryAnt}`;
    const otherWords = shuffleArray(
      allWords.filter((w) => w.id !== word.id && w.synonyms.length > 0),
      rng,
    ).slice(0, 3);
    if (otherWords.length < 3) return null;
    const validPairs = otherWords.map((w) => `${w.word} — ${w.synonyms[0].word}`);
    return {
      id: `inc-${word.id}-${variantIndex}`,
      wordId: word.id,
      mode: 'incorrect-pair',
      prompt: 'Find the INCORRECT Synonym pair (the pair that is actually opposite):',
      promptHindi: 'गलत समानार्थी जोड़ी (जो वास्तव में विलोम है) पहचानें:',
      targetWord: word.word,
      options: shuffleArray([wrongPair, ...validPairs], rng),
      correctAnswer: wrongPair,
      explanationEn: `"${wrongPair}" is an ANTONYM pair, not a synonym pair! Synonyms of ${word.word} include ${word.synonyms.map((s) => s.word).join(', ')}.`,
      explanationHi: `"${wrongPair}" समानार्थी नहीं बल्कि विलोम जोड़ी है। "${word.word}" के समानार्थी: ${word.synonyms.map((s) => s.word).join(', ')}।`,
      difficulty: word.difficulty,
      category: word.category,
    };
  }

  return null;
}

export function generatePracticeQuestions(
  words: VocabWord[],
  mode: PracticeModeId,
  count: number,
  options?: {
    difficulty?: DifficultyLevel | 'all';
    category?: WordCategory | 'all';
    customQuestions?: CustomQuestion[];
    seed?: string;
  },
): PracticeQuestion[] {
  const rng = options?.seed ? createSeededRng(options.seed) : Math.random;
  let pool = [...words];
  if (options?.difficulty && options.difficulty !== 'all') {
    const filtered = pool.filter((w) => w.difficulty === options.difficulty);
    if (filtered.length >= 4) pool = filtered;
  }
  if (options?.category && options.category !== 'all') {
    const filtered = pool.filter((w) => w.category === options.category);
    if (filtered.length >= 4) pool = filtered;
  }

  const questions: PracticeQuestion[] = [];
  const seenPrompts = new Set<string>();

  // Include teacher custom questions if mixed/mcq
  if (options?.customQuestions && options.customQuestions.length > 0 && (mode === 'mixed' || mode === 'mcq')) {
    for (const cq of shuffleArray(options.customQuestions, rng)) {
      if (questions.length >= count) break;
      const key = cq.prompt.trim().toLowerCase();
      if (seenPrompts.has(key)) continue;
      seenPrompts.add(key);
      questions.push({
        id: cq.id,
        wordId: cq.wordId ?? 'CUSTOM',
        mode: 'mcq',
        prompt: cq.prompt,
        targetWord: cq.correctAnswer,
        options: shuffleArray([...cq.options], rng),
        correctAnswer: cq.correctAnswer,
        explanationEn: cq.explanationEn,
        explanationHi: cq.explanationHi,
        difficulty: cq.difficulty,
        category: 'Quality & Description',
      });
    }
  }

  const mixedModes: Exclude<PracticeModeId, 'match' | 'mixed'>[] = [
    'synonym',
    'antonym',
    'mcq',
    'word-meaning',
    'fill-blank',
    'sentence-completion',
    'incorrect-pair',
  ];

  // Multi-pass generation guarantees up to 100+ unique non-repeating questions
  const maxPasses = 4;
  for (let pass = 0; pass < maxPasses && questions.length < count; pass++) {
    const shuffledWords = shuffleArray(pool, rng);
    for (let i = 0; i < shuffledWords.length && questions.length < count; i++) {
      const w = shuffledWords[i];
      const activeMode: Exclude<PracticeModeId, 'match' | 'mixed'> =
        mode === 'mixed' || mode === 'match'
          ? mixedModes[(i + pass * 2) % mixedModes.length]
          : mode;

      const q = buildQuestionForWord(w, activeMode, words, rng, pass);
      if (!q) continue;
      const promptKey = `${q.mode}:${q.prompt.trim().toLowerCase()}:${q.correctAnswer.trim().toLowerCase()}`;
      if (seenPrompts.has(promptKey)) continue;
      seenPrompts.add(promptKey);
      questions.push(q);
    }
  }

  return questions.slice(0, count);
}

export function generateMatchPairs(
  words: VocabWord[],
  pairCount = 5,
  matchType: 'synonym' | 'antonym' | 'meaning' = 'synonym',
  seed?: string,
): MatchPairItem[] {
  const rng = seed ? createSeededRng(seed) : Math.random;
  const chosen = shuffleArray(words, rng).slice(0, Math.min(pairCount, words.length));
  return chosen.map((w) => ({
    id: w.id,
    word: w.word,
    match:
      matchType === 'synonym'
        ? w.synonyms[0]?.word ?? w.definition
        : matchType === 'antonym'
          ? w.antonyms[0]?.word ?? w.definition
          : w.hindiMeaning,
    hindiHint: w.hindiMeaning,
  }));
}

export function generateExamPaper(
  words: VocabWord[],
  config: ExamConfig,
  customQuestions: CustomQuestion[] = [],
  seed?: string,
): PracticeQuestion[] {
  const rng = seed ? createSeededRng(seed) : Math.random;
  let scopedWords = [...words];

  if (config.level === 'jnvst-9') {
    const textbookOnly = words.filter((w) => w.sourceType === 'textbook');
    scopedWords = textbookOnly.length >= 10 ? textbookOnly : words;
  } else if (config.level === 'basic') {
    const basic = words.filter((w) => w.difficulty === 'basic');
    scopedWords = basic.length >= config.questionCount ? basic : [...basic, ...words.filter((w) => w.difficulty === 'intermediate')];
  } else if (config.level === 'intermediate') {
    const inter = words.filter((w) => w.difficulty === 'intermediate');
    scopedWords = inter.length >= config.questionCount ? inter : [...inter, ...words.filter((w) => w.difficulty !== 'intermediate')];
  } else if (config.level === 'advanced') {
    const adv = words.filter((w) => w.difficulty === 'advanced');
    scopedWords = adv.length >= config.questionCount ? adv : [...adv, ...words.filter((w) => w.difficulty === 'intermediate')];
  }

  // Generate balanced Synonym, Antonym, Fill-blank, Meaning, Incorrect Pair questions without duplicates
  const examModes: Exclude<PracticeModeId, 'match' | 'mixed'>[] = [
    'synonym',
    'antonym',
    'synonym',
    'antonym',
    'fill-blank',
    'word-meaning',
    'incorrect-pair',
    'mcq',
  ];

  const seen = new Set<string>();
  const out: PracticeQuestion[] = [];

  for (const cq of shuffleArray(customQuestions, rng)) {
    if (out.length >= Math.min(5, config.questionCount)) break;
    const key = `custom:${cq.prompt.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: cq.id,
      wordId: cq.wordId ?? 'CUSTOM',
      mode: 'mcq',
      prompt: cq.prompt,
      targetWord: cq.correctAnswer,
      options: shuffleArray([...cq.options], rng),
      correctAnswer: cq.correctAnswer,
      explanationEn: cq.explanationEn,
      explanationHi: cq.explanationHi,
      difficulty: cq.difficulty,
      category: 'Quality & Description',
    });
  }

  for (let pass = 0; pass < 6 && out.length < config.questionCount; pass++) {
    const shuffled = shuffleArray(scopedWords, rng);
    for (let i = 0; i < shuffled.length && out.length < config.questionCount; i++) {
      const w = shuffled[i];
      const chosenMode = examModes[(i + pass * 3) % examModes.length];
      const q = buildQuestionForWord(w, chosenMode, words, rng, pass);
      if (!q) continue;
      const key = `${q.mode}:${q.prompt.trim().toLowerCase()}:${q.correctAnswer.trim().toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(q);
    }
  }

  return out;
}

export interface ExamEvaluation {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  grade: string;
  weakWordIds: string[];
  byDifficulty: Record<DifficultyLevel, { total: number; correct: number }>;
  byMode: Record<string, { total: number; correct: number }>;
  byTopic: Record<string, { attempted: number; correct: number }>;
}

export function evaluateExamResponses(
  questions: PracticeQuestion[],
  answers: Record<string, string>,
): ExamEvaluation {
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  const weakSet = new Set<string>();

  const byDifficulty: Record<DifficultyLevel, { total: number; correct: number }> = {
    basic: { total: 0, correct: 0 },
    intermediate: { total: 0, correct: 0 },
    advanced: { total: 0, correct: 0 },
  };
  const byMode: Record<string, { total: number; correct: number }> = {};
  const byTopic: Record<string, { attempted: number; correct: number }> = {};

  for (const q of questions) {
    byDifficulty[q.difficulty].total += 1;
    if (!byMode[q.mode]) byMode[q.mode] = { total: 0, correct: 0 };
    byMode[q.mode].total += 1;
    const topicKey = q.topic ?? q.mode;
    if (!byTopic[topicKey]) byTopic[topicKey] = { attempted: 0, correct: 0 };

    const given = answers[q.id];
    if (!given) {
      unansweredCount += 1;
      if (q.wordId !== 'CUSTOM') weakSet.add(q.wordId);
    } else if (given === q.correctAnswer) {
      correctCount += 1;
      byDifficulty[q.difficulty].correct += 1;
      byMode[q.mode].correct += 1;
      byTopic[topicKey].attempted += 1;
      byTopic[topicKey].correct += 1;
    } else {
      incorrectCount += 1;
      byTopic[topicKey].attempted += 1;
      if (q.wordId !== 'CUSTOM') weakSet.add(q.wordId);
    }
  }

  const totalQuestions = questions.length;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  let grade = 'Needs Practice';
  if (percentage >= 90) grade = 'A+ · Vocabulary Master';
  else if (percentage >= 80) grade = 'A · Excellent';
  else if (percentage >= 70) grade = 'B+ · Very Good';
  else if (percentage >= 55) grade = 'B · Good Progress';
  else if (percentage >= 40) grade = 'C · Keep Revising';

  return {
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    percentage,
    grade,
    weakWordIds: Array.from(weakSet),
    byDifficulty,
    byMode,
    byTopic,
  };
}

export function getExamLevelLabel(level: ExamLevel): string {
  switch (level) {
    case 'basic':
      return 'Level 1: Basic';
    case 'intermediate':
      return 'Level 2: Intermediate';
    case 'advanced':
      return 'Level 3: Advanced';
    case 'jnvst-6':
      return 'JNVST Class 6 Mock Test';
    case 'jnvst-9':
      return 'JNVST Class 9 Mock Test';
    case 'sainik':
      return 'Sainik School Entrance Mock Test';
    case 'army':
      return 'Army School Entrance Mock Test';
    case 'cbse-9-10':
      return 'CBSE Class 9–10 Vocabulary Test';
  }
}
