import { useEffect, useState, useCallback } from 'react';

export type MotionMode = 'on' | 'auto' | 'off';

export interface MotionState {
  mode: MotionMode;
  enabled: boolean;
  reduced: boolean;
  systemReduced: boolean;
  reason: string;
}

const MOTION_MODE_KEY = 'we_motion_mode_v2';
const MOTION_VERSION_KEY = 'we_motion_policy_version_v2';
const LEGACY_REDUCED_KEY = 'we_reduced_motion_v1';

function getSystemReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function loadInitialMotionMode(): MotionMode {
  if (typeof window === 'undefined') return 'on';
  try {
    const version = window.localStorage.getItem(MOTION_VERSION_KEY);
    if (version !== 'v2') {
      window.localStorage.setItem(MOTION_VERSION_KEY, 'v2');
      window.localStorage.setItem(MOTION_MODE_KEY, 'on');
      return 'on';
    }
    const saved = window.localStorage.getItem(MOTION_MODE_KEY);
    if (saved === 'on' || saved === 'auto' || saved === 'off') {
      return saved;
    }
    const legacy = window.localStorage.getItem(LEGACY_REDUCED_KEY);
    if (legacy === 'true') {
      return 'off';
    }
  } catch {
    // LocalStorage blocked
  }
  return 'on';
}

let currentMode: MotionMode = 'on';
let systemReduced = false;

if (typeof window !== 'undefined') {
  currentMode = loadInitialMotionMode();
  systemReduced = getSystemReducedMotion();
}

function computeMotionState(mode: MotionMode, sysReduced: boolean): MotionState {
  if (mode === 'on') {
    return {
      mode,
      enabled: true,
      reduced: false,
      systemReduced: sysReduced,
      reason: sysReduced
        ? 'Mode diatur ke Hidup (on). Sistem meminta kurangi gerakan, tetapi animasi tetap diaktifkan secara eksplisit.'
        : 'Mode diatur ke Hidup (on). Animasi berjalan penuh.',
    };
  }
  if (mode === 'off') {
    return {
      mode,
      enabled: false,
      reduced: true,
      systemReduced: sysReduced,
      reason: 'Mode diatur ke Mati (off). Animasi besar disederhanakan/dinonaktifkan.',
    };
  }
  return {
    mode,
    enabled: !sysReduced,
    reduced: sysReduced,
    systemReduced: sysReduced,
    reason: sysReduced
      ? 'Mode diatur ke Ikuti HP (auto) dan sistem meminta kurangi gerakan (reduced-motion aktif).'
      : 'Mode diatur ke Ikuti HP (auto) dan sistem tidak meminta pengurangan gerakan. Animasi aktif.',
  };
}

export function getMotion(): MotionState {
  if (typeof window !== 'undefined') {
    systemReduced = getSystemReducedMotion();
  }
  return computeMotionState(currentMode, systemReduced);
}

const listeners = new Set<(state: MotionState) => void>();

export function subscribeMotion(cb: (state: MotionState) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function setMotionMode(mode: MotionMode) {
  currentMode = mode;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MOTION_MODE_KEY, mode);
    } catch {}
  }
  const state = getMotion();
  syncDocumentDataset(state);
  listeners.forEach((cb) => cb(state));
}

function syncDocumentDataset(state: MotionState) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.motion = state.reduced ? 'reduced' : 'on';
  root.dataset.reducedMotion = state.reduced ? 'true' : 'false';
}

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  try {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMqlChange = () => {
      systemReduced = mql.matches;
      const state = getMotion();
      syncDocumentDataset(state);
      listeners.forEach((cb) => cb(state));
    };
    mql.addEventListener('change', handleMqlChange);
  } catch {}
}

if (typeof document !== 'undefined') {
  syncDocumentDataset(getMotion());
}

export function useMotion(): MotionState & { setMode: (mode: MotionMode) => void } {
  const [state, setState] = useState<MotionState>(getMotion);

  useEffect(() => {
    const update = () => setState(getMotion());
    update();
    const unsub = subscribeMotion(update);
    const mql = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const handleMediaChange = () => update();
    mql?.addEventListener('change', handleMediaChange);
    return () => {
      unsub();
      mql?.removeEventListener('change', handleMediaChange);
    };
  }, []);

  const setMode = useCallback((m: MotionMode) => {
    setMotionMode(m);
    setState(getMotion());
  }, []);

  return {
    ...state,
    setMode,
  };
}
