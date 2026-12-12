class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.07
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  slash(combo = 0): void {
    this.tone(360 + combo * 90, 140 + combo * 30, 0.08, 'sawtooth', 0.045);
  }

  hit(crit = false): void {
    if (crit) {
      this.tone(680, 240, 0.12, 'square', 0.07);
      this.tone(1020, 480, 0.09, 'triangle', 0.05);
    } else {
      this.tone(240, 95, 0.06, 'triangle', 0.055);
    }
  }

  flyingSwords(): void {
    [520, 660, 780].forEach((f, idx) => {
      setTimeout(() => this.tone(f, f * 1.45, 0.11, 'sine', 0.055), idx * 40);
    });
  }

  thunder(): void {
    this.tone(180, 38, 0.34, 'sawtooth', 0.095);
    setTimeout(() => this.tone(820, 180, 0.22, 'square', 0.06), 40);
  }

  ascend(): void {
    const chord = [330, 440, 554, 659, 880];
    chord.forEach((f, idx) => {
      setTimeout(() => this.tone(f, f * 1.05, 0.24, 'triangle', 0.065), idx * 55);
    });
  }

  meditate(): void {
    this.tone(260, 390, 0.22, 'sine', 0.045);
  }

  jump(fly = false): void {
    this.tone(fly ? 340 : 220, fly ? 620 : 410, 0.1, 'sine', 0.045);
  }

  coin(): void {
    this.tone(920, 1380, 0.08, 'sine', 0.045);
  }

  elixir(): void {
    this.tone(420, 880, 0.18, 'sine', 0.06);
  }

  buy(): void {
    this.tone(523, 784, 0.1, 'triangle', 0.065);
    setTimeout(() => this.tone(784, 1046, 0.13, 'triangle', 0.065), 75);
  }

  portal(): void {
    this.tone(280, 960, 0.28, 'sine', 0.06);
  }

  breakthrough(): void {
    this.thunder();
    const notes = [440, 554, 659, 880, 1108];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, n * 1.03, 0.22, 'triangle', 0.075), 160 + i * 85);
    });
  }

  hurt(): void {
    this.tone(150, 72, 0.1, 'sawtooth', 0.065);
  }

  bossSpawn(): void {
    this.tone(160, 75, 0.42, 'sawtooth', 0.09);
    setTimeout(() => this.tone(120, 55, 0.45, 'square', 0.075), 180);
  }
}

export const sfx = new SoundEngine();
