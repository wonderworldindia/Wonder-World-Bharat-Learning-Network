import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { BankQuestion, GameId, StudentProfile, VocabWord } from '../types/vocab';
import { selectDailyChallengeQuestions } from '../data/questionBank';
import {
  buildMissingLetterRound,
  buildOddOneOutRound,
  buildWordPuzzleRound,
  buildWordSortingRound,
  MissingLetterRound,
  OddOneOutRound,
  WordPuzzleRound,
  WordSortingRound,
} from '../utils/gameEngine';
import { generateMatchPairs, generatePracticeQuestions, shuffleArray } from '../utils/quizEngine';
import { soundFx } from '../utils/soundEffects';

interface GamesViewProps {
  words: VocabWord[];
  questionBank: BankQuestion[];
  profile: StudentProfile;
  initialGameId?: GameId | null;
  onClearInitialGame?: () => void;
  onCompleteGame: (payload: {
    gameId: GameId;
    score: number;
    maxScore: number;
    starsEarned: number;
    coinsEarned: number;
    isDailyChallenge?: boolean;
    completedDailyQuestionIds?: string[];
    missedDailyQuestionIds?: string[];
    clearedDailyQuestionIds?: string[];
  }) => void;
}

const GAME_CATALOG: { id: GameId; code: string; title: string; subtitle: string; timeSec: number }[] = [
  { id: 'synonym-match', code: 'A', title: 'Synonym Matching', subtitle: 'Pair words with their closest synonyms', timeSec: 90 },
  { id: 'antonym-match', code: 'B', title: 'Antonym Matching', subtitle: 'Connect words to their exact opposites', timeSec: 90 },
  { id: 'word-to-meaning', code: 'C', title: 'Word-to-Meaning Match', subtitle: 'Match English words with Hindi meanings', timeSec: 90 },
  { id: 'meaning-to-word', code: 'D', title: 'Meaning-to-Word Sprint', subtitle: 'Pick the word matching the meaning clue', timeSec: 75 },
  { id: 'missing-letters', code: 'E', title: 'Missing Letters', subtitle: 'Complete the hidden letters in the word', timeSec: 120 },
  { id: 'word-puzzle', code: 'F', title: 'Word Puzzle', subtitle: 'Unscramble letter tiles to form the word', timeSec: 120 },
  { id: 'odd-one-out', code: 'G', title: 'Odd One Out', subtitle: 'Spot the antonym hiding among 3 synonyms', timeSec: 90 },
  { id: 'word-sorting', code: 'H', title: 'Word Sorting', subtitle: 'Sort words into Synonym or Antonym buckets', timeSec: 90 },
  { id: 'speed-challenge', code: 'I', title: 'Speed Challenge', subtitle: '60-second rapid-fire vocabulary blitz', timeSec: 60 },
  { id: 'daily-challenge', code: 'J', title: 'Daily Vocabulary Challenge', subtitle: 'Fresh daily challenge with bonus rewards', timeSec: 120 },
];

export const GamesView: React.FC<GamesViewProps> = ({
  words,
  questionBank,
  profile,
  initialGameId = null,
  onClearInitialGame,
  onCompleteGame,
}) => {
  const [activeGame, setActiveGame] = useState<GameId | null>(initialGameId);
  const [score, setScore] = useState(0);
  const [maxScore, setMaxScore] = useState(100);
  const [timeLeft, setTimeLeft] = useState(90);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [roundIdx, setRoundIdx] = useState(0);
  const [combo, setCombo] = useState(0);
  const [dailyRevisionMode, setDailyRevisionMode] = useState(false);
  const [sessionCompletedQIds, setSessionCompletedQIds] = useState<string[]>([]);
  const [sessionMissedQIds, setSessionMissedQIds] = useState<string[]>([]);
  const [sessionClearedQIds, setSessionClearedQIds] = useState<string[]>([]);

  // Pair matching state (A, B, C)
  const [pairRows, setPairRows] = useState<{ id: string; word: string; match: string; hindiHint: string }[]>([]);
  const [shuffledRight, setShuffledRight] = useState<{ id: string; text: string }[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);

  // Quiz-style game state (D, I, J)
  const [quizRounds, setQuizRounds] = useState<
    { id?: string; tag?: string; prompt: string; hindiHint: string; options: string[]; answer: string; explanation: string }[]
  >([]);

  // Missing letters state (E)
  const [missingRounds, setMissingRounds] = useState<MissingLetterRound[]>([]);
  const [missingGuess, setMissingGuess] = useState('');

  // Word puzzle state (F)
  const [puzzleRounds, setPuzzleRounds] = useState<WordPuzzleRound[]>([]);
  const [pickedTileIndices, setPickedTileIndices] = useState<number[]>([]);

  // Odd one out state (G)
  const [oddRounds, setOddRounds] = useState<OddOneOutRound[]>([]);

  // Word sorting state (H)
  const [sortRounds, setSortRounds] = useState<WordSortingRound[]>([]);
  const [sortItemIdx, setSortItemIdx] = useState(0);

  const missedDailyQuestions = useMemo(() => {
    const missSet = new Set(profile.dailyMissedQuestionIds ?? []);
    return questionBank.filter((q) => missSet.has(q.id));
  }, [questionBank, profile.dailyMissedQuestionIds]);

  const startDailyMistakeRevision = () => {
    if (missedDailyQuestions.length === 0) return;
    setDailyRevisionMode(true);
    setActiveGame('daily-challenge');
    setScore(0);
    setTimeLeft(180);
    setFinished(false);
    setFeedback(null);
    setHintUsed(false);
    setRoundIdx(0);
    setCombo(0);
    setSessionCompletedQIds([]);
    setSessionMissedQIds([]);
    setSessionClearedQIds([]);
    const deck = missedDailyQuestions.slice(0, 10);
    setQuizRounds(
      deck.map((q) => ({
        id: q.id,
        tag: q.topicLabel,
        prompt: q.prompt,
        hindiHint: q.promptHindi,
        options: [...q.options],
        answer: q.correctAnswer,
        explanation: `${q.explanationEn} (${q.explanationHi})`,
      })),
    );
    setMaxScore(deck.length * 15);
  };

  const startGame = (gameId: GameId) => {
    const meta = GAME_CATALOG.find((g) => g.id === gameId)!;
    setDailyRevisionMode(false);
    setActiveGame(gameId);
    setScore(0);
    setTimeLeft(gameId === 'daily-challenge' ? 180 : meta.timeSec);
    setFinished(false);
    setFeedback(null);
    setHintUsed(false);
    setRoundIdx(0);
    setCombo(0);
    setSessionCompletedQIds([]);
    setSessionMissedQIds([]);
    setSessionClearedQIds([]);
    setSelectedLeftId(null);
    setMatchedIds([]);
    setMissingGuess('');
    setPickedTileIndices([]);
    setSortItemIdx(0);

    if (gameId === 'synonym-match' || gameId === 'antonym-match' || gameId === 'word-to-meaning') {
      const mType = gameId === 'synonym-match' ? 'synonym' : gameId === 'antonym-match' ? 'antonym' : 'meaning';
      const pairs = generateMatchPairs(words, 6, mType);
      setPairRows(pairs);
      setShuffledRight(shuffleArray(pairs.map((p) => ({ id: p.id, text: p.match }))));
      setMaxScore(pairs.length * 20);
    } else if (gameId === 'meaning-to-word') {
      const chosen = shuffleArray(words).slice(0, 8);
      const rounds = chosen.map((w) => {
        const distractors = shuffleArray(words.filter((o) => o.id !== w.id))
          .slice(0, 3)
          .map((o) => o.word);
        return {
          prompt: w.definition,
          hindiHint: w.hindiMeaning,
          options: shuffleArray([w.word, ...distractors]),
          answer: w.word,
          explanation: `${w.word} (${w.hindiMeaning}) — ${w.definition}`,
        };
      });
      setQuizRounds(rounds);
      setMaxScore(rounds.length * 15);
    } else if (gameId === 'missing-letters') {
      const rounds = shuffleArray(words).slice(0, 6).map((w) => buildMissingLetterRound(w));
      setMissingRounds(rounds);
      setMaxScore(rounds.length * 20);
    } else if (gameId === 'word-puzzle') {
      const rounds = shuffleArray(words)
        .filter((w) => w.word.length <= 10)
        .slice(0, 6)
        .map((w) => buildWordPuzzleRound(w));
      setPuzzleRounds(rounds);
      setMaxScore(rounds.length * 20);
    } else if (gameId === 'odd-one-out') {
      const rounds = shuffleArray(words).slice(0, 8).map((w) => buildOddOneOutRound(w, words));
      setOddRounds(rounds);
      setMaxScore(rounds.length * 15);
    } else if (gameId === 'word-sorting') {
      const rounds = shuffleArray(words).slice(0, 3).map((w) => buildWordSortingRound(w));
      setSortRounds(rounds);
      const totalItems = rounds.reduce((acc, r) => acc + r.items.length, 0);
      setMaxScore(totalItems * 10);
    } else if (gameId === 'speed-challenge') {
      const qs = generatePracticeQuestions(words, 'mixed', 25);
      setQuizRounds(
        qs.map((q) => ({
          prompt: q.prompt,
          hindiHint: q.promptHindi ?? '',
          options: q.options,
          answer: q.correctAnswer,
          explanation: q.explanationEn,
        })),
      );
      setMaxScore(250);
    } else if (gameId === 'daily-challenge') {
      // V2 Daily Challenge: 10 fresh questions (5 Synonyms + 5 Antonyms), avoiding completed daily question IDs
      const dailyQs = selectDailyChallengeQuestions(
        questionBank,
        profile.completedDailyQuestionIds ?? [],
      );
      setQuizRounds(
        dailyQs.map((q) => ({
          id: q.id,
          tag: q.topic === 'synonyms-mcq' ? 'Synonym (5/5)' : 'Antonym (5/5)',
          prompt: q.prompt,
          hindiHint: q.promptHindi,
          options: [...q.options],
          answer: q.correctAnswer,
          explanation: `${q.explanationEn} ${q.explanationHi}`,
        })),
      );
      setMaxScore(dailyQs.length * 15);
    }
  };

  useEffect(() => {
    if (initialGameId) {
      startGame(initialGameId);
      onClearInitialGame?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialGameId]);

  const finishGame = (
    finalScore: number,
    finalMax: number,
    overrideCompleted?: string[],
    overrideMissed?: string[],
    overrideCleared?: string[],
  ) => {
    if (finished || !activeGame) return;
    setFinished(true);
    soundFx.playCelebrate();
    const ratio = finalMax > 0 ? finalScore / finalMax : 0;
    const isDaily = activeGame === 'daily-challenge';
    const starsEarned = isDaily ? 25 : Math.max(5, Math.round(ratio * 20));
    const coinsEarned = isDaily ? 35 : Math.max(10, Math.round(ratio * 25));
    onCompleteGame({
      gameId: activeGame,
      score: finalScore,
      maxScore: finalMax,
      starsEarned,
      coinsEarned,
      isDailyChallenge: isDaily && !dailyRevisionMode,
      completedDailyQuestionIds: isDaily ? (overrideCompleted ?? sessionCompletedQIds) : undefined,
      missedDailyQuestionIds: isDaily ? (overrideMissed ?? sessionMissedQIds) : undefined,
      clearedDailyQuestionIds: isDaily ? (overrideCleared ?? sessionClearedQIds) : undefined,
    });
  };

  // Countdown timer
  useEffect(() => {
    if (!activeGame || finished) return;
    if (timeLeft <= 0) {
      finishGame(score, maxScore);
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeGame, finished, timeLeft]);

  const activeMeta = useMemo(() => GAME_CATALOG.find((g) => g.id === activeGame), [activeGame]);

  if (!activeGame) {
    return (
      <div className="space-y-6">
        {/* Wonder World Games Arena Banner */}
        <section className="relative rounded-3xl overflow-hidden border border-blue-200/80 dark:border-slate-800 bg-gradient-to-r from-slate-950 via-indigo-950 to-blue-900 text-white">
          <img
            src="/src/assets/images/bg_wonder_games_arena_1796905741088.jpg"
            alt="Wonder World Games Arena floating island compass plaza"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-indigo-950/75 to-blue-950/35"
          />
          <div className="relative z-10 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-cyan-200">
                WONDER WORLD GAMES ARENA · {words.length} VOCABULARY WORDS READY
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Vocabulary Learning Games
              </h1>
              <p className="text-sm text-slate-200 max-w-xl">
                10 interactive challenges with countdown timers, smart hints, audio feedback, and star &amp; coin rewards.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => startGame('daily-challenge')}
                className="min-h-[46px] px-5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-xs"
              >
                <Calendar className="w-4 h-4" /> Daily Challenge (5 Syn + 5 Ant)
              </button>
              {missedDailyQuestions.length > 0 && (
                <button
                  type="button"
                  onClick={startDailyMistakeRevision}
                  className="min-h-[46px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs"
                >
                  <RotateCcw className="w-4 h-4" /> Revise Mistakes ({missedDailyQuestions.length})
                </button>
              )}
            </div>
          </div>
          <div className="relative z-10 px-6 sm:px-8 pb-5 flex flex-wrap items-center gap-4 text-xs text-blue-100 tabular-nums">
            <span>Daily Streak: <strong className="text-white">{profile.streakDays} days</strong></span>
            <span>Daily Qs Mastered: <strong className="text-white">{(profile.completedDailyQuestionIds ?? []).length}</strong></span>
            <span>Badges Unlocked: <strong className="text-amber-300">{profile.badges.length}</strong></span>
          </div>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {GAME_CATALOG.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => startGame(g.id)}
              className={`text-left rounded-2xl p-5 border transition-colors flex flex-col justify-between gap-4 ${
                g.id === 'daily-challenge'
                  ? 'bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-600 text-white border-transparent hover:opacity-95'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-500'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold ${
                    g.id === 'daily-challenge' ? 'text-cyan-200' : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  Game {g.code} · {g.timeSec}s
                </span>
                {g.id === 'daily-challenge' ? (
                  <Calendar className="w-5 h-5 text-white" />
                ) : g.id === 'speed-challenge' ? (
                  <Zap className="w-5 h-5 text-amber-500" />
                ) : (
                  <Trophy className="w-4 h-4 text-violet-500" />
                )}
              </div>
              <div>
                <h2
                  className={`font-display text-lg font-bold ${
                    g.id === 'daily-challenge' ? 'text-white' : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {g.title}
                </h2>
                <p
                  className={`text-xs mt-1 ${
                    g.id === 'daily-challenge' ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {g.subtitle}
                </p>
              </div>
              <div
                className={`text-xs font-semibold ${
                  g.id === 'daily-challenge' ? 'text-white' : 'text-blue-700 dark:text-blue-400'
                }`}
              >
                Play Now →
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Pair matching handler (Games A, B, C)
  const handleMatchRight = (rightId: string) => {
    if (!selectedLeftId || matchedIds.includes(rightId)) return;
    if (selectedLeftId === rightId) {
      soundFx.playCorrect();
      const nextMatched = [...matchedIds, rightId];
      const nextScore = score + (hintUsed ? 12 : 20);
      setMatchedIds(nextMatched);
      setScore(nextScore);
      setSelectedLeftId(null);
      setHintUsed(false);
      setFeedback({ ok: true, text: 'Great match! +20 points' });
      if (nextMatched.length >= pairRows.length) {
        finishGame(nextScore, maxScore);
      }
    } else {
      soundFx.playWrong();
      setFeedback({ ok: false, text: 'Not a match — try another pair!' });
      setSelectedLeftId(null);
    }
  };

  // Quiz-style handler (Games D, I, J)
  const handleQuizChoice = (choice: string) => {
    const current = quizRounds[roundIdx];
    if (!current) return;
    const ok = choice === current.answer;
    const pts = ok ? (activeGame === 'speed-challenge' ? 10 + combo * 2 : hintUsed ? 10 : 15) : 0;
    const nextScore = score + pts;

    let nextCompleted = sessionCompletedQIds;
    let nextMissed = sessionMissedQIds;
    let nextCleared = sessionClearedQIds;
    if (activeGame === 'daily-challenge' && current.id) {
      if (ok) {
        nextCompleted = Array.from(new Set([...sessionCompletedQIds, current.id]));
        nextCleared = Array.from(new Set([...sessionClearedQIds, current.id]));
        setSessionCompletedQIds(nextCompleted);
        setSessionClearedQIds(nextCleared);
      } else {
        nextMissed = Array.from(new Set([...sessionMissedQIds, current.id]));
        setSessionMissedQIds(nextMissed);
      }
    }

    if (ok) {
      soundFx.playCorrect();
      setCombo((c) => c + 1);
      setScore(nextScore);
      setFeedback({ ok: true, text: `Correct! +${pts} pts · ${current.explanation}` });
    } else {
      soundFx.playWrong();
      setCombo(0);
      setFeedback({ ok: false, text: `Correct answer: ${current.answer}. ${current.explanation}` });
    }
    setHintUsed(false);

    if (roundIdx + 1 >= quizRounds.length) {
      window.setTimeout(() => finishGame(nextScore, maxScore, nextCompleted, nextMissed, nextCleared), 650);
    } else {
      window.setTimeout(() => {
        setRoundIdx((r) => r + 1);
      }, 650);
    }
  };

  // Missing letters submit (Game E)
  const handleMissingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const curr = missingRounds[roundIdx];
    if (!curr) return;
    const ok = missingGuess.trim().toUpperCase() === curr.word;
    const pts = ok ? (hintUsed ? 12 : 20) : 0;
    const nextScore = score + pts;
    if (ok) {
      soundFx.playCorrect();
      setScore(nextScore);
      setFeedback({ ok: true, text: `Spot on! The word is ${curr.word}.` });
    } else {
      soundFx.playWrong();
      setFeedback({ ok: false, text: `The correct spelling was ${curr.word} (${curr.hindiMeaning}).` });
    }
    setMissingGuess('');
    setHintUsed(false);
    if (roundIdx + 1 >= missingRounds.length) {
      window.setTimeout(() => finishGame(nextScore, maxScore), 700);
    } else {
      window.setTimeout(() => setRoundIdx((r) => r + 1), 700);
    }
  };

  // Word puzzle check (Game F)
  const handlePuzzleCheck = () => {
    const curr = puzzleRounds[roundIdx];
    if (!curr) return;
    const built = pickedTileIndices.map((idx) => curr.scrambled[idx]).join('');
    const ok = built === curr.word;
    const pts = ok ? (hintUsed ? 12 : 20) : 0;
    const nextScore = score + pts;
    if (ok) {
      soundFx.playCorrect();
      setScore(nextScore);
      setFeedback({ ok: true, text: `Awesome! You unscrambled ${curr.word}.` });
    } else {
      soundFx.playWrong();
      setFeedback({ ok: false, text: `Expected ${curr.word} (${curr.hindiMeaning}).` });
    }
    setPickedTileIndices([]);
    setHintUsed(false);
    if (roundIdx + 1 >= puzzleRounds.length) {
      window.setTimeout(() => finishGame(nextScore, maxScore), 700);
    } else {
      window.setTimeout(() => setRoundIdx((r) => r + 1), 700);
    }
  };

  // Odd one out choice (Game G)
  const handleOddChoice = (opt: string) => {
    const curr = oddRounds[roundIdx];
    if (!curr) return;
    const ok = opt === curr.oddWord;
    const pts = ok ? (hintUsed ? 10 : 15) : 0;
    const nextScore = score + pts;
    if (ok) {
      soundFx.playCorrect();
      setScore(nextScore);
      setFeedback({ ok: true, text: `Correct! ${curr.explanation}` });
    } else {
      soundFx.playWrong();
      setFeedback({ ok: false, text: `Oops! ${curr.explanation}` });
    }
    setHintUsed(false);
    if (roundIdx + 1 >= oddRounds.length) {
      window.setTimeout(() => finishGame(nextScore, maxScore), 750);
    } else {
      window.setTimeout(() => setRoundIdx((r) => r + 1), 750);
    }
  };

  // Word sorting choice (Game H)
  const handleSortBucket = (bucket: 'synonym' | 'antonym') => {
    const currRound = sortRounds[roundIdx];
    const currItem = currRound?.items[sortItemIdx];
    if (!currRound || !currItem) return;
    const ok = currItem.bucket === bucket;
    const pts = ok ? 10 : 0;
    const nextScore = score + pts;
    if (ok) {
      soundFx.playCorrect();
      setScore(nextScore);
      setFeedback({ ok: true, text: `"${currItem.text}" is indeed a ${bucket} of "${currRound.anchorWord}"!` });
    } else {
      soundFx.playWrong();
      setFeedback({ ok: false, text: `"${currItem.text}" is actually a ${currItem.bucket} of "${currRound.anchorWord}".` });
    }
    setHintUsed(false);

    if (sortItemIdx + 1 < currRound.items.length) {
      setSortItemIdx((i) => i + 1);
    } else if (roundIdx + 1 < sortRounds.length) {
      setRoundIdx((r) => r + 1);
      setSortItemIdx(0);
    } else {
      finishGame(nextScore, maxScore);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Game HUD Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setActiveGame(null)}
          className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" /> All Games
        </button>

        <div className="flex items-center gap-4 text-sm font-bold tabular-nums">
          <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400">
            <Trophy className="w-4 h-4" /> Score: {score}
          </span>
          <span
            className={`inline-flex items-center gap-1 ${
              timeLeft <= 15 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" /> {timeLeft}s
          </span>
        </div>
      </div>

      {/* Finished Reward Screen */}
      {finished ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white mx-auto flex items-center justify-center">
            <Sparkles className="w-8 h-8" />
          </div>
          <div>
            <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              {activeMeta?.title} Complete
            </div>
            <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
              Final Score: {score} / {maxScore}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Well done! Your stars, coins, and learning streak have been saved automatically.
            </p>
          </div>
          <div className="flex justify-center gap-6 text-sm font-bold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <Star className="w-4 h-4 fill-current" /> Stars Awarded
            </span>
            <span className="inline-flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
              <Coins className="w-4 h-4" /> Coins Awarded
            </span>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startGame(activeGame)}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" /> Play Again
            </button>
            <button
              type="button"
              onClick={() => setActiveGame(null)}
              className="min-h-[44px] px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Choose Another Game
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {activeMeta?.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{activeMeta?.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setHintUsed(true)}
              className="min-h-[38px] px-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs font-semibold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 shrink-0"
            >
              <Lightbulb className="w-3.5 h-3.5" /> Hint
            </button>
          </div>

          {/* Feedback Strip */}
          {feedback && (
            <div
              className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
                feedback.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
              }`}
            >
              {feedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* GAMES A, B, C: Pair Matching Board */}
          {(activeGame === 'synonym-match' || activeGame === 'antonym-match' || activeGame === 'word-to-meaning') && (
            <div className="space-y-4">
              {hintUsed && selectedLeftId && (
                <div className="text-xs text-amber-700 dark:text-amber-300 font-hindi">
                  Hint: {pairRows.find((p) => p.id === selectedLeftId)?.hindiHint}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">1. Select a Word</div>
                  {pairRows.map((row) => {
                    const isMatched = matchedIds.includes(row.id);
                    const isSelected = selectedLeftId === row.id;
                    return (
                      <button
                        key={row.id}
                        type="button"
                        disabled={isMatched}
                        onClick={() => setSelectedLeftId(row.id)}
                        className={`w-full min-h-[48px] px-4 rounded-xl border text-left text-sm font-bold transition-colors ${
                          isMatched
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 opacity-70'
                            : isSelected
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-blue-400'
                        }`}
                      >
                        {row.word} {isMatched ? '✓' : ''}
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    2. Tap Matching{' '}
                    {activeGame === 'synonym-match'
                      ? 'Synonym'
                      : activeGame === 'antonym-match'
                        ? 'Antonym'
                        : 'Hindi Meaning'}
                  </div>
                  {shuffledRight.map((item) => {
                    const isMatched = matchedIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isMatched}
                        onClick={() => handleMatchRight(item.id)}
                        className={`w-full min-h-[48px] px-4 rounded-xl border text-left text-sm font-semibold font-hindi transition-colors ${
                          isMatched
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 opacity-70'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-violet-500'
                        }`}
                      >
                        {item.text} {isMatched ? '✓' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* GAMES D, I, J: Fast Multiple Choice Rounds */}
          {(activeGame === 'meaning-to-word' || activeGame === 'speed-challenge' || activeGame === 'daily-challenge') &&
            quizRounds[roundIdx] && (
              <div className="space-y-5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    Question {roundIdx + 1} of {quizRounds.length}
                    {activeGame === 'speed-challenge' && combo > 1 ? ` · Combo x${combo}` : ''}
                    {dailyRevisionMode ? ' · Mistake Revision' : ''}
                  </span>
                  {quizRounds[roundIdx].tag && (
                    <span className="font-bold text-blue-700 dark:text-blue-400">{quizRounds[roundIdx].tag}</span>
                  )}
                </div>
                <p className="text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
                  {quizRounds[roundIdx].prompt}
                </p>
                {(hintUsed || activeGame === 'meaning-to-word') && quizRounds[roundIdx].hindiHint && (
                  <p className="text-sm text-blue-700 dark:text-blue-400 font-hindi">
                    Hindi Clue: {quizRounds[roundIdx].hindiHint}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {quizRounds[roundIdx].options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleQuizChoice(opt)}
                      className="min-h-[52px] px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-left text-sm font-semibold text-slate-900 dark:text-white transition-colors"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

          {/* GAME E: Missing Letters */}
          {activeGame === 'missing-letters' && missingRounds[roundIdx] && (
            <form onSubmit={handleMissingSubmit} className="space-y-5">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                Word {roundIdx + 1} of {missingRounds.length}
              </div>
              <div className="py-6 rounded-2xl bg-slate-50 dark:bg-slate-800/70 text-center">
                <div className="font-mono text-3xl sm:text-4xl font-extrabold tracking-[0.25em] text-blue-700 dark:text-blue-400">
                  {missingRounds[roundIdx].maskedDisplay}
                </div>
                <div className="font-hindi text-base font-semibold text-slate-700 dark:text-slate-200 mt-3">
                  {missingRounds[roundIdx].hindiMeaning}
                </div>
                {hintUsed && (
                  <div className="text-xs text-amber-700 dark:text-amber-300 mt-2">
                    Hint: {missingRounds[roundIdx].hint} (Synonym: {missingRounds[roundIdx].synonymHint})
                  </div>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={missingGuess}
                  onChange={(e) => setMissingGuess(e.target.value)}
                  placeholder="Type the complete English word..."
                  aria-label="Complete the missing letters word"
                  className="flex-1 min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-base font-semibold uppercase tracking-wider text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[48px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
                >
                  Submit Word
                </button>
              </div>
            </form>
          )}

          {/* GAME F: Word Puzzle (Unscramble) */}
          {activeGame === 'word-puzzle' && puzzleRounds[roundIdx] && (
            <div className="space-y-5">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                Puzzle {roundIdx + 1} of {puzzleRounds.length} ·{' '}
                <span className="font-hindi text-blue-700 dark:text-blue-400">
                  {puzzleRounds[roundIdx].hindiMeaning}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300">{puzzleRounds[roundIdx].definition}</p>
              {hintUsed && (
                <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  {puzzleRounds[roundIdx].hint}
                </div>
              )}

              {/* Built Word Slots */}
              <div className="min-h-[58px] p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-center flex-wrap gap-2">
                {pickedTileIndices.length === 0 ? (
                  <span className="text-xs text-slate-400">Tap letter tiles below in the right order...</span>
                ) : (
                  pickedTileIndices.map((tileIdx, pos) => (
                    <button
                      key={`${tileIdx}-${pos}`}
                      type="button"
                      onClick={() => setPickedTileIndices((prev) => prev.filter((_, i) => i !== pos))}
                      className="w-10 h-10 rounded-xl bg-blue-600 text-white font-mono font-bold text-lg"
                    >
                      {puzzleRounds[roundIdx].scrambled[tileIdx]}
                    </button>
                  ))
                )}
              </div>

              {/* Available Scrambled Tiles */}
              <div className="flex items-center justify-center flex-wrap gap-2">
                {puzzleRounds[roundIdx].scrambled.map((ch, idx) => {
                  const used = pickedTileIndices.includes(idx);
                  return (
                    <button
                      key={`${ch}-${idx}`}
                      type="button"
                      disabled={used}
                      onClick={() => setPickedTileIndices((prev) => [...prev, idx])}
                      className={`w-11 h-11 rounded-xl border font-mono font-bold text-lg transition-colors ${
                        used
                          ? 'opacity-30 border-slate-200 dark:border-slate-800 text-slate-400'
                          : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white hover:border-blue-500'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPickedTileIndices([])}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Clear Tiles
                </button>
                <button
                  type="button"
                  onClick={handlePuzzleCheck}
                  disabled={pickedTileIndices.length !== puzzleRounds[roundIdx].word.length}
                  className="min-h-[44px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-bold"
                >
                  Check Word
                </button>
              </div>
            </div>
          )}

          {/* GAME G: Odd One Out */}
          {activeGame === 'odd-one-out' && oddRounds[roundIdx] && (
            <div className="space-y-5">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                Round {roundIdx + 1} of {oddRounds.length}
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Three words below are SYNONYMS of{' '}
                <span className="text-blue-700 dark:text-blue-400">&ldquo;{oddRounds[roundIdx].anchorWord}&rdquo;</span>.
                Tap the ONE Odd Word Out (Antonym):
              </div>
              {hintUsed && (
                <div className="text-xs text-amber-700 dark:text-amber-300 font-hindi">
                  Hint: &ldquo;{oddRounds[roundIdx].anchorWord}&rdquo; means {oddRounds[roundIdx].anchorHindi}. Find the opposite!
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                {oddRounds[roundIdx].options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleOddChoice(opt)}
                    className="min-h-[54px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-violet-600 text-sm sm:text-base font-bold text-slate-900 dark:text-white"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* GAME H: Word Sorting */}
          {activeGame === 'word-sorting' && sortRounds[roundIdx] && sortRounds[roundIdx].items[sortItemIdx] && (
            <div className="space-y-5 text-center">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                Anchor Word {roundIdx + 1} of {sortRounds.length} · Card {sortItemIdx + 1} of{' '}
                {sortRounds[roundIdx].items.length}
              </div>
              <div className="space-y-1">
                <div className="text-xs text-slate-500 dark:text-slate-400">Target Word</div>
                <div className="font-display text-3xl font-extrabold text-blue-700 dark:text-blue-400">
                  {sortRounds[roundIdx].anchorWord}
                </div>
                <div className="font-hindi text-sm text-slate-600 dark:text-slate-300">
                  {sortRounds[roundIdx].anchorHindi}
                </div>
                {hintUsed && (
                  <div className="text-xs text-amber-700 dark:text-amber-300">{sortRounds[roundIdx].definition}</div>
                )}
              </div>

              <div className="py-6 px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 max-w-sm mx-auto">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1 flex items-center justify-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5" /> Sort this word:
                </div>
                <div className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                  {sortRounds[roundIdx].items[sortItemIdx].text}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                <button
                  type="button"
                  onClick={() => handleSortBucket('synonym')}
                  className="min-h-[56px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm"
                >
                  Synonym (समानार्थी)
                </button>
                <button
                  type="button"
                  onClick={() => handleSortBucket('antonym')}
                  className="min-h-[56px] rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm"
                >
                  Antonym (विलोम)
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
