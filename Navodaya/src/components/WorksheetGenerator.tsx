import React, { useMemo, useState } from 'react';
import iconWonderWorld from '../assets/images/icon_wonder_world_1796902521772.jpg';
import { CheckSquare, Download, FileSpreadsheet, Printer, RefreshCw, Square } from 'lucide-react';
import {
  CLASS_LEVEL_META,
  COMPETITIVE_TRACK_META,
  filterBankQuestions,
  QUESTION_TOPICS,
  selectSmartTestQuestions,
} from '../data/questionBank';
import { ALL_WORD_CATEGORIES } from '../data/vocabDatabase';
import {
  BankQuestion,
  ClassLevelId,
  CompetitiveTrackId,
  DifficultyLevel,
  MatchPairItem,
  PracticeQuestion,
  QuestionTopicId,
  StudentProfile,
  VocabWord,
  WordCategory,
} from '../types/vocab';
import { generateMatchPairs, generatePracticeQuestions, shuffleArray } from '../utils/quizEngine';

export type WorksheetFormat = 'bank-omr-paper' | 'mcq-quiz' | 'matching' | 'mixed-exam' | 'reference-sheet';
export type WorksheetSource = 'all' | 'textbook' | 'additional' | 'student' | 'weak' | 'favourites' | 'custom';

interface WorksheetGeneratorProps {
  words: VocabWord[];
  questionBank?: BankQuestion[];
  profile: StudentProfile;
  compactHeader?: boolean;
}

export const WorksheetGenerator: React.FC<WorksheetGeneratorProps> = ({
  words,
  questionBank = [],
  profile,
  compactHeader = false,
}) => {
  const [format, setFormat] = useState<WorksheetFormat>('mixed-exam');
  const [source, setSource] = useState<WorksheetSource>('textbook');
  const [selectedCategories, setSelectedCategories] = useState<WordCategory[]>([]);
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [count, setCount] = useState<number>(12);
  // 1,000+ Question Bank Exam Paper + OMR state
  const [bankClass, setBankClass] = useState<ClassLevelId | 'all'>('all');
  const [bankTrack, setBankTrack] = useState<CompetitiveTrackId | 'all'>('all');
  const [bankTopic, setBankTopic] = useState<QuestionTopicId | 'all'>('all');
  const [bankCount, setBankCount] = useState<number>(20);
  const [includeOmrSheet, setIncludeOmrSheet] = useState<boolean>(true);
  const [matchMode, setMatchMode] = useState<'synonym' | 'antonym' | 'meaning'>('synonym');
  const [includeHindiHints, setIncludeHindiHints] = useState(true);
  const [includeAnswerSheet, setIncludeAnswerSheet] = useState(true);
  const [printOnlyAnswers, setPrintOnlyAnswers] = useState(false);

  const [worksheetTitle, setWorksheetTitle] = useState('Chapter 11: Synonyms & Antonyms Practice Worksheet');
  const [classLabel, setClassLabel] = useState(profile.studentClass || 'JNVST Class 9');
  const [seedCounter, setSeedCounter] = useState(1);

  // Custom word picker state
  const [customSearch, setCustomSearch] = useState('');
  const [customWordIds, setCustomWordIds] = useState<string[]>(() => words.slice(0, 10).map((w) => w.id));

  const toggleCategory = (cat: WordCategory) => {
    setSelectedCategories((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const toggleCustomWord = (id: string) => {
    setCustomWordIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const eligibleWords = useMemo(() => {
    let list = words;
    if (source === 'textbook') list = list.filter((w) => w.sourceType === 'textbook');
    else if (source === 'additional') list = list.filter((w) => w.sourceType === 'additional');
    else if (source === 'student') list = list.filter((w) => w.sourceType === 'student');
    else if (source === 'weak') list = list.filter((w) => profile.weakWordIds.includes(w.id));
    else if (source === 'favourites') list = list.filter((w) => profile.favouriteWordIds.includes(w.id));
    else if (source === 'custom') list = list.filter((w) => customWordIds.includes(w.id));

    if (selectedCategories.length > 0) {
      list = list.filter((w) => selectedCategories.includes(w.category));
    }
    if (difficulty !== 'all') {
      list = list.filter((w) => w.difficulty === difficulty);
    }
    return list;
  }, [words, source, profile.weakWordIds, profile.favouriteWordIds, customWordIds, selectedCategories, difficulty]);

  const seed = `ws-${format}-${source}-${difficulty}-${selectedCategories.join(',')}-${count}-${matchMode}-${seedCounter}`;

  const worksheetData = useMemo(() => {
    const pool = eligibleWords.length > 0 ? eligibleWords : [];
    if (pool.length === 0) {
      return {
        selectedWords: [] as VocabWord[],
        mcqQuestions: [] as PracticeQuestion[],
        matchPairs: [] as MatchPairItem[],
        shuffledMatches: [] as { label: string; text: string; id: string }[],
        synQuestions: [] as PracticeQuestion[],
        antQuestions: [] as PracticeQuestion[],
        fillQuestions: [] as PracticeQuestion[],
      };
    }

    const pickedWords = shuffleArray(pool).slice(0, Math.min(count, pool.length));
    // Always pass full `words` as distractor vocabulary while scoping prompts to `pool`
    const genFromPool = (mode: 'synonym' | 'antonym' | 'fill-blank' | 'mixed', qCount: number, salt: string) => {
      const qs = generatePracticeQuestions(pool.length >= 4 ? pool : words, mode, qCount, {
        seed: `${seed}-${salt}`,
      });
      return qs.filter((q) => pool.length < 4 || pool.some((w) => w.id === q.wordId)).slice(0, qCount);
    };

    const mcqQuestions = format === 'mcq-quiz' ? genFromPool('mixed', count, 'mcq') : [];
    const matchCount = format === 'matching' ? Math.min(count, pool.length, 15) : Math.min(6, pool.length);
    const matchPairs =
      format === 'matching' || format === 'mixed-exam'
        ? generateMatchPairs(pool, matchCount, matchMode, `${seed}-match`)
        : [];
    const shuffledMatches = shuffleArray(matchPairs).map((p, idx) => ({
      label: String.fromCharCode(65 + idx),
      text: p.match,
      id: p.id,
    }));

    const synCount = Math.max(2, Math.floor(count / 3));
    const antCount = Math.max(2, Math.floor(count / 3));
    const fillCount = Math.max(2, count - synCount - antCount);

    const synQuestions = format === 'mixed-exam' ? genFromPool('synonym', synCount, 'syn') : [];
    const antQuestions = format === 'mixed-exam' ? genFromPool('antonym', antCount, 'ant') : [];
    const fillQuestions = format === 'mixed-exam' ? genFromPool('fill-blank', fillCount, 'fill') : [];

    return {
      selectedWords: pickedWords,
      mcqQuestions,
      matchPairs,
      shuffledMatches,
      synQuestions,
      antQuestions,
      fillQuestions,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eligibleWords, format, count, matchMode, seed]);

  const bankMatchingPoolCount = useMemo(
    () =>
      filterBankQuestions(questionBank, {
        classLevel: bankClass,
        examTrack: bankTrack,
        topic: bankTopic,
        difficulty,
      }).length,
    [questionBank, bankClass, bankTrack, bankTopic, difficulty],
  );

  const bankPaperQuestions = useMemo(() => {
    if (format !== 'bank-omr-paper' || questionBank.length === 0) return [] as BankQuestion[];
    // Depend on seedCounter so "Shuffle Set" creates a fresh non-repeating exam set
    void seedCounter;
    return selectSmartTestQuestions(questionBank, {
      classLevel: bankClass,
      examTrack: bankTrack,
      topic: bankTopic,
      difficulty,
      count: Math.min(bankCount, questionBank.length),
    });
  }, [format, questionBank, bankClass, bankTrack, bankTopic, difficulty, bankCount, seedCounter]);

  const hasContent =
    format === 'bank-omr-paper' ? bankPaperQuestions.length > 0 : eligibleWords.length > 0;

  const omrQuestionCount =
    format === 'bank-omr-paper'
      ? bankPaperQuestions.length
      : format === 'mcq-quiz'
        ? worksheetData.mcqQuestions.length
        : 0;

  const handlePrint = (answersOnly: boolean) => {
    setPrintOnlyAnswers(answersOnly);
    window.setTimeout(() => {
      window.print();
      setPrintOnlyAnswers(false);
    }, 80);
  };

  const handleDownloadHtml = () => {
    const previewEl = document.getElementById('wonder-world-worksheet-sheet');
    if (!previewEl) return;
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${worksheetTitle} — WONDER WORLD</title>
<style>
  body { font-family: system-ui, -apple-system, 'Noto Sans Devanagari', sans-serif; color: #0f172a; margin: 24px; line-height: 1.5; }
  h1, h2, h3 { margin: 0 0 8px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
  th { background: #f1f5f9; }
  .omr-bubble { display: inline-flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 9999px; border: 1.5px solid #334155; font-size: 10px; font-weight: 700; }
  .page-break { page-break-before: always; margin-top: 32px; padding-top: 24px; border-top: 2px dashed #94a3b8; }
</style>
</head>
<body>${previewEl.innerHTML}</body>
</html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wonder-world-worksheet-${new Date().toISOString().slice(0, 10)}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalMarks =
    format === 'bank-omr-paper'
      ? bankPaperQuestions.length
      : format === 'mcq-quiz'
        ? worksheetData.mcqQuestions.length
        : format === 'matching'
          ? worksheetData.matchPairs.length
          : format === 'mixed-exam'
            ? worksheetData.synQuestions.length +
              worksheetData.antQuestions.length +
              worksheetData.matchPairs.length +
              worksheetData.fillQuestions.length
            : worksheetData.selectedWords.length;

  const customPickerFiltered = words.filter(
    (w) =>
      !customSearch.trim() ||
      w.word.toLowerCase().includes(customSearch.toLowerCase()) ||
      w.hindiMeaning.includes(customSearch.trim()),
  );

  return (
    <div className="space-y-6">
      {!compactHeader && (
        <div className="no-print">
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            Printable Worksheet &amp; Answer Sheet Generator
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Select word categories, difficulty levels, or custom lists to format and print WONDER WORLD branded quizzes, matching sheets, and separate answer keys.
          </p>
        </div>
      )}

      {/* Configuration Controls (Hidden when printing) */}
      <div className="no-print rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="ws-format" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Worksheet Type
            </label>
            <select
              id="ws-format"
              value={format}
              onChange={(e) => {
                const next = e.target.value as WorksheetFormat;
                setFormat(next);
                if (next === 'bank-omr-paper' && worksheetTitle === 'Chapter 11: Synonyms & Antonyms Practice Worksheet') {
                  setWorksheetTitle('WONDER WORLD Competitive Vocabulary Exam Paper');
                }
              }}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
            >
              <option value="mixed-exam">Mixed Exam (MCQ + Match + Blanks)</option>
              {questionBank.length > 0 && (
                <option value="bank-omr-paper">
                  1,000+ Question Bank Paper + OMR Sheet
                </option>
              )}
              <option value="mcq-quiz">Multiple Choice Vocabulary Quiz</option>
              <option value="matching">Match the Following Exercise</option>
              <option value="reference-sheet">Vocabulary Reference Study Sheet</option>
            </select>
          </div>

          {format === 'bank-omr-paper' ? (
            <>
              <div>
                <label htmlFor="ws-bank-class" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Class Level (3–10)
                </label>
                <select
                  id="ws-bank-class"
                  value={bankClass}
                  onChange={(e) => {
                    const val = e.target.value as ClassLevelId | 'all';
                    setBankClass(val);
                    if (val !== 'all') setClassLabel(val);
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="all">All Classes (3–10)</option>
                  {CLASS_LEVEL_META.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ws-bank-track" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Competitive Exam Track
                </label>
                <select
                  id="ws-bank-track"
                  value={bankTrack}
                  onChange={(e) => {
                    const val = e.target.value as CompetitiveTrackId | 'all';
                    setBankTrack(val);
                    if (val !== 'all') setClassLabel(val);
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="all">All Exam Tracks</option>
                  {COMPETITIVE_TRACK_META.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ws-bank-count" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Paper Length (Questions)
                </label>
                <select
                  id="ws-bank-count"
                  value={bankCount}
                  onChange={(e) => setBankCount(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value={10}>10 Questions (Mini OMR)</option>
                  <option value={20}>20 Questions (Standard Test)</option>
                  <option value={25}>25 Questions (JNVST Pattern)</option>
                  <option value={30}>30 Questions (Sainik / Army)</option>
                  <option value={50}>50 Questions (Full Mock Paper)</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <div>
                <label htmlFor="ws-source" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Word List Source
                </label>
                <select
                  id="ws-source"
                  value={source}
                  onChange={(e) => setSource(e.target.value as WorksheetSource)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="textbook">Chapter 11 Textbook Words</option>
                  <option value="all">All Vocabulary Words ({words.length})</option>
                  <option value="additional">Additional Entrance Bank</option>
                  <option value="student">Custom / Teacher Words</option>
                  <option value="weak">Student Weak Words ({profile.weakWordIds.length})</option>
                  <option value="favourites">Student Favourite Words ({profile.favouriteWordIds.length})</option>
                  <option value="custom">Handpick Custom Word List ({customWordIds.length})</option>
                </select>
              </div>

              <div>
                <label htmlFor="ws-difficulty" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Difficulty Level
                </label>
                <select
                  id="ws-difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel | 'all')}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="all">All Difficulty Levels</option>
                  <option value="basic">Basic (Classes 3–6)</option>
                  <option value="intermediate">Intermediate (Classes 6–8)</option>
                  <option value="advanced">Advanced (Classes 9–10 / JNVST)</option>
                </select>
              </div>

              <div>
                <label htmlFor="ws-count" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Items / Questions
                </label>
                <select
                  id="ws-count"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value={6}>6 Items</option>
                  <option value={10}>10 Items</option>
                  <option value={12}>12 Items</option>
                  <option value={15}>15 Items</option>
                  <option value={20}>20 Items</option>
                  <option value={30}>30 Items</option>
                </select>
              </div>
            </>
          )}
        </div>

        {/* Extra Topic & Difficulty row for 1,000+ Question Bank Paper */}
        {format === 'bank-omr-paper' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-2xl border border-blue-100 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 p-4">
            <div>
              <label htmlFor="ws-bank-topic" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Question Topic (A–J)
              </label>
              <select
                id="ws-bank-topic"
                value={bankTopic}
                onChange={(e) => setBankTopic(e.target.value as QuestionTopicId | 'all')}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="all">All 10 Topics (Mixed Competitive)</option>
                {QUESTION_TOPICS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code}. {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ws-bank-diff" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Difficulty Level
              </label>
              <select
                id="ws-bank-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel | 'all')}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="all">All Difficulty Levels</option>
                <option value="basic">Basic (Classes 3–5)</option>
                <option value="intermediate">Intermediate (Classes 6–8)</option>
                <option value="advanced">Advanced (Classes 9–10 / JNVST)</option>
              </select>
            </div>
            <div className="flex flex-col justify-center">
              <div className="text-xs font-bold text-blue-800 dark:text-blue-200">
                Verified Question Bank Pool
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 tabular-nums">
                {bankMatchingPoolCount} matching questions in selected filter ({questionBank.length.toLocaleString()} total in bank · zero duplicates per paper).
              </div>
            </div>
          </div>
        )}

        {/* Multi-Category Selector (Word-list formats only) */}
        {format !== 'bank-omr-paper' && (
          <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600 dark:text-slate-300">
              Filter by Word Categories ({selectedCategories.length === 0 ? 'All Categories' : `${selectedCategories.length} selected`})
            </span>
            {selectedCategories.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedCategories([])}
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
              >
                Clear categories
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ALL_WORD_CATEGORIES.map((cat) => {
              const active = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
        )}

        {/* Custom Word Handpicker when source === 'custom' */}
        {format !== 'bank-omr-paper' && source === 'custom' && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Select Specific Words for Your Custom Worksheet ({customWordIds.length} chosen)
              </div>
              <input
                type="text"
                value={customSearch}
                onChange={(e) => setCustomSearch(e.target.value)}
                placeholder="Filter words..."
                aria-label="Filter custom worksheet words"
                className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
              {customPickerFiltered.map((w) => {
                const checked = customWordIds.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => toggleCustomWord(w.id)}
                    className={`px-2.5 py-2 rounded-lg border text-left text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      checked
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-800 dark:text-blue-200'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {checked ? <CheckSquare className="w-3.5 h-3.5 shrink-0 text-blue-600" /> : <Square className="w-3.5 h-3.5 shrink-0 text-slate-400" />}
                    <span className="truncate">{w.word}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Metadata & Options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label htmlFor="ws-title" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Worksheet Title
            </label>
            <input
              id="ws-title"
              type="text"
              value={worksheetTitle}
              onChange={(e) => setWorksheetTitle(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="ws-class" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Target Class / Batch
            </label>
            <input
              id="ws-class"
              type="text"
              value={classLabel}
              onChange={(e) => setClassLabel(e.target.value)}
              className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-medium text-slate-900 dark:text-white"
            />
          </div>
          {(format === 'matching' || format === 'mixed-exam') && (
            <div>
              <label htmlFor="ws-match-mode" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Matching Exercise Relation
              </label>
              <select
                id="ws-match-mode"
                value={matchMode}
                onChange={(e) => setMatchMode(e.target.value as typeof matchMode)}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="synonym">Word → Synonym</option>
                <option value="antonym">Word → Antonym</option>
                <option value="meaning">Word → Hindi Meaning</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 dark:text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeHindiHints}
                onChange={(e) => setIncludeHindiHints(e.target.checked)}
                className="accent-blue-600 w-4 h-4"
              />
              Include Bilingual Hindi Support
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeAnswerSheet}
                onChange={(e) => setIncludeAnswerSheet(e.target.checked)}
                className="accent-blue-600 w-4 h-4"
              />
              Attach Separate Answer Key Sheet
            </label>
            {(format === 'bank-omr-paper' || format === 'mcq-quiz') && (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeOmrSheet}
                  onChange={(e) => setIncludeOmrSheet(e.target.checked)}
                  className="accent-blue-600 w-4 h-4"
                />
                Attach Printable OMR Bubble Sheet (A/B/C/D)
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSeedCounter((s) => s + 1)}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Shuffle Set
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              disabled={!hasContent}
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Download HTML
            </button>
            {includeAnswerSheet && format !== 'reference-sheet' && (
              <button
                type="button"
                onClick={() => handlePrint(true)}
                disabled={!hasContent}
                className="min-h-[40px] px-3.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 text-xs font-semibold text-blue-700 dark:text-blue-300 disabled:opacity-40 inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" /> Print Answer Key Only
              </button>
            )}
            <button
              type="button"
              onClick={() => handlePrint(false)}
              disabled={!hasContent}
              className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" /> Print Worksheet
            </button>
          </div>
        </div>
      </div>

      {/* Live Printable Preview Sheet */}
      {!hasContent ? (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-6 text-center text-sm text-amber-800 dark:text-amber-200">
          No words match your current filter selection. Switch to &ldquo;Chapter 11 Textbook Words&rdquo; or clear category/difficulty filters to generate your printable worksheet.
        </div>
      ) : (
        <div
          id="wonder-world-worksheet-sheet"
          className="rounded-3xl bg-white text-slate-900 border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8"
        >
          {/* STUDENT WORKSHEET SECTION */}
          {!printOnlyAnswers && (
            <div className="space-y-6">
              {/* Official Branded Print Header */}
              <div className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
                <div className="inline-flex items-center justify-center gap-2">
                  <img
                    src={iconWonderWorld}
                    alt="Wonder World Emblem"
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-lg object-cover border border-slate-300"
                  />
                  <div className="text-xs font-extrabold tracking-widest text-blue-700">
                    WONDER WORLD – VOCABULARY MASTER
                  </div>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  {worksheetTitle}
                </h3>
                <div className="text-xs font-semibold text-slate-600">
                  POWERED BY VISHWA TECH GROUP · GUIDED BY VISHWENDRA SIR 6350248088
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 text-left text-xs border-t border-slate-200 mt-3">
                  <div>
                    <strong>Student Name:</strong> ____________________
                  </div>
                  <div>
                    <strong>Class / Batch:</strong> {classLabel}
                  </div>
                  <div>
                    <strong>Date:</strong> {new Date().toLocaleDateString()}
                  </div>
                  <div>
                    <strong>Max Marks:</strong> {totalMarks} · <strong>Score:</strong> _____
                  </div>
                </div>
              </div>

              {/* Format 1: Reference Study Sheet */}
              {format === 'reference-sheet' && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-3 py-2 text-left">#</th>
                        <th className="border border-slate-300 px-3 py-2 text-left">Word &amp; Pronunciation</th>
                        {includeHindiHints && <th className="border border-slate-300 px-3 py-2 text-left">Hindi Meaning</th>}
                        <th className="border border-slate-300 px-3 py-2 text-left">Synonyms</th>
                        <th className="border border-slate-300 px-3 py-2 text-left">Antonyms</th>
                        <th className="border border-slate-300 px-3 py-2 text-left">Example Sentence</th>
                      </tr>
                    </thead>
                    <tbody>
                      {worksheetData.selectedWords.map((w, idx) => (
                        <tr key={w.id} className="print-break-inside-avoid">
                          <td className="border border-slate-300 px-3 py-2 font-mono">{idx + 1}</td>
                          <td className="border border-slate-300 px-3 py-2">
                            <div className="font-bold">{w.word}</div>
                            <div className="text-[11px] text-slate-500">{w.partOfSpeech} · {w.pronunciation}</div>
                          </td>
                          {includeHindiHints && (
                            <td className="border border-slate-300 px-3 py-2 font-hindi">{w.hindiMeaning}</td>
                          )}
                          <td className="border border-slate-300 px-3 py-2">
                            {w.synonyms.map((s) => s.word).join(', ')}
                          </td>
                          <td className="border border-slate-300 px-3 py-2">
                            {w.antonyms.map((a) => a.word).join(', ')}
                          </td>
                          <td className="border border-slate-300 px-3 py-2 text-xs">{w.exampleSentence}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Format 2: Multiple Choice Quiz */}
              {format === 'mcq-quiz' && (
                <div className="space-y-4">
                  <div className="text-xs font-semibold text-slate-600">
                    Instructions: Circle or tick the single best answer for each question.
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {worksheetData.mcqQuestions.map((q, idx) => (
                      <div key={q.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2 print-break-inside-avoid">
                        <div className="text-sm font-bold text-slate-900">
                          {idx + 1}. {q.prompt}
                        </div>
                        {includeHindiHints && q.promptHindi && (
                          <div className="text-xs font-hindi text-slate-600">{q.promptHindi}</div>
                        )}
                        <div className="grid grid-cols-2 gap-1.5 text-xs pt-1 font-hindi">
                          {q.options.map((opt, oi) => (
                            <div key={opt} className="flex items-start gap-1.5">
                              <span className="font-mono font-bold">({String.fromCharCode(65 + oi)})</span>
                              <span>{opt}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Format 3: Matching Exercise */}
              {format === 'matching' && (
                <div className="space-y-4">
                  <div className="text-xs font-semibold text-slate-600">
                    Instructions: Match each word in Column A with its correct{' '}
                    {matchMode === 'synonym' ? 'Synonym' : matchMode === 'antonym' ? 'Antonym' : 'Hindi Meaning'} in Column B. Write the matching letter in the Answer column.
                  </div>
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-100">
                        <th className="border border-slate-300 px-3 py-2 text-left w-10">#</th>
                        <th className="border border-slate-300 px-3 py-2 text-left">Column A (Word)</th>
                        <th className="border border-slate-300 px-3 py-2 text-center w-24">Answer</th>
                        <th className="border border-slate-300 px-3 py-2 text-left">
                          Column B ({matchMode === 'synonym' ? 'Synonym' : matchMode === 'antonym' ? 'Antonym' : 'Hindi Meaning'})
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {worksheetData.matchPairs.map((pair, idx) => {
                        const colB = worksheetData.shuffledMatches[idx];
                        return (
                          <tr key={pair.id} className="print-break-inside-avoid">
                            <td className="border border-slate-300 px-3 py-2.5 font-mono">{idx + 1}</td>
                            <td className="border border-slate-300 px-3 py-2.5 font-bold">
                              {pair.word}
                              {includeHindiHints && matchMode !== 'meaning' && (
                                <span className="text-xs font-normal text-slate-500 font-hindi ml-1.5">
                                  ({pair.hindiHint})
                                </span>
                              )}
                            </td>
                            <td className="border border-slate-300 px-3 py-2.5 text-center font-mono text-slate-400">
                              [ _____ ]
                            </td>
                            <td className="border border-slate-300 px-3 py-2.5 font-hindi">
                              <strong className="font-mono mr-2">{colB?.label}.</strong>
                              {colB?.text}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Format 4: Mixed Exam Paper */}
              {format === 'mixed-exam' && (
                <div className="space-y-6">
                  {/* Section A: Synonyms */}
                  {worksheetData.synQuestions.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-display text-sm font-extrabold uppercase tracking-wide border-b border-slate-300 pb-1">
                        Section A: Choose the Correct Synonym ({worksheetData.synQuestions.length} Marks)
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {worksheetData.synQuestions.map((q, i) => (
                          <div key={q.id} className="text-xs sm:text-sm space-y-1 print-break-inside-avoid">
                            <div className="font-bold">
                              A{i + 1}. {q.prompt}
                            </div>
                            <div className="grid grid-cols-2 gap-1 text-xs pl-3">
                              {q.options.map((o, oi) => (
                                <span key={o}>
                                  ({String.fromCharCode(65 + oi)}) {o}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Section B: Antonyms */}
                  {worksheetData.antQuestions.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-display text-sm font-extrabold uppercase tracking-wide border-b border-slate-300 pb-1">
                        Section B: Choose the Correct Antonym ({worksheetData.antQuestions.length} Marks)
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {worksheetData.antQuestions.map((q, i) => (
                          <div key={q.id} className="text-xs sm:text-sm space-y-1 print-break-inside-avoid">
                            <div className="font-bold">
                              B{i + 1}. {q.prompt}
                            </div>
                            <div className="grid grid-cols-2 gap-1 text-xs pl-3">
                              {q.options.map((o, oi) => (
                                <span key={o}>
                                  ({String.fromCharCode(65 + oi)}) {o}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Section C: Match the Following */}
                  {worksheetData.matchPairs.length > 0 && (
                    <div className="space-y-3 print-break-inside-avoid">
                      <h4 className="font-display text-sm font-extrabold uppercase tracking-wide border-b border-slate-300 pb-1">
                        Section C: Match the Following ({worksheetData.matchPairs.length} Marks)
                      </h4>
                      <table className="w-full border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-slate-100">
                            <th className="border border-slate-300 px-2.5 py-1.5 text-left">Column A</th>
                            <th className="border border-slate-300 px-2.5 py-1.5 text-center w-20">Match</th>
                            <th className="border border-slate-300 px-2.5 py-1.5 text-left">Column B</th>
                          </tr>
                        </thead>
                        <tbody>
                          {worksheetData.matchPairs.map((pair, idx) => {
                            const colB = worksheetData.shuffledMatches[idx];
                            return (
                              <tr key={pair.id}>
                                <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                                  {idx + 1}. {pair.word}
                                </td>
                                <td className="border border-slate-300 px-2.5 py-1.5 text-center">____</td>
                                <td className="border border-slate-300 px-2.5 py-1.5 font-hindi">
                                  {colB?.label}. {colB?.text}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Section D: Fill in the Blanks */}
                  {worksheetData.fillQuestions.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="font-display text-sm font-extrabold uppercase tracking-wide border-b border-slate-300 pb-1">
                        Section D: Fill in the Blanks ({worksheetData.fillQuestions.length} Marks)
                      </h4>
                      <div className="space-y-2.5">
                        {worksheetData.fillQuestions.map((q, i) => (
                          <div key={q.id} className="text-xs sm:text-sm space-y-1 print-break-inside-avoid">
                            <div className="font-semibold">
                              D{i + 1}. {q.prompt}
                            </div>
                            <div className="text-xs text-slate-600 pl-3">
                              Options: {q.options.map((o, oi) => `(${String.fromCharCode(65 + oi)}) ${o}`).join('   ')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Format 5: 1,000+ Question Bank Competitive Exam Paper */}
              {format === 'bank-omr-paper' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                    <span className="font-semibold text-slate-700">
                      Filter: <strong>{bankClass === 'all' ? 'Classes 3–10' : bankClass}</strong> ·{' '}
                      <strong>{bankTrack === 'all' ? 'All Competitive Tracks' : bankTrack}</strong> ·{' '}
                      <strong>
                        {bankTopic === 'all'
                          ? 'All 10 Topics'
                          : QUESTION_TOPICS.find((t) => t.id === bankTopic)?.label}
                      </strong>
                    </span>
                    <span className="font-semibold text-slate-600 tabular-nums">
                      Time Allowed: {Math.max(10, Math.round(bankPaperQuestions.length * 0.8))} mins · No Negative Marking
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-600">
                    Instructions: Read each question carefully and darken the single correct circle (A, B, C, or D) on the attached WONDER WORLD OMR Answer Sheet.
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {bankPaperQuestions.map((q, idx) => (
                      <div
                        key={q.id}
                        className="p-3.5 rounded-xl border border-slate-200 space-y-2 print-break-inside-avoid"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-bold text-slate-900">
                            {idx + 1}. {q.prompt}
                          </div>
                          <span className="text-[10px] font-mono font-semibold text-slate-500 shrink-0">
                            {q.classLevel}
                          </span>
                        </div>
                        {includeHindiHints && q.promptHindi && (
                          <div className="text-xs font-hindi text-slate-600">{q.promptHindi}</div>
                        )}
                        <div className="grid grid-cols-2 gap-1.5 text-xs pt-1 font-hindi">
                          {q.options.map((opt, oi) => (
                            <div key={opt} className="flex items-start gap-1.5">
                              <span className="font-mono font-bold">({String.fromCharCode(65 + oi)})</span>
                              <span>{opt}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SEPARATE PRINTABLE OMR ANSWER BUBBLE SHEET */}
          {!printOnlyAnswers && includeOmrSheet && omrQuestionCount > 0 && (
            <div
              data-testid="omr-bubble-sheet"
              className="page-break pt-6 border-t-2 border-dashed border-slate-300 space-y-5"
            >
              <div className="border-2 border-slate-900 rounded-2xl p-3.5 sm:p-5 space-y-4">
                <div className="text-center border-b border-slate-300 pb-3 space-y-0.5">
                  <div className="text-xs font-extrabold tracking-widest text-blue-700">
                    WONDER WORLD – VOCABULARY MASTER · OFFICIAL OMR ANSWER SHEET
                  </div>
                  <div className="font-display text-lg font-extrabold text-slate-900">
                    {worksheetTitle}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">
                    POWERED BY VISHWA TECH GROUP · GUIDED BY VISHWENDRA SIR 6350248088
                  </div>
                </div>

                {/* Candidate Roll No. & Info Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs border-b border-slate-200 pb-3">
                  <div>
                    <div className="font-bold text-slate-700 mb-1">Student Name:</div>
                    <div className="border-b border-slate-400 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-700 mb-1">Roll Number:</div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <span
                          key={n}
                          className="w-6 h-6 border border-slate-500 rounded-xs inline-block"
                        />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div>
                      <strong>Class / Batch:</strong> {classLabel}
                    </div>
                    <div>
                      <strong>Questions:</strong> {omrQuestionCount} · <strong>Set:</strong> WW-{seedCounter}
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                  <strong>OMR Instructions:</strong> Use a blue or black ballpoint pen. Completely darken ONLY ONE circle per question. Multiple marks or half-filled circles will not be counted.
                </div>

                {/* OMR Bubble Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-5 gap-y-2.5 pt-1">
                  {Array.from({ length: omrQuestionCount }, (_, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 print-break-inside-avoid"
                    >
                      <span className="font-mono text-xs font-bold text-slate-800 w-7 shrink-0 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(['A', 'B', 'C', 'D'] as const).map((letter) => (
                          <span
                            key={letter}
                            className="omr-bubble inline-flex items-center justify-center w-6 h-6 rounded-full border border-slate-700 text-[10px] font-mono font-bold text-slate-800"
                          >
                            {letter}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Signatures Footer */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-slate-200 text-xs text-slate-700">
                  <div>
                    <div className="h-8 border-b border-slate-400" />
                    <div className="mt-1 font-semibold text-center">Student Signature</div>
                  </div>
                  <div>
                    <div className="h-8 border-b border-slate-400" />
                    <div className="mt-1 font-semibold text-center">Invigilator / Teacher</div>
                  </div>
                  <div>
                    <div className="h-8 border border-slate-400 rounded-md flex items-center justify-center font-mono text-slate-400">
                      ____ / {omrQuestionCount}
                    </div>
                    <div className="mt-1 font-semibold text-center">Total Marks Scored</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SEPARATE PRINTABLE ANSWER KEY SHEET */}
          {includeAnswerSheet && format !== 'reference-sheet' && (
            <div className="page-break pt-6 border-t-2 border-dashed border-slate-300 space-y-4">
              <div className="text-center border-b border-slate-300 pb-3">
                <div className="text-xs font-extrabold tracking-widest text-blue-700">
                  WONDER WORLD – VOCABULARY MASTER · TEACHER ANSWER KEY
                </div>
                <div className="font-display text-lg font-bold text-slate-900">
                  Answer Sheet: {worksheetTitle}
                </div>
                <div className="text-[11px] text-slate-500">
                  POWERED BY VISHWA TECH GROUP · GUIDED BY VISHWENDRA SIR 6350248088
                </div>
              </div>

              {format === 'bank-omr-paper' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-10 gap-1.5 text-xs font-mono">
                    {bankPaperQuestions.map((q, idx) => {
                      const letter = String.fromCharCode(65 + Math.max(0, q.options.indexOf(q.correctAnswer)));
                      return (
                        <div
                          key={q.id}
                          className="px-2 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-center font-bold text-blue-900 tabular-nums"
                        >
                          {idx + 1}:{letter}
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-hindi">
                    {bankPaperQuestions.map((q, idx) => {
                      const letter = String.fromCharCode(65 + Math.max(0, q.options.indexOf(q.correctAnswer)));
                      return (
                        <div key={q.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 print-break-inside-avoid">
                          <strong>
                            Q{idx + 1}: ({letter}) {q.correctAnswer}
                          </strong>{' '}
                          <span className="text-[11px] text-slate-500">[{q.topicLabel}]</span>
                          <div className="text-slate-700 mt-0.5">{q.explanationEn}</div>
                          {includeHindiHints && q.explanationHi && (
                            <div className="text-slate-600 mt-0.5">{q.explanationHi}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {format === 'mcq-quiz' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-hindi">
                  {worksheetData.mcqQuestions.map((q, idx) => {
                    const letter = String.fromCharCode(65 + q.options.indexOf(q.correctAnswer));
                    return (
                      <div key={q.id} className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                        <strong>
                          Q{idx + 1}: ({letter}) {q.correctAnswer}
                        </strong>
                        {includeHindiHints && <div className="text-slate-600 mt-0.5">{q.explanationHi}</div>}
                      </div>
                    );
                  })}
                </div>
              )}

              {format === 'matching' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs font-hindi">
                  {worksheetData.matchPairs.map((pair, idx) => {
                    const matchCol = worksheetData.shuffledMatches.find((m) => m.id === pair.id);
                    return (
                      <div key={pair.id} className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                        <strong>
                          {idx + 1}. {pair.word} → {matchCol?.label} ({pair.match})
                        </strong>
                      </div>
                    );
                  })}
                </div>
              )}

              {format === 'mixed-exam' && (
                <div className="space-y-3 text-xs font-hindi">
                  <div>
                    <strong>Section A (Synonyms):</strong>{' '}
                    {worksheetData.synQuestions
                      .map((q, i) => `A${i + 1}: ${q.correctAnswer}`)
                      .join(' · ')}
                  </div>
                  <div>
                    <strong>Section B (Antonyms):</strong>{' '}
                    {worksheetData.antQuestions
                      .map((q, i) => `B${i + 1}: ${q.correctAnswer}`)
                      .join(' · ')}
                  </div>
                  <div>
                    <strong>Section C (Matching):</strong>{' '}
                    {worksheetData.matchPairs
                      .map((pair, i) => {
                        const matchCol = worksheetData.shuffledMatches.find((m) => m.id === pair.id);
                        return `${i + 1}→${matchCol?.label} (${pair.match})`;
                      })
                      .join(' · ')}
                  </div>
                  <div>
                    <strong>Section D (Fill in the Blanks):</strong>{' '}
                    {worksheetData.fillQuestions
                      .map((q, i) => `D${i + 1}: ${q.correctAnswer}`)
                      .join(' · ')}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
