class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private sauceInterval: number | null = null;
  private sauceStep: number = 0;

  constructor() {
    try {
      this.muted = localStorage.getItem('spaghettio_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem('spaghettio_muted', this.muted ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    if (this.muted) {
      this.stopSauceMusic();
    }
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0,
    slideToFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playJump(): void {
    this.playTone(260, 0.14, 'square', 0.07, 0, 580);
  }

  public playCoin(): void {
    this.playTone(987.77, 0.07, 'square', 0.07, 0);
    this.playTone(1318.51, 0.22, 'square', 0.07, 0.07);
  }

  public playBump(): void {
    this.playTone(140, 0.09, 'triangle', 0.12, 0, 80);
  }

  public playBrickBreak(): void {
    this.playTone(220, 0.06, 'sawtooth', 0.09, 0, 90);
    this.playTone(150, 0.08, 'square', 0.08, 0.04, 65);
  }

  public playPowerupSpawn(): void {
    const notes = [330, 392, 523, 659, 784];
    notes.forEach((n, i) => this.playTone(n, 0.07, 'triangle', 0.08, i * 0.045));
  }

  public playStomp(): void {
    this.playTone(360, 0.08, 'square', 0.08, 0, 140);
    this.playTone(520, 0.09, 'triangle', 0.08, 0.06, 720);
  }

  public playSauceSmash(): void {
    this.playTone(523.25, 0.06, 'sawtooth', 0.08, 0, 880);
    this.playTone(783.99, 0.09, 'square', 0.07, 0.05, 1046.5);
  }

  public playSaucePowerup(): void {
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((n, i) => this.playTone(n, 0.09, 'square', 0.08, i * 0.06));
    this.startSauceMusic();
  }

  public startSauceMusic(): void {
    this.stopSauceMusic();
    if (this.muted) return;
    const melody = [523, 659, 784, 659, 587, 698, 880, 698];
    this.sauceStep = 0;
    this.sauceInterval = window.setInterval(() => {
      if (this.muted) return;
      const freq = melody[this.sauceStep % melody.length];
      this.playTone(freq, 0.09, 'square', 0.045, 0);
      this.sauceStep++;
    }, 115);
  }

  public stopSauceMusic(): void {
    if (this.sauceInterval !== null) {
      clearInterval(this.sauceInterval);
      this.sauceInterval = null;
    }
  }

  public playHurt(): void {
    this.stopSauceMusic();
    this.playTone(380, 0.12, 'sawtooth', 0.09, 0, 140);
    this.playTone(220, 0.22, 'sawtooth', 0.09, 0.12, 95);
  }

  public playVictory(): void {
    this.stopSauceMusic();
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.3, 0.48, 0.6];
    const durs = [0.09, 0.09, 0.09, 0.16, 0.1, 0.36];
    notes.forEach((n, i) => {
      this.playTone(n, durs[i], 'square', 0.08, times[i]);
    });
  }

  public playGameOver(): void {
    this.stopSauceMusic();
    const notes = [392, 369.99, 349.23, 329.63, 261.63];
    notes.forEach((n, i) => this.playTone(n, 0.2, 'triangle', 0.09, i * 0.16));
  }
}

export const soundEngine = new RetroSoundEngine();
