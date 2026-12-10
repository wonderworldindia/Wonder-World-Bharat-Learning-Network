import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, History, Search, Volume2, X } from 'lucide-react';
import { CLASS_LEVEL_META, COMPETITIVE_TRACK_META } from '../data/questionBank';
import { ALL_WORD_CATEGORIES, getAlphabetCounts, searchVocabulary } from '../data/vocabDatabase';
import {
  ClassLevelId,
  CompetitiveTrackId,
  DifficultyLevel,
  SourceCategory,
  VocabWord,
  WordCategory,
} from '../types/vocab';
import { voiceController } from '../utils/voiceController';

interface ExplorerViewProps {
  words: VocabWord[];
  learnedWordIds: string[];
  searchHistory: string[];
  onRecordSearch: (term: string) => void;
  onOpenWordInStudio: (wordId: string) => void;
}

export const ExplorerView: React.FC<ExplorerViewProps> = ({
  words,
  learnedWordIds,
  searchHistory,
  onRecordSearch,
  onOpenWordInStudio,
}) => {
  const [explorerMode, setExplorerMode] = useState<'synonym' | 'antonym'>('synonym');
  const [query, setQuery] = useState('');
  const [letter, setLetter] = useState<string>('ALL');
  const [category, setCategory] = useState<WordCategory | 'all'>('all');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [source, setSource] = useState<SourceCategory | 'all'>('all');
  const [classFilter, setClassFilter] = useState<ClassLevelId | 'all'>('all');
  const [trackFilter, setTrackFilter] = useState<CompetitiveTrackId | 'all'>('all');
  const [page, setPage] = useState(1);
  const [focusedWordId, setFocusedWordId] = useState<string>(words[0]?.id ?? '');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const alphaCounts = useMemo(() => getAlphabetCounts(words), [words]);

  const results = useMemo(() => {
    const base = searchVocabulary(words, query, { letter, category, difficulty, source });
    return base.filter((w) => {
      if (classFilter !== 'all' && w.classLevel !== classFilter) return false;
      if (trackFilter !== 'all' && !(w.examTracks ?? []).includes(trackFilter)) return false;
      return true;
    });
  }, [words, query, letter, category, difficulty, source, classFilter, trackFilter]);

  const PAGE_SIZE = 40;
  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedResults = results.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    return searchVocabulary(words, query).slice(0, 6);
  }, [words, query]);

  const focusedWord = useMemo(
    () => results.find((w) => w.id === focusedWordId) ?? results[0] ?? words[0],
    [results, focusedWordId, words],
  );

  const handleSelectSuggestion = (w: VocabWord) => {
    setQuery(w.word);
    setFocusedWordId(w.id);
    setShowSuggestions(false);
    onRecordSearch(w.word);
  };

  const letters = ['ALL', ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))];

  return (
    <div className="space-y-6">
      {/* Header & Dual Module Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {explorerMode === 'synonym' ? 'Synonym Explorer' : 'Antonym Explorer'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {explorerMode === 'synonym'
              ? 'Discover similar-meaning words with Hindi translations, examples & pronunciation.'
              : 'Discover opposite-meaning words with Hindi contrasts, examples & pronunciation.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Explorer mode"
          className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={explorerMode === 'synonym'}
            onClick={() => setExplorerMode('synonym')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              explorerMode === 'synonym'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            Synonym Explorer (समानार्थी)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={explorerMode === 'antonym'}
            onClick={() => setExplorerMode('antonym')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
              explorerMode === 'antonym'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300'
            }`}
          >
            Antonym Explorer (विलोम)
          </button>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Search Input with Live Suggestions */}
          <div className="lg:col-span-5 relative">
            <label htmlFor="explorer-search-input" className="sr-only">
              Search by English word, synonym, antonym, or Hindi meaning
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="explorer-search-input"
              type="text"
              value={query}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim()) {
                  onRecordSearch(query.trim());
                  setShowSuggestions(false);
                }
              }}
              placeholder="Search English or Hindi (e.g., Affection, स्नेह, Brave)..."
              className="w-full min-h-[44px] pl-10 pr-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-20 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => handleSelectSuggestion(s)}
                    className="w-full px-4 py-2.5 text-left hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">{s.word}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-hindi truncate">
                      {s.hindiMeaning}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value as WordCategory | 'all')}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              {ALL_WORD_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel | 'all')}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Levels</option>
              <option value="basic">Basic</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by source"
              value={source}
              onChange={(e) => {
                setSource(e.target.value as SourceCategory | 'all');
                setPage(1);
              }}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Sources</option>
              <option value="textbook">Textbook Ch. 11</option>
              <option value="additional">Additional Bank</option>
              <option value="student">Custom Words</option>
            </select>
          </div>
        </div>

        {/* Class 3–10 & Competitive Exam Track Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            aria-label="Filter vocabulary by class level"
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value as ClassLevelId | 'all');
              setPage(1);
            }}
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Class Levels (Class 3–10)</option>
            {CLASS_LEVEL_META.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter vocabulary by competitive exam track"
            value={trackFilter}
            onChange={(e) => {
              setTrackFilter(e.target.value as CompetitiveTrackId | 'all');
              setPage(1);
            }}
            className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Competitive Exam Tracks (JNVST, Sainik, Army, CBSE)</option>
            {COMPETITIVE_TRACK_META.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {/* Recent Search History */}
        {searchHistory.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 font-medium">
              <History className="w-3.5 h-3.5" /> Recent:
            </span>
            {searchHistory.slice(0, 6).map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => setQuery(term)}
                className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
              >
                {term}
              </button>
            ))}
          </div>
        )}

        {/* Alphabetical A–Z Word Browser */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {letters.map((l) => {
            const count = l === 'ALL' ? words.length : alphaCounts[l] ?? 0;
            const disabled = l !== 'ALL' && count === 0;
            const active = letter === l;
            return (
              <button
                key={l}
                type="button"
                disabled={disabled}
                onClick={() => setLetter(l)}
                className={`min-w-[34px] h-9 px-2 rounded-lg text-xs font-bold transition-colors shrink-0 ${
                  active
                    ? 'bg-blue-600 text-white'
                    : disabled
                      ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {l}
              </button>
            );
          })}
        </div>
      </div>

      {/* Master-Detail Explorer Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Word List */}
        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            <span>Matching Words</span>
            <span>{results.length} found</span>
          </div>

          {results.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400 space-y-2">
              <p>No words matched your filter.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setLetter('ALL');
                  setCategory('all');
                  setDifficulty('all');
                  setSource('all');
                  setClassFilter('all');
                  setTrackFilter('all');
                  setPage(1);
                }}
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <>
              <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {pagedResults.map((w) => {
                  const selected = focusedWord?.id === w.id;
                  const learned = learnedWordIds.includes(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setFocusedWordId(w.id)}
                      className={`w-full px-4 py-3.5 text-left transition-colors flex items-center justify-between gap-3 ${
                        selected
                          ? 'bg-blue-50 dark:bg-blue-950/50'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 dark:text-white">{w.word}</span>
                          {w.classLevel && (
                            <span className="text-[10px] font-semibold text-slate-400">{w.classLevel}</span>
                          )}
                          {learned && (
                            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                              · Learned
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-hindi truncate mt-0.5">
                          {w.hindiMeaning}
                        </div>
                      </div>
                      <div className="text-xs font-medium text-slate-400 shrink-0">
                        {explorerMode === 'synonym' ? w.synonyms[0]?.word : w.antonyms[0]?.word}
                      </div>
                    </button>
                  );
                })}
              </div>
              {totalPages > 1 && (
                <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <span className="text-slate-500 tabular-nums">
                    Page {safePage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Focused Word Synonym/Antonym Map */}
        {focusedWord && (
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {focusedWord.partOfSpeech} · {focusedWord.difficulty}
                  {focusedWord.classLevel ? ` · ${focusedWord.classLevel}` : ''} · {focusedWord.category}
                </div>
                {focusedWord.examTracks && focusedWord.examTracks.length > 0 && (
                  <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 mt-0.5">
                    Exams: {focusedWord.examTracks.join(' · ')}
                  </div>
                )}
                <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {focusedWord.word}
                </h2>
                <div className="text-sm text-slate-500 dark:text-slate-400">{focusedWord.pronunciation}</div>
                <div className="font-hindi text-lg font-bold text-blue-700 dark:text-blue-400 mt-1">
                  {focusedWord.hindiMeaning}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label={`Pronounce ${focusedWord.word}`}
                  onClick={() => voiceController.speak(focusedWord.word, 'en')}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center hover:bg-blue-100"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWordInStudio(focusedWord.id)}
                  className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <BookOpen className="w-4 h-4" /> Open Studio
                </button>
              </div>
            </div>

            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200">{focusedWord.definition}</p>

            {/* Primary Spotlight Section depending on Explorer Mode */}
            <div className="space-y-3">
              <h3
                className={`font-display text-lg font-bold ${
                  explorerMode === 'synonym'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {explorerMode === 'synonym'
                  ? `Similar-Meaning Words (Synonyms of ${focusedWord.word})`
                  : `Opposite-Meaning Words (Antonyms of ${focusedWord.word})`}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(explorerMode === 'synonym' ? focusedWord.synonyms : focusedWord.antonyms).map((item) => (
                  <div
                    key={item.word}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-3.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">{item.word}</div>
                      {item.meaning && (
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.meaning}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Listen to ${item.word}`}
                      onClick={() => voiceController.speak(item.word, 'en')}
                      className="p-2 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Secondary Opposite/Similar Cross-reference */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm text-slate-600 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">
                  {explorerMode === 'synonym' ? 'Antonyms:' : 'Synonyms:'}
                </strong>{' '}
                {(explorerMode === 'synonym' ? focusedWord.antonyms : focusedWord.synonyms)
                  .map((t) => t.word)
                  .join(', ')}
              </div>
              <button
                type="button"
                onClick={() => setExplorerMode(explorerMode === 'synonym' ? 'antonym' : 'synonym')}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                Switch to {explorerMode === 'synonym' ? 'Antonym' : 'Synonym'} View <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Examples & Related Vocabulary */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Example 1 in Context</div>
                <p className="text-sm text-slate-900 dark:text-white font-medium">&ldquo;{focusedWord.exampleSentence}&rdquo;</p>
                <p className="font-hindi text-sm text-slate-600 dark:text-slate-300">{focusedWord.exampleHindi}</p>
              </div>
              {focusedWord.secondExampleSentence && (
                <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Example 2 in Context</div>
                  <p className="text-sm text-slate-900 dark:text-white font-medium">
                    &ldquo;{focusedWord.secondExampleSentence}&rdquo;
                  </p>
                  {focusedWord.secondExampleHindi && (
                    <p className="font-hindi text-sm text-slate-600 dark:text-slate-300">
                      {focusedWord.secondExampleHindi}
                    </p>
                  )}
                </div>
              )}
              {focusedWord.relatedWords.length > 0 && (
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                  Related Vocabulary: {focusedWord.relatedWords.join(' · ')}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
