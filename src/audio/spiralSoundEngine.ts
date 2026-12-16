/**
 * Procedural Web Audio API Synthesizer for the 3D Spiral Portfolio.
 * - Master DynamicsCompressor + Gain output stage for punchy, distortion-free UI sounds
 * - Clearly audible, warm cozy ambient soundscape (midrange-voiced Fmaj9 lo-fi pad +
 *   normalized soft rain/vinyl bed + gentle warm chimes/raindrops) unlocked synchronously
 *   inside the user's click gesture and faded smoothly via setTargetAtTime.
 */

type SoundListener = (enabled: boolean) => void;

class SpiralSoundEngine {
  private ctx: AudioContext | null = null;
  private masterInput: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Cozy ambient soundscape nodes
  private ambienceGain: GainNode | null = null;
  private ambienceInitialized = false;
  private raindropTimer: number | null = null;
  private chimeTimer: number | null = null;

  private isSoundEnabled = false;
  private lastDetentTime = 0;
  private lastHoverTime = 0;
  private listeners = new Set<SoundListener>();

  private ensureGraph(): { ctx: AudioContext; out: AudioNode } | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-12, ctx.currentTime);
      compressor.knee.setValueAtTime(14, ctx.currentTime);
      compressor.ratio.setValueAtTime(3.2, ctx.currentTime);
      compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      compressor.release.setValueAtTime(0.18, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.95, ctx.currentTime);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.ctx = ctx;
      this.masterInput = compressor;
    }

    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 0.06);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    if (!this.ctx || !this.masterInput) return null;
    return { ctx: this.ctx, out: this.masterInput };
  }

  /**
   * Initializes the warm, clearly audible cozy ambient soundscape:
   * - Speaker-friendly Fmaj9 warm lo-fi pad (F2 warmth + F3/A3/C4/E4/G4 detuned voices)
   *   routed through an 820Hz warm low-pass filter with 0.08Hz LFO breathing
   * - Peak-normalized 4-second procedural pink/brown rain & vinyl warmth bed
   *   shaped through 160Hz HPF -> 1250Hz LPF so it stays cozy and unmistakably audible
   *   on both headphones and laptop speakers.
   */
  private ensureAmbience(): void {
    if (this.ambienceInitialized) return;
    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    const now = ctx.currentTime;

    // Master ambience fade bus (starts near zero for pop-free fade-in)
    const ambienceGain = ctx.createGain();
    ambienceGain.gain.setValueAtTime(0.0001, now);
    ambienceGain.connect(out);
    this.ambienceGain = ambienceGain;

    // --- 1. Warm Lo-Fi Fmaj9 Pad (Audible on both headphones and laptop speakers) ---
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(820, now);
    padFilter.Q.setValueAtTime(0.75, now);

    // Slow 0.08Hz LFO gently breathing the pad filter cutoff (820Hz +/- 220Hz)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, now);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.setValueAtTime(220, now);
    lfo.connect(lfoDepth);
    lfoDepth.connect(padFilter.frequency);
    lfo.start(now);

    const padBus = ctx.createGain();
    padBus.gain.setValueAtTime(0.58, now);
    padFilter.connect(padBus);
    padBus.connect(ambienceGain);

    // Lush Fmaj9 voicing across warm bass + clear midrange
    const chordVoices: Array<{
      freq: number;
      type: OscillatorType;
      detune: number;
      gain: number;
    }> = [
      { freq: 87.31, type: 'sine', detune: -2, gain: 0.22 }, // F2 sub warmth
      { freq: 174.61, type: 'triangle', detune: 3, gain: 0.24 }, // F3 root
      { freq: 220.0, type: 'sine', detune: -4, gain: 0.2 }, // A3 major 3rd
      { freq: 261.63, type: 'triangle', detune: 2.5, gain: 0.18 }, // C4 5th
      { freq: 329.63, type: 'sine', detune: -3, gain: 0.16 }, // E4 major 7th
      { freq: 392.0, type: 'sine', detune: 4, gain: 0.14 }, // G4 warm 9th
    ];

    chordVoices.forEach(({ freq, type, detune, gain }) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(detune, now);

      const vGain = ctx.createGain();
      vGain.gain.setValueAtTime(gain, now);

      osc.connect(vGain);
      vGain.connect(padFilter);
      osc.start(now);
    });

    // --- 2. Peak-Normalized Cozy Rain & Warm Tape Texture Bed ---
    const rainLength = Math.floor(ctx.sampleRate * 4);
    const rainBuffer = ctx.createBuffer(1, rainLength, ctx.sampleRate);
    const rainData = rainBuffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let lastBrown = 0;
    let peak = 0.001;

    for (let i = 0; i < rainLength; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;

      lastBrown = (lastBrown + 0.035 * white) / 1.035;
      const sample = pink * 0.72 + lastBrown * 0.55;
      rainData[i] = sample;
      const abs = Math.abs(sample);
      if (abs > peak) peak = abs;
    }

    // Normalize buffer to peak 0.75 so rain bed has predictable, warm loudness
    const normScale = 0.75 / peak;
    for (let i = 0; i < rainLength; i++) {
      rainData[i] *= normScale;
    }

    // Seamless crossfade across loop boundary
    const fadeSamples = Math.floor(ctx.sampleRate * 0.1);
    for (let i = 0; i < fadeSamples; i++) {
      const w = i / fadeSamples;
      const tailIdx = rainLength - fadeSamples + i;
      rainData[i] = rainData[i] * w + rainData[tailIdx] * (1 - w);
    }

    const rainSource = ctx.createBufferSource();
    rainSource.buffer = rainBuffer;
    rainSource.loop = true;

    const rainHighPass = ctx.createBiquadFilter();
    rainHighPass.type = 'highpass';
    rainHighPass.frequency.setValueAtTime(160, now);

    const rainLowPass = ctx.createBiquadFilter();
    rainLowPass.type = 'lowpass';
    rainLowPass.frequency.setValueAtTime(1250, now);
    rainLowPass.Q.setValueAtTime(0.55, now);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.36, now);

    rainSource.connect(rainHighPass);
    rainHighPass.connect(rainLowPass);
    rainLowPass.connect(rainGain);
    rainGain.connect(ambienceGain);
    rainSource.start(now);

    this.ambienceInitialized = true;
  }

  /**
   * Triggers gentle organic raindrops & vinyl warmth impulses while ambience is active.
   */
  private startAmbientDetails(): void {
    if (typeof window === 'undefined') return;

    if (this.raindropTimer === null) {
      const scheduleRaindrop = () => {
        if (!this.isSoundEnabled) {
          this.raindropTimer = null;
          return;
        }
        const delayMs = 450 + Math.random() * 1100;
        this.raindropTimer = window.setTimeout(() => {
          this.raindropTimer = null;
          if (!this.isSoundEnabled) return;
          this.triggerCozyMicroImpulse();
          scheduleRaindrop();
        }, delayMs);
      };
      scheduleRaindrop();
    }

    if (this.chimeTimer === null) {
      const scheduleChime = () => {
        if (!this.isSoundEnabled) {
          this.chimeTimer = null;
          return;
        }
        const delayMs = 2600 + Math.random() * 3400;
        this.chimeTimer = window.setTimeout(() => {
          this.chimeTimer = null;
          if (!this.isSoundEnabled) return;
          this.triggerWarmRhodesNote();
          scheduleChime();
        }, delayMs);
      };
      scheduleChime();
    }
  }

  private stopAmbientDetails(): void {
    if (this.raindropTimer !== null) {
      window.clearTimeout(this.raindropTimer);
      this.raindropTimer = null;
    }
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  private triggerCozyMicroImpulse(): void {
    if (!this.isSoundEnabled || !this.ctx || !this.ambienceGain) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (Math.random() < 0.55 && this.noiseBuffer) {
      // Subtle vinyl warmth micro-crackle
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600 + Math.random() * 1400, now);
      bp.Q.setValueAtTime(2.6, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18 + Math.random() * 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.ambienceGain);

      src.start(now);
      src.stop(now + 0.02);
    } else {
      // Soft cozy raindrop tap
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const baseFreq = 620 + Math.random() * 480;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.32, now + 0.05);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.2, now + 0.007);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

      osc.connect(g);
      g.connect(this.ambienceGain);
      osc.start(now);
      osc.stop(now + 0.085);
    }
  }

  /**
   * Occasional gentle lo-fi Rhodes bell note from the Fmaj9 pentatonic scale
   * to keep the cozy ambient soundscape alive and melodic.
   */
  private triggerWarmRhodesNote(): void {
    if (!this.isSoundEnabled || !this.ctx || !this.ambienceGain) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [349.23, 392.0, 440.0, 523.25, 659.25, 783.99]; // F4, G4, A4, C5, E5, G5
    const freq = notes[Math.floor(Math.random() * notes.length)];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450, now);
    lp.frequency.exponentialRampToValueAtTime(480, now + 1.4);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.22, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

    lp.connect(env);
    env.connect(this.ambienceGain);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);

    osc.connect(lp);
    overtone.connect(overtoneGain);
    overtoneGain.connect(lp);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.7);
    overtone.stop(now + 1.7);
  }

  /**
   * Smoothly fades the cozy ambience in (~1.2s) or out (~0.4s) using setTargetAtTime
   * so mute/unmute transitions have zero pops.
   */
  private syncAmbienceEnvelope(enabled: boolean): void {
    if (enabled) {
      this.ensureAmbience();
      if (this.ctx && this.ambienceGain) {
        const now = this.ctx.currentTime;
        this.ambienceGain.gain.cancelScheduledValues(now);
        // timeConstant 0.38s -> smooth ~1.15s fade-in to warm, clearly audible level (0.36)
        this.ambienceGain.gain.setTargetAtTime(0.36, now, 0.38);
      }
      this.startAmbientDetails();
    } else {
      this.stopAmbientDetails();
      if (this.ctx && this.ambienceGain) {
        const now = this.ctx.currentTime;
        this.ambienceGain.gain.cancelScheduledValues(now);
        // timeConstant 0.13s -> fades cleanly over ~0.4s
        this.ambienceGain.gain.setTargetAtTime(0.0001, now, 0.13);
      }
    }
  }

  /**
   * Safely resumes a suspended AudioContext on any pointer/wheel/key gesture
   * and ensures ambience stays engaged whenever sound is enabled.
   */
  public async resume(): Promise<void> {
    if (!this.isSoundEnabled) return;
    const graph = this.ensureGraph();
    if (!graph) return;
    if (graph.ctx.state === 'suspended') {
      try {
        await graph.ctx.resume();
      } catch {
        // Ignore browser autoplay guard rejections prior to gesture
      }
    }
    if (!this.ambienceInitialized) {
      this.syncAmbienceEnvelope(true);
    }
  }

  public getSoundEnabled(): boolean {
    return this.isSoundEnabled;
  }

  public subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener(this.isSoundEnabled));
  }

  /**
   * Unlocks Web Audio synchronously inside the user's click handler so Chrome/Safari
   * never block ambience playback behind an async microtask boundary.
   */
  public unlock(enableSound: boolean): void {
    this.isSoundEnabled = enableSound;
    if (enableSound) {
      const graph = this.ensureGraph();
      if (graph && graph.ctx.state === 'suspended') {
        void graph.ctx.resume().catch(() => {});
      }
      this.syncAmbienceEnvelope(true);
      this.playEntryChime();
    } else {
      this.syncAmbienceEnvelope(false);
    }
    this.notify();
  }

  public setSoundEnabled(enabled: boolean): void {
    this.isSoundEnabled = enabled;
    if (enabled) {
      const graph = this.ensureGraph();
      if (graph && graph.ctx.state === 'suspended') {
        void graph.ctx.resume().catch(() => {});
      }
      this.syncAmbienceEnvelope(true);
      this.playHoverBlip();
    } else {
      this.syncAmbienceEnvelope(false);
    }
    this.notify();
  }

  public toggleSound(): boolean {
    this.setSoundEnabled(!this.isSoundEnabled);
    return this.isSoundEnabled;
  }

  /**
   * Clear crystalline welcome chord played when entering with sound enabled.
   */
  public playEntryChime(): void {
    if (!this.isSoundEnabled) return;
    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(560, now + 0.55);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.45, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    filter.connect(env);
    env.connect(out);

    [261.63, 329.63, 392.0, 523.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.024);
      osc.connect(filter);
      osc.start(now + idx * 0.024);
      osc.stop(now + 0.68);
    });
  }

  /**
   * Punchy mechanical rotary detent tick:
   * - Triangle pitch-drop (260Hz -> 65Hz over 28ms), peak gain 0.45 - 0.65
   * - Layered high-passed (1800Hz) crisp noise transient (14ms)
   * - Strict 45ms cooldown so fast flicks sound like a precision rotary dial.
   */
  public playDetentTick(velocity = 1): void {
    if (!this.isSoundEnabled) return;

    const nowMs = performance.now();
    if (nowMs - this.lastDetentTime < 45) return;
    this.lastDetentTime = nowMs;

    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const clampedVel = Math.min(Math.max(Math.abs(velocity), 0.35), 2.5);
    const normVel = (clampedVel - 0.35) / (2.5 - 0.35);
    const peakGain = 0.45 + normVel * 0.2;

    const bodyDuration = 0.028;
    const triOsc = ctx.createOscillator();
    triOsc.type = 'triangle';
    triOsc.frequency.setValueAtTime(260, now);
    triOsc.frequency.exponentialRampToValueAtTime(65, now + bodyDuration);

    const triGain = ctx.createGain();
    triGain.gain.setValueAtTime(0.0001, now);
    triGain.gain.linearRampToValueAtTime(peakGain, now + 0.002);
    triGain.gain.exponentialRampToValueAtTime(0.0001, now + bodyDuration);

    triOsc.connect(triGain);
    triGain.connect(out);
    triOsc.start(now);
    triOsc.stop(now + bodyDuration + 0.005);

    if (this.noiseBuffer) {
      const clickDuration = 0.014;
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const hpFilter = ctx.createBiquadFilter();
      hpFilter.type = 'highpass';
      hpFilter.frequency.setValueAtTime(1800, now);
      hpFilter.Q.setValueAtTime(1.2, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(peakGain * 0.55, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + clickDuration);

      noise.connect(hpFilter);
      hpFilter.connect(noiseGain);
      noiseGain.connect(out);

      noise.start(now);
      noise.stop(now + clickDuration + 0.004);
    }
  }

  /**
   * Crisp dual-harmonic chime (1150Hz + 1725Hz sine pings over 35ms, peak gain 0.40).
   */
  public playHoverBlip(): void {
    if (!this.isSoundEnabled) return;

    const nowMs = performance.now();
    if (nowMs - this.lastHoverTime < 35) return;
    this.lastHoverTime = nowMs;

    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const duration = 0.035;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.4, now + 0.0025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    env.connect(out);

    const oscA = ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(1150, now);

    const oscB = ctx.createOscillator();
    oscB.type = 'sine';
    oscB.frequency.setValueAtTime(1725, now);

    const gainB = ctx.createGain();
    gainB.gain.setValueAtTime(0.55, now);

    oscA.connect(env);
    oscB.connect(gainB);
    gainB.connect(env);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + duration + 0.005);
    oscB.stop(now + duration + 0.005);
  }

  /**
   * Rich warm harmonic chord swell (110Hz + 165Hz + 220Hz filtered saw/sine over 420ms,
   * peak gain 0.55) when opening a project case study.
   */
  public playSelectSwell(): void {
    if (!this.isSoundEnabled) return;

    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const duration = 0.42;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + duration);
    filter.Q.setValueAtTime(1.6, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.55, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(env);
    env.connect(out);

    const voices: Array<{ freq: number; type: OscillatorType; gain: number }> = [
      { freq: 110, type: 'sawtooth', gain: 0.34 },
      { freq: 165, type: 'sine', gain: 0.42 },
      { freq: 220, type: 'sine', gain: 0.38 },
    ];

    voices.forEach(({ freq, type, gain }) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      const vGain = ctx.createGain();
      vGain.gain.setValueAtTime(gain, now);

      osc.connect(vGain);
      vGain.connect(filter);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    });
  }
}

export const soundEngine = new SpiralSoundEngine();
