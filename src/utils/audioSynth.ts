// Web Audio API backing groove synthesizer for Make Song mode

export type SongMood = "upbeat" | "chill" | "emotional" | "hype";

class BackingBeatPlayer {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private step = 0;
  private activeId: string | null = null;
  private onStopCallback: (() => void) | null = null;

  public start(
    id: string,
    bpm: number,
    mood: SongMood,
    onStop?: () => void
  ): void {
    this.stop();

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.activeId = id;
    this.onStopCallback = onStop ?? null;
    this.step = 0;

    const clampedBpm = Math.max(70, Math.min(140, Number(bpm) || 104));
    const stepMs = (60 / clampedBpm / 2) * 1000; // Eighth-note grid

    const chords =
      mood === "emotional"
        ? [
            [220.0, 261.63, 329.63], // Am
            [174.61, 220.0, 261.63], // F
            [130.81, 164.81, 196.0], // C
            [196.0, 246.94, 293.66], // G
          ]
        : mood === "chill"
          ? [
              [174.61, 220.0, 261.63, 329.63], // Fmaj7
              [164.81, 196.0, 246.94, 293.66], // Em7
              [146.83, 174.61, 220.0, 261.63], // Dm7
              [130.81, 164.81, 196.0, 246.94], // Cmaj7
            ]
          : [
              [130.81, 164.81, 196.0], // C
              [196.0, 246.94, 293.66], // G
              [220.0, 261.63, 329.63], // Am
              [174.61, 220.0, 261.63], // F
            ];

    const playStep = () => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const barStep = this.step % 8;
      const chordIndex = Math.floor(this.step / 8) % chords.length;

      // Afro-syncopated kick pattern
      if (barStep === 0 || barStep === 3 || barStep === 6) {
        this.triggerKick(now);
      }

      // Rimshot / snare on syncopated Afro beats
      if (barStep === 2 || barStep === 5 || (mood === "hype" && barStep === 7)) {
        this.triggerRim(now);
      }

      // Soft hi-hat pulse
      if (barStep % 2 === 1 || mood === "hype") {
        this.triggerHat(now);
      }

      // Warm electric-piano chord hit on bar start & upbeat
      if (barStep === 0 || barStep === 3) {
        const chord = chords[chordIndex];
        this.triggerChord(now, chord, barStep === 0 ? 0.45 : 0.25);
      }

      this.step += 1;
    };

    playStep();
    this.timerId = window.setInterval(playStep, stepMs);
  }

  public stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    const prevCallback = this.onStopCallback;
    this.activeId = null;
    this.onStopCallback = null;
    if (prevCallback) prevCallback();
  }

  public getActiveId(): string | null {
    return this.activeId;
  }

  private triggerKick(time: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(130, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);

    gain.gain.setValueAtTime(0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  private triggerRim(time: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(440, time);
    osc.frequency.exponentialRampToValueAtTime(190, time + 0.05);

    gain.gain.setValueAtTime(0.12, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.07);
  }

  private triggerHat(time: number): void {
    if (!this.ctx) return;
    const bufferSize = this.ctx.sampleRate * 0.03;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 6500;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.045, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(time);
  }

  private triggerChord(time: number, freqs: number[], duration: number): void {
    if (!this.ctx) return;
    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, time);

      gain.gain.setValueAtTime(0.038, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + duration + 0.02);
    }
  }
}

export const backingBeatPlayer = new BackingBeatPlayer();
