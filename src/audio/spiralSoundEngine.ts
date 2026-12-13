/**
 * Procedural Web Audio API Synthesizer for the 3D Spiral Portfolio.
 * Zero external .mp3 / .wav assets — every tactile interaction is synthesized in real time.
 */

type SoundListener = (enabled: boolean) => void;

class SpiralSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private isSoundEnabled = false;
  private lastDetentTime = 0;
  private lastHoverTime = 0;
  private listeners = new Set<SoundListener>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {
        // Ignore autoplay restriction rejections prior to user gesture
      });
    }

    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 0.05);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    return this.ctx;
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
      this.ensureContext();
      this.playEntryChime();
    }
    this.notify();
  }

  public setSoundEnabled(enabled: boolean): void {
    this.isSoundEnabled = enabled;
    if (enabled) {
      this.ensureContext();
      this.playHoverBlip();
    }
    this.notify();
  }

  public toggleSound(): boolean {
    this.setSoundEnabled(!this.isSoundEnabled);
    return this.isSoundEnabled;
  }

  /**
   * Subtle crystalline chime played when entering the site with sound enabled.
   */
  public playEntryChime(): void {
    if (!this.isSoundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.55);

    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    const freqs = [220, 330, 440];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.025);
      osc.connect(filter);
      osc.start(now + idx * 0.025);
      osc.stop(now + 0.65);
    });
  }

  /**
   * Short tactile mechanical scroll tick (180Hz -> 60Hz pitch drop over 18ms)
   * with a strict 45ms cooldown so fast flicks produce a crisp ratchet without clipping.
   */
  public playDetentTick(velocity = 1): void {
    if (!this.isSoundEnabled) return;

    const nowMs = performance.now();
    if (nowMs - this.lastDetentTime < 45) return;
    this.lastDetentTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.018;
    const clampedVel = Math.min(Math.max(Math.abs(velocity), 0.35), 2.2);
    const peakGain = 0.08 + clampedVel * 0.035;

    const sineOsc = ctx.createOscillator();
    sineOsc.type = 'sine';
    sineOsc.frequency.setValueAtTime(180, now);
    sineOsc.frequency.exponentialRampToValueAtTime(60, now + duration);

    const triOsc = ctx.createOscillator();
    triOsc.type = 'triangle';
    triOsc.frequency.setValueAtTime(180, now);
    triOsc.frequency.exponentialRampToValueAtTime(60, now + duration);

    const sineGain = ctx.createGain();
    sineGain.gain.setValueAtTime(peakGain, now);
    sineGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const triGain = ctx.createGain();
    triGain.gain.setValueAtTime(peakGain * 0.45, now);
    triGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    sineOsc.connect(sineGain);
    triOsc.connect(triGain);
    sineGain.connect(ctx.destination);
    triGain.connect(ctx.destination);

    sineOsc.start(now);
    triOsc.start(now);
    sineOsc.stop(now + duration + 0.004);
    triOsc.stop(now + duration + 0.004);
  }

  /**
   * Crisp 12ms filtered-noise + 1200Hz sine micro-click on card or row hover.
   */
  public playHoverBlip(): void {
    if (!this.isSoundEnabled) return;

    const nowMs = performance.now();
    if (nowMs - this.lastHoverTime < 35) return;
    this.lastHoverTime = nowMs;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.012;

    // 1200Hz sine micro-click
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + duration);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.045, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.003);

    // Filtered white-noise micro-burst
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2800, now);
      filter.Q.setValueAtTime(2.2, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.035, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + duration + 0.003);
    }
  }

  /**
   * Warm low-pass filtered harmonic chord (110Hz + 165Hz, 350ms exponential decay)
   * when opening a project case study.
   */
  public playSelectSwell(): void {
    if (!this.isSoundEnabled) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.35;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + duration);
    filter.Q.setValueAtTime(1.4, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.14, now + 0.025);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    const oscRoot = ctx.createOscillator();
    oscRoot.type = 'triangle';
    oscRoot.frequency.setValueAtTime(110, now);

    const oscFifth = ctx.createOscillator();
    oscFifth.type = 'sine';
    oscFifth.frequency.setValueAtTime(165, now);

    oscRoot.connect(filter);
    oscFifth.connect(filter);

    oscRoot.start(now);
    oscFifth.start(now);
    oscRoot.stop(now + duration + 0.02);
    oscFifth.stop(now + duration + 0.02);
  }
}

export const soundEngine = new SpiralSoundEngine();
