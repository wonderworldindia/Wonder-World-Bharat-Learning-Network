import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Eye,
  Gamepad2,
  Headphones,
  Languages,
  Layers,
  RefreshCw,
  Shuffle,
  Volume2,
  Zap,
} from 'lucide-react';
import { GameId, StudentProfile, ViewId, VocabWord } from '../types/vocab';
import { voiceController } from '../utils/voiceController';

type LabToolId =
  | 'hi-to-en'
  | 'en-to-hi'
  | 'memory-trainer'
  | 'sentence-builder'
  | 'word-family'
  | 'listen-learn'
  | 'difficult-notebook';

interface AdvancedLearningLabProps {
  words: VocabWord[];
  profile: StudentProfile;
  onOpenWordInStudio: (wordId: string) => void;
  onNavigate: (view: ViewId) => void;
  onLaunchGame: (gameId: GameId) => void;
  onToggleWeak: (wordId: string) => void;
  onMarkLearned: (wordId: string) => void;
}

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export const AdvancedLearningLab: React.FC<AdvancedLearningLabProps> = ({
  words,
  profile,
  onOpenWordInStudio,
  onNavigate,
  onLaunchGame,
  onToggleWeak,
  onMarkLearned,
}) => {
  const [activeTool, setActiveTool] = useState<LabToolId>('hi-to-en');

  // Shared drill state for Hindi->English & English->Hindi
  const [drillWord, setDrillWord] = useState<VocabWord>(() => words[0]);
  const [drillOptions, setDrillOptions] = useState<VocabWord[]>([]);
  const [drillSelectedId, setDrillSelectedId] = useState<string | null>(null);
  const [drillScore, setDrillScore] = useState({ correct: 0, total: 0 });

  // Memory Trainer state (timed peek & recall)
  const [memoryWord, setMemoryWord] = useState<VocabWord>(() => words[Math.min(5, words.length - 1)]);
  const [memoryPhase, setMemoryPhase] = useState<'peek' | 'recall' | 'revealed'>('peek');
  const [peekSeconds, setPeekSeconds] = useState(5);
  const [memoryStats, setMemoryStats] = useState({ remembered: 0, reviewed: 0 });

  // Sentence Builder state
  const [sentenceWord, setSentenceWord] = useState<VocabWord>(() => words[Math.min(10, words.length - 1)]);
  const [scrambledTokens, setScrambledTokens] = useState<{ id: number; text: string }[]>([]);
  const [pickedTokenIds, setPickedTokenIds] = useState<number[]>([]);
  const [sentenceResult, setSentenceResult] = useState<'idle' | 'correct' | 'wrong'>('idle');

  // Word Family Explorer state
  const [familyQuery, setFamilyQuery] = useState('');
  const [familySelectedId, setFamilySelectedId] = useState<string>(words[0]?.id ?? '');

  // Listen & Learn dictation state
  const [dictationWord, setDictationWord] = useState<VocabWord>(() => words[Math.min(15, words.length - 1)]);
  const [dictationInput, setDictationInput] = useState('');
  const [dictationState, setDictationState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [dictationSlow, setDictationSlow] = useState(false);

  const loadNewBilingualDrill = () => {
    const sample = pickRandom(words, 4);
    const target = sample[0] ?? words[0];
    setDrillWord(target);
    setDrillOptions(pickRandom(sample, sample.length));
    setDrillSelectedId(null);
  };

  const loadNewSentence = () => {
    const candidates = words.filter((w) => {
      const tokenCount = w.exampleSentence.trim().split(/\s+/).length;
      return tokenCount >= 5 && tokenCount <= 12;
    });
    const chosen = (candidates.length > 0 ? candidates : words)[
      Math.floor(Math.random() * (candidates.length > 0 ? candidates.length : words.length))
    ];
    const tokens = chosen.exampleSentence
      .trim()
      .split(/\s+/)
      .map((text, idx) => ({ id: idx, text }));
    setSentenceWord(chosen);
    setScrambledTokens(pickRandom(tokens, tokens.length));
    setPickedTokenIds([]);
    setSentenceResult('idle');
  };

  const loadNewMemoryCard = () => {
    const chosen = words[Math.floor(Math.random() * words.length)];
    setMemoryWord(chosen);
    setMemoryPhase('peek');
    setPeekSeconds(5);
  };

  const loadNewDictation = () => {
    const chosen = words[Math.floor(Math.random() * words.length)];
    setDictationWord(chosen);
    setDictationInput('');
    setDictationState('idle');
  };

  useEffect(() => {
    loadNewBilingualDrill();
    loadNewSentence();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Countdown for Memory Trainer peek phase
  useEffect(() => {
    if (activeTool !== 'memory-trainer' || memoryPhase !== 'peek') return;
    if (peekSeconds <= 0) {
      setMemoryPhase('recall');
      return;
    }
    const timer = window.setTimeout(() => setPeekSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [activeTool, memoryPhase, peekSeconds]);

  const familyMatches = useMemo(() => {
    const q = familyQuery.trim().toLowerCase();
    if (!q) return words.slice(0, 24);
    return words
      .filter(
        (w) =>
          w.word.toLowerCase().includes(q) ||
          w.hindiMeaning.includes(familyQuery.trim()) ||
          w.synonyms.some((s) => s.word.toLowerCase().includes(q)),
      )
      .slice(0, 24);
  }, [words, familyQuery]);

  const activeFamilyWord = useMemo(
    () => words.find((w) => w.id === familySelectedId) ?? familyMatches[0] ?? words[0],
    [words, familySelectedId, familyMatches],
  );

  const difficultWords = useMemo(
    () => words.filter((w) => profile.weakWordIds.includes(w.id)),
    [words, profile.weakWordIds],
  );

  const builtSentence = pickedTokenIds
    .map((id) => scrambledTokens.find((t) => t.id === id)?.text ?? '')
    .join(' ');

  return (
    <div className="space-y-6">
      {/* 5 Quick Launchers to Core Studio & Speed/Matching Tools */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {(
          [
            {
              label: 'Smart Flashcards',
              sub: 'Flip & SRS rate',
              icon: <Layers className="w-4 h-4 text-blue-600" />,
              action: () => onNavigate('studio'),
            },
            {
              label: 'Spaced Repetition',
              sub: 'Smart intervals',
              icon: <Brain className="w-4 h-4 text-violet-600" />,
              action: () => onNavigate('studio'),
            },
            {
              label: 'Vocabulary Speed Test',
              sub: '60s rapid quiz',
              icon: <Zap className="w-4 h-4 text-amber-500" />,
              action: () => onLaunchGame('speed-challenge'),
            },
            {
              label: 'Synonym Matching',
              sub: 'Pair similar words',
              icon: <Gamepad2 className="w-4 h-4 text-emerald-600" />,
              action: () => onLaunchGame('synonym-match'),
            },
            {
              label: 'Antonym Matching',
              sub: 'Pair opposite words',
              icon: <Shuffle className="w-4 h-4 text-rose-600" />,
              action: () => onLaunchGame('antonym-match'),
            },
          ] as { label: string; sub: string; icon: React.ReactNode; action: () => void }[]
        ).map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            className="text-left rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 hover:border-blue-400 transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              {item.icon}
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">{item.label}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.sub}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Interactive Lab Selector */}
      <div role="tablist" aria-label="Advanced learning lab tools" className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'hi-to-en', label: 'Hindi → English Challenge', icon: <Languages className="w-3.5 h-3.5" /> },
            { id: 'en-to-hi', label: 'English → Hindi Challenge', icon: <Languages className="w-3.5 h-3.5" /> },
            { id: 'memory-trainer', label: 'Word Memory Trainer', icon: <Brain className="w-3.5 h-3.5" /> },
            { id: 'sentence-builder', label: 'Sentence Builder', icon: <BookOpen className="w-3.5 h-3.5" /> },
            { id: 'word-family', label: 'Word Family Explorer', icon: <Layers className="w-3.5 h-3.5" /> },
            { id: 'listen-learn', label: 'Listen & Learn Dictation', icon: <Headphones className="w-3.5 h-3.5" /> },
            { id: 'difficult-notebook', label: `Difficult Notebook (${difficultWords.length})`, icon: <AlertCircle className="w-3.5 h-3.5" /> },
          ] as { id: LabToolId; label: string; icon: React.ReactNode }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTool === t.id}
            onClick={() => {
              setActiveTool(t.id);
              if (t.id === 'hi-to-en' || t.id === 'en-to-hi') {
                setDrillSelectedId(null);
              }
            }}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              activeTool === t.id
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* TOOL 1 & 2: Hindi -> English & English -> Hindi Challenges */}
      {(activeTool === 'hi-to-en' || activeTool === 'en-to-hi') && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {activeTool === 'hi-to-en'
                  ? 'Hindi → English Vocabulary Challenge'
                  : 'English → Hindi Vocabulary Challenge'}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Bilingual recall across all {words.length} unique vocabulary words.
              </p>
            </div>
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
              Score: {drillScore.correct} / {drillScore.total}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-6 text-center space-y-2">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {activeTool === 'hi-to-en'
                ? 'Choose the correct English word for this Hindi meaning:'
                : 'Choose the correct Hindi meaning for this English word:'}
            </div>
            <div
              className={`font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white ${
                activeTool === 'hi-to-en' ? 'font-hindi' : ''
              }`}
            >
              {activeTool === 'hi-to-en' ? drillWord.hindiMeaning : drillWord.word}
            </div>
            <div className="flex items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>{drillWord.partOfSpeech} · {drillWord.classLevel ?? 'Class 9'}</span>
              {activeTool === 'en-to-hi' && (
                <button
                  type="button"
                  onClick={() => voiceController.speak(drillWord.word, 'en')}
                  className="text-blue-600 dark:text-blue-400 font-semibold inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Listen
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {drillOptions.map((opt) => {
              const isPicked = drillSelectedId === opt.id;
              const isRight = opt.id === drillWord.id;
              let cls =
                'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400 text-slate-900 dark:text-white';
              if (drillSelectedId) {
                if (isRight) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                else if (isPicked) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200';
                else cls = 'border-slate-200 dark:border-slate-800 opacity-55 text-slate-500';
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(drillSelectedId)}
                  onClick={() => {
                    setDrillSelectedId(opt.id);
                    setDrillScore((s) => ({
                      correct: s.correct + (opt.id === drillWord.id ? 1 : 0),
                      total: s.total + 1,
                    }));
                  }}
                  className={`min-h-[54px] px-4 py-3 rounded-2xl border text-left font-bold text-sm transition-colors ${
                    activeTool === 'en-to-hi' ? 'font-hindi' : ''
                  } ${cls}`}
                >
                  {activeTool === 'hi-to-en' ? opt.word : opt.hindiMeaning}
                </button>
              );
            })}
          </div>

          {drillSelectedId && (
            <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-700 dark:text-slate-200 space-y-1">
                <div>
                  <strong>{drillWord.word}</strong> ({drillWord.hindiMeaning}) — {drillWord.definition}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  Synonyms: {drillWord.synonyms.map((s) => s.word).join(', ')}
                </div>
              </div>
              <button
                type="button"
                onClick={loadNewBilingualDrill}
                className="min-h-[40px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold whitespace-nowrap shrink-0"
              >
                Next Word →
              </button>
            </div>
          )}
        </div>
      )}

      {/* TOOL 3: Word Memory Trainer */}
      {activeTool === 'memory-trainer' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Word Memory Trainer (5-Second Visual Lock)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Memorize the word, meaning, synonyms, and trick in 5 seconds, then recall from memory.
              </p>
            </div>
            <div className="text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
              Remembered: {memoryStats.remembered}/{memoryStats.reviewed}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 p-6 text-center space-y-3">
            <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
              {memoryPhase === 'peek'
                ? `MEMORIZE NOW · Hiding in ${peekSeconds}s`
                : memoryPhase === 'recall'
                  ? 'RECALL PHASE · Say the Hindi meaning, 2 synonyms & 2 antonyms aloud!'
                  : 'ANSWER REVEALED · Rate your recall below'}
            </div>

            <div className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              {memoryWord.word}
            </div>

            {memoryPhase !== 'recall' ? (
              <div className="space-y-2 max-w-xl mx-auto">
                <div className="font-hindi text-xl font-bold text-blue-700 dark:text-blue-400">
                  {memoryWord.hindiMeaning}
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200">{memoryWord.definition}</p>
                <div className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                  Synonyms: {memoryWord.synonyms.map((s) => s.word).join(', ')}
                </div>
                <div className="text-xs text-rose-700 dark:text-rose-400 font-semibold">
                  Antonyms: {memoryWord.antonyms.map((a) => a.word).join(', ')}
                </div>
                <div className="text-xs text-violet-700 dark:text-violet-300 font-hindi">
                  Memory Trick: {memoryWord.memoryTrick}
                </div>
              </div>
            ) : (
              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => setMemoryPhase('revealed')}
                  className="min-h-[44px] px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold inline-flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" /> Reveal &amp; Check My Recall
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {memoryPhase === 'peek' && (
              <button
                type="button"
                onClick={() => setMemoryPhase('recall')}
                className="min-h-[42px] px-5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
              >
                Ready — Hide Early &amp; Test Me
              </button>
            )}
            {memoryPhase === 'revealed' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onMarkLearned(memoryWord.id);
                    setMemoryStats((s) => ({ remembered: s.remembered + 1, reviewed: s.reviewed + 1 }));
                    loadNewMemoryCard();
                  }}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> I Remembered It!
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!profile.weakWordIds.includes(memoryWord.id)) onToggleWeak(memoryWord.id);
                    setMemoryStats((s) => ({ ...s, reviewed: s.reviewed + 1 }));
                    loadNewMemoryCard();
                  }}
                  className="min-h-[44px] px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                >
                  Add to Difficult Notebook &amp; Next
                </button>
              </>
            )}
            <button
              type="button"
              onClick={loadNewMemoryCard}
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Skip Word
            </button>
          </div>
        </div>
      )}

      {/* TOOL 4: Sentence Builder */}
      {activeTool === 'sentence-builder' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Interactive Sentence Builder
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tap the scrambled words in the right order to form an accurate sentence for{' '}
                <strong className="text-slate-900 dark:text-white">{sentenceWord.word}</strong> ({sentenceWord.hindiMeaning}).
              </p>
            </div>
            <button
              type="button"
              onClick={loadNewSentence}
              className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> New Sentence
            </button>
          </div>

          <div className="rounded-2xl bg-blue-50/70 dark:bg-slate-800/70 border border-blue-200/70 dark:border-slate-700 p-4 space-y-1">
            <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">Hindi Meaning Hint</div>
            <div className="font-hindi text-sm text-slate-800 dark:text-slate-200">{sentenceWord.exampleHindi}</div>
          </div>

          {/* Assembled drop zone */}
          <div className="min-h-[68px] rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-3.5 flex flex-wrap gap-2 items-center">
            {pickedTokenIds.length === 0 ? (
              <span className="text-xs text-slate-400">Tap words below to build the sentence here...</span>
            ) : (
              pickedTokenIds.map((id) => {
                const tok = scrambledTokens.find((t) => t.id === id);
                if (!tok) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setPickedTokenIds((prev) => prev.filter((x) => x !== id));
                      setSentenceResult('idle');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
                  >
                    {tok.text}
                  </button>
                );
              })
            )}
          </div>

          {/* Available scrambled tokens */}
          <div className="flex flex-wrap gap-2">
            {scrambledTokens.map((tok) => {
              const used = pickedTokenIds.includes(tok.id);
              return (
                <button
                  key={tok.id}
                  type="button"
                  disabled={used}
                  onClick={() => {
                    setPickedTokenIds((prev) => [...prev, tok.id]);
                    setSentenceResult('idle');
                  }}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                    used
                      ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-400'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {tok.text}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={pickedTokenIds.length !== scrambledTokens.length}
              onClick={() => {
                const ok = builtSentence.trim() === sentenceWord.exampleSentence.trim();
                setSentenceResult(ok ? 'correct' : 'wrong');
                if (ok) voiceController.speak(sentenceWord.exampleSentence, 'en');
              }}
              className="min-h-[42px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold"
            >
              Check Sentence
            </button>
            <button
              type="button"
              onClick={() => {
                setPickedTokenIds([]);
                setSentenceResult('idle');
              }}
              className="min-h-[42px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              Clear
            </button>
          </div>

          {sentenceResult !== 'idle' && (
            <div
              className={`rounded-2xl p-4 text-xs font-semibold ${
                sentenceResult === 'correct'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
              }`}
            >
              {sentenceResult === 'correct'
                ? `Excellent! "${sentenceWord.exampleSentence}"`
                : `Almost! Correct sentence: "${sentenceWord.exampleSentence}"`}
            </div>
          )}
        </div>
      )}

      {/* TOOL 5: Word Family Explorer */}
      {activeTool === 'word-family' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <label htmlFor="wf-search" className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Search Word Family ({words.length} words)
            </label>
            <input
              id="wf-search"
              type="text"
              value={familyQuery}
              onChange={(e) => setFamilyQuery(e.target.value)}
              placeholder="Type English or Hindi word..."
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-white"
            />
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {familyMatches.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setFamilySelectedId(w.id)}
                  className={`w-full py-2.5 px-2 text-left flex items-center justify-between text-xs rounded-lg ${
                    activeFamilyWord?.id === w.id
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{w.word}</span>
                  <span className="font-hindi text-[11px] text-slate-500">{w.hindiMeaning.split(',')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          {activeFamilyWord && (
            <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {activeFamilyWord.classLevel ?? 'Class 9'} · {activeFamilyWord.partOfSpeech} · {activeFamilyWord.category}
                  </div>
                  <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {activeFamilyWord.word}
                  </h2>
                  <div className="font-hindi text-lg font-bold text-indigo-700 dark:text-indigo-400">
                    {activeFamilyWord.hindiMeaning}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => voiceController.speak(activeFamilyWord.word, 'en')}
                    className="min-h-[40px] px-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" /> Pronounce
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenWordInStudio(activeFamilyWord.id)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
                  >
                    Open in Studio
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Synonyms Family</div>
                  <ul className="text-xs text-slate-800 dark:text-slate-200 space-y-1">
                    {activeFamilyWord.synonyms.map((s) => (
                      <li key={s.word}>• {s.word}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-rose-700 dark:text-rose-400">Antonyms Family</div>
                  <ul className="text-xs text-slate-800 dark:text-slate-200 space-y-1">
                    {activeFamilyWord.antonyms.map((a) => (
                      <li key={a.word}>• {a.word}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 p-4 space-y-1.5">
                  <div className="text-xs font-bold text-violet-700 dark:text-violet-400">Related Derivatives</div>
                  <ul className="text-xs text-slate-800 dark:text-slate-200 space-y-1">
                    {(activeFamilyWord.relatedWords.length > 0
                      ? activeFamilyWord.relatedWords
                      : [activeFamilyWord.word, `${activeFamilyWord.word}s`]).map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <p className="text-slate-800 dark:text-slate-200">
                  <strong>Example 1:</strong> {activeFamilyWord.exampleSentence}
                </p>
                {activeFamilyWord.secondExampleSentence && (
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong>Example 2:</strong> {activeFamilyWord.secondExampleSentence}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TOOL 6: Listen & Learn Dictation */}
      {activeTool === 'listen-learn' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-5 max-w-2xl mx-auto text-center">
          <div className="text-xs font-bold text-cyan-700 dark:text-cyan-400">
            Listen &amp; Learn Spelling Dictation
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Listen to the pronunciation and Hindi clue, then type the exact English spelling.
          </p>
          <div className="font-hindi text-lg font-bold text-blue-700 dark:text-blue-400">
            Clue: {dictationWord.hindiMeaning}
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                voiceController.setRate(dictationSlow ? 0.65 : 0.95);
                voiceController.speak(dictationWord.word, 'en');
              }}
              className="min-h-[46px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center gap-2"
            >
              <Volume2 className="w-5 h-5" /> Play Word Audio
            </button>
            <button
              type="button"
              onClick={() => setDictationSlow((s) => !s)}
              className="min-h-[46px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
            >
              Speed: {dictationSlow ? 'Slow (0.65x)' : 'Normal (0.95x)'}
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto">
            <input
              type="text"
              value={dictationInput}
              onChange={(e) => {
                setDictationInput(e.target.value);
                setDictationState('idle');
              }}
              placeholder="Type exact English spelling..."
              aria-label="Dictation word spelling"
              className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 text-sm text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                const ok = dictationInput.trim().toLowerCase() === dictationWord.word.toLowerCase();
                setDictationState(ok ? 'correct' : 'wrong');
              }}
              className="min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold"
            >
              Check
            </button>
          </div>
          {dictationState !== 'idle' && (
            <div
              className={`rounded-2xl p-4 text-xs font-semibold space-y-2 ${
                dictationState === 'correct'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
              }`}
            >
              <div>
                {dictationState === 'correct'
                  ? `Spot on! "${dictationWord.word}" — ${dictationWord.definition}`
                  : `Correct spelling is "${dictationWord.word}" (${dictationWord.pronunciation}).`}
              </div>
              <button
                type="button"
                onClick={loadNewDictation}
                className="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
              >
                Next Dictation Word →
              </button>
            </div>
          )}
        </div>
      )}

      {/* TOOL 7: Difficult Word Notebook */}
      {activeTool === 'difficult-notebook' && (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-500" /> Difficult Word Notebook ({difficultWords.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Every word marked difficult or missed in tests is collected here until you master it.
              </p>
            </div>
          </div>

          {difficultWords.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Your Difficult Word Notebook is completely clear!
              </p>
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="min-h-[40px] px-4 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                Explore Words in Studio
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {difficultWords.map((w) => (
                <div key={w.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {w.word}{' '}
                      <span className="font-hindi text-sm font-semibold text-blue-700 dark:text-blue-400 ml-1">
                        ({w.hindiMeaning})
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Syn: {w.synonyms.map((s) => s.word).join(', ')} · Ant: {w.antonyms.map((a) => a.word).join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={`Listen to ${w.word}`}
                      onClick={() => voiceController.speak(w.word, 'en')}
                      className="min-h-[36px] min-w-[36px] rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenWordInStudio(w.id)}
                      className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                    >
                      Study
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onMarkLearned(w.id);
                        onToggleWeak(w.id);
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Mark Mastered
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
