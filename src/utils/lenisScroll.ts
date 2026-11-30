import { useEffect } from 'react';
import Lenis from 'lenis';

let activeLenisInstance: Lenis | null = null;

export function getActiveLenis(): Lenis | null {
  return activeLenisInstance;
}

function shouldEnableLenis(appReducedMotion: boolean): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  if (appReducedMotion) {
    return false;
  }
  const hasDesktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return hasDesktopPointer && !prefersReducedMotion;
}

const LENIS_PREVENT_SELECTOR = [
  '[data-lenis-prevent]',
  '[data-lenis-prevent-wheel]',
  '[data-lenis-prevent-touch]',
  'textarea',
  '.dialog-backdrop',
  '.tier-menu',
  '.story-vocab-popover',
  '.map-gesture-stage',
  '.app-sidebar',
].join(', ');

/**
 * Initializes a single root Lenis smooth-scroll instance for desktop pointers
 * when reduced motion is off. Touch devices and reduced-motion users keep native scroll.
 */
export function useLenisManager(appReducedMotion: boolean): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const pointerMql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(hover: hover) and (pointer: fine)')
        : null;
    const motionMql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let instance: Lenis | null = null;

    const destroyInstance = () => {
      if (instance) {
        instance.destroy();
        if (activeLenisInstance === instance) {
          activeLenisInstance = null;
        }
        instance = null;
      }
    };

    const syncInstance = () => {
      if (shouldEnableLenis(appReducedMotion)) {
        if (!instance) {
          instance = new Lenis({
            autoRaf: true,
            smoothWheel: true,
            syncTouch: false,
            anchors: true,
            lerp: 0.12,
            respectReducedMotion: true,
            prevent: (node) => Boolean(node.closest(LENIS_PREVENT_SELECTOR)),
          });
          activeLenisInstance = instance;
        }
      } else {
        destroyInstance();
      }
    };

    syncInstance();

    pointerMql?.addEventListener('change', syncInstance);
    motionMql?.addEventListener('change', syncInstance);

    return () => {
      pointerMql?.removeEventListener('change', syncInstance);
      motionMql?.removeEventListener('change', syncInstance);
      destroyInstance();
    };
  }, [appReducedMotion]);
}
