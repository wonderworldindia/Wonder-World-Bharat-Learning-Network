import { LanguageMode, VocabWord } from '../types/vocab';

export type TutorIntent =
  | 'meaning'
  | 'synonyms'
  | 'antonyms'
  | 'hindi'
  | 'sentence'
  | 'memory'
  | 'test'
  | 'general';

export function detectTutorIntent(question: string): TutorIntent {
  const q = question.toLowerCase();
  if (q.includes('synonym') || q.includes('similar') || q.includes('समानार्थी')) return 'synonyms';
  if (q.includes('antonym') || q.includes('opposite') || q.includes('विलोम')) return 'antonyms';
  if (q.includes('hindi') || q.includes('हिंदी') || q.includes('हिन्दी')) return 'hindi';
  if (q.includes('sentence') || q.includes('example') || q.includes('वाक्य')) return 'sentence';
  if (q.includes('remember') || q.includes('trick') || q.includes('mnemonic') || q.includes('याद')) return 'memory';
  if (q.includes('test') || q.includes('quiz') || q.includes('ask me') || q.includes('परीक्षा')) return 'test';
  if (q.includes('meaning') || q.includes('define') || q.includes('what is') || q.includes('अर्थ')) return 'meaning';
  return 'general';
}

export function findMentionedWord(question: string, words: VocabWord[], selectedWord?: VocabWord): VocabWord | undefined {
  const q = question.toLowerCase();
  for (const w of words) {
    const escaped = w.word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(q)) {
      return w;
    }
  }
  return selectedWord;
}

export function generateOfflineTutorReply(
  question: string,
  words: VocabWord[],
  selectedWord?: VocabWord,
  languageMode: LanguageMode = 'both',
): { reply: string; matchedWord?: VocabWord; intent: TutorIntent } {
  const intent = detectTutorIntent(question);
  const word = findMentionedWord(question, words, selectedWord);

  if (!word) {
    return {
      intent,
      reply:
        'Please pick any word from the Word Selector above (for example: Affection, Diligent, Intrepid, or Prudent) or include a vocabulary word in your question so I can explain its meaning, synonyms, antonyms, Hindi translation, and memory trick!',
    };
  }

  const extraSyns = [...word.synonyms.map((s) => s.word), ...word.relatedWords].slice(0, 5);
  const extraAnts = word.antonyms.map((a) => `${a.word} (${a.meaning})`);

  switch (intent) {
    case 'meaning':
      return {
        intent,
        matchedWord: word,
        reply: [
          `Word: ${word.word} (${word.partOfSpeech}) · ${word.pronunciation}`,
          `English Meaning: ${word.definition}`,
          languageMode !== 'en' ? `Hindi Meaning (हिंदी अर्थ): ${word.hindiMeaning}` : '',
          languageMode !== 'en' ? `Hindi Explanation: ${word.hindiExplanation}` : '',
          `Example: "${word.exampleSentence}"`,
        ]
          .filter(Boolean)
          .join('\n\n'),
      };

    case 'synonyms':
      return {
        intent,
        matchedWord: word,
        reply: [
          `Synonyms (समानार्थी शब्द) for "${word.word}" (${word.hindiMeaning}):`,
          ...word.synonyms.map((s, i) => `${i + 1}. ${s.word} — ${s.meaning}`),
          extraSyns.length > word.synonyms.length
            ? `${word.synonyms.length + 1}. ${extraSyns[word.synonyms.length]} — related vocabulary word`
            : '',
          `Tip: Try replacing "${word.word}" with "${word.synonyms[0]?.word}" in a sentence to lock it into memory!`,
        ]
          .filter(Boolean)
          .join('\n'),
      };

    case 'antonyms':
      return {
        intent,
        matchedWord: word,
        reply: [
          `Antonyms (विलोम शब्द) for "${word.word}" (${word.hindiMeaning}):`,
          ...extraAnts.map((a, i) => `${i + 1}. ${a}`),
          `Contrast Example: "${word.word}" means ${word.hindiMeaning}, while "${word.antonyms[0]?.word}" means the exact opposite!`,
        ].join('\n'),
      };

    case 'hindi':
      return {
        intent,
        matchedWord: word,
        reply: [
          `शब्द: ${word.word} (${word.pronunciation})`,
          `हिंदी अर्थ: ${word.hindiMeaning}`,
          `सरल हिंदी व्याख्या: ${word.hindiExplanation}`,
          `उदाहरण वाक्य: ${word.exampleSentence}`,
          `हिंदी अनुवाद: ${word.exampleHindi}`,
          `याद रखने की ट्रिक: ${word.memoryTrick}`,
        ].join('\n\n'),
      };

    case 'sentence':
      return {
        intent,
        matchedWord: word,
        reply: [
          `Example Sentences for "${word.word}" (${word.partOfSpeech}):`,
          `1. ${word.exampleSentence}`,
          `   हिंदी अनुवाद: ${word.exampleHindi}`,
          `2. In your JNVST exam, remember that "${word.word}" is closely linked to "${word.synonyms[0]?.word}" and opposite to "${word.antonyms[0]?.word}".`,
        ].join('\n\n'),
      };

    case 'memory':
      return {
        intent,
        matchedWord: word,
        reply: [
          `Memory Trick for "${word.word}" (${word.hindiMeaning}):`,
          `Trick: ${word.memoryTrick}`,
          `Quick Pair Anchor: ${word.word} ≈ ${word.synonyms[0]?.word} | ${word.word} ≠ ${word.antonyms[0]?.word}`,
          `Say it aloud 3 times (${word.pronunciation}) and picture the example: "${word.exampleSentence}"`,
        ].join('\n\n'),
      };

    case 'test':
      return {
        intent,
        matchedWord: word,
        reply: [
          `Quick Mini-Test on "${word.word}":`,
          `Q1. Which word is a SYNONYM of "${word.word}"?`,
          `   A) ${word.antonyms[0]?.word ?? 'Opposite'}   B) ${word.synonyms[0]?.word ?? 'Similar'}   C) ${word.antonyms[1]?.word ?? 'Reverse'}   D) None`,
          `Q2. Fill in the blank: "${word.exampleSentence.replace(new RegExp(word.word, 'i'), '________')}"`,
          `---`,
          `Answer Key: Q1 → B (${word.synonyms[0]?.word}), Q2 → ${word.word} (${word.hindiMeaning}).`,
        ].join('\n'),
      };

    default:
      return {
        intent,
        matchedWord: word,
        reply: [
          `Complete Study Guide for "${word.word}" (${word.partOfSpeech})`,
          `Pronunciation: ${word.pronunciation}`,
          `Hindi Meaning: ${word.hindiMeaning}`,
          `Definition: ${word.definition}`,
          `Synonyms: ${word.synonyms.map((s) => s.word).join(', ')}`,
          `Antonyms: ${word.antonyms.map((a) => a.word).join(', ')}`,
          `Example: "${word.exampleSentence}" (${word.exampleHindi})`,
          `Memory Trick: ${word.memoryTrick}`,
        ].join('\n'),
      };
  }
}
