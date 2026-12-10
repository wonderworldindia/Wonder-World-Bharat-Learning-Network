import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CLASS_LEVEL_META,
  COMPETITIVE_TRACK_META,
  exportQuestionsToCsv,
  exportQuestionsToJson,
  filterBankQuestions,
  parseBulkQuestions,
  QUESTION_TOPICS,
  QuestionValidationReport,
  validateQuestionBank,
} from '../data/questionBank';
import {
  ALL_WORD_CATEGORIES,
  exportVocabularyToCsv,
  isDuplicateWord,
  parseBulkVocabulary,
} from '../data/vocabDatabase';
import {
  BankQuestion,
  ClassLevelId,
  CompetitiveTrackId,
  CustomQuestion,
  DifficultyLevel,
  PartOfSpeech,
  QuestionTopicId,
  StudentProfile,
  VocabWord,
  WordCategory,
} from '../types/vocab';
import { WorksheetGenerator } from './WorksheetGenerator';

interface TeacherPanelViewProps {
  words: VocabWord[];
  questionBank: BankQuestion[];
  customQuestions: CustomQuestion[];
  profile: StudentProfile;
  onAddWord: (word: VocabWord) => void;
  onUpdateWord: (word: VocabWord) => void;
  onDeleteWord: (word: VocabWord) => void;
  onBulkAddWords: (words: VocabWord[]) => void;
  onAddCustomQuestion: (q: CustomQuestion) => void;
  onUpdateQuestion: (id: string, patch: Partial<BankQuestion>) => void;
  onDeleteQuestion: (id: string) => void;
  onBulkAddQuestions: (questions: CustomQuestion[]) => void;
  onResetProgress: () => void;
}

type TeacherTab = 'words' | 'questions' | 'import-export' | 'worksheets';

export const TeacherPanelView: React.FC<TeacherPanelViewProps> = ({
  words,
  questionBank,
  customQuestions,
  profile,
  onAddWord,
  onUpdateWord,
  onDeleteWord,
  onBulkAddWords,
  onAddCustomQuestion,
  onUpdateQuestion,
  onDeleteQuestion,
  onBulkAddQuestions,
  onResetProgress,
}) => {
  const [tab, setTab] = useState<TeacherTab>('words');
  const [searchFilter, setSearchFilter] = useState('');
  const [editingWord, setEditingWord] = useState<VocabWord | null>(null);
  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');

  // Word Form fields
  const [wordText, setWordText] = useState('');
  const [hindiMeaning, setHindiMeaning] = useState('');
  const [synonymsInput, setSynonymsInput] = useState('');
  const [antonymsInput, setAntonymsInput] = useState('');
  const [pronunciation, setPronunciation] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState<PartOfSpeech>('Adjective');
  const [definition, setDefinition] = useState('');
  const [exampleSentence, setExampleSentence] = useState('');
  const [exampleHindi, setExampleHindi] = useState('');
  const [hindiExplanation, setHindiExplanation] = useState('');
  const [memoryTrick, setMemoryTrick] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [category, setCategory] = useState<WordCategory>('Emotions & Character');

  // Delete & Reset confirmations
  const [pendingDeleteWord, setPendingDeleteWord] = useState<VocabWord | null>(null);
  const [pendingDeleteQuestion, setPendingDeleteQuestion] = useState<BankQuestion | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Question Bank Admin form & filters
  const [editingQuestion, setEditingQuestion] = useState<BankQuestion | null>(null);
  const [qPrompt, setQPrompt] = useState('');
  const [qPromptHi, setQPromptHi] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qExpEn, setQExpEn] = useState('');
  const [qExpHi, setQExpHi] = useState('');
  const [qDiff, setQDiff] = useState<DifficultyLevel>('intermediate');
  const [qTopic, setQTopic] = useState<QuestionTopicId>('synonyms-mcq');
  const [qClass, setQClass] = useState<ClassLevelId>('Class 9');
  const [qError, setQError] = useState('');
  const [qNotice, setQNotice] = useState('');

  // Question Bank search / filter / validation / bulk import / export state
  const [qSearch, setQSearch] = useState('');
  const [qFilterClass, setQFilterClass] = useState<ClassLevelId | 'all'>('all');
  const [qFilterTopic, setQFilterTopic] = useState<QuestionTopicId | 'all'>('all');
  const [qFilterDiff, setQFilterDiff] = useState<DifficultyLevel | 'all'>('all');
  const [qPage, setQPage] = useState(1);
  const [validationReport, setValidationReport] = useState<QuestionValidationReport | null>(null);
  const [qImportFormat, setQImportFormat] = useState<'csv' | 'json'>('csv');
  const [qImportText, setQImportText] = useState('');
  const [qImportSummary, setQImportSummary] = useState('');
  const [exportClassChoice, setExportClassChoice] = useState<string>('Class 9');

  // Vocabulary Bulk import state
  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [importText, setImportText] = useState('');
  const [importSummary, setImportSummary] = useState<string>('');

  const clearWordForm = () => {
    setEditingWord(null);
    setWordText('');
    setHindiMeaning('');
    setSynonymsInput('');
    setAntonymsInput('');
    setPronunciation('');
    setPartOfSpeech('Adjective');
    setDefinition('');
    setExampleSentence('');
    setExampleHindi('');
    setHindiExplanation('');
    setMemoryTrick('');
    setDifficulty('intermediate');
    setCategory('Emotions & Character');
    setFormError('');
  };

  const loadWordIntoForm = (w: VocabWord) => {
    setEditingWord(w);
    setWordText(w.word);
    setHindiMeaning(w.hindiMeaning);
    setSynonymsInput(w.synonyms.map((s) => s.word).join(', '));
    setAntonymsInput(w.antonyms.map((a) => a.word).join(', '));
    setPronunciation(w.pronunciation);
    setPartOfSpeech(w.partOfSpeech);
    setDefinition(w.definition);
    setExampleSentence(w.exampleSentence);
    setExampleHindi(w.exampleHindi);
    setHindiExplanation(w.hindiExplanation);
    setMemoryTrick(w.memoryTrick);
    setDifficulty(w.difficulty);
    setCategory(w.category);
    setFormError('');
    setFormNotice('');
  };

  const handleSaveWord = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormNotice('');

    const trimmedWord = wordText.trim();
    if (!trimmedWord) {
      setFormError('Please enter the English word.');
      return;
    }
    if (isDuplicateWord(words, trimmedWord, editingWord?.id)) {
      setFormError(`Duplicate detected: "${trimmedWord}" already exists in the vocabulary database.`);
      return;
    }
    const synList = synonymsInput
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((word) => ({ word, meaning: '' }));
    const antList = antonymsInput
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((word) => ({ word, meaning: '' }));

    if (synList.length === 0 || antList.length === 0) {
      setFormError('Please enter at least one synonym and one antonym (comma separated).');
      return;
    }

    const payload: VocabWord = {
      id: editingWord ? editingWord.id : `USR-${Date.now()}`,
      word: trimmedWord,
      hindiMeaning: hindiMeaning.trim() || 'अर्थ',
      synonyms: synList,
      antonyms: antList,
      pronunciation: pronunciation.trim() || `/${trimmedWord.toLowerCase()}/`,
      partOfSpeech,
      definition: definition.trim() || `Meaning of ${trimmedWord}.`,
      exampleSentence: exampleSentence.trim() || `Students practiced the word ${trimmedWord} in class.`,
      exampleHindi: exampleHindi.trim() || 'छात्रों ने कक्षा में इस शब्द का अभ्यास किया।',
      hindiExplanation: hindiExplanation.trim() || hindiMeaning.trim() || 'सरल हिंदी अर्थ।',
      memoryTrick: memoryTrick.trim() || `Link ${trimmedWord} with ${synList[0].word}.`,
      relatedWords: editingWord?.relatedWords ?? [],
      difficulty,
      category,
      sourceType: editingWord ? editingWord.sourceType : 'student',
      sourceReference: editingWord ? editingWord.sourceReference : 'Teacher Control Panel',
      needsVerification: false,
    };

    if (editingWord) {
      onUpdateWord(payload);
      setFormNotice(`Updated "${payload.word}" successfully.`);
    } else {
      onAddWord(payload);
      setFormNotice(`Added "${payload.word}" to Custom Vocabulary.`);
    }
    clearWordForm();
  };

  const clearQuestionForm = () => {
    setEditingQuestion(null);
    setQPrompt('');
    setQPromptHi('');
    setQOptA('');
    setQOptB('');
    setQOptC('');
    setQOptD('');
    setQCorrectIdx(0);
    setQExpEn('');
    setQExpHi('');
    setQDiff('intermediate');
    setQTopic('synonyms-mcq');
    setQClass('Class 9');
    setQError('');
  };

  const loadQuestionIntoForm = (q: BankQuestion) => {
    setEditingQuestion(q);
    setQPrompt(q.prompt);
    setQPromptHi(q.promptHindi);
    setQOptA(q.options[0] ?? '');
    setQOptB(q.options[1] ?? '');
    setQOptC(q.options[2] ?? '');
    setQOptD(q.options[3] ?? '');
    setQCorrectIdx(Math.max(0, q.options.indexOf(q.correctAnswer)));
    setQExpEn(q.explanationEn);
    setQExpHi(q.explanationHi);
    setQDiff(q.difficulty);
    setQTopic(q.topic);
    setQClass(q.classLevel);
    setQError('');
    setQNotice('');
  };

  const handleSaveCustomQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    setQError('');
    setQNotice('');
    const opts = [qOptA.trim(), qOptB.trim(), qOptC.trim(), qOptD.trim()];
    if (!qPrompt.trim() || opts.some((o) => !o)) {
      setQError('Please fill the question prompt and all four options.');
      return;
    }
    if (new Set(opts.map((o) => o.toLowerCase())).size !== 4) {
      setQError('All four options must be distinct.');
      return;
    }

    const dup = questionBank.find(
      (q) =>
        q.id !== editingQuestion?.id &&
        q.prompt.trim().toLowerCase() === qPrompt.trim().toLowerCase(),
    );
    if (dup) {
      setQError(`Duplicate detected: this prompt already exists under ID ${dup.id}.`);
      return;
    }

    const topicLabel = QUESTION_TOPICS.find((t) => t.id === qTopic)?.label ?? 'Synonyms MCQ';

    if (editingQuestion) {
      onUpdateQuestion(editingQuestion.id, {
        prompt: qPrompt.trim(),
        promptHindi: qPromptHi.trim() || qPrompt.trim(),
        options: opts as [string, string, string, string],
        correctAnswer: opts[qCorrectIdx],
        explanationEn: qExpEn.trim() || `Correct answer: ${opts[qCorrectIdx]}.`,
        explanationHi: qExpHi.trim() || `सही उत्तर: ${opts[qCorrectIdx]}।`,
        difficulty: qDiff,
        topic: qTopic,
        topicLabel,
        classLevel: qClass,
      });
      setQNotice(`Updated question ${editingQuestion.id} successfully.`);
      clearQuestionForm();
      return;
    }

    const newQ: CustomQuestion = {
      id: `CQ-${Date.now()}`,
      prompt: qPrompt.trim(),
      promptHindi: qPromptHi.trim() || qPrompt.trim(),
      options: opts as [string, string, string, string],
      correctAnswer: opts[qCorrectIdx],
      explanationEn: qExpEn.trim() || `Correct answer: ${opts[qCorrectIdx]}.`,
      explanationHi: qExpHi.trim() || `सही उत्तर: ${opts[qCorrectIdx]}।`,
      difficulty: qDiff,
      topic: qTopic,
      classLevel: qClass,
    };
    onAddCustomQuestion(newQ);
    setQNotice(`Added new question (${newQ.id}) to the Question Bank.`);
    clearQuestionForm();
  };

  const handleBulkImportQuestions = () => {
    const res = parseBulkQuestions(qImportText, qImportFormat, questionBank);
    if (res.added.length > 0) {
      onBulkAddQuestions(res.added);
    }
    const parts = [
      `Imported ${res.added.length} new question(s).`,
      res.duplicates.length > 0 ? `Skipped ${res.duplicates.length} duplicate(s).` : '',
      res.errors.length > 0 ? `Errors: ${res.errors.slice(0, 3).join(' | ')}` : '',
    ].filter(Boolean);
    setQImportSummary(parts.join(' '));
  };

  const handleBulkImport = () => {
    const res = parseBulkVocabulary(importText, importFormat, words);
    if (res.added.length > 0) {
      onBulkAddWords(res.added);
    }
    const summaryParts = [
      `Added ${res.added.length} new word(s).`,
      res.duplicates.length > 0 ? `Skipped ${res.duplicates.length} duplicate(s): ${res.duplicates.join(', ')}.` : '',
      res.errors.length > 0 ? `Errors: ${res.errors.slice(0, 3).join(' | ')}` : '',
    ].filter(Boolean);
    setImportSummary(summaryParts.join(' '));
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportStudentReport = () => {
    const report = {
      platform: 'WONDER WORLD – VOCABULARY MASTER',
      branding: 'POWERED BY VISHWA TECH GROUP · GUIDED BY VISHWENDRA SIR 6350248088',
      exportedAt: new Date().toISOString(),
      student: {
        name: profile.name,
        class: profile.studentClass,
        stars: profile.stars,
        coins: profile.coins,
        streakDays: profile.streakDays,
        wordsLearned: profile.learnedWordIds.length,
        totalWords: words.length,
        weakWords: words.filter((w) => profile.weakWordIds.includes(w.id)).map((w) => w.word),
        favouriteWords: words.filter((w) => profile.favouriteWordIds.includes(w.id)).map((w) => w.word),
        badges: profile.badges,
        examHistory: profile.examHistory,
      },
    };
    triggerDownload(
      JSON.stringify(report, null, 2),
      `wonder-world-student-report-${profile.name.toLowerCase().replace(/\s+/g, '-')}.json`,
      'application/json',
    );
  };

  const filteredList = words.filter(
    (w) =>
      !searchFilter.trim() ||
      w.word.toLowerCase().includes(searchFilter.toLowerCase()) ||
      w.hindiMeaning.includes(searchFilter.trim()),
  );

  const filteredQuestions = useMemo(() => {
    const base = filterBankQuestions(questionBank, {
      classLevel: qFilterClass,
      topic: qFilterTopic,
      difficulty: qFilterDiff,
    });
    const q = qSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (item) =>
        item.prompt.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.correctAnswer.toLowerCase().includes(q) ||
        item.targetWord.toLowerCase().includes(q),
    );
  }, [questionBank, qFilterClass, qFilterTopic, qFilterDiff, qSearch]);

  const PAGE_SIZE = 25;
  const totalQPages = Math.max(1, Math.ceil(filteredQuestions.length / PAGE_SIZE));
  const safeQPage = Math.min(qPage, totalQPages);
  const pagedQuestions = filteredQuestions.slice((safeQPage - 1) * PAGE_SIZE, safeQPage * PAGE_SIZE);

  const handleExportClassOrTrack = (format: 'json' | 'csv') => {
    const isTrack = COMPETITIVE_TRACK_META.some((t) => t.id === exportClassChoice);
    const subset = isTrack
      ? filterBankQuestions(questionBank, { examTrack: exportClassChoice as CompetitiveTrackId })
      : filterBankQuestions(questionBank, { classLevel: exportClassChoice as ClassLevelId });
    const slug = exportClassChoice.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (format === 'json') {
      triggerDownload(exportQuestionsToJson(subset), `wonder-world-test-${slug}.json`, 'application/json');
    } else {
      triggerDownload(exportQuestionsToCsv(subset), `wonder-world-test-${slug}.csv`, 'text/csv;charset=utf-8');
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Teacher Control Panel
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage {words.length} vocabulary words &amp; {questionBank.length.toLocaleString()} practice questions, validate answers, detect duplicates, bulk import/export, and print worksheets.
          </p>
        </div>
      </div>

      {/* Teacher Sub-Tabs */}
      <div role="tablist" aria-label="Teacher panel sections" className="no-print flex flex-wrap gap-2">
        {(
          [
            { id: 'words', label: `Vocabulary Manager (${words.length})` },
            { id: 'questions', label: `Question Bank Admin (${questionBank.length})` },
            { id: 'worksheets', label: 'Printable Worksheet Generator' },
            { id: 'import-export', label: 'Import / Export & Reset' },
          ] as { id: TeacherTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
              tab === t.id
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.id === 'worksheets' && <FileSpreadsheet className="w-3.5 h-3.5" />}
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Vocabulary CRUD */}
      {tab === 'words' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add / Edit Form */}
          <form
            onSubmit={handleSaveWord}
            className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editingWord ? `Edit "${editingWord.word}"` : 'Add New Vocabulary Word'}
              </h2>
              {editingWord && (
                <button
                  type="button"
                  onClick={clearWordForm}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {formError && (
              <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {formError}
              </div>
            )}
            {formNotice && (
              <div role="status" className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {formNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="t-word" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  English Word *
                </label>
                <input
                  id="t-word"
                  type="text"
                  value={wordText}
                  onChange={(e) => setWordText(e.target.value)}
                  placeholder="e.g., Radiant"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="t-hindi" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Hindi Meaning *
                </label>
                <input
                  id="t-hindi"
                  type="text"
                  value={hindiMeaning}
                  onChange={(e) => setHindiMeaning(e.target.value)}
                  placeholder="e.g., चमकदार, दीप्तिमान"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-hindi text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="t-syn" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Synonyms (comma separated) *
              </label>
              <input
                id="t-syn"
                type="text"
                value={synonymsInput}
                onChange={(e) => setSynonymsInput(e.target.value)}
                placeholder="Bright, Glowing, Shining"
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="t-ant" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Antonyms (comma separated) *
              </label>
              <input
                id="t-ant"
                type="text"
                value={antonymsInput}
                onChange={(e) => setAntonymsInput(e.target.value)}
                placeholder="Dull, Dark, Dim"
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="t-pos" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Part of Speech
                </label>
                <select
                  id="t-pos"
                  value={partOfSpeech}
                  onChange={(e) => setPartOfSpeech(e.target.value as PartOfSpeech)}
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="Noun">Noun</option>
                  <option value="Verb">Verb</option>
                  <option value="Adjective">Adjective</option>
                  <option value="Adverb">Adverb</option>
                  <option value="Noun / Verb">Noun / Verb</option>
                </select>
              </div>
              <div>
                <label htmlFor="t-diff" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Difficulty
                </label>
                <select
                  id="t-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="basic">Basic</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label htmlFor="t-cat" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  id="t-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WordCategory)}
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs text-slate-900 dark:text-white"
                >
                  {ALL_WORD_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="t-def" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Simple English Definition
              </label>
              <input
                id="t-def"
                type="text"
                value={definition}
                onChange={(e) => setDefinition(e.target.value)}
                placeholder="Shining brightly with joy or light."
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="t-ex" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Example Sentence
              </label>
              <input
                id="t-ex"
                type="text"
                value={exampleSentence}
                onChange={(e) => setExampleSentence(e.target.value)}
                placeholder="She had a radiant smile after winning the trophy."
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="t-trick" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Memory Trick (Optional)
              </label>
              <input
                id="t-trick"
                type="text"
                value={memoryTrick}
                onChange={(e) => setMemoryTrick(e.target.value)}
                placeholder="Rays of sun = Radiant!"
                className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {editingWord ? 'Update Vocabulary Word' : 'Save Word to Database'}
            </button>
          </form>

          {/* Existing Words Table */}
          <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Vocabulary Entries ({filteredList.length})
              </div>
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search words to edit or delete..."
                aria-label="Filter vocabulary table"
                className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="max-h-[560px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredList.map((w) => (
                <div key={w.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">{w.word}</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        · {w.sourceType === 'textbook' ? 'Textbook Ch.11' : w.sourceType === 'additional' ? 'Additional' : 'Custom'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-hindi truncate">
                      {w.hindiMeaning} · Syn: {w.synonyms.slice(0, 2).map((s) => s.word).join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit ${w.word}`}
                      onClick={() => loadWordIntoForm(w)}
                      className="p-2 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${w.word}`}
                      onClick={() => setPendingDeleteWord(w)}
                      className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Printable Worksheet Generator inside Teacher Control Panel */}
      {tab === 'worksheets' && (
        <WorksheetGenerator words={words} questionBank={questionBank} profile={profile} />
      )}

      {/* TAB 3: Full 1,000+ Question Bank Admin */}
      {tab === 'questions' && (
        <div className="space-y-6">
          {/* Validation, Duplicate Scan & Quick Export Toolbar */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Question Bank Audit, Validation &amp; Export ({questionBank.length.toLocaleString()} Questions)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {customQuestions.length} teacher custom · {questionBank.length - customQuestions.length} built-in verified questions across Classes 3–10 &amp; 10 topics.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setValidationReport(validateQuestionBank(questionBank))}
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-4 h-4" /> Validate All Answers &amp; Scan Duplicates
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      exportQuestionsToJson(questionBank),
                      'wonder-world-complete-question-bank.json',
                      'application/json',
                    )
                  }
                  className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" /> Export Bank JSON
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      exportQuestionsToCsv(questionBank),
                      'wonder-world-complete-question-bank.csv',
                      'text/csv;charset=utf-8',
                    )
                  }
                  className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-600" /> Export Bank CSV
                </button>
              </div>
            </div>

            {/* Class-Wise & Entrance Track Export Row */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
              <label htmlFor="export-class-select" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Export Class-Wise / Exam Test:
              </label>
              <select
                id="export-class-select"
                value={exportClassChoice}
                onChange={(e) => setExportClassChoice(e.target.value)}
                className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <optgroup label="Class-Wise Question Banks">
                  {CLASS_LEVEL_META.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Competitive Exam Tracks">
                  {COMPETITIVE_TRACK_META.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </optgroup>
              </select>
              <button
                type="button"
                onClick={() => handleExportClassOrTrack('json')}
                className="min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                Download Test (JSON)
              </button>
              <button
                type="button"
                onClick={() => handleExportClassOrTrack('csv')}
                className="min-h-[38px] px-3.5 rounded-xl border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-bold"
              >
                Download Test (CSV)
              </button>
            </div>

            {/* Live Audit Validation Result */}
            {validationReport && (
              <div
                data-testid="validation-report"
                className={`rounded-2xl p-4 border text-xs space-y-2 ${
                  validationReport.invalidItems.length === 0 &&
                  validationReport.duplicateIds.length === 0 &&
                  validationReport.duplicatePrompts.length === 0
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Audit Verified: {validationReport.validCount} / {validationReport.total} valid answers (
                    {validationReport.total > 0
                      ? Math.round((validationReport.validCount / validationReport.total) * 100)
                      : 0}
                    %)
                  </span>
                  <span className="tabular-nums">
                    Duplicate IDs: {validationReport.duplicateIds.length} · Duplicate Prompts:{' '}
                    {validationReport.duplicatePrompts.length} · Invalid: {validationReport.invalidItems.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] opacity-90">
                  {CLASS_LEVEL_META.map((c) => (
                    <span key={c.id}>
                      {c.id}: <strong>{validationReport.classCounts[c.id]}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Add / Edit Question Form */}
            <form
              onSubmit={handleSaveCustomQuestion}
              className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {editingQuestion ? `Edit Question (${editingQuestion.id})` : 'Add New Question Manually'}
                </h2>
                {editingQuestion && (
                  <button
                    type="button"
                    onClick={clearQuestionForm}
                    className="text-xs font-semibold text-slate-500 hover:text-slate-900"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              {qError && (
                <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {qError}
                </div>
              )}
              {qNotice && (
                <div role="status" className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {qNotice}
                </div>
              )}
              <div>
                <label htmlFor="cq-prompt" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Question Prompt (English) *
                </label>
                <input
                  id="cq-prompt"
                  type="text"
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Choose the synonym of 'Valour':"
                  className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="cq-prompt-hi" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Hindi Prompt (Optional)
                </label>
                <input
                  id="cq-prompt-hi"
                  type="text"
                  value={qPromptHi}
                  onChange={(e) => setQPromptHi(e.target.value)}
                  placeholder="'Valour' का समानार्थी शब्द चुनें:"
                  className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-hindi text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Option A', val: qOptA, set: setQOptA },
                  { label: 'Option B', val: qOptB, set: setQOptB },
                  { label: 'Option C', val: qOptC, set: setQOptC },
                  { label: 'Option D', val: qOptD, set: setQOptD },
                ].map((o) => (
                  <div key={o.label}>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">{o.label} *</label>
                    <input
                      type="text"
                      value={o.val}
                      onChange={(e) => o.set(e.target.value)}
                      className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="cq-correct" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Correct Option
                  </label>
                  <select
                    id="cq-correct"
                    value={qCorrectIdx}
                    onChange={(e) => setQCorrectIdx(Number(e.target.value))}
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    <option value={0}>Option A</option>
                    <option value={1}>Option B</option>
                    <option value={2}>Option C</option>
                    <option value={3}>Option D</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cq-diff" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Difficulty
                  </label>
                  <select
                    id="cq-diff"
                    value={qDiff}
                    onChange={(e) => setQDiff(e.target.value as DifficultyLevel)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="basic">Basic</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cq-topic" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Topic (A–J)
                  </label>
                  <select
                    id="cq-topic"
                    value={qTopic}
                    onChange={(e) => setQTopic(e.target.value as QuestionTopicId)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    {QUESTION_TOPICS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code}. {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="cq-class" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Class Level
                  </label>
                  <select
                    id="cq-class"
                    value={qClass}
                    onChange={(e) => setQClass(e.target.value as ClassLevelId)}
                    className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    {CLASS_LEVEL_META.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <input
                type="text"
                value={qExpEn}
                onChange={(e) => setQExpEn(e.target.value)}
                placeholder="English Explanation (optional)"
                aria-label="English explanation"
                className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={qExpHi}
                onChange={(e) => setQExpHi(e.target.value)}
                placeholder="Hindi Explanation (optional)"
                aria-label="Hindi explanation"
                className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-hindi text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold"
              >
                {editingQuestion ? 'Save Question Changes' : 'Add Question to Bank'}
              </button>
            </form>

            {/* Searchable & Paginated 1,000+ Question Table */}
            <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    Browse &amp; Manage Questions ({filteredQuestions.length} matching)
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    Page {safeQPage} of {totalQPages}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <div className="sm:col-span-2 relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={qSearch}
                      onChange={(e) => {
                        setQSearch(e.target.value);
                        setQPage(1);
                      }}
                      placeholder="Search prompt, ID, or answer..."
                      aria-label="Search question bank"
                      className="w-full min-h-[36px] pl-8 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <select
                    aria-label="Filter questions by class"
                    value={qFilterClass}
                    onChange={(e) => {
                      setQFilterClass(e.target.value as ClassLevelId | 'all');
                      setQPage(1);
                    }}
                    className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="all">All Classes</option>
                    {CLASS_LEVEL_META.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter questions by topic"
                    value={qFilterTopic}
                    onChange={(e) => {
                      setQFilterTopic(e.target.value as QuestionTopicId | 'all');
                      setQPage(1);
                    }}
                    className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs font-semibold text-slate-900 dark:text-white"
                  >
                    <option value="all">All 10 Topics</option>
                    {QUESTION_TOPICS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code}. {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">Difficulty:</span>
                  {(['all', 'basic', 'intermediate', 'advanced'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setQFilterDiff(d);
                        setQPage(1);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize ${
                        qFilterDiff === d
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-[520px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {pagedQuestions.map((q) => (
                  <div key={q.id} className="px-4 py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        <strong className="text-slate-700 dark:text-slate-300">{q.id}</strong> · {q.classLevel} ·{' '}
                        {q.topicLabel} · <span className="capitalize">{q.difficulty}</span>
                        {q.isCustom ? ' · Custom' : ''}
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                        {q.prompt}
                      </div>
                      <div className="text-xs text-emerald-700 dark:text-emerald-400">
                        Ans: <strong>{q.correctAnswer}</strong> · Options: {q.options.join(' | ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit question ${q.id}`}
                        onClick={() => loadQuestionIntoForm(q)}
                        className="p-2 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete question ${q.id}`}
                        onClick={() => setPendingDeleteQuestion(q)}
                        className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {totalQPages > 1 && (
                <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    disabled={safeQPage <= 1}
                    onClick={() => setQPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-slate-500 tabular-nums">
                    Showing {(safeQPage - 1) * PAGE_SIZE + 1}–{Math.min(safeQPage * PAGE_SIZE, filteredQuestions.length)} of{' '}
                    {filteredQuestions.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeQPage >= totalQPages}
                    onClick={() => setQPage((p) => Math.min(totalQPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Bulk Import Questions (JSON / CSV) */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-600" /> Bulk Import Questions (JSON / CSV) with Duplicate Guard
              </h2>
              <select
                aria-label="Question bulk import format"
                value={qImportFormat}
                onChange={(e) => setQImportFormat(e.target.value as 'csv' | 'json')}
                className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="csv">CSV Format</option>
                <option value="json">JSON Format</option>
              </select>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {qImportFormat === 'csv'
                ? 'CSV columns: prompt,optionA,optionB,optionC,optionD,correctAnswer,topic,classLevel,difficulty,explanationEn,explanationHi'
                : 'Paste a JSON array of objects with prompt, options (4 items), correctAnswer, topic, classLevel, difficulty.'}
            </p>
            <textarea
              rows={5}
              value={qImportText}
              onChange={(e) => setQImportText(e.target.value)}
              placeholder={
                qImportFormat === 'csv'
                  ? 'prompt,optionA,optionB,optionC,optionD,correctAnswer,topic,classLevel,difficulty\n"Choose the synonym of Brave",Courageous,Timid,Weak,Lazy,Courageous,synonyms-mcq,Class 6,basic'
                  : '[{"prompt":"Choose the synonym of Brave","options":["Courageous","Timid","Weak","Lazy"],"correctAnswer":"Courageous","topic":"synonyms-mcq","classLevel":"Class 6","difficulty":"basic"}]'
              }
              aria-label="Bulk import questions text"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs font-mono text-slate-900 dark:text-white"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!qImportText.trim()}
                onClick={handleBulkImportQuestions}
                className="min-h-[42px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold"
              >
                Import Questions Now
              </button>
              {qImportSummary && (
                <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">{qImportSummary}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Bulk Import / Export & Progress Reset */}
      {tab === 'import-export' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Bulk Import */}
          <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
                <Upload className="w-5 h-5 text-blue-600" /> Bulk Import with Duplicate Detection
              </h2>
              <select
                aria-label="Import format"
                value={importFormat}
                onChange={(e) => setImportFormat(e.target.value as 'csv' | 'json')}
                className="min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="csv">CSV Format</option>
                <option value="json">JSON Format</option>
              </select>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {importFormat === 'csv'
                ? 'CSV columns: word,hindiMeaning,synonyms(; separated),antonyms(; separated),definition,exampleSentence,difficulty'
                : 'Paste a JSON array of word objects with word, hindiMeaning, synonyms, antonyms, definition.'}
            </p>
            <textarea
              rows={7}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={
                importFormat === 'csv'
                  ? 'word,hindiMeaning,synonyms,antonyms,definition,exampleSentence,difficulty\nRadiant,चमकदार,Bright;Glowing,Dull;Dark,Shining brightly,The radiant sun lit the sky.,basic'
                  : '[{"word":"Radiant","hindiMeaning":"चमकदार","synonyms":["Bright","Glowing"],"antonyms":["Dull","Dark"],"definition":"Shining brightly"}]'
              }
              aria-label="Bulk import vocabulary data"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs font-mono text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={handleBulkImport}
              disabled={!importText.trim()}
              className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-bold"
            >
              Import Vocabulary Now
            </button>
            {importSummary && (
              <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3 text-xs font-semibold text-blue-800 dark:text-blue-200">
                {importSummary}
              </div>
            )}
          </div>

          {/* Export & Reset */}
          <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Download className="w-5 h-5 text-emerald-600" /> Export Data &amp; Reports
            </h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  triggerDownload(
                    JSON.stringify(
                      {
                        textbook: words.filter((w) => w.sourceType === 'textbook'),
                        additional: words.filter((w) => w.sourceType === 'additional'),
                        student: words.filter((w) => w.sourceType === 'student'),
                      },
                      null,
                      2,
                    ),
                    'wonder-world-vocabulary-database.json',
                    'application/json',
                  )
                }
                className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between"
              >
                <span>Export Structured Vocabulary JSON</span>
                <Download className="w-4 h-4 text-blue-600" />
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerDownload(exportVocabularyToCsv(words), 'wonder-world-vocabulary.csv', 'text/csv;charset=utf-8')
                }
                className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between"
              >
                <span>Export Vocabulary CSV (Excel / Sheets)</span>
                <Download className="w-4 h-4 text-emerald-600" />
              </button>
              <button
                type="button"
                onClick={handleExportStudentReport}
                className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between"
              >
                <span>Export Student Progress Report ({profile.name})</span>
                <Download className="w-4 h-4 text-violet-600" />
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-rose-700 dark:text-rose-400">Danger Zone</div>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="w-full min-h-[44px] px-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" /> Reset Student Progress
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Word Modal (Protects original textbook words with clear warning) */}
      {pendingDeleteWord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-600 font-bold text-base">
              <AlertTriangle className="w-5 h-5" /> Delete &ldquo;{pendingDeleteWord.word}&rdquo;?
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {pendingDeleteWord.sourceType === 'textbook'
                ? 'Warning: This is an ORIGINAL Chapter 11 JNVST Class 9 textbook entry. Are you sure you want to remove it?'
                : 'This word will be permanently removed from your custom vocabulary list.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteWord(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteWord(pendingDeleteWord);
                  setPendingDeleteWord(null);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Question Modal */}
      {pendingDeleteQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-600 font-bold text-base">
              <AlertTriangle className="w-5 h-5" /> Delete Question {pendingDeleteQuestion.id}?
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              &ldquo;{pendingDeleteQuestion.prompt}&rdquo;
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteQuestion(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteQuestion(pendingDeleteQuestion.id);
                  setPendingDeleteQuestion(null);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Reset Student Progress Modal */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-rose-600">Reset Student Progress?</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              This will reset learned words, stars, coins, and test history for <strong>{profile.name}</strong>. Your vocabulary database will stay safe.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmResetOpen(false);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Yes, Reset Progress
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
