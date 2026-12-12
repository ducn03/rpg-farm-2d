class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private beep(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  slash(): void {
    this.beep(360, 140, 0.08, 'sawtooth', 0.05);
  }

  hit(crit = false): void {
    if (crit) {
      this.beep(620, 220, 0.13, 'square', 0.08);
      this.beep(980, 440, 0.1, 'triangle', 0.06);
    } else {
      this.beep(220, 95, 0.07, 'triangle', 0.06);
    }
  }

  skill(key: 'Q' | 'SHIFT' | 'E' | 'R'): void {
    switch (key) {
      case 'Q':
        this.beep(480, 180, 0.2, 'sawtooth', 0.08);
        break;
      case 'SHIFT':
        this.beep(280, 740, 0.14, 'sine', 0.07);
        break;
      case 'E':
        this.beep(520, 120, 0.22, 'sawtooth', 0.08);
        break;
      case 'R':
        this.beep(330, 880, 0.3, 'square', 0.08);
        this.beep(660, 1320, 0.25, 'triangle', 0.06);
        break;
    }
  }

  explosion(): void {
    this.beep(160, 42, 0.26, 'sawtooth', 0.09);
  }

  coin(): void {
    this.beep(880, 1320, 0.09, 'sine', 0.05);
  }

  potion(): void {
    this.beep(420, 780, 0.16, 'sine', 0.06);
  }

  buy(): void {
    this.beep(523, 784, 0.11, 'triangle', 0.07);
    setTimeout(() => this.beep(784, 1046, 0.13, 'triangle', 0.07), 70);
  }

  levelUp(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      setTimeout(() => this.beep(n, n * 1.02, 0.16, 'triangle', 0.08), i * 80);
    });
  }

  hurt(): void {
    this.beep(150, 70, 0.11, 'sawtooth', 0.07);
  }

  bossSpawn(): void {
    this.beep(180, 85, 0.4, 'sawtooth', 0.09);
    setTimeout(() => this.beep(130, 65, 0.45, 'square', 0.08), 180);
  }
}

export const sfx = new SoundEngine();
