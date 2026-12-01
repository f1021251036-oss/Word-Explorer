import { useCallback, useEffect, useRef, useState } from 'react';

export type MapFxTier = 'full' | 'lite' | 'off';

export type MapAnimationsPreference = 'auto' | 'full' | 'lite' | 'off';

export type MapFxGroupKey =
  | 'water'
  | 'ships'
  | 'clouds'
  | 'wind'
  | 'birds'
  | 'people'
  | 'waterfalls'
  | 'glows';

export type MapFxGroupToggles = Record<MapFxGroupKey, boolean>;

export const DEFAULT_MAP_FX_GROUP_TOGGLES: MapFxGroupToggles = {
  water: true,
  ships: true,
  clouds: true,
  wind: true,
  birds: true,
  people: true,
  waterfalls: true,
  glows: true,
};

export type MapFxLiteReason =
  | 'hardwareConcurrency<=4'
  | 'deviceMemory<=2'
  | 'frameTime>24ms_for_2s'
  | 'userSettingLite'
  | null;

export interface MapFxState {
  tier: MapFxTier;
  preference: MapAnimationsPreference;
  /** True when animations should actively run (not off, not hidden, not dragging/pinching). */
  animationsRunning: boolean;
  isTabHidden: boolean;
  isDraggingOrPinching: boolean;
  liteReason: MapFxLiteReason;
  /** Layer/group visibility flags respecting tier & debug toggles */
  showShips: boolean;
  showRipples: boolean;
  showSparkles: boolean;
  showFoam: boolean;
  showFish: boolean;
  showAmbientClouds: boolean;
  showFoliage: boolean;
  showWindFx: boolean;
  showFlagAnimation: boolean;
  showBirds: boolean;
  showPeople: boolean;
  showWaterfalls: boolean;
  showGlows: boolean;
}

const MAP_ANIMATIONS_PREF_KEY = 'we_map_animations_v1';
const prefListeners = new Set<() => void>();

function isValidPref(val: unknown): val is MapAnimationsPreference {
  return val === 'auto' || val === 'full' || val === 'lite' || val === 'off';
}

export function getMapAnimationsPreference(): MapAnimationsPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(MAP_ANIMATIONS_PREF_KEY);
    if (isValidPref(raw)) return raw;
  } catch {
    // Ignore storage read errors
  }
  return 'auto';
}

export function setMapAnimationsPreference(pref: MapAnimationsPreference): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MAP_ANIMATIONS_PREF_KEY, pref);
    } catch {
      // Ignore storage write errors
    }
  }
  prefListeners.forEach((fn) => fn());
}

export function useMapAnimationsPreference(): [
  MapAnimationsPreference,
  (pref: MapAnimationsPreference) => void,
] {
  const [pref, setPrefState] = useState<MapAnimationsPreference>(() =>
    getMapAnimationsPreference()
  );

  useEffect(() => {
    const sync = () => setPrefState(getMapAnimationsPreference());
    prefListeners.add(sync);
    const onStorage = (e: StorageEvent) => {
      if (e.key === MAP_ANIMATIONS_PREF_KEY) sync();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      prefListeners.delete(sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const updatePref = useCallback((next: MapAnimationsPreference) => {
    setMapAnimationsPreference(next);
  }, []);

  return [pref, updatePref];
}

interface UseMapFxEnabledOptions {
  reducedMotion: boolean;
  isMapShown?: boolean;
  isInteracting: boolean;
  debugForceEnabled?: boolean | null;
  groupToggles?: Partial<MapFxGroupToggles>;
}

function detectStaticLiteReason(): MapFxLiteReason {
  if (typeof navigator === 'undefined') return null;
  if (
    typeof navigator.hardwareConcurrency === 'number' &&
    navigator.hardwareConcurrency > 0 &&
    navigator.hardwareConcurrency <= 4
  ) {
    return 'hardwareConcurrency<=4';
  }
  const navWithMem = navigator as Navigator & { deviceMemory?: number };
  if (
    typeof navWithMem.deviceMemory === 'number' &&
    navWithMem.deviceMemory > 0 &&
    navWithMem.deviceMemory <= 2
  ) {
    return 'deviceMemory<=2';
  }
  return null;
}

export function useMapFxEnabled({
  reducedMotion,
  isMapShown = true,
  isInteracting,
  debugForceEnabled = null,
  groupToggles,
}: UseMapFxEnabledOptions): MapFxState {
  const [preference] = useMapAnimationsPreference();
  const [isTabHidden, setIsTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'hidden' : false
  );
  const [isInteractionPaused, setIsInteractionPaused] = useState<boolean>(isInteracting);
  const resumeTimerRef = useRef<number | null>(null);

  const [staticLiteReason] = useState<MapFxLiteReason>(() => detectStaticLiteReason());
  const [perfLiteTriggered, setPerfLiteTriggered] = useState<boolean>(false);
  const loggedReasonRef = useRef<MapFxLiteReason>(null);

  // Track browser tab visibility (G10)
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Pause immediately while dragging/pinching, resume 300ms after interaction ends (G10)
  useEffect(() => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    if (isInteracting) {
      setIsInteractionPaused(true);
    } else {
      resumeTimerRef.current = window.setTimeout(() => {
        setIsInteractionPaused(false);
        resumeTimerRef.current = null;
      }, 300);
    }
    return () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
    };
  }, [isInteracting]);

  const autoLiteReason: MapFxLiteReason =
    staticLiteReason ?? (perfLiteTriggered ? 'frameTime>24ms_for_2s' : null);

  let tier: MapFxTier;
  let liteReason: MapFxLiteReason = null;

  if (debugForceEnabled === false || reducedMotion || preference === 'off') {
    tier = 'off';
  } else if (preference === 'full') {
    tier = 'full';
  } else if (preference === 'lite') {
    tier = 'lite';
    liteReason = 'userSettingLite';
  } else {
    // 'auto' means FULL unless the automatic LITE rule in G11 triggers
    liteReason = autoLiteReason;
    tier = liteReason !== null ? 'lite' : 'full';
  }

  // Dev-only console note when an automatic rule triggers LITE (G11)
  useEffect(() => {
    if (
      preference === 'auto' &&
      autoLiteReason &&
      loggedReasonRef.current !== autoLiteReason
    ) {
      loggedReasonRef.current = autoLiteReason;
      if (import.meta.env.DEV) {
        console.info(`[MapFx] Switched to LITE animation tier (${autoLiteReason})`);
      }
    }
  }, [autoLiteReason, preference]);

  // Monitor frame time when in auto+FULL tier; switch to LITE if frame time > 24ms for 2s in a row (G11)
  useEffect(() => {
    if (
      preference !== 'auto' ||
      tier !== 'full' ||
      !isMapShown ||
      isTabHidden ||
      isInteractionPaused
    ) {
      return;
    }
    let rafId = 0;
    let lastTime = performance.now();
    let slowDurationMs = 0;
    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = now - lastTime;
      lastTime = now;

      // Ignore huge spikes right after resume/tab switch (> 250ms)
      if (dt > 24 && dt < 250) {
        slowDurationMs += dt;
        if (slowDurationMs >= 2000) {
          setPerfLiteTriggered(true);
          return;
        }
      } else if (dt <= 24) {
        slowDurationMs = 0;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isInteractionPaused, isMapShown, isTabHidden, preference, tier]);

  const animationsRunning =
    tier !== 'off' && isMapShown && !isTabHidden && !isInteractionPaused;

  const isOff = tier === 'off';
  const isFull = tier === 'full';
  const g = (key: MapFxGroupKey) => groupToggles?.[key] ?? true;

  return {
    tier,
    preference,
    animationsRunning,
    isTabHidden,
    isDraggingOrPinching: isInteractionPaused,
    liteReason,
    showShips: g('ships'),
    showRipples: !isOff && g('water'),
    showSparkles: isFull && g('water'),
    showFoam: isFull && g('water'),
    showFish: isFull && g('water'),
    showAmbientClouds: isFull && g('clouds'),
    showFoliage: isFull && g('wind'),
    showWindFx: isFull && g('wind'),
    showFlagAnimation: isFull && g('wind'),
    showBirds: !isOff && g('birds'),
    showPeople: !isOff && g('people'),
    showWaterfalls: !isOff && g('waterfalls'),
    showGlows: !isOff && g('glows'),
  };
}
