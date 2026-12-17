class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.14,
    slideTo?: number
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(
        slideTo,
        ctx.currentTime + duration
      );
    }

    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playPop() {
    this.tone(520, 0.09, 'triangle', 0.16, 780);
  }

  playTick() {
    this.tone(880, 0.05, 'sine', 0.1);
  }

  playGo() {
    this.tone(523.25, 0.08, 'triangle', 0.16);
    setTimeout(() => this.tone(783.99, 0.16, 'triangle', 0.18), 70);
  }

  playFizz() {
    this.tone(240 + Math.random() * 220, 0.06, 'sawtooth', 0.06, 600);
  }

  playBuzz() {
    this.tone(140, 0.25, 'sawtooth', 0.16, 95);
  }

  playSuccess() {
    this.tone(523.25, 0.09, 'triangle', 0.15);
    setTimeout(() => this.tone(659.25, 0.09, 'triangle', 0.15), 80);
    setTimeout(() => this.tone(783.99, 0.18, 'triangle', 0.18), 160);
  }

  playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => {
        this.tone(n, idx === 3 ? 0.35 : 0.11, 'triangle', 0.17);
      }, idx * 100);
    });
  }
}

export const sound = new SoundEngine();

export function vibrate(pattern: number | number[]) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported devices
    }
  }
}
