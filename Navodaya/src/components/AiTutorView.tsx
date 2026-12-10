import React, { useState } from 'react';
import { Bot, Send, Sparkles, Volume2, Wifi, WifiOff } from 'lucide-react';
import { LanguageMode, VocabWord } from '../types/vocab';
import { generateOfflineTutorReply } from '../utils/offlineTutor';
import { voiceController } from '../utils/voiceController';

interface AiTutorViewProps {
  words: VocabWord[];
  initialWordId?: string;
  languageMode: LanguageMode;
}

interface TutorMessage {
  id: string;
  role: 'student' | 'teacher';
  text: string;
  sourceLabel?: string;
}

const QUICK_PROMPTS = [
  'What is the meaning of this word?',
  'Give five synonyms.',
  'Give five antonyms.',
  'Explain in Hindi.',
  'Make a sentence.',
  'How can I remember this word?',
  'Test me on this word.',
];

export const AiTutorView: React.FC<AiTutorViewProps> = ({ words, initialWordId, languageMode }) => {
  const [selectedWordId, setSelectedWordId] = useState<string>(initialWordId || words[0]?.id || '');
  const [mode, setMode] = useState<'auto' | 'offline'>('auto');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: 'welcome',
      role: 'teacher',
      text: 'Namaste! I am your Wonder World Vocabulary Teacher. Pick any word above and tap a quick question or type your own doubt in English or Hindi.',
      sourceLabel: 'Wonder World Tutor',
    },
  ]);

  const selectedWord = words.find((w) => w.id === selectedWordId) ?? words[0];

  const askQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const studentMsg: TutorMessage = {
      id: `s-${Date.now()}`,
      role: 'student',
      text: trimmed,
    };
    setMessages((prev) => [...prev, studentMsg]);
    setInput('');

    const isOffline = mode === 'offline' || (typeof navigator !== 'undefined' && !navigator.onLine);
    if (isOffline) {
      const local = generateOfflineTutorReply(trimmed, words, selectedWord, languageMode);
      setMessages((prev) => [
        ...prev,
        {
          id: `t-${Date.now()}`,
          role: 'teacher',
          text: local.reply,
          sourceLabel: 'Offline Smart Tutor (Local Database)',
        },
      ]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          languageMode,
          wordContext: selectedWord
            ? {
                word: selectedWord.word,
                hindiMeaning: selectedWord.hindiMeaning,
                synonyms: selectedWord.synonyms.map((s) => s.word),
                antonyms: selectedWord.antonyms.map((a) => a.word),
                definition: selectedWord.definition,
                exampleSentence: selectedWord.exampleSentence,
              }
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.reply) {
        const local = generateOfflineTutorReply(trimmed, words, selectedWord, languageMode);
        setMessages((prev) => [
          ...prev,
          {
            id: `t-${Date.now()}`,
            role: 'teacher',
            text: `${local.reply}\n\n(Note: Online AI service unavailable — answered instantly from your offline Wonder World vocabulary database.)`,
            sourceLabel: 'Offline Fallback Tutor',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `t-${Date.now()}`,
            role: 'teacher',
            text: data.reply,
            sourceLabel: 'AI Vocabulary Teacher',
          },
        ]);
      }
    } catch {
      const local = generateOfflineTutorReply(trimmed, words, selectedWord, languageMode);
      setMessages((prev) => [
        ...prev,
        {
          id: `t-${Date.now()}`,
          role: 'teacher',
          text: local.reply,
          sourceLabel: 'Offline Smart Tutor',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            AI Vocabulary Teacher
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ask meanings, 5 synonyms, 5 antonyms, Hindi explanations, sentences, memory tricks, or quick mini-tests.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 self-start">
          <button
            type="button"
            onClick={() => setMode('auto')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
              mode === 'auto'
                ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" /> Auto (AI + Offline)
          </button>
          <button
            type="button"
            onClick={() => setMode('offline')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
              mode === 'offline'
                ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <WifiOff className="w-3.5 h-3.5" /> Instant Offline Mode
          </button>
        </div>
      </div>

      {/* Focused Word Picker + 7 Quick Prompts */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label htmlFor="tutor-word-picker" className="text-xs font-bold text-slate-700 dark:text-slate-200 shrink-0">
            Selected Word:
          </label>
          <select
            id="tutor-word-picker"
            value={selectedWord?.id ?? ''}
            onChange={(e) => setSelectedWordId(e.target.value)}
            className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-semibold text-slate-900 dark:text-white"
          >
            {words.map((w) => (
              <option key={w.id} value={w.id}>
                {w.word} — {w.hindiMeaning}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => void askQuestion(q)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-400 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Conversation Transcript */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
        <div className="p-5 space-y-4 max-h-[430px] overflow-y-auto">
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'student' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed space-y-2 ${
                  m.role === 'student'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                }`}
              >
                {m.role === 'teacher' && (
                  <div className="flex items-center justify-between gap-4 text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                    <span className="inline-flex items-center gap-1">
                      <Bot className="w-3.5 h-3.5" /> {m.sourceLabel}
                    </span>
                    <button
                      type="button"
                      aria-label="Listen to teacher response"
                      onClick={() => voiceController.speak(m.text, languageMode === 'hi' ? 'hi' : 'en')}
                      className="hover:underline inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Listen
                    </button>
                  </div>
                )}
                <div className="whitespace-pre-line font-hindi">{m.text}</div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Teacher is preparing your explanation...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askQuestion(input);
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask anything about "${selectedWord?.word ?? 'vocabulary'}"...`}
            aria-label="Ask vocabulary teacher"
            className="flex-1 min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="min-h-[46px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-sm font-bold inline-flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" /> Ask
          </button>
        </form>
      </div>
    </div>
  );
};
