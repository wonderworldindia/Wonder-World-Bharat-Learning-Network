import { TEXTBOOK_WORDS } from './textbookWords';
import { ADDITIONAL_WORDS } from './additionalWords';
import { V2_BASIC_WORDS } from './v2WordsBasic';
import { V2_INTERMEDIATE_WORDS } from './v2WordsIntermediate';
import { V2_ADVANCED_WORDS } from './v2WordsAdvanced';
import {
  ClassLevelId,
  CompetitiveTrackId,
  DifficultyLevel,
  PartOfSpeech,
  SourceCategory,
  VocabWord,
  WordCategory,
} from '../types/vocab';

export const ALL_WORD_CATEGORIES: WordCategory[] = [
  'Emotions & Character',
  'Strength & Courage',
  'Mind & Wisdom',
  'Action & Effort',
  'Wealth & Quantity',
  'Quality & Description',
  'Social & Conflict',
];

function inferDefaultClassLevel(w: VocabWord, index: number): ClassLevelId {
  if (w.classLevel) return w.classLevel;
  if (w.difficulty === 'basic') {
    const basicClasses: ClassLevelId[] = ['Class 3', 'Class 4', 'Class 5', 'Class 6'];
    return basicClasses[index % basicClasses.length];
  }
  if (w.difficulty === 'intermediate') {
    const midClasses: ClassLevelId[] = ['Class 6', 'Class 7', 'Class 8'];
    return midClasses[index % midClasses.length];
  }
  const advClasses: ClassLevelId[] = ['Class 9', 'Class 10'];
  return advClasses[index % advClasses.length];
}

function inferDefaultExamTracks(classLevel: ClassLevelId, difficulty: DifficultyLevel): CompetitiveTrackId[] {
  if (classLevel === 'Class 3' || classLevel === 'Class 4' || classLevel === 'Class 5') {
    return ['JNVST Class 6'];
  }
  if (classLevel === 'Class 6') {
    return ['JNVST Class 6', 'Sainik School'];
  }
  if (classLevel === 'Class 7' || classLevel === 'Class 8') {
    return ['JNVST Class 9', 'Sainik School', 'Army School'];
  }
  if (difficulty === 'advanced' || classLevel === 'Class 9' || classLevel === 'Class 10') {
    return ['JNVST Class 9', 'Sainik School', 'Army School', 'CBSE Class 9–10'];
  }
  return ['JNVST Class 9', 'CBSE Class 9–10'];
}

export function enrichVocabWord(w: VocabWord, index: number): VocabWord {
  const classLevel = inferDefaultClassLevel(w, index);
  const examTracks = w.examTracks && w.examTracks.length > 0 ? w.examTracks : inferDefaultExamTracks(classLevel, w.difficulty);
  const firstSyn = w.synonyms[0]?.word ?? w.word;
  const firstAnt = w.antonyms[0]?.word ?? '';
  const secondExampleSentence =
    w.secondExampleSentence && w.secondExampleSentence.trim().length > 0
      ? w.secondExampleSentence
      : firstAnt
        ? `In entrance exam passages, "${w.word}" conveys "${firstSyn.toLowerCase()}" rather than "${firstAnt.toLowerCase()}".`
        : `Students should use "${w.word}" (${firstSyn.toLowerCase()}) accurately in formal writing.`;
  const secondExampleHindi =
    w.secondExampleHindi && w.secondExampleHindi.trim().length > 0
      ? w.secondExampleHindi
      : `प्रवेश परीक्षा के गद्यांशों में "${w.word}" (${w.hindiMeaning}) का अर्थ "${firstSyn}" के समान होता है।`;

  return {
    ...w,
    classLevel,
    examTracks,
    secondExampleSentence,
    secondExampleHindi,
  };
}

export const ALL_ADDITIONAL_WORDS: VocabWord[] = [
  ...ADDITIONAL_WORDS,
  ...V2_BASIC_WORDS,
  ...V2_INTERMEDIATE_WORDS,
  ...V2_ADVANCED_WORDS,
];

export const DEFAULT_VOCAB_DATABASE = {
  textbook: TEXTBOOK_WORDS.map((w, i) => enrichVocabWord(w, i)),
  additional: ALL_ADDITIONAL_WORDS.map((w, i) => enrichVocabWord(w, i + TEXTBOOK_WORDS.length)),
  student: [] as VocabWord[],
};

export function mergeVocabCategories(
  textbook: VocabWord[],
  additional: VocabWord[],
  student: VocabWord[],
): VocabWord[] {
  const seenWords = new Set<string>();
  const seenIds = new Set<string>();
  const out: VocabWord[] = [];
  let idx = 0;
  for (const list of [textbook, additional, student]) {
    for (const item of list) {
      const key = item.word.trim().toLowerCase();
      if (!key || seenWords.has(key) || seenIds.has(item.id)) continue;
      seenWords.add(key);
      seenIds.add(item.id);
      out.push(enrichVocabWord(item, idx));
      idx += 1;
    }
  }
  return out;
}

export function isDuplicateWord(words: VocabWord[], candidateWord: string, excludeId?: string): boolean {
  const target = candidateWord.trim().toLowerCase();
  if (!target) return false;
  return words.some((w) => w.id !== excludeId && w.word.trim().toLowerCase() === target);
}

export function searchVocabulary(
  words: VocabWord[],
  query: string,
  options?: {
    letter?: string;
    category?: WordCategory | 'all';
    difficulty?: DifficultyLevel | 'all';
    source?: SourceCategory | 'all';
  },
): VocabWord[] {
  const q = query.trim().toLowerCase();
  const letter = options?.letter?.toUpperCase() || 'ALL';
  const category = options?.category || 'all';
  const difficulty = options?.difficulty || 'all';
  const source = options?.source || 'all';

  return words.filter((w) => {
    if (letter !== 'ALL' && !w.word.toUpperCase().startsWith(letter)) return false;
    if (category !== 'all' && w.category !== category) return false;
    if (difficulty !== 'all' && w.difficulty !== difficulty) return false;
    if (source !== 'all' && w.sourceType !== source) return false;
    if (!q) return true;

    const haystacks = [
      w.word.toLowerCase(),
      w.hindiMeaning.toLowerCase(),
      w.definition.toLowerCase(),
      w.hindiExplanation.toLowerCase(),
      ...w.synonyms.map((s) => `${s.word} ${s.meaning}`.toLowerCase()),
      ...w.antonyms.map((a) => `${a.word} ${a.meaning}`.toLowerCase()),
      ...w.relatedWords.map((r) => r.toLowerCase()),
    ];
    return haystacks.some((h) => h.includes(q));
  });
}

export function getWordOfTheDay(words: VocabWord[], dateInput?: Date): VocabWord {
  const list = words.length > 0 ? words : TEXTBOOK_WORDS;
  const date = dateInput ?? new Date();
  const key = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  const index = Math.abs(key) % list.length;
  return list[index];
}

export function getAlphabetCounts(words: VocabWord[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (let c = 65; c <= 90; c++) {
    counts[String.fromCharCode(c)] = 0;
  }
  for (const w of words) {
    const first = w.word.trim().charAt(0).toUpperCase();
    if (counts[first] !== undefined) {
      counts[first] += 1;
    }
  }
  return counts;
}

export interface BulkImportResult {
  added: VocabWord[];
  duplicates: string[];
  errors: string[];
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizeDifficulty(val?: string): DifficultyLevel {
  const v = (val || '').toLowerCase().trim();
  if (v === 'basic' || v === 'easy') return 'basic';
  if (v === 'advanced' || v === 'hard') return 'advanced';
  return 'intermediate';
}

function normalizePos(val?: string): PartOfSpeech {
  const v = (val || '').toLowerCase().trim();
  if (v.includes('verb') && v.includes('noun')) return 'Noun / Verb';
  if (v.includes('verb')) return 'Verb';
  if (v.includes('adverb')) return 'Adverb';
  if (v.includes('adj')) return 'Adjective';
  return 'Noun';
}

function normalizeCategory(val?: string): WordCategory {
  const match = ALL_WORD_CATEGORIES.find(
    (c) => c.toLowerCase() === (val || '').toLowerCase().trim(),
  );
  return match ?? 'Quality & Description';
}

export function parseBulkVocabulary(
  rawText: string,
  format: 'json' | 'csv',
  existingWords: VocabWord[],
): BulkImportResult {
  const added: VocabWord[] = [];
  const duplicates: string[] = [];
  const errors: string[] = [];
  const seen = new Set(existingWords.map((w) => w.word.trim().toLowerCase()));

  if (format === 'json') {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return { added: [], duplicates: [], errors: ['Invalid JSON syntax. Please check formatting.'] };
    }

    const items = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { words?: unknown[] }).words)
        ? (parsed as { words: unknown[] }).words
        : null;

    if (!items) {
      return { added: [], duplicates: [], errors: ['JSON must be an array of word objects or { "words": [...] }.'] };
    }

    items.forEach((raw, idx) => {
      if (!raw || typeof raw !== 'object') {
        errors.push(`Row ${idx + 1}: Not a valid object.`);
        return;
      }
      const obj = raw as Record<string, unknown>;
      const word = String(obj.word ?? '').trim();
      if (!word) {
        errors.push(`Row ${idx + 1}: Missing "word" field.`);
        return;
      }
      const key = word.toLowerCase();
      if (seen.has(key)) {
        duplicates.push(word);
        return;
      }
      seen.add(key);

      const parseTermList = (v: unknown) => {
        if (!Array.isArray(v)) {
          return String(v ?? '')
            .split(/[;|,]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .map((term) => ({ word: term, meaning: 'similar/opposite term' }));
        }
        return v
          .map((item) => {
            if (typeof item === 'string') return { word: item.trim(), meaning: '' };
            if (item && typeof item === 'object') {
              const rec = item as Record<string, unknown>;
              return { word: String(rec.word ?? '').trim(), meaning: String(rec.meaning ?? '').trim() };
            }
            return { word: '', meaning: '' };
          })
          .filter((t) => t.word.length > 0);
      };

      const synonyms = parseTermList(obj.synonyms);
      const antonyms = parseTermList(obj.antonyms);
      if (synonyms.length === 0 && antonyms.length === 0) {
        errors.push(`Row ${idx + 1} (${word}): Add at least one synonym or antonym.`);
        return;
      }

      added.push({
        id: `USR-${Date.now()}-${idx}`,
        word,
        hindiMeaning: String(obj.hindiMeaning ?? '').trim() || 'अर्थ जोड़ा जाना शेष',
        synonyms: synonyms.length > 0 ? synonyms : [{ word: word, meaning: '' }],
        antonyms: antonyms.length > 0 ? antonyms : [{ word: `Un${word.toLowerCase()}`, meaning: '' }],
        pronunciation: String(obj.pronunciation ?? `/${word.toLowerCase()}/`).trim(),
        partOfSpeech: normalizePos(String(obj.partOfSpeech ?? 'Adjective')),
        definition: String(obj.definition ?? `Definition for ${word}.`).trim(),
        exampleSentence: String(obj.exampleSentence ?? `Use "${word}" accurately in a sentence.`).trim(),
        exampleHindi: String(obj.exampleHindi ?? '').trim() || 'उदाहरण वाक्य।',
        hindiExplanation: String(obj.hindiExplanation ?? obj.hindiMeaning ?? '').trim() || 'सरल हिंदी व्याख्या।',
        memoryTrick: String(obj.memoryTrick ?? `Associate "${word}" with its synonym.`).trim(),
        relatedWords: Array.isArray(obj.relatedWords)
          ? obj.relatedWords.map((r) => String(r).trim()).filter(Boolean)
          : [],
        difficulty: normalizeDifficulty(String(obj.difficulty ?? 'intermediate')),
        category: normalizeCategory(String(obj.category ?? '')),
        sourceType: 'student',
        sourceReference: String(obj.sourceReference ?? 'Teacher / Custom Import').trim(),
        needsVerification: Boolean(obj.needsVerification),
      });
    });

    return { added, duplicates, errors };
  }

  // CSV format: word,hindiMeaning,synonyms(semicolon),antonyms(semicolon),definition,exampleSentence,difficulty,partOfSpeech,category
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { added: [], duplicates: [], errors: ['CSV input is empty.'] };
  }

  const startIdx = lines[0].toLowerCase().startsWith('word,') ? 1 : 0;
  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const word = (cols[0] || '').trim();
    if (!word) {
      errors.push(`Line ${i + 1}: Missing word.`);
      continue;
    }
    const key = word.toLowerCase();
    if (seen.has(key)) {
      duplicates.push(word);
      continue;
    }
    const synList = (cols[2] || '')
      .split(/[;|]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((w) => ({ word: w, meaning: '' }));
    const antList = (cols[3] || '')
      .split(/[;|]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((w) => ({ word: w, meaning: '' }));

    if (synList.length === 0 || antList.length === 0) {
      errors.push(`Line ${i + 1} (${word}): Provide synonyms and antonyms separated by ';'.`);
      continue;
    }
    seen.add(key);

    added.push({
      id: `USR-${Date.now()}-${i}`,
      word,
      hindiMeaning: cols[1] || 'अर्थ',
      synonyms: synList,
      antonyms: antList,
      pronunciation: `/${word.toLowerCase()}/`,
      partOfSpeech: normalizePos(cols[7]),
      definition: cols[4] || `Meaning of ${word}.`,
      exampleSentence: cols[5] || `Students learned the word ${word} today.`,
      exampleHindi: 'छात्रों ने आज यह नया शब्द सीखा।',
      hindiExplanation: cols[1] || 'सरल हिंदी अर्थ।',
      memoryTrick: `Link ${word} with ${synList[0].word}.`,
      relatedWords: [],
      difficulty: normalizeDifficulty(cols[6]),
      category: normalizeCategory(cols[8]),
      sourceType: 'student',
      sourceReference: 'Teacher CSV Import',
      needsVerification: false,
    });
  }

  return { added, duplicates, errors };
}

export function exportVocabularyToCsv(words: VocabWord[]): string {
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const header = [
    'word',
    'hindiMeaning',
    'synonyms',
    'antonyms',
    'definition',
    'exampleSentence',
    'difficulty',
    'partOfSpeech',
    'category',
    'sourceType',
  ].join(',');
  const rows = words.map((w) =>
    [
      esc(w.word),
      esc(w.hindiMeaning),
      esc(w.synonyms.map((s) => s.word).join('; ')),
      esc(w.antonyms.map((a) => a.word).join('; ')),
      esc(w.definition),
      esc(w.exampleSentence),
      esc(w.difficulty),
      esc(w.partOfSpeech),
      esc(w.category),
      esc(w.sourceType),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}
