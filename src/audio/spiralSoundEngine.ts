/**
 * Procedural Web Audio API Synthesizer for the 3D Spiral Portfolio.
 * Features a master DynamicsCompressor + Gain output stage so crisp, punchy
 * tactile transients remain clearly audible without clipping or distortion.
 */

type SoundListener = (enabled: boolean) => void;

class SpiralSoundEngine {
  private ctx: AudioContext | null = null;
  private masterInput: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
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
        this.playEntryChime();
      });
    }
    this.notify();
  }

  public setSoundEnabled(enabled: boolean): void {
    this.isSoundEnabled = enabled;
    if (enabled) {
      this.ensureGraph();
      void this.resume().then(() => {
        this.playHoverBlip();
      });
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
    const peakGain = 0.45 + normVel * 0.2; // 0.45 -> 0.65

    // Triangle mechanical body (260Hz -> 65Hz over 28ms)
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

    // High-passed (1800Hz) snappy noise transient (14ms)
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
