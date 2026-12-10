class SoundEffectsEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', startOffset = 0, gainVal = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime + startOffset);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + startOffset);
    osc.stop(ctx.currentTime + startOffset + duration);
  }

  playCorrect() {
    this.playTone(523.25, 0.12, 'triangle', 0, 0.09);
    this.playTone(659.25, 0.18, 'triangle', 0.09, 0.09);
  }

  playWrong() {
    this.playTone(220, 0.16, 'sawtooth', 0, 0.06);
    this.playTone(175, 0.22, 'sawtooth', 0.12, 0.05);
  }

  playCelebrate() {
    this.playTone(523.25, 0.12, 'triangle', 0, 0.09);
    this.playTone(659.25, 0.12, 'triangle', 0.1, 0.09);
    this.playTone(783.99, 0.16, 'triangle', 0.2, 0.1);
    this.playTone(1046.5, 0.28, 'triangle', 0.32, 0.1);
  }

  playClick() {
    this.playTone(440, 0.04, 'sine', 0, 0.04);
  }
}

export const soundFx = new SoundEffectsEngine();
