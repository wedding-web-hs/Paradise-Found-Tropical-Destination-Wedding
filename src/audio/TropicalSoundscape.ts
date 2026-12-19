/**
 * Procedural Web Audio tropical wedding soundscape:
 * - Warm Pacific surf wash (bandpassed pink noise sculpted by dual slow tidal LFOs)
 * - Gentle acoustic marimba / harp / warm electric-piano chord cycle (Fmaj7 -> G6 -> Em7 -> Am9)
 * Works completely offline with zero external audio CORS failures.
 */
export class TropicalSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private schedulerId: number | null = null;
  private surfSource: AudioBufferSourceNode | null = null;
  private surfLfoA: OscillatorNode | null = null;
  private surfLfoB: OscillatorNode | null = null;
  private isPlaying = false;
  private musicMuted = false;
  private oceanEnabled = true;
  private stepIndex = 0;

  // Fmaj7, G6, Em7, Am9 warm coastal arpeggio voicings (Hz)
  private readonly chords: number[][] = [
    [174.61, 220.0, 261.63, 329.63, 440.0, 523.25], // Fmaj7
    [196.0, 246.94, 293.66, 329.63, 493.88, 587.33], // G6
    [164.81, 196.0, 246.94, 293.66, 392.0, 493.88], // Em7
    [220.0, 261.63, 329.63, 392.0, 493.88, 659.25], // Am9
  ];

  public get playing(): boolean {
    return this.isPlaying;
  }

  public get isOceanActive(): boolean {
    return this.oceanEnabled;
  }

  public get isMusicMuted(): boolean {
    return this.musicMuted;
  }

  private ensureContext(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.34;
    this.musicGain.connect(this.masterGain);

    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.value = 0.22;
    this.oceanGain.connect(this.masterGain);

    // Subtle shimmering echo tail for acoustic plucks
    this.delayNode = this.ctx.createDelay(1.0);
    this.delayNode.delayTime.value = 0.42;

    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.28;

    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1800;

    this.delayNode.connect(delayFilter);
    delayFilter.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delayNode);
    delayFilter.connect(this.musicGain);

    this.setupSurfGenerator();
  }

  private setupSurfGenerator(): void {
    if (!this.ctx || !this.oceanGain) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 6;
    const buffer = this.ctx.createBuffer(2, length, sampleRate);

    // Generate soft pink-ish surf noise
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.65;

    const swellGain = this.ctx.createGain();
    swellGain.gain.value = 0.55;

    // Dual slow wave LFOs for authentic irregular surf rhythm
    const lfoA = this.ctx.createOscillator();
    lfoA.type = 'sine';
    lfoA.frequency.value = 0.11;
    const lfoAGain = this.ctx.createGain();
    lfoAGain.gain.value = 260;
    lfoA.connect(lfoAGain);
    lfoAGain.connect(filter.frequency);

    const lfoB = this.ctx.createOscillator();
    lfoB.type = 'sine';
    lfoB.frequency.value = 0.075;
    const lfoBGain = this.ctx.createGain();
    lfoBGain.gain.value = 0.25;
    lfoB.connect(lfoBGain);
    lfoBGain.connect(swellGain.gain);

    source.connect(filter);
    filter.connect(swellGain);
    swellGain.connect(this.oceanGain);

    source.start();
    lfoA.start();
    lfoB.start();

    this.surfSource = source;
    this.surfLfoA = lfoA;
    this.surfLfoB = lfoB;
  }

  private playWarmPluck(freq: number, startTime: number, duration: number, level: number): void {
    if (!this.ctx || !this.musicGain || !this.delayNode) return;

    const oscFundamental = this.ctx.createOscillator();
    const oscHarmonic = this.ctx.createOscillator();
    const voiceGain = this.ctx.createGain();
    const toneFilter = this.ctx.createBiquadFilter();

    oscFundamental.type = 'sine';
    oscFundamental.frequency.setValueAtTime(freq, startTime);

    oscHarmonic.type = 'triangle';
    oscHarmonic.frequency.setValueAtTime(freq * 2, startTime);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(0.14, startTime);
    harmGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.6);

    toneFilter.type = 'lowpass';
    toneFilter.frequency.setValueAtTime(1600, startTime);
    toneFilter.frequency.exponentialRampToValueAtTime(420, startTime + duration);

    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(level, startTime + 0.04);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    oscFundamental.connect(toneFilter);
    oscHarmonic.connect(harmGain);
    harmGain.connect(toneFilter);

    toneFilter.connect(voiceGain);
    voiceGain.connect(this.musicGain);
    voiceGain.connect(this.delayNode);

    oscFundamental.start(startTime);
    oscHarmonic.start(startTime);
    oscFundamental.stop(startTime + duration + 0.05);
    oscHarmonic.stop(startTime + duration + 0.05);
  }

  private triggerStep = (): void => {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime + 0.05;
    const chordIdx = Math.floor(this.stepIndex / 6) % this.chords.length;
    const notePos = this.stepIndex % 6;
    const chord = this.chords[chordIdx];

    // Gentle upward-and-lilting pattern
    const pattern = [0, 2, 3, 5, 4, 2];
    const noteFreq = chord[pattern[notePos]];

    if (notePos === 0) {
      // Soft root pad bass
      this.playWarmPluck(chord[0] * 0.5, now, 3.6, 0.17);
    }

    this.playWarmPluck(noteFreq, now, 2.4, 0.12);
    this.stepIndex += 1;
  };

  public async toggle(): Promise<boolean> {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    await this.play();
    return true;
  }

  public async play(): Promise<void> {
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.85, now + 1.4);

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.triggerStep();
      this.schedulerId = window.setInterval(this.triggerStep, 780);
    }
  }

  public pause(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    this.isPlaying = false;
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  public toggleOceanSurf(): boolean {
    this.oceanEnabled = !this.oceanEnabled;
    if (this.ctx && this.oceanGain) {
      const now = this.ctx.currentTime;
      this.oceanGain.gain.setTargetAtTime(this.oceanEnabled ? 0.22 : 0.0, now, 0.25);
    }
    return this.oceanEnabled;
  }

  public toggleMusicLayer(): boolean {
    this.musicMuted = !this.musicMuted;
    if (this.ctx && this.musicGain) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.setTargetAtTime(this.musicMuted ? 0.0 : 0.34, now, 0.25);
    }
    return !this.musicMuted;
  }

  public dispose(): void {
    this.pause();
    try {
      this.surfSource?.stop();
      this.surfLfoA?.stop();
      this.surfLfoB?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore cleanup errors if AudioContext already closed
    }
    this.ctx = null;
  }
}
