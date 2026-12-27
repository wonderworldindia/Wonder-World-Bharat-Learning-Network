import React, { useMemo, useState } from 'react';
import wonderStudioBackground from '../assets/images/bg_wonder_studio_1796905745319.jpg';
import heroWonderWorld from '../assets/images/hero_wonder_world_real_1796905745461.jpg';
import {
  AlertCircle,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  RotateCw,
  Share2,
  Video,
  Volume2,
} from 'lucide-react';
import { LanguageMode, SmartMethodId, StudentProfile, VocabWord } from '../types/vocab';
import { buildRevisionQueue, SRSQuality } from '../utils/srsEngine';
import { voiceController } from '../utils/voiceController';

interface WordStudioViewProps {
  words: VocabWord[];
  selectedWordId: string;
  onSelectWord: (wordId: string) => void;
  profile: StudentProfile;
  languageMode: LanguageMode;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleLearned: (wordId: string) => void;
  onToggleFavourite: (wordId: string) => void;
  onToggleWeak: (wordId: string) => void;
  onRateSRS: (wordId: string, quality: SRSQuality) => void;
  onOpenVideoLesson?: (wordId: string) => void;
}

const SMART_METHODS: { id: SmartMethodId; label: string; shortDesc: string }[] = [
  { id: 'learn-repeat', label: '1. Learn & Repeat', shortDesc: 'Full bilingual card with repetition drill' },
  { id: 'flashcards', label: '2. Flashcards', shortDesc: 'Interactive flip card with memory check' },
  { id: 'listen-remember', label: '3. Listen & Remember', shortDesc: 'Audio-first recall practice' },
  { id: 'read-understand', label: '4. Read & Understand', shortDesc: 'Deep reading with Hindi explanation' },
  { id: 'picture-association', label: '5. Picture Association', shortDesc: 'Visual emblem & mnemonic scene' },
  { id: 'word-family', label: '6. Word Family', shortDesc: 'Synonyms, antonyms & related cluster' },
  { id: 'context-learning', label: '7. Context Learning', shortDesc: 'Fill-in-context interactive sentence' },
  { id: 'daily-revision', label: '8. Daily Revision', shortDesc: 'Prioritized revision queue' },
  { id: 'spaced-repetition', label: '9. Spaced Repetition', shortDesc: 'Smart interval scheduler (Again–Easy)' },
  { id: 'active-recall', label: '10. Active Recall', shortDesc: 'Self-test before revealing answers' },
];

export const WordStudioView: React.FC<WordStudioViewProps> = ({
  words,
  selectedWordId,
  onSelectWord,
  profile,
  languageMode,
  fullscreen,
  onToggleFullscreen,
  onToggleLearned,
  onToggleFavourite,
  onToggleWeak,
  onRateSRS,
  onOpenVideoLesson,
}) => {
  const [activeMethod, setActiveMethod] = useState<SmartMethodId>('learn-repeat');
  const [listFilter, setListFilter] = useState<'all' | 'textbook' | 'unlearned' | 'weak' | 'favourites'>('all');
  const [repeatCount, setRepeatCount] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [recallRevealed, setRecallRevealed] = useState(false);
  const [contextInput, setContextInput] = useState('');
  const [contextChecked, setContextChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [copied, setCopied] = useState(false);

  const revisionQueue = useMemo(
    () => buildRevisionQueue(words, profile.srs, profile.weakWordIds, 20),
    [words, profile.srs, profile.weakWordIds],
  );

  const filteredWords = useMemo(() => {
    if (activeMethod === 'daily-revision' || activeMethod === 'spaced-repetition') {
      return revisionQueue;
    }
    return words.filter((w) => {
      if (listFilter === 'textbook') return w.sourceType === 'textbook';
      if (listFilter === 'unlearned') return !profile.learnedWordIds.includes(w.id);
      if (listFilter === 'weak') return profile.weakWordIds.includes(w.id);
      if (listFilter === 'favourites') return profile.favouriteWordIds.includes(w.id);
      return true;
    });
  }, [activeMethod, listFilter, profile.favouriteWordIds, profile.learnedWordIds, profile.weakWordIds, revisionQueue, words]);

  const activeList = filteredWords.length > 0 ? filteredWords : words;
  const currentIndex = Math.max(
    0,
    activeList.findIndex((w) => w.id === selectedWordId),
  );
  const currentWord = activeList[currentIndex] ?? words[0];

  const isLearned = profile.learnedWordIds.includes(currentWord.id);
  const isFavourite = profile.favouriteWordIds.includes(currentWord.id);
  const isWeak = profile.weakWordIds.includes(currentWord.id);
  const srsInfo = profile.srs[currentWord.id];

  const moveWord = (delta: number) => {
    const nextIdx = (currentIndex + delta + activeList.length) % activeList.length;
    onSelectWord(activeList[nextIdx].id);
    setCardFlipped(false);
    setRecallRevealed(false);
    setRepeatCount(0);
    setContextInput('');
    setContextChecked('idle');
  };

  const handleCopy = async () => {
    const summary = `${currentWord.word} (${currentWord.hindiMeaning})\nSynonyms: ${currentWord.synonyms
      .map((s) => s.word)
      .join(', ')}\nAntonyms: ${currentWord.antonyms.map((a) => a.word).join(', ')}\nExample: ${
      currentWord.exampleSentence
    }\n— WONDER WORLD VOCABULARY MASTER (Guided by Vishwendra Sir)`;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `*WONDER WORLD – VOCABULARY MASTER*\nWord: *${currentWord.word}* (${currentWord.hindiMeaning})\nSynonyms: ${currentWord.synonyms
      .map((s) => s.word)
      .join(', ')}\nAntonyms: ${currentWord.antonyms.map((a) => a.word).join(', ')}\nExample: ${
      currentWord.exampleSentence
    }\nGuided by Vishwendra Sir 6350248088`,
  )}`;

  const maskedExample = currentWord.exampleSentence.replace(
    new RegExp(`\\b${currentWord.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[a-z]*\\b`, 'i'),
    '________',
  );

  return (
    <div className="space-y-6">
      {/* Studio Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Word Learning Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Word {currentIndex + 1} of {activeList.length} · {currentWord.sourceReference}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter study list"
            value={listFilter}
            onChange={(e) => setListFilter(e.target.value as typeof listFilter)}
            className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Words ({words.length})</option>
            <option value="textbook">Chapter 11 Textbook</option>
            <option value="unlearned">Not Yet Learned</option>
            <option value="weak">Weak / Difficult ({profile.weakWordIds.length})</option>
            <option value="favourites">Favourites ({profile.favouriteWordIds.length})</option>
          </select>

          <select
            aria-label="Jump to vocabulary word"
            value={currentWord.id}
            onChange={(e) => {
              onSelectWord(e.target.value);
              setCardFlipped(false);
              setRecallRevealed(false);
              setContextInput('');
              setContextChecked('idle');
            }}
            className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            {activeList.map((w) => (
              <option key={w.id} value={w.id}>
                {w.word} — {w.hindiMeaning}
              </option>
            ))}
          </select>

          {onOpenVideoLesson && (
            <button
              type="button"
              onClick={() => onOpenVideoLesson(currentWord.id)}
              className="min-h-[40px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Video className="w-4 h-4" />
              Watch AI Video
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={fullscreen ? 'Exit fullscreen learning mode' : 'Enter fullscreen learning mode'}
            className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            {fullscreen ? 'Exit Focus' : 'Fullscreen'}
          </button>
        </div>
      </div>

      {/* 10 Smart Learning Methods Selector */}
      <div
        role="tablist"
        aria-label="Smart learning methods"
        className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible sm:flex-wrap pb-1"
      >
        {SMART_METHODS.map((m) => {
          const active = activeMethod === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveMethod(m.id);
                setCardFlipped(false);
                setRecallRevealed(false);
                setContextChecked('idle');
              }}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Interactive Learning Method Stage */}
      {activeMethod === 'flashcards' ? (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="perspective-1000">
            <button
              type="button"
              onClick={() => setCardFlipped((f) => !f)}
              className="w-full min-h-[300px] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 shadow-sm text-center flex flex-col items-center justify-center gap-4 hover:border-blue-400 transition-colors"
            >
              {!cardFlipped ? (
                <>
                  <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    FRONT · Tap card to flip
                  </div>
                  <div className="font-display text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white">
                    {currentWord.word}
                  </div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">
                    {currentWord.partOfSpeech} · {currentWord.pronunciation}
                  </div>
                  <div className="text-xs text-slate-400 inline-flex items-center gap-1 mt-2">
                    <RotateCw className="w-3.5 h-3.5" /> Tap to reveal Hindi meaning, synonyms &amp; antonyms
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    BACK · {currentWord.word}
                  </div>
                  <div className="font-hindi text-2xl font-bold text-blue-700 dark:text-blue-400">
                    {currentWord.hindiMeaning}
                  </div>
                  <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 max-w-lg">
                    {currentWord.definition}
                  </p>
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    <strong className="text-emerald-700 dark:text-emerald-400">Synonyms:</strong>{' '}
                    {currentWord.synonyms.map((s) => s.word).join(', ')}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    <strong className="text-rose-700 dark:text-rose-400">Antonyms:</strong>{' '}
                    {currentWord.antonyms.map((a) => a.word).join(', ')}
                  </div>
                  <div className="text-xs text-violet-700 dark:text-violet-300 font-hindi">
                    Trick: {currentWord.memoryTrick}
                  </div>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {(
              [
                { q: 'again', label: 'Again', cls: 'bg-rose-600 hover:bg-rose-700 text-white' },
                { q: 'hard', label: 'Hard (1d)', cls: 'bg-amber-500 hover:bg-amber-600 text-white' },
                { q: 'good', label: 'Good (3d)', cls: 'bg-blue-600 hover:bg-blue-700 text-white' },
                { q: 'easy', label: 'Easy (7d)', cls: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
              ] as { q: SRSQuality; label: string; cls: string }[]
            ).map((btn) => (
              <button
                key={btn.q}
                type="button"
                onClick={() => {
                  onRateSRS(currentWord.id, btn.q);
                  moveWord(1);
                }}
                className={`min-h-[44px] rounded-xl text-xs font-semibold transition-colors ${btn.cls}`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      ) : activeMethod === 'listen-remember' ? (
        <div className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5">
          <div className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
            Listen &amp; Remember · Audio-First Training
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Click Listen below, repeat the pronunciation aloud, and recall its Hindi meaning &amp; synonyms before revealing.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => voiceController.speak(currentWord.word, 'en')}
              className="min-h-[48px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <Volume2 className="w-5 h-5" /> Listen Word
            </button>
            <button
              type="button"
              onClick={() => voiceController.speak(currentWord.exampleSentence, 'en')}
              className="min-h-[48px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-2"
            >
              <Volume2 className="w-4 h-4 text-cyan-600" /> Listen Example
            </button>
            <button
              type="button"
              onClick={() => setRecallRevealed((r) => !r)}
              className="min-h-[48px] px-5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold inline-flex items-center gap-2"
            >
              {recallRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {recallRevealed ? 'Hide Answer' : 'Reveal Word'}
            </button>
          </div>
          {recallRevealed && (
            <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
                {currentWord.word}
              </div>
              <div className="font-hindi text-lg font-semibold text-blue-700 dark:text-blue-400">
                {currentWord.hindiMeaning}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-300">{currentWord.definition}</div>
            </div>
          )}
        </div>
      ) : activeMethod === 'context-learning' ? (
        <div className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5">
          <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            Context-Based Sentence Challenge
          </div>
          <p className="text-lg font-semibold text-slate-900 dark:text-white leading-relaxed">
            &ldquo;{maskedExample}&rdquo;
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-hindi">
            Hint: {currentWord.hindiMeaning} · Synonym: {currentWord.synonyms[0]?.word}
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={contextInput}
              onChange={(e) => {
                setContextInput(e.target.value);
                setContextChecked('idle');
              }}
              placeholder="Type the missing vocabulary word..."
              aria-label="Type missing word"
              className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 text-sm text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                const ok = contextInput.trim().toLowerCase() === currentWord.word.toLowerCase();
                setContextChecked(ok ? 'correct' : 'wrong');
                onRateSRS(currentWord.id, ok ? 'good' : 'again');
              }}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              Check Answer
            </button>
          </div>
          {contextChecked !== 'idle' && (
            <div
              className={`rounded-xl p-4 text-sm ${
                contextChecked === 'correct'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
              }`}
            >
              {contextChecked === 'correct'
                ? `Correct! "${currentWord.exampleSentence}"`
                : `The right word is "${currentWord.word}". Complete sentence: "${currentWord.exampleSentence}"`}
            </div>
          )}
        </div>
      ) : (
        /* Primary Comprehensive Individual Word Studio Card (supports Learn & Repeat, Read & Understand, Picture Association, Word Family, Daily Revision, Spaced Repetition, Active Recall) */
        <article className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
          {/* Wonder World Scenic Header Banner */}
          <div className="relative overflow-hidden p-6 sm:p-8 bg-gradient-to-r from-slate-950 via-blue-900 to-indigo-800 text-white">
            <img
              src={wonderStudioBackground}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-indigo-950/75 to-blue-950/45"
            />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-cyan-200 flex flex-wrap items-center gap-x-2">
                  <span>{currentWord.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentWord.partOfSpeech}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{currentWord.difficulty}</span>
                  {currentWord.classLevel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{currentWord.classLevel}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{currentWord.category}</span>
                </div>
                {currentWord.examTracks && currentWord.examTracks.length > 0 && (
                  <div className="text-[11px] text-blue-200/90">
                    Exam Relevance: {currentWord.examTracks.join(' · ')}
                  </div>
                )}
                <h2 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight">
                  {currentWord.word}
                </h2>
                <div className="text-sm text-blue-100">{currentWord.pronunciation}</div>
                {languageMode !== 'en' && (activeMethod !== 'active-recall' || recallRevealed) && (
                  <div className="font-hindi text-xl sm:text-2xl font-bold text-cyan-200 pt-1">
                    {currentWord.hindiMeaning}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => voiceController.speak(currentWord.word, 'en')}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-950/45 hover:bg-slate-950/65 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-xs"
                >
                  <Volume2 className="w-4 h-4" /> Listen (EN)
                </button>
                <button
                  type="button"
                  onClick={() => voiceController.speak(currentWord.hindiMeaning, 'hi')}
                  className="min-h-[44px] px-4 rounded-xl bg-slate-950/45 hover:bg-slate-950/65 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-xs font-hindi"
                >
                  <Volume2 className="w-4 h-4" /> सुनें (HI)
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavourite(currentWord.id)}
                  aria-label={isFavourite ? 'Remove from favourites' : 'Save to favourites'}
                  className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors border ${
                    isFavourite
                      ? 'bg-amber-400 border-amber-300 text-slate-900'
                      : 'bg-slate-950/45 hover:bg-slate-950/65 border-white/20 text-white'
                  }`}
                >
                  <Bookmark className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWeak(currentWord.id)}
                  aria-label={isWeak ? 'Remove from difficult words' : 'Mark as difficult word'}
                  className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors border ${
                    isWeak
                      ? 'bg-rose-500 border-rose-400 text-white'
                      : 'bg-slate-950/45 hover:bg-slate-950/65 border-white/20 text-white'
                  }`}
                >
                  <AlertCircle className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Active Recall Gate */}
          {activeMethod === 'active-recall' && !recallRevealed ? (
            <div className="p-8 text-center space-y-4">
              <p className="text-base text-slate-700 dark:text-slate-200 font-medium">
                Active Recall Check: Say the Hindi meaning, 2 synonyms, and 2 antonyms of <strong>{currentWord.word}</strong> aloud before revealing.
              </p>
              <button
                type="button"
                onClick={() => setRecallRevealed(true)}
                className="min-h-[44px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Eye className="w-4 h-4" /> Reveal Full Meaning &amp; Answers
              </button>
            </div>
          ) : (
            <div className="p-6 sm:p-8 space-y-6">
              {/* Method-Specific Highlight Banner */}
              {activeMethod === 'learn-repeat' && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-sm text-slate-700 dark:text-slate-200">
                    <strong>Learn &amp; Repeat Drill:</strong> Listen and speak <strong>{currentWord.word}</strong> 3 times ({repeatCount}/3 done).
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      voiceController.speak(`${currentWord.word}. ${currentWord.definition}`, 'en');
                      setRepeatCount((c) => Math.min(3, c + 1));
                    }}
                    className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Repeat Aloud ({repeatCount}/3)
                  </button>
                </div>
              )}

              {activeMethod === 'picture-association' && (
                <div className="rounded-2xl bg-gradient-to-br from-blue-50 via-indigo-50 to-cyan-50 dark:from-slate-800 dark:to-slate-800/60 border border-blue-200/70 dark:border-slate-700 p-5 flex flex-col sm:flex-row items-center gap-5">
                  <div className="relative w-28 h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-blue-600 to-violet-600 text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                    <img
                      src={heroWonderWorld}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-45"
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-slate-950/55" />
                    <span className="relative z-10 font-display text-3xl font-extrabold">{currentWord.word.slice(0, 2).toUpperCase()}</span>
                    <span className="relative z-10 text-[10px] text-cyan-200 mt-0.5 font-semibold">{currentWord.category.split(' ')[0]}</span>
                  </div>
                  <div className="space-y-1.5 text-center sm:text-left">
                    <div className="text-xs font-semibold text-violet-700 dark:text-violet-400">
                      Wonder World Visual &amp; Mnemonic Association
                    </div>
                    <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white font-hindi">
                      {currentWord.memoryTrick}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Close your eyes for 5 seconds and imagine this scene: &ldquo;{currentWord.exampleSentence}&rdquo;
                    </p>
                  </div>
                </div>
              )}

              {/* Definition & Hindi Explanation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Simple English Definition
                  </h3>
                  <p className="text-base text-slate-900 dark:text-white leading-relaxed font-medium">
                    {currentWord.definition}
                  </p>
                  <button
                    type="button"
                    onClick={() => voiceController.speak(currentWord.definition, 'en')}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Listen to definition
                  </button>
                </div>

                {languageMode !== 'en' && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Hindi Explanation (हिंदी व्याख्या)
                    </h3>
                    <p className="font-hindi text-base text-slate-800 dark:text-slate-200 leading-relaxed">
                      {currentWord.hindiExplanation}
                    </p>
                    <button
                      type="button"
                      onClick={() => voiceController.speak(currentWord.hindiExplanation, 'hi')}
                      className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline inline-flex items-center gap-1 font-hindi"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> हिंदी व्याख्या सुनें
                    </button>
                  </div>
                )}
              </div>

              {/* Synonyms & Antonyms Side-by-Side */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-3">
                  <h3 className="font-display text-base font-bold text-emerald-700 dark:text-emerald-400">
                    Synonyms (समानार्थी शब्द)
                  </h3>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {currentWord.synonyms.map((s) => (
                      <li key={s.word} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white">{s.word}</span>
                          {s.meaning && (
                            <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">— {s.meaning}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label={`Pronounce synonym ${s.word}`}
                          onClick={() => voiceController.speak(s.word, 'en')}
                          className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3">
                  <h3 className="font-display text-base font-bold text-rose-700 dark:text-rose-400">
                    Antonyms (विलोम शब्द)
                  </h3>
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {currentWord.antonyms.map((a) => (
                      <li key={a.word} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white">{a.word}</span>
                          {a.meaning && (
                            <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">— {a.meaning}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label={`Pronounce antonym ${a.word}`}
                          onClick={() => voiceController.speak(a.word, 'en')}
                          className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Example Sentence & Memory Trick */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Example Sentence 1 &amp; Translation
                      </h3>
                      <button
                        type="button"
                        onClick={() => voiceController.speak(currentWord.exampleSentence, 'en')}
                        className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Listen
                      </button>
                    </div>
                    <p className="text-sm sm:text-base text-slate-900 dark:text-white font-medium">
                      &ldquo;{currentWord.exampleSentence}&rdquo;
                    </p>
                    {languageMode !== 'en' && (
                      <p className="font-hindi text-sm text-slate-600 dark:text-slate-300">
                        {currentWord.exampleHindi}
                      </p>
                    )}
                  </div>

                  {currentWord.secondExampleSentence && (
                    <div className="space-y-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Example Sentence 2 &amp; Translation
                        </h4>
                        <button
                          type="button"
                          onClick={() => voiceController.speak(currentWord.secondExampleSentence || '', 'en')}
                          className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Listen
                        </button>
                      </div>
                      <p className="text-sm sm:text-base text-slate-900 dark:text-white font-medium">
                        &ldquo;{currentWord.secondExampleSentence}&rdquo;
                      </p>
                      {languageMode !== 'en' && currentWord.secondExampleHindi && (
                        <p className="font-hindi text-sm text-slate-600 dark:text-slate-300">
                          {currentWord.secondExampleHindi}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Memory Trick &amp; Related Word Family
                  </h3>
                  <p className="font-hindi text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                    {currentWord.memoryTrick}
                  </p>
                  {currentWord.relatedWords.length > 0 && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                      Related Words:{' '}
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {currentWord.relatedWords.join(' · ')}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Spaced Repetition Quick Scheduler when in SRS / Daily Revision */}
              {(activeMethod === 'spaced-repetition' || activeMethod === 'daily-revision') && (
                <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Smart Revision Scheduler</span>
                    <span className="tabular-nums">
                      Interval: {srsInfo?.intervalDays ?? 0}d · Correct: {srsInfo?.correctCount ?? 0} · Missed:{' '}
                      {srsInfo?.wrongCount ?? 0}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRateSRS(currentWord.id, 'again');
                        moveWord(1);
                      }}
                      className="min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                    >
                      Again (Practice Now)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRateSRS(currentWord.id, 'hard');
                        moveWord(1);
                      }}
                      className="min-h-[42px] rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"
                    >
                      Hard (1 Day)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRateSRS(currentWord.id, 'good');
                        moveWord(1);
                      }}
                      className="min-h-[42px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                    >
                      Good (3 Days)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRateSRS(currentWord.id, 'easy');
                        moveWord(1);
                      }}
                      className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      Easy (7+ Days)
                    </button>
                  </div>
                </div>
              )}

              {/* Primary Action Row: I HAVE LEARNED THIS WORD + Share + Copy */}
              <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => onToggleLearned(currentWord.id)}
                  className={`min-h-[48px] px-6 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                    isLearned
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  <CheckCircle2 className="w-5 h-5" />
                  {isLearned ? 'LEARNED · TAP TO UNMARK' : 'I HAVE LEARNED THIS WORD'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 inline-flex items-center gap-1.5"
                  >
                    <Share2 className="w-4 h-4" /> WhatsApp
                  </a>
                </div>
              </div>
            </div>
          )}
        </article>
      )}

      {/* Prev / Next Navigation Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => moveWord(-1)}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
        >
          <ChevronLeft className="w-4 h-4" /> Previous Word
        </button>

        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums hidden sm:block">
          {profile.learnedWordIds.length} of {words.length} words mastered
        </div>

        <button
          type="button"
          onClick={() => moveWord(1)}
          className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 text-sm font-semibold inline-flex items-center gap-1.5"
        >
          Next Word <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
