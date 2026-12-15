class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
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

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playStep() {
    this.playTone(130, 0.04, 'triangle', 0.03, 0, 95);
  }

  playBump() {
    this.playTone(90, 0.08, 'square', 0.04, 0, 65);
  }

  playBlip() {
    this.playTone(540, 0.035, 'square', 0.03);
  }

  playSelect() {
    this.playTone(660, 0.07, 'triangle', 0.06, 0, 880);
  }

  playPortal() {
    this.playTone(330, 0.1, 'sine', 0.06, 0);
    this.playTone(440, 0.1, 'sine', 0.06, 0.06);
    this.playTone(587, 0.14, 'sine', 0.06, 0.12);
  }

  playEncounter() {
    const notes = [261, 311, 392, 523, 392, 587];
    notes.forEach((n, i) => this.playTone(n, 0.08, 'square', 0.06, i * 0.065));
  }

  playSpell(element: string) {
    if (element === 'fire') {
      this.playTone(220, 0.18, 'sawtooth', 0.07, 0, 620);
      this.playTone(440, 0.14, 'triangle', 0.05, 0.08, 180);
    } else if (element === 'ice') {
      this.playTone(880, 0.15, 'sine', 0.06, 0, 1320);
      this.playTone(1174, 0.18, 'triangle', 0.05, 0.07, 660);
    } else if (element === 'patronus' || element === 'light') {
      this.playTone(523, 0.14, 'sine', 0.07, 0);
      this.playTone(659, 0.14, 'sine', 0.07, 0.07);
      this.playTone(784, 0.22, 'sine', 0.08, 0.14);
    } else {
      this.playTone(300, 0.14, 'triangle', 0.08, 0, 740);
    }
  }

  playHit() {
    this.playTone(170, 0.12, 'sawtooth', 0.08, 0, 55);
  }

  playHeal() {
    this.playTone(440, 0.1, 'sine', 0.06, 0);
    this.playTone(554, 0.1, 'sine', 0.06, 0.08);
    this.playTone(659, 0.18, 'sine', 0.07, 0.16);
  }

  playVictory() {
    const melody = [523, 659, 784, 1046];
    melody.forEach((n, i) => this.playTone(n, 0.18, 'triangle', 0.07, i * 0.11));
  }

  playQuestComplete() {
    const melody = [392, 493, 587, 784, 987];
    melody.forEach((n, i) => this.playTone(n, 0.16, 'sine', 0.07, i * 0.09));
  }
}

export const sfx = new RetroSoundEngine();
