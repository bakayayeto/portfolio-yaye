/**
 * Procedural Web Audio API Synthesizer for the 3D Spiral Portfolio.
 * - Master DynamicsCompressor + Gain output stage for punchy, distortion-free UI sounds
 * - Warm cozy ambient background soundscape (Fmaj9 lo-fi pad + pink/brown rain texture)
 *   that fades in/out smoothly with zero pops via setTargetAtTime.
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
      compressor.threshold.setValueAtTime(-18, ctx.currentTime);
      compressor.knee.setValueAtTime(12, ctx.currentTime);
      compressor.ratio.setValueAtTime(4, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.15, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.9, ctx.currentTime);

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
   * Lazily initializes the warm cozy ambient background soundscape:
   * - Fmaj9 warm lo-fi pad routed through a 420Hz low-pass filter with 0.08Hz LFO breathing
   * - Seamless 4-second procedural pink/brown noise bed filtered at 650Hz (soft rain / vinyl warmth)
   */
  private ensureAmbience(): void {
    if (this.ambienceInitialized) return;
    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    const now = ctx.currentTime;

    // Master ambience fade bus (starts silent for pop-free fade-in)
    const ambienceGain = ctx.createGain();
    ambienceGain.gain.setValueAtTime(0.0001, now);
    ambienceGain.connect(out);
    this.ambienceGain = ambienceGain;

    // --- 1. Warm Lo-Fi Fmaj9 Pad ---
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(420, now);
    padFilter.Q.setValueAtTime(0.85, now);

    // Slow 0.08Hz LFO gently breathing the pad filter cutoff (420Hz +/- 105Hz)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, now);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.setValueAtTime(105, now);
    lfo.connect(lfoDepth);
    lfoDepth.connect(padFilter.frequency);
    lfo.start(now);

    const padBus = ctx.createGain();
    padBus.gain.setValueAtTime(0.68, now);
    padFilter.connect(padBus);
    padBus.connect(ambienceGain);

    // Warm Fmaj9 voicing: F2, C3, E3, G3, A3 with gentle analog detune
    const chordVoices: Array<{
      freq: number;
      type: OscillatorType;
      detune: number;
      gain: number;
    }> = [
      { freq: 87.31, type: 'sine', detune: -2, gain: 0.28 },
      { freq: 130.81, type: 'triangle', detune: 3, gain: 0.16 },
      { freq: 164.81, type: 'sine', detune: -4, gain: 0.18 },
      { freq: 196.0, type: 'sine', detune: 2.5, gain: 0.16 },
      { freq: 220.0, type: 'triangle', detune: -3, gain: 0.12 },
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

    // --- 2. Cozy Pink/Brown Rain & Tape Texture Bed ---
    const rainLength = Math.floor(ctx.sampleRate * 4);
    const rainBuffer = ctx.createBuffer(1, rainLength, ctx.sampleRate);
    const rainData = rainBuffer.getChannelData(0);

    // Paul Kellet pink noise blended with brown low-frequency smoothing
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    let lastBrown = 0;

    for (let i = 0; i < rainLength; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;

      lastBrown = (lastBrown + 0.03 * white) / 1.03;
      rainData[i] = pink * 0.65 + lastBrown * 0.9;
    }

    // Gentle crossfade on buffer edges so the 4s loop has zero seam click
    const fadeSamples = Math.floor(ctx.sampleRate * 0.08);
    for (let i = 0; i < fadeSamples; i++) {
      const w = i / fadeSamples;
      const tailIdx = rainLength - fadeSamples + i;
      rainData[i] = rainData[i] * w + rainData[tailIdx] * (1 - w);
    }

    const rainSource = ctx.createBufferSource();
    rainSource.buffer = rainBuffer;
    rainSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.setValueAtTime(650, now);
    rainFilter.Q.setValueAtTime(0.55, now);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.46, now);

    rainSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(ambienceGain);
    rainSource.start(now);

    this.ambienceInitialized = true;
  }

  /**
   * Triggers subtle organic raindrop / vinyl micro-impulses while ambience is active.
   */
  private startRaindropLoop(): void {
    if (typeof window === 'undefined' || this.raindropTimer !== null) return;

    const scheduleNext = () => {
      if (!this.isSoundEnabled) {
        this.raindropTimer = null;
        return;
      }
      const delayMs = 420 + Math.random() * 1150;
      this.raindropTimer = window.setTimeout(() => {
        this.raindropTimer = null;
        if (!this.isSoundEnabled) return;
        this.triggerCozyMicroImpulse();
        scheduleNext();
      }, delayMs);
    };

    scheduleNext();
  }

  private stopRaindropLoop(): void {
    if (this.raindropTimer !== null) {
      window.clearTimeout(this.raindropTimer);
      this.raindropTimer = null;
    }
  }

  private triggerCozyMicroImpulse(): void {
    if (!this.isSoundEnabled || !this.ctx || !this.ambienceGain) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    if (Math.random() < 0.6 && this.noiseBuffer) {
      // Soft vinyl warmth micro-crackle
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400 + Math.random() * 1200, now);
      bp.Q.setValueAtTime(3.0, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.06 + Math.random() * 0.08, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.ambienceGain);

      src.start(now);
      src.stop(now + 0.016);
    } else {
      // Ultra-soft resonant raindrop tap
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const baseFreq = 540 + Math.random() * 420;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.045);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.085, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

      osc.connect(g);
      g.connect(this.ambienceGain);
      osc.start(now);
      osc.stop(now + 0.075);
    }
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
        // timeConstant 0.4s -> reaches ~95% in 1.2s at cozy gain 0.11
        this.ambienceGain.gain.setTargetAtTime(0.11, now, 0.4);
      }
      this.startRaindropLoop();
    } else {
      this.stopRaindropLoop();
      if (this.ctx && this.ambienceGain) {
        const now = this.ctx.currentTime;
        this.ambienceGain.gain.cancelScheduledValues(now);
        // timeConstant 0.13s -> fades cleanly over ~0.4s
        this.ambienceGain.gain.setTargetAtTime(0.0001, now, 0.13);
      }
    }
  }

  /**
   * Safely resumes a suspended AudioContext on any pointer/wheel/key gesture.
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

  public unlock(enableSound: boolean): void {
    this.isSoundEnabled = enableSound;
    if (enableSound) {
      this.ensureGraph();
      void this.resume().then(() => {
        this.syncAmbienceEnvelope(true);
        this.playEntryChime();
      });
    } else {
      this.syncAmbienceEnvelope(false);
    }
    this.notify();
  }

  public setSoundEnabled(enabled: boolean): void {
    this.isSoundEnabled = enabled;
    if (enabled) {
      this.ensureGraph();
      void this.resume().then(() => {
        this.syncAmbienceEnvelope(true);
        this.playHoverBlip();
      });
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
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.55);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.42, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    filter.connect(env);
    env.connect(out);

    [220, 330, 440].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.022);
      osc.connect(filter);
      osc.start(now + idx * 0.022);
      osc.stop(now + 0.62);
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
