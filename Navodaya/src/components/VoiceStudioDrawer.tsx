import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Square, Volume2, X } from 'lucide-react';
import { voiceController, VoiceState } from '../utils/voiceController';

interface VoiceStudioDrawerProps {
  open: boolean;
  onClose: () => void;
  sampleWord?: { word: string; definition: string; exampleSentence: string; hindiMeaning: string };
}

export const VoiceStudioDrawer: React.FC<VoiceStudioDrawerProps> = ({ open, onClose, sampleWord }) => {
  const [voiceState, setVoiceState] = useState<VoiceState>(() => voiceController.getState());

  useEffect(() => voiceController.subscribe(setVoiceState), []);

  if (!open) return null;

  const englishVoices = voiceState.voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const hindiVoices = voiceState.voices.filter((v) => v.lang.toLowerCase().startsWith('hi'));

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="Voice Studio"
        className="w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto border-l border-slate-200 dark:border-slate-800 p-6 flex flex-col gap-6 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <Volume2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Voice Studio</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Centralized English &amp; Hindi Pronunciation Controller
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Voice Studio"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!voiceState.supported ? (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-800 dark:text-amber-200">
            Browser Speech Synthesis is not available on this device. All phonetic pronunciations remain visible on every word card.
          </div>
        ) : (
          <>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200 mb-2">
                  <label htmlFor="voice-rate-slider">Speaking Speed</label>
                  <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
                    {voiceState.rate.toFixed(2)}x
                  </span>
                </div>
                <input
                  id="voice-rate-slider"
                  type="range"
                  min={0.6}
                  max={1.4}
                  step={0.05}
                  value={voiceState.rate}
                  onChange={(e) => voiceController.setRate(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
                <div className="flex justify-between text-xs text-slate-400 mt-1">
                  <span>Slow (0.6x)</span>
                  <span>Normal (1.0x)</span>
                  <span>Fast (1.4x)</span>
                </div>
              </div>

              <div>
                <label htmlFor="english-voice-select" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  English Voice
                </label>
                <select
                  id="english-voice-select"
                  value={voiceState.englishVoiceName}
                  onChange={(e) => voiceController.setEnglishVoice(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  {englishVoices.length === 0 && <option value="">Default Browser English</option>}
                  {englishVoices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="hindi-voice-select" className="block text-sm font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                  Hindi Voice (हिंदी आवाज़)
                </label>
                <select
                  id="hindi-voice-select"
                  value={voiceState.hindiVoiceName}
                  onChange={(e) => voiceController.setHindiVoice(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                >
                  {hindiVoices.length === 0 && <option value="">Default Hindi (hi-IN)</option>}
                  {hindiVoices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4 space-y-3">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Playback Controls · {voiceState.speaking ? (voiceState.paused ? 'Paused' : 'Speaking') : 'Ready'}
              </div>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    voiceState.paused
                      ? voiceController.resume()
                      : voiceController.speak(
                          voiceState.lastText || sampleWord?.word || 'Affection',
                          voiceState.lastLang,
                        )
                  }
                  className="min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  Play
                </button>
                <button
                  type="button"
                  onClick={() => voiceController.pause()}
                  className="min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Pause className="w-4 h-4" />
                  Pause
                </button>
                <button
                  type="button"
                  onClick={() => voiceController.stop()}
                  className="min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Square className="w-4 h-4" />
                  Stop
                </button>
                <button
                  type="button"
                  onClick={() => voiceController.repeat()}
                  className="min-h-[44px] flex flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Repeat
                </button>
              </div>
            </div>

            {sampleWord && (
              <div className="space-y-2.5">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Quick Listen — {sampleWord.word}
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => voiceController.speak(sampleWord.word, 'en')}
                    className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between"
                  >
                    <span>Pronounce Word ({sampleWord.word})</span>
                    <Volume2 className="w-4 h-4 text-blue-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => voiceController.speak(sampleWord.definition, 'en')}
                    className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between"
                  >
                    <span>Listen to English Meaning</span>
                    <Volume2 className="w-4 h-4 text-blue-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => voiceController.speak(sampleWord.hindiMeaning, 'hi')}
                    className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between font-hindi"
                  >
                    <span>हिंदी अर्थ सुनें ({sampleWord.hindiMeaning})</span>
                    <Volume2 className="w-4 h-4 text-violet-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => voiceController.speak(sampleWord.exampleSentence, 'en')}
                    className="w-full min-h-[44px] text-left px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between"
                  >
                    <span>Listen to Example Sentence</span>
                    <Volume2 className="w-4 h-4 text-cyan-600" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
