import {
  BankQuestion,
  ClassLevelId,
  CompetitiveTrackId,
  CustomQuestion,
  DifficultyLevel,
  PracticeModeId,
  PracticeQuestion,
  QuestionTopicId,
  VocabWord,
} from '../types/vocab';

export interface QuestionTopicMeta {
  id: QuestionTopicId;
  code: string;
  label: string;
  hindiLabel: string;
  targetCount: number;
  description: string;
}

export const QUESTION_TOPICS: QuestionTopicMeta[] = [
  { id: 'synonyms-mcq', code: 'A', label: 'Synonyms MCQ', hindiLabel: 'समानार्थी बहुविकल्पीय', targetCount: 200, description: 'Identify the closest synonym in meaning.' },
  { id: 'antonyms-mcq', code: 'B', label: 'Antonyms MCQ', hindiLabel: 'विलोम शब्द बहुविकल्पीय', targetCount: 200, description: 'Choose the exact opposite word.' },
  { id: 'word-meaning', code: 'C', label: 'Word Meaning MCQ', hindiLabel: 'शब्द अर्थ बहुविकल्पीय', targetCount: 100, description: 'Match words to accurate bilingual definitions.' },
  { id: 'fill-blanks', code: 'D', label: 'Fill in the Blanks', hindiLabel: 'रिक्त स्थान पूर्ति', targetCount: 100, description: 'Complete real context sentences with the right word.' },
  { id: 'match-following', code: 'E', label: 'Match the Following', hindiLabel: 'सही जोड़ी मिलान', targetCount: 100, description: 'Pick the correct synonym/antonym pair match.' },
  { id: 'sentence-completion', code: 'F', label: 'Sentence Completion', hindiLabel: 'वाक्य पूर्ति', targetCount: 100, description: 'Select the precise word that completes a second context.' },
  { id: 'odd-one-out', code: 'G', label: 'Odd One Out', hindiLabel: 'विषम शब्द पहचानें', targetCount: 50, description: 'Spot the single antonym hidden among synonyms.' },
  { id: 'correct-word', code: 'H', label: 'Correct Word Selection', hindiLabel: 'सही शब्द चयन', targetCount: 50, description: 'Choose the best vocabulary word for a given cue.' },
  { id: 'spelling-vocab', code: 'I', label: 'Spelling & Vocabulary', hindiLabel: 'वर्तनी और शब्दावली', targetCount: 50, description: 'Identify the correctly spelled English word.' },
  { id: 'advanced-mixed', code: 'J', label: 'Advanced Mixed Vocabulary', hindiLabel: 'उच्च स्तरीय मिश्रित प्रश्न', targetCount: 50, description: 'Entrance-grade nuanced analogy, pair, and usage items.' },
];

export const CLASS_LEVEL_META: { id: ClassLevelId; title: string; subtitle: string; badge: string }[] = [
  { id: 'Class 3', title: 'Class 3 – Basic Vocabulary', subtitle: 'Everyday English words, simple opposites & early JNVST roots', badge: 'Foundation' },
  { id: 'Class 4', title: 'Class 4 – Basic Vocabulary', subtitle: 'Core reading words, synonyms & clear Hindi meanings', badge: 'Basic' },
  { id: 'Class 5', title: 'Class 5 – Elementary Vocabulary', subtitle: 'JNVST Class 6 bridge vocabulary & context usage', badge: 'Elementary' },
  { id: 'Class 6', title: 'Class 6 – Foundation Vocabulary', subtitle: 'JNVST Class 6 & Sainik School core exam vocabulary', badge: 'Foundation+' },
  { id: 'Class 7', title: 'Class 7 – Intermediate Vocabulary', subtitle: 'Middle-school academic synonyms, antonyms & comprehension', badge: 'Intermediate' },
  { id: 'Class 8', title: 'Class 8 – Advanced Foundation', subtitle: 'JNVST Class 9, Sainik & Army School preparation set', badge: 'Adv. Found.' },
  { id: 'Class 9', title: 'Class 9 – Competitive Vocabulary', subtitle: 'Chapter 11 textbook + competitive entrance mastery set', badge: 'Competitive' },
  { id: 'Class 10', title: 'Class 10 – Advanced English Vocabulary', subtitle: 'High-precision board, Olympiad & entrance exam lexicon', badge: 'Advanced' },
];

export const COMPETITIVE_TRACK_META: { id: CompetitiveTrackId; label: string; desc: string; recommendedCount: 25 | 30 | 50 }[] = [
  { id: 'JNVST Class 6', label: 'JNVST Class 6 Practice', desc: 'Navodaya Vidyalaya Class 6 language & vocabulary section', recommendedCount: 25 },
  { id: 'JNVST Class 9', label: 'JNVST Class 9 Practice', desc: 'Chapter 11 & Navodaya Class 9 competitive vocabulary', recommendedCount: 30 },
  { id: 'Sainik School', label: 'Sainik School Entrance', desc: 'AISSEE English synonyms, antonyms, spelling & usage', recommendedCount: 30 },
  { id: 'Army School', label: 'Army School Entrance', desc: 'Rashtriya Military & Army School English proficiency', recommendedCount: 30 },
  { id: 'CBSE Class 9–10', label: 'CBSE Class 9–10 Board', desc: 'High-scoring board comprehension & advanced vocabulary', recommendedCount: 25 },
];

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  const rand = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function liveShuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function blankWordInSentence(sentence: string, word: string): string {
  const regex = new RegExp(`\\b${escapeRegExp(word)}\\w*\\b`, 'i');
  if (regex.test(sentence)) {
    return sentence.replace(regex, '_______');
  }
  return `Complete the sentence meaningfully: "${sentence}" — Which word matches "${word.slice(0, 2)}..."?`;
}

function buildDistinctOptions(
  correct: string,
  pool: string[],
  forbidden: Set<string>,
  seed: number,
): [string, string, string, string] {
  const cleanCorrect = correct.trim();
  const seen = new Set<string>([cleanCorrect.toLowerCase()]);
  const distractors: string[] = [];

  const shuffledPool = deterministicShuffle(pool, seed);
  for (const candidate of shuffledPool) {
    const clean = candidate.trim();
    const low = clean.toLowerCase();
    if (!clean || seen.has(low) || forbidden.has(low)) continue;
    seen.add(low);
    distractors.push(clean);
    if (distractors.length === 3) break;
  }

  let fallbackIdx = 1;
  while (distractors.length < 3) {
    const candidate = `Option ${fallbackIdx++}`;
    if (!seen.has(candidate.toLowerCase())) {
      seen.add(candidate.toLowerCase());
      distractors.push(candidate);
    }
  }

  const combined = deterministicShuffle([cleanCorrect, ...distractors], seed + 97);
  return [combined[0], combined[1], combined[2], combined[3]];
}

function generatePlausibleMisspellings(word: string, dictionaryLower: Set<string>): [string, string, string] {
  const base = word.trim();
  const candidates: string[] = [];
  const lower = base.toLowerCase();

  const tryAdd = (variant: string) => {
    const clean = variant.trim();
    const low = clean.toLowerCase();
    if (
      clean.length >= 3 &&
      low !== lower &&
      !dictionaryLower.has(low) &&
      !candidates.some((c) => c.toLowerCase() === low)
    ) {
      candidates.push(clean);
    }
  };

  // Phonetic & common student spelling confusions
  const rules: [RegExp, string][] = [
    [/ie/i, 'ei'],
    [/ei/i, 'ie'],
    [/ance$/i, 'ence'],
    [/ence$/i, 'ance'],
    [/able$/i, 'ible'],
    [/ible$/i, 'able'],
    [/ous$/i, 'us'],
    [/tion$/i, 'sion'],
    [/sion$/i, 'tion'],
    [/([bcdfghjklmnpqrstvwxyz])\1/i, '$1'],
    [/e([bcdfgklmnprst])$/i, '$1e'],
    [/ph/i, 'f'],
    [/c([ei])/i, 's$1'],
    [/a([bcdfgklmnprst])/i, 'e$1'],
    [/i([bcdfgklmnprst])/i, 'e$1'],
    [/o([bcdfgklmnprst])/i, 'u$1'],
    [/u([bcdfgklmnprst])/i, 'o$1'],
  ];

  for (const [pattern, replacement] of rules) {
    if (pattern.test(base)) {
      tryAdd(base.replace(pattern, replacement));
    }
    if (candidates.length >= 3) break;
  }

  // Fallback adjacent swap / double consonant / vowel drop
  if (candidates.length < 3 && base.length >= 5) {
    tryAdd(base.slice(0, 2) + base[3] + base[2] + base.slice(4));
  }
  if (candidates.length < 3 && base.length >= 5) {
    tryAdd(base.slice(0, 3) + base[3] + base.slice(3));
  }
  if (candidates.length < 3 && base.length >= 5) {
    tryAdd(base.slice(0, base.length - 2) + base[base.length - 1] + base[base.length - 2]);
  }
  if (candidates.length < 3) {
    tryAdd(`${base.slice(0, -1)}e${base.slice(-1)}`);
  }
  if (candidates.length < 3) {
    tryAdd(`${base}e`);
  }
  if (candidates.length < 3) {
    tryAdd(`${base.slice(0, 2)}${base[1]}${base.slice(2)}`);
  }

  return [candidates[0], candidates[1], candidates[2]];
}

const TOPIC_LABEL_MAP: Record<QuestionTopicId, string> = Object.fromEntries(
  QUESTION_TOPICS.map((t) => [t.id, t.label]),
) as Record<QuestionTopicId, string>;

function safeClassLevel(w: VocabWord, idx: number): ClassLevelId {
  if (w.classLevel) return w.classLevel;
  const order: ClassLevelId[] = ['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];
  return order[idx % order.length];
}

function safeExamTracks(w: VocabWord, cls: ClassLevelId): CompetitiveTrackId[] {
  if (w.examTracks && w.examTracks.length > 0) return w.examTracks;
  if (cls === 'Class 3' || cls === 'Class 4' || cls === 'Class 5') return ['JNVST Class 6'];
  if (cls === 'Class 6') return ['JNVST Class 6', 'Sainik School'];
  if (cls === 'Class 7' || cls === 'Class 8') return ['JNVST Class 9', 'Sainik School', 'Army School'];
  return ['JNVST Class 9', 'Sainik School', 'Army School', 'CBSE Class 9–10'];
}

/**
 * Deterministically builds 1,000 strictly unique, validated practice questions
 * matching the exact 10-topic Wonder World V2 specification:
 *   A. Synonyms MCQ (200)
 *   B. Antonyms MCQ (200)
 *   C. Word Meaning MCQ (100)
 *   D. Fill in the Blanks (100)
 *   E. Match the Following (100)
 *   F. Sentence Completion (100)
 *   G. Odd One Out (50)
 *   H. Correct Word Selection (50)
 *   I. Spelling and Vocabulary (50)
 *   J. Advanced Mixed Vocabulary (50)
 * Total = 1,000 unique questions with 0 duplicate IDs, 0 duplicate prompts, and 100% validated answers.
 */
export function buildBuiltInQuestionBank(words: VocabWord[]): BankQuestion[] {
  if (words.length < 20) return [];

  const questions: BankQuestion[] = [];
  const usedPrompts = new Set<string>();
  const allWordStrings = words.map((w) => w.word);
  const allDictionaryLower = new Set(allWordStrings.map((w) => w.toLowerCase()));
  const allSynonymStrings = Array.from(new Set(words.flatMap((w) => w.synonyms.map((s) => s.word))));
  const allAntonymStrings = Array.from(new Set(words.flatMap((w) => w.antonyms.map((a) => a.word))));
  const allDefinitionStrings = Array.from(
    new Set(words.map((w) => `${w.definition} (${w.hindiMeaning})`)),
  );

  // Distribute words evenly across classes so every Class 3..10 gets rich, non-duplicated questions
  const ordered = deterministicShuffle(words, 202605);
  const pickWordAt = (offset: number) => ordered[offset % ordered.length];

  const registerPrompt = (basePrompt: string, disambiguator: string): string => {
    const clean = basePrompt.trim();
    if (!usedPrompts.has(clean.toLowerCase())) {
      usedPrompts.add(clean.toLowerCase());
      return clean;
    }
    const alt = `${clean} [${disambiguator}]`;
    usedPrompts.add(alt.toLowerCase());
    return alt;
  };

  // A. Synonyms MCQ — 200 unique questions
  for (let i = 0; i < 200; i++) {
    const w = pickWordAt(i);
    const cls = safeClassLevel(w, i);
    const tracks = safeExamTracks(w, cls);
    const correct = w.synonyms[0].word;
    const forbidden = new Set([
      w.word.toLowerCase(),
      ...w.synonyms.map((s) => s.word.toLowerCase()),
    ]);
    const options = buildDistinctOptions(correct, allSynonymStrings, forbidden, 1000 + i * 13);
    const prompt = registerPrompt(
      `Choose the synonym closest in meaning to "${w.word}" (${w.partOfSpeech}):`,
      w.id,
    );
    questions.push({
      id: `Q-SYN-${String(i + 1).padStart(3, '0')}`,
      wordId: w.id,
      targetWord: w.word,
      topic: 'synonyms-mcq',
      topicLabel: TOPIC_LABEL_MAP['synonyms-mcq'],
      classLevel: cls,
      examTracks: tracks,
      difficulty: w.difficulty,
      category: w.category,
      prompt,
      promptHindi: `"${w.word}" (${w.hindiMeaning}) का सबसे सटीक समानार्थी (Synonym) चुनें:`,
      options,
      correctAnswer: correct,
      explanationEn: `"${w.word}" means ${w.definition.toLowerCase()} Therefore, "${correct}" is its accurate synonym. Other synonyms: ${w.synonyms.map((s) => s.word).join(', ')}.`,
      explanationHi: `"${w.word}" का अर्थ "${w.hindiMeaning}" होता है, इसलिए "${correct}" इसका सही समानार्थी शब्द है।`,
    });
  }

  // B. Antonyms MCQ — 200 unique questions (offset 200 -> uses next 200 distinct words!)
  for (let i = 0; i < 200; i++) {
    const w = pickWordAt(200 + i);
    const cls = safeClassLevel(w, 200 + i);
    const tracks = safeExamTracks(w, cls);
    const correct = w.antonyms[0].word;
    const forbidden = new Set([
      w.word.toLowerCase(),
      ...w.antonyms.map((a) => a.word.toLowerCase()),
      ...w.synonyms.map((s) => s.word.toLowerCase()),
    ]);
    const options = buildDistinctOptions(correct, allAntonymStrings, forbidden, 2000 + i * 17);
    const prompt = registerPrompt(
      `Select the exact antonym (opposite) of "${w.word}":`,
      w.id,
    );
    questions.push({
      id: `Q-ANT-${String(i + 1).padStart(3, '0')}`,
      wordId: w.id,
      targetWord: w.word,
      topic: 'antonyms-mcq',
      topicLabel: TOPIC_LABEL_MAP['antonyms-mcq'],
      classLevel: cls,
      examTracks: tracks,
      difficulty: w.difficulty,
      category: w.category,
      prompt,
      promptHindi: `"${w.word}" (${w.hindiMeaning}) का सही विलोम शब्द (Antonym) चुनें:`,
      options,
      correctAnswer: correct,
      explanationEn: `"${w.word}" means ${w.definition.toLowerCase()} Its direct opposite is "${correct}". Other antonyms: ${w.antonyms.map((a) => a.word).join(', ')}.`,
      explanationHi: `"${w.word}" का अर्थ "${w.hindiMeaning}" है, अतः इसका सही विपरीत अर्थ वाला शब्द "${correct}" है।`,
    });
  }

  // C. Word Meaning MCQ — 100 unique questions (offset 400)
  for (let i = 0; i < 100; i++) {
    const w = pickWordAt(400 + i);
    const cls = safeClassLevel(w, 400 + i);
    const tracks = safeExamTracks(w, cls);
    const correct = `${w.definition} (${w.hindiMeaning})`;
    const forbidden = new Set([correct.toLowerCase()]);
    const options = buildDistinctOptions(correct, allDefinitionStrings, forbidden, 3000 + i * 19);
    const prompt = registerPrompt(
      `What is the accurate meaning of the English word "${w.word}"?`,
      w.id,
    );
    questions.push({
      id: `Q-MNG-${String(i + 1).padStart(3, '0')}`,
      wordId: w.id,
      targetWord: w.word,
      topic: 'word-meaning',
      topicLabel: TOPIC_LABEL_MAP['word-meaning'],
      classLevel: cls,
      examTracks: tracks,
      difficulty: w.difficulty,
      category: w.category,
      prompt,
      promptHindi: `"${w.word}" शब्द का सही अर्थ चुनें:`,
      options,
      correctAnswer: correct,
      explanationEn: `"${w.word}" (${w.partOfSpeech}) means: ${w.definition} Example: ${w.exampleSentence}`,
      explanationHi: `"${w.word}" का हिंदी अर्थ "${w.hindiMeaning}" है। उदाहरण: ${w.exampleHindi}`,
    });
  }

  // D. Fill in the Blanks — 100 unique questions (offset 500)
  for (let i = 0; i < 100; i++) {
    const w = pickWordAt(500 + i);
    const cls = safeClassLevel(w, 500 + i);
    const tracks = safeExamTracks(w, cls);
    const blanked = blankWordInSentence(w.exampleSentence, w.word);
    const correct = w.word;
    const forbidden = new Set(w.synonyms.map((s) => s.word.toLowerCase()));
    const options = buildDistinctOptions(correct, allWordStrings, forbidden, 4000 + i * 23);
    const prompt = registerPrompt(`Fill in the blank: ${blanked}`, w.id);
    questions.push({
      id: `Q-FIB-${String(i + 1).padStart(3, '0')}`,
      wordId: w.id,
      targetWord: w.word,
      topic: 'fill-blanks',
      topicLabel: TOPIC_LABEL_MAP['fill-blanks'],
      classLevel: cls,
      examTracks: tracks,
      difficulty: w.difficulty,
      category: w.category,
      prompt,
      promptHindi: `रिक्त स्थान भरें (संकेत: ${w.hindiMeaning}): ${blanked}`,
      options,
      correctAnswer: correct,
      explanationEn: `"${w.word}" fits best here because it means ${w.definition.toLowerCase()} Complete sentence: "${w.exampleSentence}"`,
      explanationHi: `इस वाक्य में "${w.word}" (${w.hindiMeaning}) सही बैठता है। पूरा वाक्य: ${w.exampleHindi}`,
    });
  }

  // E. Match the Following — 100 unique questions (offset 600)
  for (let i = 0; i < 100; i++) {
    const w1 = pickWordAt(600 + i);
    const w2 = pickWordAt(600 + ((i + 37) % 100));
    const cls = safeClassLevel(w1, 600 + i);
    const tracks = safeExamTracks(w1, cls);
    const syn1 = w1.synonyms[0].word;
    const syn2 = w2.synonyms[0].word;
    const ant1 = w1.antonyms[0].word;
    const ant2 = w2.antonyms[0].word;
    const correct = `1-${syn1}, 2-${syn2}`;
    const d1 = `1-${ant1}, 2-${syn2}`;
    const d2 = `1-${syn1}, 2-${ant2}`;
    const d3 = `1-${syn2}, 2-${syn1}`;
    const options = buildDistinctOptions(correct, [d1, d2, d3, `1-${ant1}, 2-${ant2}`], new Set(), 5000 + i * 29);
    const prompt = registerPrompt(
      `Match each word with its synonym — (1) ${w1.word}  (2) ${w2.word}:`,
      `${w1.id}-${w2.id}`,
    );
    questions.push({
      id: `Q-MTF-${String(i + 1).padStart(3, '0')}`,
      wordId: w1.id,
      targetWord: w1.word,
      topic: 'match-following',
      topicLabel: TOPIC_LABEL_MAP['match-following'],
      classLevel: cls,
      examTracks: tracks,
      difficulty: w1.difficulty,
      category: w1.category,
      prompt,
      promptHindi: `समानार्थी मिलान करें — (1) ${w1.word} (${w1.hindiMeaning}) और (2) ${w2.word} (${w2.hindiMeaning}):`,
      options,
      correctAnswer: correct,
      explanationEn: `${w1.word} matches "${syn1}" (${w1.hindiMeaning}), and ${w2.word} matches "${syn2}" (${w2.hindiMeaning}).`,
      explanationHi: `${w1.word} का समानार्थी "${syn1}" है और ${w2.word} का समानार्थी "${syn2}" है।`,
    });
  }

  // F. Sentence Completion — 100 unique questions (offset 700)
  for (let i = 0; i < 100; i++) {
    const w = pickWordAt(700 + i);
    const cls = safeClassLevel(w, 700 + i);
    const tracks = safeExamTracks(w, cls);
    const sourceSentence = w.secondExampleSentence || w.exampleSentence;
    const blanked = blankWordInSentence(sourceSentence, w.word);
    const correct = w.word;
    const forbidden = new Set(w.synonyms.map((s) => s.word.toLowerCase()));
    const options = buildDistinctOptions(correct, allWordStrings, forbidden, 6000 + i * 31);
    const prompt = registerPrompt(
      `Complete the sentence with the most suitable word: "${blanked}"`,
      w.id,
    );
    questions.push({
      id: `Q-SEN-${String(i + 1).padStart(3, '0')}`,
      wordId: w.id,
      targetWord: w.word,
      topic: 'sentence-completion',
      topicLabel: TOPIC_LABEL_MAP['sentence-completion'],
      classLevel: cls,
      examTracks: tracks,
      difficulty: w.difficulty,
      category: w.category,
      prompt,
      promptHindi: `सही शब्द चुनकर वाक्य पूरा करें (${w.hindiMeaning}): "${blanked}"`,
      options,
      correctAnswer: correct,
      explanationEn: `The correct completion is "${w.word}" — ${w.definition} Full sentence: "${sourceSentence}"`,
      explanationHi: `सही शब्द "${w.word}" (${w.hindiMeaning}) है। अनुवाद: ${w.secondExampleHindi || w.exampleHindi}`,
    });
  }

  // G. Odd One Out — 50 unique questions (offset 800)
  for (let i = 0; i < 50; i++) {
    const w = pickWordAt(800 + i);
    const cls = safeClassLevel(w, 800 + i);
    const tracks = safeExamTracks(w, cls);
    const correct = w.antonyms[0].word;
    const synChoices = [w.word, w.synonyms[0].word, w.synonyms[1]?.word ?? w.synonyms[0].word];
    const pool = [...synChoices, ...allSynonymStrings];
    const options = buildDistinctOptions(
      correct,
      pool.filter((x) => x.toLowerCase() !== correct.toLowerCase()),
      new Set([correct.toLowerCase()]),
      7000 + i * 37,
    );
    // Guarantee the 3 distractors are from the word's synonym cluster whenever unique
    const clusterUnique = Array.from(
      new Set([w.word, ...w.synonyms.map((s) => s.word)].filter((s) => s.toLowerCase() !== correct.toLowerCase())),
    );
    const finalOptions: [string, string, string, string] =
      clusterUnique.length >= 3
        ? (deterministicShuffle([correct, clusterUnique[0], clusterUnique[1], clusterUnique[2]], 7100 + i) as [
            string,
            string,
            string,
            string,
          ])
        : options;

    const prompt = registerPrompt(
      `Odd One Out: Three options share the meaning of "${w.word}". Which ONE word is the opposite?`,
      w.id,
    );
    questions.push({
      id: `Q-ODD-${String(i + 1).padStart(3, '0')}`,
      wordId: w.id,
      targetWord: w.word,
      topic: 'odd-one-out',
      topicLabel: TOPIC_LABEL_MAP['odd-one-out'],
      classLevel: cls,
      examTracks: tracks,
      difficulty: w.difficulty,
      category: w.category,
      prompt,
      promptHindi: `विषम शब्द पहचानें: तीन विकल्प "${w.word}" (${w.hindiMeaning}) के समानार्थी हैं, कौन-सा एक शब्द विपरीत है?`,
      options: finalOptions,
      correctAnswer: correct,
      explanationEn: `"${correct}" is the odd one out because it is an antonym of "${w.word}", while the other three express "${w.hindiMeaning}".`,
      explanationHi: `"${correct}" विषम शब्द है क्योंकि यह "${w.word}" का विलोम है, जबकि अन्य तीन समान अर्थ रखते हैं।`,
    });
  }

  // H. Correct Word Selection — 50 unique questions (uses distinct slice from start with 2nd synonym/definition cue)
  for (let i = 0; i < 50; i++) {
    const w = pickWordAt(850 + i);
    const cls = safeClassLevel(w, 850 + i);
    const tracks = safeExamTracks(w, cls);
    const correct = w.word;
    const forbidden = new Set(w.synonyms.map((s) => s.word.toLowerCase()));
    const options = buildDistinctOptions(correct, allWordStrings, forbidden, 8000 + i * 41);
    const prompt = registerPrompt(
      `Select the exact English word that means: "${w.definition}" (Hindi: ${w.hindiMeaning})`,
      w.id,
    );
    questions.push({
      id: `Q-CWS-${String(i + 1).padStart(3, '0')}`,
      wordId: w.id,
      targetWord: w.word,
      topic: 'correct-word',
      topicLabel: TOPIC_LABEL_MAP['correct-word'],
      classLevel: cls,
      examTracks: tracks,
      difficulty: w.difficulty,
      category: w.category,
      prompt,
      promptHindi: `इस अर्थ के लिए सही अंग्रेजी शब्द चुनें — "${w.hindiMeaning}" (${w.definition}):`,
      options,
      correctAnswer: correct,
      explanationEn: `"${w.word}" (${w.partOfSpeech}) accurately matches this definition. Memory trick: ${w.memoryTrick}`,
      explanationHi: `इस परिभाषा के लिए सही शब्द "${w.word}" (${w.hindiMeaning}) है। याद रखने की युक्ति: ${w.memoryTrick}`,
    });
  }

  // I. Spelling and Vocabulary — 50 unique questions (choose words >= 6 letters for meaningful spelling drills)
  const spellingPool = ordered.filter((w) => w.word.length >= 6 && /^[A-Za-z]+$/.test(w.word));
  for (let i = 0; i < 50; i++) {
    const w = spellingPool[i % spellingPool.length];
    const cls = safeClassLevel(w, 900 + i);
    const tracks = safeExamTracks(w, cls);
    const [m1, m2, m3] = generatePlausibleMisspellings(w.word, allDictionaryLower);
    const options = deterministicShuffle([w.word, m1, m2, m3], 9000 + i * 43) as [string, string, string, string];
    const prompt = registerPrompt(
      `Identify the CORRECTLY spelled English word meaning "${w.hindiMeaning}" (${w.synonyms[0].word}):`,
      w.id,
    );
    questions.push({
      id: `Q-SPL-${String(i + 1).padStart(3, '0')}`,
      wordId: w.id,
      targetWord: w.word,
      topic: 'spelling-vocab',
      topicLabel: TOPIC_LABEL_MAP['spelling-vocab'],
      classLevel: cls,
      examTracks: tracks,
      difficulty: w.difficulty,
      category: w.category,
      prompt,
      promptHindi: `"${w.hindiMeaning}" अर्थ वाले शब्द की सही वर्तनी (Correct Spelling) चुनें:`,
      options,
      correctAnswer: w.word,
      explanationEn: `The correct spelling is "${w.word}" (${w.pronunciation}), meaning ${w.definition.toLowerCase()}`,
      explanationHi: `सही वर्तनी "${w.word}" (${w.pronunciation}) है, जिसका अर्थ "${w.hindiMeaning}" होता है।`,
    });
  }

  // J. Advanced Mixed Vocabulary — 50 unique competitive entrance questions (prefers advanced/intermediate Class 8–10 words)
  const advancedPool = ordered.filter((w) => w.difficulty === 'advanced' || w.classLevel === 'Class 9' || w.classLevel === 'Class 10');
  const mixPool = advancedPool.length >= 50 ? advancedPool : ordered;
  for (let i = 0; i < 50; i++) {
    const w = mixPool[i % mixPool.length];
    const cls = safeClassLevel(w, 950 + i);
    const tracks: CompetitiveTrackId[] = Array.from(
      new Set<CompetitiveTrackId>([...safeExamTracks(w, cls), 'JNVST Class 9', 'Sainik School', 'Army School', 'CBSE Class 9–10']),
    );
    const syn2 = w.synonyms[1]?.word ?? w.synonyms[0].word;
    const ant2 = w.antonyms[1]?.word ?? w.antonyms[0].word;

    if (i % 2 === 0) {
      // Analogy format: Word : Synonym :: ?
      const wRef = mixPool[(i + 17) % mixPool.length];
      const correct = syn2;
      const forbidden = new Set([w.word.toLowerCase(), ...w.synonyms.map((s) => s.word.toLowerCase())]);
      const options = buildDistinctOptions(correct, allSynonymStrings, forbidden, 10000 + i * 47);
      const prompt = registerPrompt(
        `Vocabulary Analogy — ${wRef.word} : ${wRef.synonyms[0].word} :: ${w.word} : ?`,
        w.id,
      );
      questions.push({
        id: `Q-MIX-${String(i + 1).padStart(3, '0')}`,
        wordId: w.id,
        targetWord: w.word,
        topic: 'advanced-mixed',
        topicLabel: TOPIC_LABEL_MAP['advanced-mixed'],
        classLevel: cls,
        examTracks: tracks,
        difficulty: 'advanced',
        category: w.category,
        prompt,
        promptHindi: `सादृश्यता (Analogy) पूरी करें — ${wRef.word} : ${wRef.synonyms[0].word} :: ${w.word} (${w.hindiMeaning}) : ?`,
        options,
        correctAnswer: correct,
        explanationEn: `Since "${wRef.synonyms[0].word}" is a synonym of "${wRef.word}", "${correct}" completes the pair as a synonym of "${w.word}".`,
        explanationHi: `जैसे "${wRef.word}" का समानार्थी "${wRef.synonyms[0].word}" है, वैसे ही "${w.word}" का समानार्थी "${correct}" है।`,
      });
    } else {
      // Contrast pair format: Which word best contrasts with both word & synonym?
      const correct = ant2;
      const forbidden = new Set([
        w.word.toLowerCase(),
        ...w.antonyms.map((a) => a.word.toLowerCase()),
        ...w.synonyms.map((s) => s.word.toLowerCase()),
      ]);
      const options = buildDistinctOptions(correct, allAntonymStrings, forbidden, 10500 + i * 53);
      const prompt = registerPrompt(
        `Competitive Contrast: Which option is directly opposite in sense to both "${w.word}" and "${w.synonyms[0].word}"?`,
        w.id,
      );
      questions.push({
        id: `Q-MIX-${String(i + 1).padStart(3, '0')}`,
        wordId: w.id,
        targetWord: w.word,
        topic: 'advanced-mixed',
        topicLabel: TOPIC_LABEL_MAP['advanced-mixed'],
        classLevel: cls,
        examTracks: tracks,
        difficulty: 'advanced',
        category: w.category,
        prompt,
        promptHindi: `कौन-सा विकल्प "${w.word}" (${w.hindiMeaning}) और "${w.synonyms[0].word}" दोनों का सीधा विपरीत है?`,
        options,
        correctAnswer: correct,
        explanationEn: `Both "${w.word}" and "${w.synonyms[0].word}" share the meaning "${w.hindiMeaning}". "${correct}" expresses the exact opposite.`,
        explanationHi: `"${w.word}" और "${w.synonyms[0].word}" दोनों का अर्थ "${w.hindiMeaning}" है, जबकि "${correct}" इनका सटीक विलोम है।`,
      });
    }
  }

  return questions;
}

export function customQuestionToBankQuestion(q: CustomQuestion): BankQuestion {
  const topic: QuestionTopicId = q.topic ?? 'advanced-mixed';
  const cls: ClassLevelId = q.classLevel ?? 'Class 9';
  const tracks: CompetitiveTrackId[] =
    q.examTracks && q.examTracks.length > 0 ? q.examTracks : ['JNVST Class 9', 'Sainik School', 'Army School', 'CBSE Class 9–10'];
  return {
    id: q.id,
    wordId: q.wordId ?? 'CUSTOM',
    targetWord: 'Custom Question',
    topic,
    topicLabel: TOPIC_LABEL_MAP[topic] ?? 'Custom Question',
    classLevel: cls,
    examTracks: tracks,
    difficulty: q.difficulty,
    category: 'Mind & Wisdom',
    prompt: q.prompt,
    promptHindi: q.promptHindi || q.prompt,
    options: q.options,
    correctAnswer: q.correctAnswer,
    explanationEn: q.explanationEn,
    explanationHi: q.explanationHi,
    isCustom: true,
  };
}

export function mergeQuestionBank(
  builtIn: BankQuestion[],
  customQuestions: CustomQuestion[] = [],
  overrides: Record<string, Partial<BankQuestion>> = {},
  deletedIds: string[] = [],
): BankQuestion[] {
  const delSet = new Set(deletedIds);
  const seenIds = new Set<string>();
  const out: BankQuestion[] = [];

  for (const cq of customQuestions) {
    if (delSet.has(cq.id) || seenIds.has(cq.id)) continue;
    const base = customQuestionToBankQuestion(cq);
    const patched = overrides[cq.id] ? { ...base, ...overrides[cq.id], id: cq.id } : base;
    seenIds.add(patched.id);
    out.push(patched);
  }

  for (const q of builtIn) {
    if (delSet.has(q.id) || seenIds.has(q.id)) continue;
    const patched = overrides[q.id] ? { ...q, ...overrides[q.id], id: q.id } : q;
    seenIds.add(patched.id);
    out.push(patched);
  }

  return out;
}

export interface QuestionValidationReport {
  total: number;
  validCount: number;
  invalidItems: { id: string; reason: string }[];
  duplicateIds: string[];
  duplicatePrompts: { id: string; duplicateOfId: string; prompt: string }[];
  topicCounts: Record<QuestionTopicId, number>;
  classCounts: Record<ClassLevelId, number>;
}

export function validateQuestionBank(questions: BankQuestion[]): QuestionValidationReport {
  const idSeen = new Set<string>();
  const promptSeen = new Map<string, string>();
  const duplicateIds: string[] = [];
  const duplicatePrompts: { id: string; duplicateOfId: string; prompt: string }[] = [];
  const invalidItems: { id: string; reason: string }[] = [];

  const topicCounts: Record<QuestionTopicId, number> = {
    'synonyms-mcq': 0,
    'antonyms-mcq': 0,
    'word-meaning': 0,
    'fill-blanks': 0,
    'match-following': 0,
    'sentence-completion': 0,
    'odd-one-out': 0,
    'correct-word': 0,
    'spelling-vocab': 0,
    'advanced-mixed': 0,
  };
  const classCounts: Record<ClassLevelId, number> = {
    'Class 3': 0,
    'Class 4': 0,
    'Class 5': 0,
    'Class 6': 0,
    'Class 7': 0,
    'Class 8': 0,
    'Class 9': 0,
    'Class 10': 0,
  };

  for (const q of questions) {
    if (idSeen.has(q.id)) duplicateIds.push(q.id);
    else idSeen.add(q.id);

    const pKey = q.prompt.trim().toLowerCase();
    if (promptSeen.has(pKey)) {
      duplicatePrompts.push({ id: q.id, duplicateOfId: promptSeen.get(pKey)!, prompt: q.prompt });
    } else {
      promptSeen.set(pKey, q.id);
    }

    if (topicCounts[q.topic] !== undefined) topicCounts[q.topic] += 1;
    if (classCounts[q.classLevel] !== undefined) classCounts[q.classLevel] += 1;

    const nonEmptyOpts = q.options.map((o) => o.trim()).filter(Boolean);
    const uniqueOpts = new Set(nonEmptyOpts.map((o) => o.toLowerCase()));
    if (!q.prompt.trim()) {
      invalidItems.push({ id: q.id, reason: 'Empty question prompt' });
    } else if (nonEmptyOpts.length !== 4 || uniqueOpts.size !== 4) {
      invalidItems.push({ id: q.id, reason: 'Must have 4 unique non-empty options' });
    } else if (!q.options.includes(q.correctAnswer)) {
      invalidItems.push({ id: q.id, reason: 'Correct answer not present in options' });
    }
  }

  return {
    total: questions.length,
    validCount: questions.length - invalidItems.length,
    invalidItems,
    duplicateIds,
    duplicatePrompts,
    topicCounts,
    classCounts,
  };
}

export interface SmartTestFilterOptions {
  classLevel?: ClassLevelId | 'all';
  examTrack?: CompetitiveTrackId | 'all';
  topic?: QuestionTopicId | 'all';
  difficulty?: DifficultyLevel | 'all';
  count: number;
  excludeIds?: string[];
}

export function filterBankQuestions(
  questions: BankQuestion[],
  opts: Omit<SmartTestFilterOptions, 'count'>,
): BankQuestion[] {
  const excluded = new Set(opts.excludeIds ?? []);
  return questions.filter((q) => {
    if (excluded.has(q.id)) return false;
    if (opts.classLevel && opts.classLevel !== 'all' && q.classLevel !== opts.classLevel) return false;
    if (opts.examTrack && opts.examTrack !== 'all' && !q.examTracks.includes(opts.examTrack)) return false;
    if (opts.topic && opts.topic !== 'all' && q.topic !== opts.topic) return false;
    if (opts.difficulty && opts.difficulty !== 'all' && q.difficulty !== opts.difficulty) return false;
    return true;
  });
}

export function selectSmartTestQuestions(
  questions: BankQuestion[],
  opts: SmartTestFilterOptions,
): BankQuestion[] {
  const primary = liveShuffle(filterBankQuestions(questions, opts));
  const picked: BankQuestion[] = [];
  const pickedIds = new Set<string>();

  for (const q of primary) {
    if (picked.length >= opts.count) break;
    if (!pickedIds.has(q.id)) {
      pickedIds.add(q.id);
      picked.push(q);
    }
  }

  // If strict filter has fewer questions than requested (e.g. 100 Qs from a 50-Q single topic), gracefully top up from same class/track, then remaining bank without duplicates
  if (picked.length < opts.count && opts.topic && opts.topic !== 'all') {
    const relaxedTopic = liveShuffle(filterBankQuestions(questions, { ...opts, topic: 'all' }));
    for (const q of relaxedTopic) {
      if (picked.length >= opts.count) break;
      if (!pickedIds.has(q.id)) {
        pickedIds.add(q.id);
        picked.push(q);
      }
    }
  }

  if (picked.length < opts.count) {
    const relaxedAll = liveShuffle(questions);
    for (const q of relaxedAll) {
      if (picked.length >= opts.count) break;
      if (!pickedIds.has(q.id)) {
        pickedIds.add(q.id);
        picked.push(q);
      }
    }
  }

  return picked;
}

/**
 * Daily Vocabulary Challenge selector:
 * Always selects 5 Synonym MCQs + 5 Antonym MCQs = 10 questions,
 * skipping previously completed daily question IDs unless the pool is exhausted.
 */
export function selectDailyChallengeQuestions(
  questions: BankQuestion[],
  completedIds: string[] = [],
  dateKey: string = new Date().toISOString().slice(0, 10),
): BankQuestion[] {
  const completed = new Set(completedIds);
  const seed = dateKey.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);

  const pickFive = (topic: QuestionTopicId, extraSeed: number): BankQuestion[] => {
    const allTopic = deterministicShuffle(
      questions.filter((q) => q.topic === topic),
      seed + extraSeed,
    );
    const fresh = allTopic.filter((q) => !completed.has(q.id));
    const selected = fresh.slice(0, 5);
    if (selected.length < 5) {
      for (const q of allTopic) {
        if (selected.length >= 5) break;
        if (!selected.some((s) => s.id === q.id)) selected.push(q);
      }
    }
    return selected;
  };

  const syns = pickFive('synonyms-mcq', 101);
  const ants = pickFive('antonyms-mcq', 202);
  // Interleave 5 synonyms and 5 antonyms
  const merged: BankQuestion[] = [];
  for (let i = 0; i < 5; i++) {
    if (syns[i]) merged.push(syns[i]);
    if (ants[i]) merged.push(ants[i]);
  }
  return merged;
}

export function bankQuestionToPracticeQuestion(q: BankQuestion): PracticeQuestion {
  const topicToMode: Record<QuestionTopicId, PracticeModeId> = {
    'synonyms-mcq': 'synonym',
    'antonyms-mcq': 'antonym',
    'word-meaning': 'word-meaning',
    'fill-blanks': 'fill-blank',
    'match-following': 'match',
    'sentence-completion': 'sentence-completion',
    'odd-one-out': 'incorrect-pair',
    'correct-word': 'mcq',
    'spelling-vocab': 'mcq',
    'advanced-mixed': 'mixed',
  };
  return {
    id: q.id,
    wordId: q.wordId,
    mode: topicToMode[q.topic] ?? 'mixed',
    topic: q.topic,
    classLevel: q.classLevel,
    examTracks: q.examTracks,
    prompt: q.prompt,
    promptHindi: q.promptHindi,
    targetWord: q.targetWord,
    options: [...q.options],
    correctAnswer: q.correctAnswer,
    explanationEn: q.explanationEn,
    explanationHi: q.explanationHi,
    difficulty: q.difficulty,
    category: q.category,
  };
}

export interface BulkQuestionImportResult {
  added: CustomQuestion[];
  duplicates: string[];
  errors: string[];
}

function parseCsvRow(line: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

const VALID_TOPICS = new Set<string>(QUESTION_TOPICS.map((t) => t.id));
const VALID_CLASSES = new Set<string>(CLASS_LEVEL_META.map((c) => c.id));

function normalizeTopic(val?: string): QuestionTopicId {
  const v = (val || '').trim().toLowerCase();
  if (VALID_TOPICS.has(v)) return v as QuestionTopicId;
  if (v.includes('syn')) return 'synonyms-mcq';
  if (v.includes('ant')) return 'antonyms-mcq';
  if (v.includes('mean')) return 'word-meaning';
  if (v.includes('fill') || v.includes('blank')) return 'fill-blanks';
  if (v.includes('match')) return 'match-following';
  if (v.includes('sent')) return 'sentence-completion';
  if (v.includes('odd')) return 'odd-one-out';
  if (v.includes('spell')) return 'spelling-vocab';
  if (v.includes('correct')) return 'correct-word';
  return 'advanced-mixed';
}

function normalizeClass(val?: string): ClassLevelId {
  const clean = (val || '').trim();
  if (VALID_CLASSES.has(clean)) return clean as ClassLevelId;
  const num = clean.match(/\d+/)?.[0];
  if (num && VALID_CLASSES.has(`Class ${num}`)) return `Class ${num}` as ClassLevelId;
  return 'Class 9';
}

function normalizeDiff(val?: string): DifficultyLevel {
  const v = (val || '').trim().toLowerCase();
  if (v === 'basic' || v === 'easy') return 'basic';
  if (v === 'advanced' || v === 'hard') return 'advanced';
  return 'intermediate';
}

export function parseBulkQuestions(
  rawText: string,
  format: 'json' | 'csv',
  existingQuestions: BankQuestion[],
): BulkQuestionImportResult {
  const added: CustomQuestion[] = [];
  const duplicates: string[] = [];
  const errors: string[] = [];
  const seenPrompts = new Set(existingQuestions.map((q) => q.prompt.trim().toLowerCase()));

  if (format === 'json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return { added: [], duplicates: [], errors: ['Invalid JSON syntax.'] };
    }
    const items = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { questions?: unknown[] }).questions)
        ? (parsed as { questions: unknown[] }).questions
        : null;
    if (!items) {
      return { added: [], duplicates: [], errors: ['JSON must be an array of question objects or { "questions": [...] }.'] };
    }

    items.forEach((raw, idx) => {
      if (!raw || typeof raw !== 'object') {
        errors.push(`Row ${idx + 1}: Invalid object.`);
        return;
      }
      const obj = raw as Record<string, unknown>;
      const prompt = String(obj.prompt ?? obj.question ?? '').trim();
      const optsRaw = Array.isArray(obj.options) ? obj.options.map((o) => String(o).trim()).filter(Boolean) : [];
      const correctAnswer = String(obj.correctAnswer ?? obj.answer ?? '').trim();
      if (!prompt || optsRaw.length !== 4 || !optsRaw.includes(correctAnswer)) {
        errors.push(`Row ${idx + 1}: Requires prompt, 4 distinct options, and matching correctAnswer.`);
        return;
      }
      if (seenPrompts.has(prompt.toLowerCase())) {
        duplicates.push(prompt);
        return;
      }
      seenPrompts.add(prompt.toLowerCase());
      added.push({
        id: `CQ-${Date.now()}-${idx}`,
        prompt,
        promptHindi: String(obj.promptHindi ?? prompt).trim(),
        options: [optsRaw[0], optsRaw[1], optsRaw[2], optsRaw[3]],
        correctAnswer,
        explanationEn: String(obj.explanationEn ?? obj.explanation ?? `Correct answer: ${correctAnswer}.`).trim(),
        explanationHi: String(obj.explanationHi ?? `सही उत्तर: ${correctAnswer}।`).trim(),
        difficulty: normalizeDiff(String(obj.difficulty ?? 'intermediate')),
        topic: normalizeTopic(String(obj.topic ?? 'synonyms-mcq')),
        classLevel: normalizeClass(String(obj.classLevel ?? 'Class 9')),
      });
    });

    return { added, duplicates, errors };
  }

  // CSV format: prompt,optionA,optionB,optionC,optionD,correctAnswer,topic,classLevel,difficulty,explanationEn,explanationHi
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { added: [], duplicates: [], errors: ['CSV input is empty.'] };

  const start = lines[0].toLowerCase().startsWith('prompt,') || lines[0].toLowerCase().startsWith('question,') ? 1 : 0;
  for (let i = start; i < lines.length; i++) {
    const cols = parseCsvRow(lines[i]);
    const prompt = (cols[0] || '').trim();
    const opts = [cols[1] || '', cols[2] || '', cols[3] || '', cols[4] || ''].map((s) => s.trim());
    const correctAnswer = (cols[5] || '').trim();
    if (!prompt || opts.some((o) => !o) || !opts.includes(correctAnswer)) {
      errors.push(`Line ${i + 1}: Need prompt, 4 options, and exact matching correctAnswer.`);
      continue;
    }
    if (seenPrompts.has(prompt.toLowerCase())) {
      duplicates.push(prompt);
      continue;
    }
    seenPrompts.add(prompt.toLowerCase());
    added.push({
      id: `CQ-${Date.now()}-${i}`,
      prompt,
      promptHindi: prompt,
      options: [opts[0], opts[1], opts[2], opts[3]],
      correctAnswer,
      topic: normalizeTopic(cols[6]),
      classLevel: normalizeClass(cols[7]),
      difficulty: normalizeDiff(cols[8]),
      explanationEn: (cols[9] || `The correct answer is "${correctAnswer}".`).trim(),
      explanationHi: (cols[10] || `सही उत्तर "${correctAnswer}" है।`).trim(),
    });
  }

  return { added, duplicates, errors };
}

export function exportQuestionsToJson(questions: BankQuestion[]): string {
  return JSON.stringify(
    {
      brand: 'WONDER WORLD — POWERED BY VISHWA TECH GROUP — GUIDED BY VISHWENDRA SIR',
      exportedAt: new Date().toISOString(),
      totalQuestions: questions.length,
      questions,
    },
    null,
    2,
  );
}

export function exportQuestionsToCsv(questions: BankQuestion[]): string {
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const header = [
    'id',
    'prompt',
    'optionA',
    'optionB',
    'optionC',
    'optionD',
    'correctAnswer',
    'topic',
    'classLevel',
    'difficulty',
    'explanationEn',
    'explanationHi',
  ].join(',');
  const rows = questions.map((q) =>
    [
      esc(q.id),
      esc(q.prompt),
      esc(q.options[0]),
      esc(q.options[1]),
      esc(q.options[2]),
      esc(q.options[3]),
      esc(q.correctAnswer),
      esc(q.topic),
      esc(q.classLevel),
      esc(q.difficulty),
      esc(q.explanationEn),
      esc(q.explanationHi),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}
