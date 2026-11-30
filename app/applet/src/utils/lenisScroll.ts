import { useEffect } from 'react';
import Lenis from 'lenis';
import { getMotion, subscribeMotion, type MotionState } from '../ui/motion/motionPolicy';

let activeLenisInstance: Lenis | null = null;

export function getActiveLenis(): Lenis | null {
  return activeLenisInstance;
}

function shouldEnableLenis(motion: MotionState): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  // If reduced motion is active (mode is 'off', or 'auto' + system reduce motion), disable Lenis and use native scroll
  if (motion.reduced) {
    return false;
  }
  return true;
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
 * Initializes a single root Lenis smooth-scroll instance when motion is enabled.
 * Works on both desktop and mobile without blocking native touch scrolling (syncTouch: false).
 */
export function useLenisManager(): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;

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
      const motion = getMotion();
      if (shouldEnableLenis(motion)) {
        if (!instance) {
          try {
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
          } catch {
            // Fallback if Lenis constructor fails on browser
          }
        }
      } else {
        destroyInstance();
      }
    };

    syncInstance();

    const unsubMotion = subscribeMotion(() => {
      syncInstance();
    });

    return () => {
      unsubMotion();
      destroyInstance();
    };
  }, []);
}
