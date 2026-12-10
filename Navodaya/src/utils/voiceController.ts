export interface VoiceState {
  supported: boolean;
  speaking: boolean;
  paused: boolean;
  rate: number;
  englishVoiceName: string;
  hindiVoiceName: string;
  lastText: string;
  lastLang: 'en' | 'hi';
  voices: SpeechSynthesisVoice[];
}

type Listener = (state: VoiceState) => void;

class CentralizedVoiceController {
  private state: VoiceState = {
    supported: typeof window !== 'undefined' && 'speechSynthesis' in window,
    speaking: false,
    paused: false,
    rate: 0.95,
    englishVoiceName: '',
    hindiVoiceName: '',
    lastText: '',
    lastLang: 'en',
    voices: [],
  };

  private listeners = new Set<Listener>();

  constructor() {
    if (this.state.supported) {
      this.loadVoices();
      window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
    }
  }

  private loadVoices() {
    if (!this.state.supported) return;
    const voices = window.speechSynthesis.getVoices();
    const enVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    const hiVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('hi-in')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('hi'));

    this.state = {
      ...this.state,
      voices,
      englishVoiceName: this.state.englishVoiceName || enVoice?.name || '',
      hindiVoiceName: this.state.hindiVoiceName || hiVoice?.name || '',
    };
    this.notify();
  }

  private notify() {
    const snapshot = { ...this.state };
    this.listeners.forEach((fn) => fn(snapshot));
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn({ ...this.state });
    return () => {
      this.listeners.delete(fn);
    };
  }

  getState(): VoiceState {
    return { ...this.state };
  }

  setRate(rate: number) {
    this.state = { ...this.state, rate: Math.min(1.5, Math.max(0.55, rate)) };
    this.notify();
  }

  setEnglishVoice(name: string) {
    this.state = { ...this.state, englishVoiceName: name };
    this.notify();
  }

  setHindiVoice(name: string) {
    this.state = { ...this.state, hindiVoiceName: name };
    this.notify();
  }

  speak(text: string, lang: 'en' | 'hi' = 'en') {
    if (!this.state.supported || !text.trim()) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = this.state.rate;
      utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';

      const targetVoiceName = lang === 'hi' ? this.state.hindiVoiceName : this.state.englishVoiceName;
      const matched = this.state.voices.find((v) => v.name === targetVoiceName);
      if (matched) utterance.voice = matched;

      utterance.onstart = () => {
        this.state = { ...this.state, speaking: true, paused: false, lastText: text, lastLang: lang };
        this.notify();
      };
      utterance.onend = () => {
        this.state = { ...this.state, speaking: false, paused: false };
        this.notify();
      };
      utterance.onerror = () => {
        this.state = { ...this.state, speaking: false, paused: false };
        this.notify();
      };

      this.state = { ...this.state, lastText: text, lastLang: lang };
      window.speechSynthesis.speak(utterance);
      this.notify();
    } catch {
      this.state = { ...this.state, speaking: false, paused: false };
      this.notify();
    }
  }

  pause() {
    if (!this.state.supported || !this.state.speaking) return;
    window.speechSynthesis.pause();
    this.state = { ...this.state, paused: true };
    this.notify();
  }

  resume() {
    if (!this.state.supported) return;
    window.speechSynthesis.resume();
    this.state = { ...this.state, paused: false };
    this.notify();
  }

  stop() {
    if (!this.state.supported) return;
    window.speechSynthesis.cancel();
    this.state = { ...this.state, speaking: false, paused: false };
    this.notify();
  }

  repeat() {
    if (this.state.lastText) {
      this.speak(this.state.lastText, this.state.lastLang);
    }
  }
}

export const voiceController = new CentralizedVoiceController();
