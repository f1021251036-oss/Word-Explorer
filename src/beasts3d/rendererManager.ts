import type * as THREE_NS from 'three';
import { getBeastCapabilities, markBeastWebGlContextLost } from './capabilities';
import { buildBeastModel, type BeastModelRig } from './models';
import { getActiveSeasonKey, getPaletteColor } from './palette';
import { getFallbackBeastHeadSvgDataUrl } from './FallbackBeastSvg';
import { soundManager } from '../utils/sound';

type ThreeLib = typeof THREE_NS;

const POSTER_STORAGE_PREFIX = 'we_beast_posters_v1_';
const POSTER_RENDER_PX = 256;

export interface LiveMountOptions {
  variant?: 'card' | 'detail' | 'mini';
  locked?: boolean;
  interactive?: boolean;
  sizePx?: number;
  reducedMotion?: boolean;
  onFallback?: () => void;
}

export interface LiveBeastHandle {
  setLocked: (locked: boolean) => void;
  tapReaction: () => void;
  triggerEquipCelebrate: () => void;
  setUserYaw: (radians: number) => void;
  nudgeUserYaw: (deltaRadians: number) => void;
  rotateBy: (deltaRadians: number) => void;
  resetRotation: () => void;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

interface ActiveMountEntry {
  id: number;
  canvas: HTMLCanvasElement;
  beastId: string;
  variant: 'card' | 'detail' | 'mini';
  locked: boolean;
  interactive: boolean;
  sizePx: number;
  reducedMotion: boolean;
  visible: boolean;
  userYaw: number;
  tapStartMs: number;
  celebrateStartMs: number;
  rig: BeastModelRig | null;
  onFallback?: () => void;
  state: 'REST' | 'EPISODE' | 'REACTION';
  stillnessSec: number;
  episodeStartMs: number;
  episodeDurationSec: number;
  lastSoundInfo: string;
}

class BeastRendererManager {
  private threePromise: Promise<ThreeLib> | null = null;
  private THREE: ThreeLib | null = null;
  private renderer: THREE_NS.WebGLRenderer | null = null;
  private scene: THREE_NS.Scene | null = null;
  private camera: THREE_NS.PerspectiveCamera | null = null;
  private rimLight: THREE_NS.DirectionalLight | null = null;
  private mounts = new Map<number, ActiveMountEntry>();
  private nextMountId = 1;
  private rafId: number | null = null;
  private softDelayTimer: number | null = null;
  private lastTickMs = 0;
  private idleDisposeTimer: number | null = null;

  private memoryPosterCache = new Map<string, string>();
  private hydratedSeasons = new Set<string>();
  private posterListeners = new Set<() => void>();
  private posterQueue: Array<{ key: string; beastId: string; locked: boolean }> = [];
  private isGeneratingPosters = false;
  private currentDisposeMarker: { intentional: boolean } | null = null;
  private lastPosterBatchMs = 0;
  private triangleCounts: Record<string, number> = {};

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.stopLoop();
          soundManager.stopBeastSound(30);
          for (const entry of this.mounts.values()) {
            this.cancelEntryEpisode(entry, false);
          }
        } else {
          this.ensureLoopRunning();
        }
      });
    }
  }

  private isEntryAudible(entry: ActiveMountEntry): boolean {
    if (!entry.visible || entry.locked) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    let hasDetailViewer = false;
    for (const m of this.mounts.values()) {
      if (m.visible && (m.variant === 'detail' || m.interactive)) {
        hasDetailViewer = true;
        break;
      }
    }
    if (hasDetailViewer) {
      return entry.variant === 'detail' || entry.interactive;
    }
    return true;
  }

  private cancelEntryEpisode(entry: ActiveMountEntry, stopIdleAudio = true): void {
    if (entry.state === 'EPISODE') {
      entry.state = 'REST';
      entry.rig?.stopEpisode();
      entry.stillnessSec = 0;
    }
    if (stopIdleAudio) {
      soundManager.stopBeastSound(30, 'idle', entry.beastId);
    }
  }

  private async loadThree(): Promise<ThreeLib> {
    if (this.THREE) return this.THREE;
    if (!this.threePromise) {
      this.threePromise = import('three').then((mod) => {
        this.THREE = mod;
        return mod;
      });
    }
    return this.threePromise;
  }

  private hydrateSeasonStorage(seasonKey: string): void {
    if (this.hydratedSeasons.has(seasonKey) || typeof window === 'undefined') return;
    this.hydratedSeasons.add(seasonKey);
    try {
      const raw = window.localStorage.getItem(`${POSTER_STORAGE_PREFIX}${seasonKey}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, string>;
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([k, v]) => {
          if (typeof v === 'string' && v.startsWith('data:image/')) {
            this.memoryPosterCache.set(`${seasonKey}:${k}`, v);
          }
        });
      }
    } catch {
      // Ignore corrupt cache
    }
  }

  private persistSeasonStorage(seasonKey: string): void {
    if (typeof window === 'undefined') return;
    try {
      const payload: Record<string, string> = {};
      const prefix = `${seasonKey}:`;
      this.memoryPosterCache.forEach((val, fullKey) => {
        if (fullKey.startsWith(prefix)) {
          payload[fullKey.slice(prefix.length)] = val;
        }
      });
      window.localStorage.setItem(`${POSTER_STORAGE_PREFIX}${seasonKey}`, JSON.stringify(payload));
    } catch {
      // Storage quota full: keep memory cache silently
    }
  }

  subscribePosters(listener: () => void): () => void {
    this.posterListeners.add(listener);
    return () => {
      this.posterListeners.delete(listener);
    };
  }

  private notifyPosterListeners(): void {
    this.posterListeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // Ignore subscriber error
      }
    });
  }

  getCachedPoster(beastId: string, locked: boolean): string | null {
    const seasonKey = getActiveSeasonKey();
    this.hydrateSeasonStorage(seasonKey);
    return this.memoryPosterCache.get(`${seasonKey}:${beastId}:${locked ? 'locked' : 'unlocked'}`) ?? null;
  }

  requestPosterBatch(items: Array<{ beastId: string; locked: boolean }>, appReducedMotion = false): void {
    const caps = getBeastCapabilities(appReducedMotion);
    if (!caps.canRenderPosters) return;

    const seasonKey = getActiveSeasonKey();
    this.hydrateSeasonStorage(seasonKey);
    let queuedAny = false;

    for (const item of items) {
      const itemKey = `${item.beastId}:${item.locked ? 'locked' : 'unlocked'}`;
      const fullKey = `${seasonKey}:${itemKey}`;
      if (this.memoryPosterCache.has(fullKey)) continue;
      if (!this.posterQueue.some((q) => q.key === fullKey)) {
        this.posterQueue.push({ key: fullKey, beastId: item.beastId, locked: item.locked });
        queuedAny = true;
      }
    }

    if (queuedAny && !this.isGeneratingPosters) {
      void this.processPosterQueue(seasonKey);
    }
  }

  private ensureRenderer(THREE: ThreeLib, appReducedMotion = false): boolean {
    if (this.idleDisposeTimer !== null) {
      window.clearTimeout(this.idleDisposeTimer);
      this.idleDisposeTimer = null;
    }

    const caps = getBeastCapabilities(appReducedMotion);
    if (!caps.hasWebGL) return false;

    if (!this.renderer) {
      try {
        const canvas = document.createElement('canvas');
        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: !caps.isSoftwareGl,
          preserveDrawingBuffer: false,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(caps.pixelRatioCap);
        renderer.setSize(POSTER_RENDER_PX, POSTER_RENDER_PX, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setClearColor(0x000000, 0);

        const disposeMarker = { intentional: false };
        this.currentDisposeMarker = disposeMarker;

        canvas.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          if (disposeMarker.intentional) return;
          markBeastWebGlContextLost(true);
          this.stopLoop();
          this.mounts.forEach((m) => m.onFallback?.());
          this.notifyPosterListeners();
        });
        canvas.addEventListener('webglcontextrestored', () => {
          if (disposeMarker.intentional) return;
          markBeastWebGlContextLost(false);
          this.notifyPosterListeners();
          this.ensureLoopRunning();
        });

        this.renderer = renderer;
      } catch {
        this.currentDisposeMarker = null;
        return false;
      }
    }

    if (!this.scene || !this.camera) {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
      camera.position.set(0.32, 0.36, 3.85);
      camera.lookAt(0, -0.05, 0);

      const hemi = new THREE.HemisphereLight(getPaletteColor('cream'), getPaletteColor('base-700'), 1.15);
      scene.add(hemi);

      const key = new THREE.DirectionalLight(getPaletteColor('white'), 1.25);
      key.position.set(2.2, 3.4, 3.2);
      scene.add(key);

      const rim = new THREE.DirectionalLight(getPaletteColor('honey'), 0.95);
      rim.position.set(-2.6, 1.8, -2.5);
      scene.add(rim);
      this.rimLight = rim;

      this.scene = scene;
      this.camera = camera;
    }

    return true;
  }

  private async processPosterQueue(seasonKey: string): Promise<void> {
    if (this.isGeneratingPosters) return;
    this.isGeneratingPosters = true;
    const batchStart = performance.now();

    try {
      const THREE = await this.loadThree();
      if (!this.ensureRenderer(THREE)) {
        this.posterQueue.length = 0;
        return;
      }
      const renderer = this.renderer!;
      const scene = this.scene!;
      const camera = this.camera!;

      const caps = getBeastCapabilities(false);
      const basePosterPx = caps.isSoftwareGl ? 160 : POSTER_RENDER_PX;
      const posterTargetPx = Math.min(512, Math.round(basePosterPx * caps.pixelRatioCap));
      if (renderer.domElement.width !== posterTargetPx || renderer.domElement.height !== posterTargetPx) {
        renderer.setPixelRatio(1);
        renderer.setSize(posterTargetPx, posterTargetPx, false);
        camera.aspect = 1;
        camera.updateProjectionMatrix();
      }

      let renderedInBatch = 0;
      while (this.posterQueue.length > 0) {
        const job = this.posterQueue.shift()!;
        if (this.memoryPosterCache.has(job.key)) continue;

        const rig = buildBeastModel(THREE, job.beastId, job.locked);
        this.triangleCounts[job.beastId] = rig.triangleCount;
        rig.root.rotation.y = 0.28;
        rig.update(0.35, 0.016, 0, 0, true);
        if (this.rimLight) {
          this.rimLight.color.set(job.locked ? getPaletteColor('mist') : getPaletteColor('honey'));
        }
        scene.add(rig.root);
        renderer.render(scene, camera);
        const dataUrl = renderer.domElement.toDataURL('image/png');
        scene.remove(rig.root);
        rig.dispose();

        this.memoryPosterCache.set(job.key, dataUrl);
        renderedInBatch += 1;

        if (renderedInBatch % 2 === 0) {
          this.notifyPosterListeners();
          await new Promise<void>((resolve) => {
            window.requestAnimationFrame(() => resolve());
          });
        }
      }

      this.persistSeasonStorage(seasonKey);
      this.lastPosterBatchMs = Math.round(performance.now() - batchStart);
      this.notifyPosterListeners();
    } finally {
      this.isGeneratingPosters = false;
      this.scheduleIdleDisposeIfUnused();
    }
  }

  async mount(
    canvas: HTMLCanvasElement,
    beastId: string,
    options: LiveMountOptions = {}
  ): Promise<LiveBeastHandle> {
    const id = this.nextMountId++;
    const variant = options.variant ?? (options.interactive ? 'detail' : 'card');
    const entry: ActiveMountEntry = {
      id,
      canvas,
      beastId,
      variant,
      locked: Boolean(options.locked),
      interactive: Boolean(options.interactive),
      sizePx: options.sizePx ?? 160,
      reducedMotion: Boolean(options.reducedMotion),
      visible: true,
      userYaw: options.locked ? 0.32 : 0.22,
      tapStartMs: 0,
      celebrateStartMs: 0,
      rig: null,
      onFallback: options.onFallback,
      state: 'REST',
      stillnessSec: 0,
      episodeStartMs: 0,
      episodeDurationSec: 6.5,
      lastSoundInfo: 'none',
    };
    this.mounts.set(id, entry);
    if (variant === 'detail' || options.interactive) {
      for (const other of this.mounts.values()) {
        if (other.id !== id && other.variant !== 'detail' && !other.interactive) {
          this.cancelEntryEpisode(other, true);
        }
      }
    }

    let disposed = false;
    try {
      const THREE = await this.loadThree();
      if (disposed || !this.mounts.has(id)) {
        return this.createNoopHandle();
      }
      if (!this.ensureRenderer(THREE, entry.reducedMotion)) {
        options.onFallback?.();
        return this.createNoopHandle();
      }
      entry.rig = buildBeastModel(THREE, beastId, entry.locked);
      this.triangleCounts[beastId] = entry.rig.triangleCount;
      this.renderSingleMount(entry, performance.now(), 0.016);
      this.ensureLoopRunning();
    } catch {
      options.onFallback?.();
    }

    return {
      setLocked: (locked: boolean) => {
        const current = this.mounts.get(id);
        if (!current || current.locked === locked || !this.THREE) return;
        current.locked = locked;
        if (current.rig) {
          current.rig.dispose();
          current.rig = buildBeastModel(this.THREE, current.beastId, locked);
        }
        this.renderSingleMount(current, performance.now(), 0.016);
      },
      tapReaction: () => {
        const current = this.mounts.get(id);
        if (!current) return;
        if (current.state === 'EPISODE') {
          current.rig?.stopEpisode();
        }
        current.state = 'REACTION';
        current.tapStartMs = performance.now();
        current.stillnessSec = 0;
        if (!current.locked) {
          soundManager.playBeastSound(current.beastId, 'tap');
          current.lastSoundInfo = `tap @ ${new Date().toLocaleTimeString()}`;
          if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
            try { navigator.vibrate(10); } catch {}
          }
        } else {
          soundManager.playClick();
        }
        this.ensureLoopRunning();
      },
      triggerEquipCelebrate: () => {
        const current = this.mounts.get(id);
        if (!current || current.locked) return;
        current.celebrateStartMs = performance.now();
        soundManager.playEquipCue();
        this.ensureLoopRunning();
      },
      setUserYaw: (radians: number) => {
        const current = this.mounts.get(id);
        if (!current) return;
        current.userYaw = radians;
        if (current.reducedMotion) {
          this.renderSingleMount(current, performance.now(), 0.016);
        }
      },
      nudgeUserYaw: (deltaRadians: number) => {
        const current = this.mounts.get(id);
        if (!current) return;
        this.cancelEntryEpisode(current, true);
        current.stillnessSec = 0;
        current.userYaw += deltaRadians;
        if (current.reducedMotion) {
          this.renderSingleMount(current, performance.now(), 0.016);
        }
      },
      rotateBy: (deltaRadians: number) => {
        const current = this.mounts.get(id);
        if (!current) return;
        this.cancelEntryEpisode(current, true);
        current.stillnessSec = 0;
        current.userYaw += deltaRadians;
        this.ensureLoopRunning();
      },
      resetRotation: () => {
        const current = this.mounts.get(id);
        if (!current) return;
        this.cancelEntryEpisode(current, true);
        current.stillnessSec = 0;
        current.userYaw = current.locked ? 0.32 : 0.22;
        this.ensureLoopRunning();
      },
      setVisible: (visible: boolean) => {
        const current = this.mounts.get(id);
        if (!current) return;
        current.visible = visible;
        if (visible) {
          this.ensureLoopRunning();
        } else {
          this.cancelEntryEpisode(current, true);
          soundManager.stopBeastSound(30, undefined, current.beastId);
          if (!this.hasVisibleMounts()) {
            this.stopLoop();
          }
        }
      },
      dispose: () => {
        disposed = true;
        const current = this.mounts.get(id);
        if (current) {
          this.cancelEntryEpisode(current, true);
          soundManager.stopBeastSound(30, undefined, current.beastId);
        }
        if (current?.rig) {
          current.rig.dispose();
          current.rig = null;
        }
        this.mounts.delete(id);
        if (this.mounts.size === 0) {
          this.stopLoop();
          this.scheduleIdleDisposeIfUnused();
        }
      },
    };
  }

  private createNoopHandle(): LiveBeastHandle {
    return {
      setLocked: () => {},
      tapReaction: () => {},
      triggerEquipCelebrate: () => {},
      setUserYaw: () => {},
      nudgeUserYaw: () => {},
      rotateBy: () => {},
      resetRotation: () => {},
      setVisible: () => {},
      dispose: () => {},
    };
  }

  private hasVisibleMounts(): boolean {
    if (typeof document !== 'undefined' && document.hidden) return false;
    for (const m of this.mounts.values()) {
      if (m.visible && m.rig) return true;
    }
    return false;
  }

  private ensureLoopRunning(): void {
    if (this.rafId !== null || this.softDelayTimer !== null || !this.hasVisibleMounts()) return;
    this.lastTickMs = performance.now();
    const tick = (nowMs: number) => {
      this.rafId = null;
      if (!this.hasVisibleMounts() || !this.renderer || !this.scene || !this.camera) return;

      const dtMs = Math.max(1, nowMs - this.lastTickMs);
      const caps = getBeastCapabilities(false);
      const minIntervalMs = caps.isSoftwareGl ? 80 : 16; // yield nicely on software GL, <=60fps on GPU
      if (dtMs >= minIntervalMs) {
        const dtSec = Math.min(0.05, dtMs / 1000);
        for (const entry of this.mounts.values()) {
          if (entry.visible && entry.rig) {
            this.renderSingleMount(entry, nowMs, dtSec);
          }
        }
        this.lastTickMs = performance.now();
      }
      if (caps.isSoftwareGl) {
        this.softDelayTimer = window.setTimeout(() => {
          this.softDelayTimer = null;
          if (this.hasVisibleMounts()) {
            this.rafId = window.requestAnimationFrame(tick);
          }
        }, 40);
      } else {
        this.rafId = window.requestAnimationFrame(tick);
      }
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private renderSingleMount(entry: ActiveMountEntry, nowMs: number, dtSec: number): void {
    if (!this.renderer || !this.scene || !this.camera || !entry.rig) return;

    const caps = getBeastCapabilities(entry.reducedMotion);
    const targetSize = Math.min(512, Math.max(96, Math.round(entry.sizePx * caps.pixelRatioCap)));
    if (entry.canvas.width !== targetSize || entry.canvas.height !== targetSize) {
      entry.canvas.width = targetSize;
      entry.canvas.height = targetSize;
    }

    if (
      this.renderer.domElement.width !== targetSize ||
      this.renderer.domElement.height !== targetSize
    ) {
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(targetSize, targetSize, false);
      this.camera.aspect = 1;
      this.camera.updateProjectionMatrix();
    }

    const elapsedSec = nowMs / 1000;
    const isInteracting = entry.tapStartMs > 0;
    const audible = this.isEntryAudible(entry);
    if (
      audible &&
      !entry.reducedMotion &&
      entry.state === 'REST' &&
      !isInteracting
    ) {
      entry.stillnessSec += dtSec;
      if (entry.stillnessSec >= 15) {
        entry.state = 'EPISODE';
        entry.episodeStartMs = nowMs;
        entry.episodeDurationSec = 6.5;
        entry.rig.startEpisode();
        soundManager.playBeastSound(entry.beastId, 'idle');
        entry.lastSoundInfo = `idle @ ${new Date().toLocaleTimeString()}`;
        entry.stillnessSec = 0;
      }
    } else if (isInteracting || !audible) {
      entry.stillnessSec = 0;
    }

    let episodeProgress = 0;
    if (entry.state === 'EPISODE') {
      const elapsedEp = (nowMs - entry.episodeStartMs) / 1000;
      episodeProgress = Math.min(1, elapsedEp / entry.episodeDurationSec);
      if (episodeProgress >= 1) {
        entry.state = 'REST';
        entry.rig.stopEpisode();
        entry.stillnessSec = 0;
      }
    }

    const tapProgress =
      entry.tapStartMs > 0 ? Math.min(1, (nowMs - entry.tapStartMs) / 750) : 0;
    if (tapProgress >= 1) {
      entry.tapStartMs = 0;
      if (entry.state === 'REACTION') {
        entry.state = 'REST';
        entry.stillnessSec = 0;
      }
    }

    const celebrateProgress =
      entry.celebrateStartMs > 0 ? Math.min(1, (nowMs - entry.celebrateStartMs) / 900) : 0;
    if (celebrateProgress >= 1) entry.celebrateStartMs = 0;

    if (entry.locked && !entry.reducedMotion) {
      entry.rig.root.rotation.y = entry.userYaw + Math.sin(elapsedSec * 0.5) * 0.22;
    } else {
      entry.rig.root.rotation.y = entry.userYaw;
    }

    const isIdleEpisode = entry.state === 'EPISODE';
    entry.rig.update(
      elapsedSec,
      dtSec,
      tapProgress,
      celebrateProgress,
      entry.reducedMotion,
      isIdleEpisode,
      episodeProgress
    );

    if (this.rimLight) {
      this.rimLight.color.set(
        entry.locked ? getPaletteColor('mist') : getPaletteColor('honey')
      );
    }

    this.scene.add(entry.rig.root);
    this.renderer.render(this.scene, this.camera);
    this.scene.remove(entry.rig.root);

    const ctx2d = entry.canvas.getContext('2d');
    if (ctx2d) {
      ctx2d.clearRect(0, 0, targetSize, targetSize);
      ctx2d.drawImage(this.renderer.domElement, 0, 0, targetSize, targetSize);
    }
  }

  private stopLoop(): void {
    if (this.softDelayTimer !== null) {
      window.clearTimeout(this.softDelayTimer);
      this.softDelayTimer = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private scheduleIdleDisposeIfUnused(): void {
    if (this.mounts.size > 0 || this.isGeneratingPosters) return;
    if (this.idleDisposeTimer !== null) {
      window.clearTimeout(this.idleDisposeTimer);
    }
    this.idleDisposeTimer = window.setTimeout(() => {
      this.idleDisposeTimer = null;
      if (this.mounts.size === 0 && !this.isGeneratingPosters) {
        this.disposeRendererOnly();
      }
    }, 350);
  }

  disposeRendererOnly(): void {
    this.stopLoop();
    if (this.currentDisposeMarker) {
      this.currentDisposeMarker.intentional = true;
      this.currentDisposeMarker = null;
    }
    if (this.renderer) {
      try {
        this.renderer.dispose();
        const gl = this.renderer.getContext();
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        // Ignore teardown errors
      }
      this.renderer = null;
    }
    this.scene = null;
    this.camera = null;
    this.rimLight = null;
  }

  getStats() {
    return {
      activeWebGLContexts: this.renderer ? 1 : 0,
      liveMountsCount: this.mounts.size,
      cachedPosterCount: this.memoryPosterCache.size,
      lastPosterBatchMs: this.lastPosterBatchMs,
      triangleCounts: { ...this.triangleCounts },
    };
  }

  triggerEpisodeNow(beastId: string): void {
    for (const entry of this.mounts.values()) {
      if (entry.beastId === beastId && !entry.locked && entry.rig && this.isEntryAudible(entry)) {
        if (entry.state === 'EPISODE') entry.rig.stopEpisode();
        entry.state = 'EPISODE';
        entry.episodeStartMs = performance.now();
        entry.episodeDurationSec = 6.5;
        entry.rig.startEpisode();
        soundManager.playBeastSound(entry.beastId, 'idle');
        entry.lastSoundInfo = `idle @ ${new Date().toLocaleTimeString()}`;
        entry.stillnessSec = 0;
        this.ensureLoopRunning();
      }
    }
  }

  testSound(beastId: string, kind: 'tap' | 'idle'): void {
    soundManager.playBeastSound(beastId, kind);
    for (const entry of this.mounts.values()) {
      if (entry.beastId === beastId) {
        entry.lastSoundInfo = `${kind} test @ ${new Date().toLocaleTimeString()}`;
      }
    }
  }

  getBeastBehaviorStatuses(): Record<string, { state: string; stillnessSec: number; lastSoundInfo: string }> {
    const res: Record<string, { state: string; stillnessSec: number; lastSoundInfo: string }> = {};
    this.mounts.forEach((entry) => {
      res[entry.beastId] = {
        state: entry.state,
        stillnessSec: Math.round(entry.stillnessSec * 10) / 10,
        lastSoundInfo: entry.lastSoundInfo,
      };
    });
    return res;
  }

  private beastStatuses = new Map<string, { mode: string; reason: string }>();

  setBeastStatus(beastId: string, mode: string, reason: string): void {
    const existing = this.beastStatuses.get(beastId);
    if (!existing || existing.mode !== mode || existing.reason !== reason) {
      this.beastStatuses.set(beastId, { mode, reason });
      this.notifyPosterListeners();
    }
  }

  getBeastStatuses(): Record<string, { mode: string; reason: string }> {
    const res: Record<string, { mode: string; reason: string }> = {};
    this.beastStatuses.forEach((val, key) => {
      res[key] = val;
    });
    return res;
  }

  /* =========================================================
     PART I: HEAD PICTURE GENERATOR & CACHE
     ========================================================= */
  private memoryHeadIconCache = new Map<string, string>();
  private hydratedHeadIcons = false;

  private hydrateHeadIconStorage(): void {
    if (this.hydratedHeadIcons || typeof window === 'undefined') return;
    this.hydratedHeadIcons = true;
    try {
      const raw = window.localStorage.getItem(HEAD_ICON_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Record<string, string>;
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([k, v]) => {
          if (typeof v === 'string' && (v.startsWith('data:image/') || v.startsWith('blob:'))) {
            this.memoryHeadIconCache.set(k, v);
          }
        });
      }
    } catch {
      // Ignore cache parse errors
    }
  }

  private persistHeadIconStorage(): void {
    if (typeof window === 'undefined') return;
    try {
      const payload: Record<string, string> = {};
      this.memoryHeadIconCache.forEach((val, key) => {
        if (val.startsWith('data:image/')) {
          payload[key] = val;
        }
      });
      window.localStorage.setItem(HEAD_ICON_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Quota exceeded: keep memory cache
    }
  }

  getCachedHeadIcon(beastId: string): string | null {
    this.hydrateHeadIconStorage();
    return this.memoryHeadIconCache.get(beastId) ?? null;
  }

  async getHeadIcon(
    beastId: string,
    sizePx = 256
  ): Promise<{ url: string; source: 'cache' | 'rendered' | 'svg' | 'old icon'; reason?: string }> {
    if (!beastId || !KNOWN_HEAD_BEAST_IDS.has(beastId)) {
      return { url: '', source: 'old icon', reason: 'unknown beast' };
    }

    this.hydrateHeadIconStorage();
    if (this.memoryHeadIconCache.has(beastId)) {
      return { url: this.memoryHeadIconCache.get(beastId)!, source: 'cache' };
    }

    const caps = getBeastCapabilities(false);
    if (!caps.hasWebGL || caps.isLowEnd || caps.fallbackReason === 'context-lost') {
      const svgUrl = getFallbackBeastHeadSvgDataUrl(beastId);
      return {
        url: svgUrl,
        source: 'svg',
        reason: caps.fallbackReason || 'WebGL unavailable',
      };
    }

    try {
      const THREE = await this.loadThree();
      if (!this.ensureRenderer(THREE)) {
        const svgUrl = getFallbackBeastHeadSvgDataUrl(beastId);
        return {
          url: svgUrl,
          source: 'svg',
          reason: 'WebGL initialization failed',
        };
      }

      const renderer = this.renderer!;
      const scene = this.scene!;
      const camera = this.camera!;

      const prevPixelRatio = renderer.getPixelRatio();
      const prevWidth = renderer.domElement.width;
      const prevHeight = renderer.domElement.height;
      const prevAspect = camera.aspect;
      const prevCamPos = camera.position.clone();
      const prevCamRot = camera.rotation.clone();
      const prevRimHex = this.rimLight ? this.rimLight.color.getHex() : null;

      const cfg =
        BEAST_HEAD_CONFIG[beastId] ?? {
          cameraDistance: 2.35,
          targetOffsetY: 0.4,
          yaw: 0.28,
        };

      let dataUrl = '';
      let rig: BeastModelRig | null = null;
      try {
        renderer.setPixelRatio(1);
        renderer.setSize(sizePx, sizePx, false);
        camera.aspect = 1;
        camera.position.set(0.18, cfg.targetOffsetY + 0.08, cfg.cameraDistance);
        camera.lookAt(0, cfg.targetOffsetY, 0);
        camera.updateProjectionMatrix();

        const currentRig = buildBeastModel(THREE, beastId, false);
        rig = currentRig;

        // Isolate head: hide body, limbs, pedestal, props, particles
        const headGroup = currentRig.headGroup;
        currentRig.root.traverse((obj) => {
          let isHead = false;
          let curr: THREE_NS.Object3D | null = obj;
          while (curr) {
            if (curr === headGroup) {
              isHead = true;
              break;
            }
            curr = curr.parent;
          }
          if (!isHead && obj !== currentRig.root && obj !== headGroup.parent) {
            if ((obj as THREE_NS.Mesh).isMesh || (obj as THREE_NS.Points).isPoints) {
              obj.visible = false;
            }
          }
        });

        currentRig.root.rotation.y = cfg.yaw;
        currentRig.update(0, 0.016, 0, 0, true);

        if (this.rimLight) {
          this.rimLight.color.set(getPaletteColor('honey'));
        }

        scene.add(currentRig.root);
        renderer.render(scene, camera);
        dataUrl = renderer.domElement.toDataURL('image/png');
      } finally {
        if (rig) {
          scene.remove(rig.root);
          rig.dispose();
        }
        renderer.setPixelRatio(prevPixelRatio);
        renderer.setSize(prevWidth, prevHeight, false);
        camera.aspect = prevAspect;
        camera.position.copy(prevCamPos);
        camera.rotation.copy(prevCamRot);
        camera.updateProjectionMatrix();
        if (this.rimLight && prevRimHex !== null) {
          this.rimLight.color.setHex(prevRimHex);
        }
        this.scheduleIdleDisposeIfUnused();
      }

      if (dataUrl) {
        this.memoryHeadIconCache.set(beastId, dataUrl);
        this.persistHeadIconStorage();
        this.preloadOtherHeadIcons(beastId);
        return { url: dataUrl, source: 'rendered' };
      }

      const svgFallback = getFallbackBeastHeadSvgDataUrl(beastId);
      return { url: svgFallback, source: 'svg', reason: 'Empty data URL generated' };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      const svgUrl = getFallbackBeastHeadSvgDataUrl(beastId);
      return { url: svgUrl, source: 'svg', reason: `error caught: ${errMsg}` };
    }
  }

  preloadOtherHeadIcons(activeBeastId: string): void {
    if (typeof window === 'undefined') return;
    const allBeastIds = ['fox', 'parrot', 'otter', 'fennec', 'hawk', 'griffin', 'phoenix', 'dragon'];
    const remaining = allBeastIds.filter((id) => id !== activeBeastId && !this.memoryHeadIconCache.has(id));
    if (remaining.length === 0) return;

    const scheduleNext = () => {
      if (remaining.length === 0) return;
      const nextId = remaining.shift()!;
      void this.getHeadIcon(nextId).then(() => {
        if (remaining.length > 0) {
          if ('requestIdleCallback' in window) {
            (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(scheduleNext);
          } else {
            (window as unknown as Window).setTimeout(scheduleNext, 200);
          }
        }
      });
    };

    if ('requestIdleCallback' in window) {
      (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(scheduleNext);
    } else {
      (window as unknown as Window).setTimeout(scheduleNext, 250);
    }
  }
}

export interface BeastHeadFramingConfig {
  cameraDistance: number;
  targetOffsetY: number;
  yaw: number;
}

export const KNOWN_HEAD_BEAST_IDS = new Set([
  'fox',
  'parrot',
  'otter',
  'fennec',
  'hawk',
  'griffin',
  'phoenix',
  'dragon',
]);

export const BEAST_HEAD_CONFIG: Record<string, BeastHeadFramingConfig> = {
  fox: { cameraDistance: 2.55, targetOffsetY: 0.45, yaw: 0.28 },
  parrot: { cameraDistance: 2.2, targetOffsetY: 0.43, yaw: 0.26 },
  otter: { cameraDistance: 2.3, targetOffsetY: 0.34, yaw: 0.25 },
  fennec: { cameraDistance: 3.0, targetOffsetY: 0.48, yaw: 0.22 },
  hawk: { cameraDistance: 2.15, targetOffsetY: 0.4, yaw: 0.28 },
  griffin: { cameraDistance: 2.2, targetOffsetY: 0.36, yaw: 0.26 },
  phoenix: { cameraDistance: 2.45, targetOffsetY: 0.41, yaw: 0.22 },
  dragon: { cameraDistance: 2.3, targetOffsetY: 0.44, yaw: 0.26 },
};

export const HEAD_ICON_STORAGE_KEY = 'beastHeadIcon_v1';

export const beastRendererManager = new BeastRendererManager();

if (typeof window !== 'undefined') {
  (window as unknown as { __WE_BEAST_STATS__?: () => ReturnType<BeastRendererManager['getStats']> }).__WE_BEAST_STATS__ =
    () => beastRendererManager.getStats();
}
