/**
 * Synthesized Web Audio API SoundManager + SpeechSynthesis wrapper + crypto helpers.
 * Mirrors SoundManager.kt glockenspiel chords & tactile thuds without copyrighted audio files.
 */
export const BEAST_VOLUME_BOOST = 2.5;

export type BeastId =
  | 'fox'
  | 'parrot'
  | 'otter'
  | 'fennec'
  | 'hawk'
  | 'griffin'
  | 'phoenix'
  | 'dragon';

export interface BeastSampleTiming {
  startSec: number;
  cutSec: number;
  targetSec: number;
  gain: number;
}

export interface BeastSampleConfig {
  tapFile: string;
  idleFiles: string[];
  playbackRate: number;
  startSec: number;
  cutSec: number;
  targetSec: number;
  gain: number;
  tap: BeastSampleTiming;
  idle: BeastSampleTiming & {
    idleBStartSec?: number;
  };
}

/**
 * Single source of truth for all 8 beasts' recorded audio clips (17 processed files in public/sounds/beasts/).
 * Exact IDs match INITIAL_COMPANIONS and buildBeastModel (no substring matching).
 */
export const BEAST_SAMPLES: Record<BeastId, BeastSampleConfig> = {
  fox: {
    tapFile: '/sounds/beasts/fox-tap.mp3',
    idleFiles: ['/sounds/beasts/fox-idle.mp3'],
    playbackRate: 1.1,
    startSec: 0.61,
    cutSec: 0.495,
    targetSec: 0.45,
    gain: 1.0,
    tap: { startSec: 0.61, cutSec: 0.495, targetSec: 0.45, gain: 1.0 },
    idle: { startSec: 1.83, cutSec: 5.0, targetSec: 4.55, gain: 0.6 },
  },
  parrot: {
    tapFile: '/sounds/beasts/parrot-tap.mp3',
    idleFiles: ['/sounds/beasts/parrot-idle-a.mp3', '/sounds/beasts/parrot-idle-b.mp3'],
    playbackRate: 1.06,
    startSec: 0.58,
    cutSec: 0.53,
    targetSec: 0.5,
    gain: 1.0,
    tap: { startSec: 0.58, cutSec: 0.53, targetSec: 0.5, gain: 1.0 },
    idle: { startSec: 1.22, idleBStartSec: 5.58, cutSec: 2.12, targetSec: 2.0, gain: 0.6 },
  },
  otter: {
    tapFile: '/sounds/beasts/otter-tap.mp3',
    idleFiles: ['/sounds/beasts/otter-idle.mp3'],
    playbackRate: 1.12,
    startSec: 2.09,
    cutSec: 0.448,
    targetSec: 0.4,
    gain: 1.0,
    tap: { startSec: 2.09, cutSec: 0.448, targetSec: 0.4, gain: 1.0 },
    idle: { startSec: 3.53, cutSec: 1.68, targetSec: 1.5, gain: 0.6 },
  },
  fennec: {
    tapFile: '/sounds/beasts/fennec-fox-tap.mp3',
    idleFiles: ['/sounds/beasts/fennec-fox-idle.mp3'],
    playbackRate: 1.12,
    startSec: 1.22,
    cutSec: 0.392,
    targetSec: 0.35,
    gain: 1.41, // +3 dB louder on purpose
    tap: { startSec: 1.22, cutSec: 0.392, targetSec: 0.35, gain: 1.41 },
    idle: { startSec: 5.26, cutSec: 3.36, targetSec: 3.0, gain: 0.846 }, // 0.6 * 1.41
  },
  hawk: {
    tapFile: '/sounds/beasts/hawk-tap.mp3',
    idleFiles: ['/sounds/beasts/hawk-idle.mp3'],
    playbackRate: 1.1,
    startSec: 2.03,
    cutSec: 0.385,
    targetSec: 0.35,
    gain: 1.0,
    tap: { startSec: 2.03, cutSec: 0.385, targetSec: 0.35, gain: 1.0 },
    idle: { startSec: 1.58, cutSec: 4.4, targetSec: 4.0, gain: 0.6 },
  },
  griffin: {
    tapFile: '/sounds/beasts/griffin-tap.mp3',
    idleFiles: ['/sounds/beasts/griffin-idle.mp3'],
    playbackRate: 1.08,
    startSec: 0.88,
    cutSec: 0.54,
    targetSec: 0.5,
    gain: 1.0,
    tap: { startSec: 0.88, cutSec: 0.54, targetSec: 0.5, gain: 1.0 },
    idle: { startSec: 5.75, cutSec: 2.16, targetSec: 2.0, gain: 0.6 },
  },
  phoenix: {
    tapFile: '/sounds/beasts/phoenix-tap.mp3',
    idleFiles: ['/sounds/beasts/phoenix-idle.mp3'],
    playbackRate: 1.08,
    startSec: 0.16,
    cutSec: 0.486,
    targetSec: 0.45,
    gain: 1.0,
    tap: { startSec: 0.16, cutSec: 0.486, targetSec: 0.45, gain: 1.0 },
    idle: { startSec: 4.38, cutSec: 3.24, targetSec: 3.0, gain: 0.6 },
  },
  dragon: {
    tapFile: '/sounds/beasts/dragon-tap.mp3',
    idleFiles: ['/sounds/beasts/dragon-idle.mp3'],
    playbackRate: 1.08,
    startSec: 3.0,
    cutSec: 0.54,
    targetSec: 0.5,
    gain: 1.0,
    tap: { startSec: 3.0, cutSec: 0.54, targetSec: 0.5, gain: 1.0 },
    idle: { startSec: 11.43, cutSec: 3.24, targetSec: 3.0, gain: 0.6 },
  },
};

export type SoundFileKey = 'card-flip' | 'answer-correct' | 'answer-wrong';

const SOUND_FILE_URLS: Record<SoundFileKey, string> = {
  'card-flip': '/sounds/card-flip.mp3',
  'answer-correct': '/sounds/answer-correct.mp3',
  'answer-wrong': '/sounds/answer-wrong.mp3',
};

const ALL_BEAST_SOUND_URLS: string[] = Array.from(
  new Set(
    Object.values(BEAST_SAMPLES).flatMap((entry) => [entry.tapFile, ...entry.idleFiles])
  )
);

class WebSoundManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private gestureHooked = false;
  private audioBuffers = new Map<string, AudioBuffer>();
  private audioBufferLoads = new Map<string, Promise<AudioBuffer | null>>();
  private audioLoadStates: Record<string, 'idle' | 'loading' | 'loaded' | 'fallback'> = {
    'card-flip': 'idle',
    'answer-correct': 'idle',
    'answer-wrong': 'idle',
    ...Object.fromEntries(ALL_BEAST_SOUND_URLS.map((url) => [url, 'idle' as const])),
  };
  private warnedFallbackUrls = new Set<string>();
  private lastIdleClipIndexByBeast = new Map<string, number>();
  private pendingBeastStopTimers = new Set<number>();
  private activeAnswerPlayback: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private beastOutput: {
    ctx: AudioContext;
    compressor: DynamicsCompressorNode;
    finalGain: GainNode;
  } | null = null;

  constructor() {
    this.installFirstGestureUnlock();
  }

  setEnabled(value: boolean) {
    this.enabled = value;
    if (!value) {
      this.stopActiveAnswerSound();
      this.stopBeastSound(30);
    }
  }

  getAudioAssetStates(): Record<string, 'idle' | 'loading' | 'loaded' | 'fallback'> {
    return { ...this.audioLoadStates };
  }

  getAudioStatus(): 'muted' | 'locked' | 'running' {
    if (!this.enabled) return 'muted';
    if (!this.ctx || this.ctx.state === 'suspended') return 'locked';
    return 'running';
  }

  private installFirstGestureUnlock() {
    if (typeof window === 'undefined' || this.gestureHooked) return;
    this.gestureHooked = true;
    const unlock = () => {
      const ctx = this.getContext();
      this.preloadAttachedSounds();
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.getVoices();
        } catch {
          // Ignore SpeechSynthesis warmup errors
        }
      }
      const removeListenersIfUnlocked = () => {
        if (!ctx || ctx.state === 'running') {
          window.removeEventListener('pointerdown', unlock, true);
          window.removeEventListener('keydown', unlock, true);
        }
      };
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().then(removeListenersIfUnlocked).catch(() => {});
      } else {
        removeListenersIfUnlocked();
      }
    };
    window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
    window.addEventListener('keydown', unlock, { capture: true, passive: true });
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  preloadAttachedSounds() {
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;
    (['card-flip', 'answer-correct', 'answer-wrong'] as SoundFileKey[]).forEach((key) => {
      void this.loadSoundBuffer(key);
    });
    ALL_BEAST_SOUND_URLS.forEach((url) => {
      void this.loadAudioBufferByUrl(url, url, true);
    });
  }

  private loadSoundBuffer(key: SoundFileKey): Promise<AudioBuffer | null> {
    return this.loadAudioBufferByUrl(key, SOUND_FILE_URLS[key], false);
  }

  private loadAudioBufferByUrl(
    cacheKey: string,
    url: string,
    warnOnFailure = false
  ): Promise<AudioBuffer | null> {
    const cached = this.audioBuffers.get(cacheKey);
    if (cached) return Promise.resolve(cached);

    const existingPromise = this.audioBufferLoads.get(cacheKey);
    if (existingPromise) return existingPromise;

    const ctx = this.getContext();
    if (!ctx || typeof fetch !== 'function') {
      this.audioLoadStates[cacheKey] = 'fallback';
      return Promise.resolve(null);
    }

    this.audioLoadStates[cacheKey] = 'loading';
    const loadPromise = fetch(url)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} for ${url}`);
        }
        const contentType = res.headers.get('content-type') ?? '';
        if (contentType.toLowerCase().includes('text/html')) {
          throw new Error(`Unexpected HTML response (${contentType}) for ${url}`);
        }
        return res.arrayBuffer();
      })
      .then((arrayBuffer) => ctx.decodeAudioData(arrayBuffer))
      .then((decoded) => {
        this.audioBuffers.set(cacheKey, decoded);
        this.audioLoadStates[cacheKey] = 'loaded';
        return decoded;
      })
      .catch((err) => {
        this.audioLoadStates[cacheKey] = 'fallback';
        if (warnOnFailure && !this.warnedFallbackUrls.has(url)) {
          this.warnedFallbackUrls.add(url);
          console.warn(
            `[sound] Gagal memuat audio hewan (${url}), beralih ke suara sintesis.`,
            err instanceof Error ? err.message : err
          );
        }
        return null;
      });

    this.audioBufferLoads.set(cacheKey, loadPromise);
    return loadPromise;
  }

  private stopActiveAnswerSound() {
    const active = this.activeAnswerPlayback;
    if (!active) return;
    this.activeAnswerPlayback = null;
    try {
      active.source.stop();
    } catch {
      // Ignore already stopped source
    }
    try {
      active.source.disconnect();
      active.gain.disconnect();
    } catch {
      // Ignore already disconnected nodes
    }
  }

  protected playBufferSound(
    key: SoundFileKey,
    onFallback: () => void,
    gainLevel = 1.0,
    trackAsAnswer = false
  ): AudioBufferSourceNode | null {
    if (!this.enabled) return null;
    const ctx = this.getContext();
    if (!ctx) return null;

    if (trackAsAnswer) {
      this.stopActiveAnswerSound();
    }

    const buffer = this.audioBuffers.get(key);
    if (!buffer) {
      if (this.audioLoadStates[key] === 'idle') {
        void this.loadSoundBuffer(key);
      }
      onFallback();
      return null;
    }

    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainLevel, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      const handle = { source, gain };
      if (trackAsAnswer) {
        this.activeAnswerPlayback = handle;
      }
      source.onended = () => {
        if (trackAsAnswer && this.activeAnswerPlayback === handle) {
          this.activeAnswerPlayback = null;
        }
        try {
          source.disconnect();
          gain.disconnect();
        } catch {
          // Ignore already disconnected nodes
        }
      };
      source.start(0);
      return source;
    } catch {
      onFallback();
      return null;
    }
  }

  private getBeastDestination(ctx: AudioContext): AudioNode {
    if (this.beastOutput && this.beastOutput.ctx === ctx) {
      return this.beastOutput.compressor;
    }
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, ctx.currentTime);
    compressor.ratio.setValueAtTime(6, ctx.currentTime);
    compressor.attack.setValueAtTime(0.003, ctx.currentTime);
    compressor.release.setValueAtTime(0.15, ctx.currentTime);

    const finalGain = ctx.createGain();
    finalGain.gain.setValueAtTime(1.0, ctx.currentTime);

    compressor.connect(finalGain);
    finalGain.connect(ctx.destination);
    this.beastOutput = { ctx, compressor, finalGain };
    return compressor;
  }

  private playChimeSequence(frequencies: number[], durationsMs: number[], gainLevel = 0.16) {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    let offsetSec = ctx.currentTime;
    for (let i = 0; i < frequencies.length; i += 1) {
      const freq = frequencies[i];
      const durSec = (durationsMs[i] ?? 80) / 1000;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, offsetSec);

      gain.gain.setValueAtTime(0.001, offsetSec);
      gain.gain.exponentialRampToValueAtTime(gainLevel, offsetSec + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, offsetSec + durSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(offsetSec);
      osc.stop(offsetSec + durSec + 0.01);
      offsetSec += Math.min(durSec, 0.085);
    }
  }

  private playSweep(startFreq: number, endFreq: number, durMs: number, gainLevel: number) {
    if (!this.enabled) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const durSec = durMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durSec);

    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durSec + 0.01);
  }

  playCorrect() {
    this.playBufferSound(
      'answer-correct',
      () => this.playChimeSequence([523.25, 659.25, 783.99, 1046.5], [60, 60, 60, 220], 0.17),
      1.0,
      true
    );
  }

  playIncorrect() {
    this.playBufferSound(
      'answer-wrong',
      () => this.playSweep(180, 110, 160, 0.16),
      1.0,
      true
    );
  }

  playTileTap() {
    this.playSweep(760, 410, 35, 0.09);
  }

  playCardFlip() {
    this.playBufferSound('card-flip', () => this.playTileTap(), 1.0);
  }

  playMatchPair() {
    this.playChimeSequence([880.0, 1318.51], [80, 190], 0.14);
  }

  playVictoryFanfare() {
    this.playChimeSequence([392.0, 523.25, 659.25, 783.99, 1046.5], [80, 80, 80, 100, 340], 0.18);
  }

  playClick() {
    this.playSweep(580, 350, 25, 0.07);
  }

  playSkillCue() {
    this.playChimeSequence([659.25, 783.99, 987.77], [45, 50, 120], 0.12);
  }

  playEquipCue() {
    this.playChimeSequence([523.25, 783.99, 1046.5, 1318.51], [45, 45, 55, 160], 0.14);
  }

  playBeastCue(beastId: string) {
    switch (beastId) {
      case 'parrot':
        this.playChimeSequence([783.99, 987.77, 880], [45, 45, 100], 0.11);
        break;
      case 'otter':
        this.playChimeSequence([587.33, 880], [50, 110], 0.11);
        break;
      case 'fennec':
        this.playChimeSequence([987.77, 1174.66], [40, 95], 0.1);
        break;
      case 'hawk':
        this.playChimeSequence([659.25, 987.77], [55, 140], 0.12);
        break;
      case 'griffin':
        this.playChimeSequence([440, 554.37, 659.25], [60, 60, 160], 0.13);
        break;
      case 'phoenix':
        this.playChimeSequence([587.33, 739.99, 1174.66], [50, 55, 170], 0.13);
        break;
      case 'dragon':
        this.playChimeSequence([392, 587.33, 783.99, 1174.66], [50, 55, 65, 180], 0.13);
        break;
      default:
        this.playChimeSequence([659.25, 880], [45, 110], 0.11);
        break;
    }
  }

  playBlankBeep() {
    this.playChimeSequence([523.25], [140], 0.12);
  }

  private currentBeastSource: {
    beastId: string;
    kind: 'tap' | 'idle';
    ended: boolean;
    stopNodes: Array<{ stop: () => void; disconnect: () => void }>;
    gain: GainNode;
    extraNodes: AudioNode[];
  } | null = null;

  private pickBeastAudioUrl(beastId: string, kind: 'tap' | 'idle'): {
    url: string;
    config: BeastSampleConfig;
    timing: BeastSampleTiming;
  } | null {
    if (!Object.prototype.hasOwnProperty.call(BEAST_SAMPLES, beastId)) {
      return null;
    }
    const config = BEAST_SAMPLES[beastId as BeastId];
    if (kind === 'tap') {
      return { url: config.tapFile, config, timing: config.tap };
    }
    const files = config.idleFiles;
    if (files.length === 0) return null;
    if (files.length === 1) {
      return { url: files[0], config, timing: config.idle };
    }
    const prevIdx = this.lastIdleClipIndexByBeast.get(beastId);
    const candidates = files
      .map((_, i) => i)
      .filter((i) => i !== prevIdx);
    const chosenIdx = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
    this.lastIdleClipIndexByBeast.set(beastId, chosenIdx);
    return { url: files[chosenIdx], config, timing: config.idle };
  }

  stopBeastSound(fadeMs = 30, onlyKind?: 'tap' | 'idle', onlyBeastId?: string) {
    const prev = this.currentBeastSource;
    if (!prev || prev.ended) return;
    if (onlyKind && prev.kind !== onlyKind) return;
    if (onlyBeastId && prev.beastId !== onlyBeastId) return;

    this.currentBeastSource = null;
    prev.ended = true;

    const ctx = this.ctx;
    const fadeSec = Math.max(0.01, fadeMs / 1000);
    try {
      if (ctx) {
        const now = ctx.currentTime;
        const currentGain = Math.max(0.0001, prev.gain.gain.value);
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setValueAtTime(currentGain, now);
        prev.gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      }
      const timerId = window.setTimeout(() => {
        this.pendingBeastStopTimers.delete(timerId);
        prev.stopNodes.forEach((node) => {
          try {
            node.stop();
          } catch {
            // Ignore already stopped source/oscillator
          }
          try {
            node.disconnect();
          } catch {
            // Ignore already disconnected node
          }
        });
        prev.extraNodes.forEach((node) => {
          try {
            node.disconnect();
          } catch {
            // Ignore already disconnected node
          }
        });
        try {
          prev.gain.disconnect();
        } catch {
          // Ignore already disconnected node
        }
      }, fadeMs + 8);
      this.pendingBeastStopTimers.add(timerId);
    } catch {
      // Ignore Web Audio cleanup errors
    }
  }

  disposeBeastAudio() {
    this.stopBeastSound(0);
    this.pendingBeastStopTimers.forEach((id) => window.clearTimeout(id));
    this.pendingBeastStopTimers.clear();
  }

  playBeastSound(beastId: string, kind: 'tap' | 'idle') {
    if (!this.enabled) return;
    // Never create or resume AudioContext from an idle timer or when context is still locked (G5)
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    // A tap sound always wins over an idle sound; an idle sound never interrupts a playing tap sound.
    if (
      kind === 'idle' &&
      this.currentBeastSource &&
      !this.currentBeastSource.ended &&
      this.currentBeastSource.kind === 'tap'
    ) {
      return;
    }

    // Only one beast sound at a time: fade previous out in ~30 ms
    this.stopBeastSound(30);

    const picked = this.pickBeastAudioUrl(beastId, kind);
    if (picked) {
      const { url, config, timing } = picked;
      const buffer = this.audioBuffers.get(url);
      if (buffer) {
        try {
          const now = ctx.currentTime;
          const source = ctx.createBufferSource();
          source.buffer = buffer;

          const finalRate =
            kind === 'tap'
              ? config.playbackRate * (0.97 + Math.random() * 0.07)
              : config.playbackRate;

          if (kind === 'tap') {
            // Subtle 50ms upward boing pitch glide at tap start
            source.playbackRate.setValueAtTime(finalRate * 0.9, now);
            source.playbackRate.linearRampToValueAtTime(finalRate, now + 0.05);
          } else {
            source.playbackRate.setValueAtTime(finalRate, now);
          }

          const boostGain = ctx.createGain();
          boostGain.gain.setValueAtTime(timing.gain * BEAST_VOLUME_BOOST, now);

          const fadeGain = ctx.createGain();
          fadeGain.gain.setValueAtTime(1.0, now);

          source.connect(boostGain);
          boostGain.connect(fadeGain);
          fadeGain.connect(this.getBeastDestination(ctx));

          const playbackHandle = {
            beastId,
            kind,
            ended: false,
            stopNodes: [source],
            gain: fadeGain,
            extraNodes: [boostGain] as AudioNode[],
          };
          this.currentBeastSource = playbackHandle;

          source.onended = () => {
            playbackHandle.ended = true;
            if (this.currentBeastSource === playbackHandle) {
              this.currentBeastSource = null;
            }
            try {
              source.disconnect();
              boostGain.disconnect();
              fadeGain.disconnect();
            } catch {
              // Ignore already disconnected nodes
            }
          };

          const playDur = Math.min(buffer.duration, timing.cutSec);
          source.start(now, 0, playDur);
          return;
        } catch {
          if (!this.warnedFallbackUrls.has(url)) {
            this.warnedFallbackUrls.add(url);
            console.warn(`[sound] Gagal memutar audio hewan (${url}), beralih ke suara sintesis.`);
          }
        }
      } else {
        const state = this.audioLoadStates[url] ?? 'idle';
        if (state === 'idle') {
          void this.loadAudioBufferByUrl(url, url, true);
        } else if (state === 'fallback' && !this.warnedFallbackUrls.has(url)) {
          this.warnedFallbackUrls.add(url);
          console.warn(`[sound] Audio hewan tidak tersedia (${url}), beralih ke suara sintesis.`);
        }
      }
    }

    this.playSynthesizedBeastFallback(ctx, beastId, kind);
  }

  private playSynthesizedBeastFallback(
    ctx: AudioContext,
    beastId: string,
    kind: 'tap' | 'idle'
  ) {
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    const vol = (kind === 'idle' ? 0.07 : 0.12) * BEAST_VOLUME_BOOST;
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(1.0, now + 0.015);
    masterGain.connect(this.getBeastDestination(ctx));
    const oscs: OscillatorNode[] = [];
    const toneGains: GainNode[] = [];
    let maxEndSec = 0;

    const addTone = (
      freq: number,
      startSec: number,
      durSec: number,
      type: OscillatorType = 'triangle',
      gainFactor = 1.0
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startSec);
      g.gain.setValueAtTime(0.001, now + startSec);
      g.gain.linearRampToValueAtTime(vol * gainFactor, now + startSec + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + startSec + durSec);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now + startSec);
      osc.stop(now + startSec + durSec + 0.01);
      oscs.push(osc);
      toneGains.push(g);
      maxEndSec = Math.max(maxEndSec, startSec + durSec + 0.02);
    };

    if (kind === 'tap') {
      switch (beastId) {
        case 'fox':
          addTone(550, 0, 0.09, 'triangle');
          addTone(720, 0.08, 0.09, 'triangle');
          addTone(900, 0.16, 0.11, 'triangle');
          break;
        case 'parrot':
          addTone(750, 0, 0.15, 'sawtooth');
          addTone(650, 0.14, 0.15, 'sine');
          break;
        case 'otter':
          addTone(1300, 0, 0.06);
          addTone(1500, 0.06, 0.06);
          addTone(700, 0.12, 0.08, 'sine');
          break;
        case 'fennec':
          addTone(1050, 0, 0.35, 'sine');
          break;
        case 'hawk':
          addTone(2000, 0, 0.15, 'sawtooth');
          addTone(1400, 0.12, 0.2, 'sawtooth');
          break;
        case 'griffin':
          addTone(1600, 0, 0.12, 'sine');
          addTone(110, 0.04, 0.25, 'sawtooth', 0.8);
          break;
        case 'phoenix':
          addTone(800, 0, 0.1, 'sawtooth');
          addTone(1400, 0.08, 0.18, 'triangle');
          break;
        case 'dragon':
          addTone(900, 0, 0.18, 'triangle');
          addTone(120, 0.05, 0.2, 'sawtooth', 0.8);
          break;
        default:
          addTone(650, 0, 0.12);
          break;
      }
    } else {
      switch (beastId) {
        case 'fox':
          [600, 750, 900, 1050, 850].forEach((f, i) => addTone(f, i * 0.4, 0.25, 'triangle', 0.8));
          break;
        case 'parrot':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => addTone(f, i * 0.3, 0.28, 'sine', 0.8));
          break;
        case 'otter':
          [800, 1100, 1350, 900].forEach((f, i) => addTone(f, i * 0.3, 0.2, 'triangle', 0.8));
          break;
        case 'fennec':
          [900, 1100, 1250].forEach((f, i) => addTone(f, i * 0.4, 0.3, 'sine', 0.7));
          break;
        case 'hawk':
          [1400, 1100, 850, 650].forEach((f, i) => addTone(f, i * 0.4, 0.35, 'sawtooth', 0.7));
          break;
        case 'griffin':
          [440, 554.37, 659.25, 880].forEach((f, i) => addTone(f, i * 0.35, 0.4, 'triangle', 0.8));
          break;
        case 'phoenix':
          [587.33, 739.99, 880, 1174.66].forEach((f, i) => addTone(f, i * 0.3, 0.3, 'sine', 0.8));
          break;
        case 'dragon':
          [523.25, 659.25, 783.99, 987.77, 1318.51].forEach((f, i) =>
            addTone(f, i * 0.25, 0.35, 'triangle', 0.8)
          );
          break;
        default:
          addTone(650, 0, 0.5, 'sine', 0.8);
          break;
      }
    }

    const playbackHandle = {
      beastId,
      kind,
      ended: false,
      stopNodes: oscs,
      gain: masterGain,
      extraNodes: toneGains as AudioNode[],
    };
    this.currentBeastSource = playbackHandle;
    const endTimer = window.setTimeout(() => {
      this.pendingBeastStopTimers.delete(endTimer);
      playbackHandle.ended = true;
      if (this.currentBeastSource === playbackHandle) {
        this.currentBeastSource = null;
      }
    }, Math.ceil(maxEndSec * 1000));
    this.pendingBeastStopTimers.add(endTimer);
  }
}

export const soundManager = new WebSoundManager();

export function hasEnglishVoice(): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) {
      // On some mobile browsers voices populate lazily; SpeechSynthesisUtterance still works if API exists
      return typeof window.SpeechSynthesisUtterance === 'function';
    }
    return voices.some((v) => v.lang.toLowerCase().startsWith('en'));
  } catch {
    return false;
  }
}

export function speakWord(word: string, rate = 0.92): boolean {
  if (typeof window === 'undefined' || !word.trim()) return false;
  try {
    if ('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = 'en-US';
      utterance.rate = Math.max(0.45, Math.min(1.4, rate));
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice =
        voices.find((v) => v.lang.toLowerCase() === 'en-us') ??
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (voices.length > 0 && !preferredVoice) {
        return false;
      }
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      window.speechSynthesis.speak(utterance);
      return true;
    }
  } catch {
    // Graceful no-op when browser speechSynthesis is blocked or unsupported
  }
  return false;
}

export function speakSentenceWithBlankBeep(sentence: string, rate = 0.9): boolean {
  if (typeof window === 'undefined' || !sentence.trim()) return false;
  if (!hasEnglishVoice()) return false;
  const parts = sentence.split(/_{2,}/);
  if (parts.length <= 1) {
    return speakWord(sentence, rate);
  }
  try {
    window.speechSynthesis.cancel();
    const before = parts[0].trim();
    const after = parts.slice(1).join(' ').trim();
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang.toLowerCase() === 'en-us') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (voices.length > 0 && !preferredVoice) {
      return false;
    }

    const speakPart = (text: string, onEnd?: () => void) => {
      if (!text) {
        onEnd?.();
        return;
      }
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'en-US';
      utt.rate = rate;
      if (preferredVoice) utt.voice = preferredVoice;
      if (onEnd) utt.onend = onEnd;
      window.speechSynthesis.speak(utt);
    };

    speakPart(before, () => {
      soundManager.playBlankBeep();
      if (after) {
        window.setTimeout(() => speakPart(after), 220);
      }
    });
    return true;
  } catch {
    return false;
  }
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fall back to deterministic JS digest below
    }
  }
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0')).repeat(4);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTimeUntilMidnight(): string {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const diff = Math.max(0, midnight.getTime() - now.getTime());
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((diff % (1000 * 60)) / 1000);
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
