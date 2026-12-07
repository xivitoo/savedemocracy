const SOUND_MUTE_KEY = 'sd_sound_muted';

class TacticalSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(SOUND_MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(value: boolean): void {
    this.muted = value;
    try {
      localStorage.setItem(SOUND_MUTE_KEY, String(value));
    } catch {
      // ignore storage failure
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.06,
    delaySec = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playNodeUnlock(): void {
    this.playTone(523.25, 0.09, 'triangle', 0.055, 0);
    this.playTone(659.25, 0.13, 'triangle', 0.05, 0.06);
  }

  playBubbleCollect(): void {
    this.playTone(698.46, 0.07, 'sine', 0.05, 0);
    this.playTone(880.0, 0.11, 'sine', 0.045, 0.05);
  }

  playAlertCrisis(): void {
    this.playTone(196.0, 0.18, 'sawtooth', 0.045, 0);
    this.playTone(174.61, 0.24, 'sawtooth', 0.045, 0.15);
  }

  playVictoryFanfare(): void {
    this.playTone(392.0, 0.14, 'triangle', 0.06, 0);
    this.playTone(493.88, 0.14, 'triangle', 0.06, 0.12);
    this.playTone(587.33, 0.18, 'triangle', 0.06, 0.24);
    this.playTone(783.99, 0.35, 'triangle', 0.07, 0.38);
  }

  playClick(): void {
    this.playTone(440, 0.04, 'sine', 0.025, 0);
  }
}

export const soundEngine = new TacticalSoundEngine();
