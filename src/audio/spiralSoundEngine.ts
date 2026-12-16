/**
 * Procedural Web Audio API Synthesizer for the 3D Spiral Portfolio.
 * - Master DynamicsCompressor + Gain output stage for crisp, distortion-free UI sounds
 * - Gentle generative felt-piano / warm Rhodes chord progression (Fmaj9 -> Em7 -> Dm9 -> Cmaj9)
 *   with soft stereo echo and natural decay — zero continuous noise hiss or static machine drone.
 */

type SoundListener = (enabled: boolean) => void;

// Dreamy 4-chord lo-fi progression in C major / A minor (speaker-friendly warm midrange)
const AMBIENT_CHORDS: number[][] = [
  [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9 (F3, A3, C4, E4, G4)
  [164.81, 196.0, 246.94, 293.66, 392.0], // Em7   (E3, G3, B3, D4, G4)
  [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9   (D3, A3, C4, E4, F4)
  [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9 (C3, G3, B3, D4, E4)
];

const MELODY_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0]; // C5, D5, E5, G5, A5

class SpiralSoundEngine {
  private ctx: AudioContext | null = null;
  private masterInput: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Gentle musical ambience bus (warm stereo echo + fade bus — zero continuous noise/drone)
  private ambienceGain: GainNode | null = null;
  private ambienceInput: GainNode | null = null;
  private ambienceInitialized = false;
  private chordTimer: number | null = null;
  private melodyTimer: number | null = null;
  private chordStep = 0;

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
   * Initializes a clean dry + soft stereo delay ambience bus.
   * No oscillators or noise run continuously — sound only blooms gently
   * from decaying felt-piano chords and airy melodic notes.
   */
  private ensureAmbienceBus(): void {
    if (this.ambienceInitialized) return;
    const graph = this.ensureGraph();
    if (!graph) return;
    const { ctx, out } = graph;
    const now = ctx.currentTime;

    const ambienceGain = ctx.createGain();
    ambienceGain.gain.setValueAtTime(0.0001, now);
    ambienceGain.connect(out);

    const ambienceInput = ctx.createGain();
    ambienceInput.gain.setValueAtTime(1.0, now);

    // Direct dry path
    ambienceInput.connect(ambienceGain);

    // Subtle warm ping-pong / stereo ambient echo for spaciousness
    const delayL = ctx.createDelay(1.0);
    delayL.delayTime.setValueAtTime(0.38, now);
    const delayR = ctx.createDelay(1.0);
    delayR.delayTime.setValueAtTime(0.54, now);

    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(950, now);

    const feedbackL = ctx.createGain();
    feedbackL.gain.setValueAtTime(0.26, now);
    const feedbackR = ctx.createGain();
    feedbackR.gain.setValueAtTime(0.24, now);

    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.32, now);

    ambienceInput.connect(echoFilter);
    echoFilter.connect(delayL);
    echoFilter.connect(delayR);

    delayL.connect(feedbackL);
    feedbackL.connect(delayR);

    delayR.connect(feedbackR);
    feedbackR.connect(delayL);

    if (typeof ctx.createStereoPanner === 'function') {
      const panL = ctx.createStereoPanner();
      panL.pan.setValueAtTime(-0.45, now);
      const panR = ctx.createStereoPanner();
      panR.pan.setValueAtTime(0.45, now);

      delayL.connect(panL);
      delayR.connect(panR);
      panL.connect(wetGain);
      panR.connect(wetGain);
    } else {
      delayL.connect(wetGain);
      delayR.connect(wetGain);
    }

    wetGain.connect(ambienceGain);

    this.ambienceGain = ambienceGain;
    this.ambienceInput = ambienceInput;
    this.ambienceInitialized = true;
  }

  /**
   * Plays a single soft felt-piano / warm Rhodes note with natural attack & decay.
   */
  private playSoftKey(
    freq: number,
    startOffset: number,
    peakGain: number,
    duration: number
  ): void {
    if (!this.ctx || !this.ambienceInput) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime + startOffset;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1150, t0);
    lp.frequency.exponentialRampToValueAtTime(340, t0 + duration);
    lp.Q.setValueAtTime(0.6, t0);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peakGain, t0 + 0.14);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    lp.connect(env);
    env.connect(this.ambienceInput);

    // Pure warm fundamental
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);

    // Delicate octave warmth overtone (fades faster like felt hammer)
    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, t0);

    const overtoneEnv = ctx.createGain();
    overtoneEnv.gain.setValueAtTime(0.0001, t0);
    overtoneEnv.gain.linearRampToValueAtTime(0.09, t0 + 0.05);
    overtoneEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(duration * 0.45, 1.4));

    osc.connect(lp);
    overtone.connect(overtoneEnv);
    overtoneEnv.connect(lp);

    osc.start(t0);
    overtone.start(t0);
    osc.stop(t0 + duration + 0.05);
    overtone.stop(t0 + duration + 0.05);
  }

  /**
   * Gently rolls the next chord in the progression (slow rolled piano voicing).
   */
  private triggerNextChord(): void {
    if (!this.isSoundEnabled) return;
    const chord = AMBIENT_CHORDS[this.chordStep % AMBIENT_CHORDS.length];
    this.chordStep = (this.chordStep + 1) % AMBIENT_CHORDS.length;

    chord.forEach((freq, idx) => {
      const strumDelay = idx * 0.14;
      const gain = idx === 0 ? 0.16 : 0.115;
      this.playSoftKey(freq, strumDelay, gain, 4.4);
    });
  }

  private startAmbientMusic(): void {
    if (typeof window === 'undefined') return;

    if (this.chordTimer === null) {
      // Trigger first gentle chord shortly after entry chime settles
      this.chordTimer = window.setTimeout(() => {
        this.chordTimer = null;
        if (!this.isSoundEnabled) return;
        this.triggerNextChord();

        const loopChords = () => {
          if (!this.isSoundEnabled) {
            this.chordTimer = null;
            return;
          }
          this.chordTimer = window.setTimeout(() => {
            this.chordTimer = null;
            if (!this.isSoundEnabled) return;
            this.triggerNextChord();
            loopChords();
          }, 5200);
        };
        loopChords();
      }, 450);
    }

    if (this.melodyTimer === null) {
      const loopMelody = () => {
        if (!this.isSoundEnabled) {
          this.melodyTimer = null;
          return;
        }
        const delayMs = 2600 + Math.random() * 2800;
        this.melodyTimer = window.setTimeout(() => {
          this.melodyTimer = null;
          if (!this.isSoundEnabled) return;
          const note = MELODY_NOTES[Math.floor(Math.random() * MELODY_NOTES.length)];
          this.playSoftKey(note, 0, 0.095, 2.6);
          loopMelody();
        }, delayMs);
      };
      loopMelody();
    }
  }

  private stopAmbientMusic(): void {
    if (this.chordTimer !== null) {
      window.clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.melodyTimer !== null) {
      window.clearTimeout(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  /**
   * Smoothly fades the musical ambience bus in (~1.0s) or out (~0.35s) via setTargetAtTime.
   */
  private syncAmbienceEnvelope(enabled: boolean): void {
    if (enabled) {
      this.ensureAmbienceBus();
      if (this.ctx && this.ambienceGain) {
        const now = this.ctx.currentTime;
        this.ambienceGain.gain.cancelScheduledValues(now);
        this.ambienceGain.gain.setTargetAtTime(0.32, now, 0.32);
      }
      this.startAmbientMusic();
    } else {
      this.stopAmbientMusic();
      if (this.ctx && this.ambienceGain) {
        const now = this.ctx.currentTime;
        this.ambienceGain.gain.cancelScheduledValues(now);
        this.ambienceGain.gain.setTargetAtTime(0.0001, now, 0.12);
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
    env.gain.linearRampToValueAtTime(0.42, now + 0.025);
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
