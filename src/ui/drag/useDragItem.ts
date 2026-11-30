import { useCallback, useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';

export const DRAG_THRESHOLD_PX = 6;
export const DRAG_DROP_SETTLE_MS = 200;
export const DRAG_RETURN_MS = 250;
export const FLIP_SORT_MS = 180;
export const FLIP_LETTER_FLIGHT_MS = 220;

export function prefersSystemReducedMotion(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.dataset.reducedMotion === 'true') {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export interface DropTargetCandidate {
  id: string;
  el: HTMLElement;
}

export interface DragDropOutcome {
  accepted: boolean;
  /** Called inside a post-render rAF to find the exact newly rendered element to land onto */
  resolveLandElement?: () => HTMLElement | null;
}

export interface UseDragControllerOptions<TPayload> {
  disabled?: boolean;
  reducedMotion?: boolean;
  pressScale?: boolean;
  getDropTargets: () => DropTargetCandidate[];
  onHoverChange?: (targetId: string | null, clientX: number, clientY: number, payload: TPayload) => void;
  onDrop: (
    targetId: string | null,
    payload: TPayload,
    clientX: number,
    clientY: number
  ) => DragDropOutcome;
}

interface ActiveDragSession<TPayload> {
  pointerId: number;
  sourceEl: HTMLElement;
  payload: TPayload;
  startX: number;
  startY: number;
  startRect: DOMRect;
  hasMovedPastThreshold: boolean;
  cloneEl: HTMLElement | null;
  lastDx: number;
  lastDy: number;
  lastHoverId: string | null;
}

export function hitTestDropTargets(
  targets: DropTargetCandidate[],
  clientX: number,
  clientY: number
): DropTargetCandidate | null {
  let best: { candidate: DropTargetCandidate; area: number } | null = null;
  for (const candidate of targets) {
    const rect = candidate.el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    if (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    ) {
      const area = rect.width * rect.height;
      if (!best || area <= best.area) {
        best = { candidate, area };
      }
    }
  }
  return best?.candidate ?? null;
}

/**
 * Shared Pointer Events drag controller (pointerdown/move/up/cancel + setPointerCapture).
 * - Movement < 6px passes through as a normal tap/click.
 * - While dragging: clone scales to 1.08 with soft shadow and z-index 1000, source dims.
 * - Drop on valid target: 200ms ease-out slide into destination rect.
 * - Invalid drop: 250ms ease-out glide back to origin rect.
 * - Reduced motion: instant placement without scale/glide.
 */
export function useDragController<TPayload>(options: UseDragControllerOptions<TPayload>) {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const sessionRef = useRef<ActiveDragSession<TPayload> | null>(null);
  const cleanupFnsRef = useRef<Set<() => void>>(new Set());
  const suppressClickUntilRef = useRef<number>(0);

  const cleanupAllDragEffects = useCallback(() => {
    for (const fn of Array.from(cleanupFnsRef.current)) {
      fn();
    }
    cleanupFnsRef.current.clear();

    const sess = sessionRef.current;
    if (sess) {
      sess.sourceEl.classList.remove('is-drag-pressed', 'is-drag-source-dim');
      if (sess.cloneEl && sess.cloneEl.parentNode) {
        sess.cloneEl.parentNode.removeChild(sess.cloneEl);
      }
      try {
        if (sess.sourceEl.hasPointerCapture(sess.pointerId)) {
          sess.sourceEl.releasePointerCapture(sess.pointerId);
        }
      } catch {
        // Ignore capture release failures
      }
      sessionRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cleanupAllDragEffects();
    };
  }, [cleanupAllDragEffects]);

  const shouldSuppressClick = useCallback(() => {
    return Date.now() < suppressClickUntilRef.current;
  }, []);

  const createFloatingClone = (sourceEl: HTMLElement, startRect: DOMRect, reduced: boolean) => {
    const clone = sourceEl.cloneNode(true) as HTMLElement;
    clone.classList.remove('is-drag-pressed', 'is-drag-source-dim');
    clone.classList.add('drag-floating-clone');
    if (reduced) {
      clone.classList.add('is-reduced');
    }
    clone.removeAttribute('data-testid');
    clone.removeAttribute('data-flip-key');
    clone.setAttribute('aria-hidden', 'true');
    clone.style.position = 'fixed';
    clone.style.left = `${startRect.left}px`;
    clone.style.top = `${startRect.top}px`;
    clone.style.width = `${startRect.width}px`;
    clone.style.height = `${startRect.height}px`;
    clone.style.margin = '0';
    clone.style.zIndex = '1000';
    clone.style.pointerEvents = 'none';
    clone.style.transformOrigin = 'center center';
    clone.style.transform = reduced
      ? 'translate3d(0px, 0px, 0) scale(1)'
      : 'translate3d(0px, 0px, 0) scale(1.08)';
    document.body.appendChild(clone);
    return clone;
  };

  const getPointerProps = useCallback(
    (payload: TPayload, itemDisabled = false) => ({
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        if (optionsRef.current.disabled || itemDisabled) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;

        cleanupAllDragEffects();

        const sourceEl = e.currentTarget;
        const startRect = sourceEl.getBoundingClientRect();
        if (optionsRef.current.pressScale) {
          sourceEl.classList.add('is-drag-pressed');
        }
        try {
          sourceEl.setPointerCapture(e.pointerId);
        } catch {
          // Pointer capture may fail in synthetic tests; fallback gracefully
        }

        sessionRef.current = {
          pointerId: e.pointerId,
          sourceEl,
          payload,
          startX: e.clientX,
          startY: e.clientY,
          startRect,
          hasMovedPastThreshold: false,
          cloneEl: null,
          lastDx: 0,
          lastDy: 0,
          lastHoverId: null,
        };
      },

      onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
        const sess = sessionRef.current;
        if (!sess || sess.pointerId !== e.pointerId) return;

        const dx = e.clientX - sess.startX;
        const dy = e.clientY - sess.startY;
        const reduced =
          Boolean(optionsRef.current.reducedMotion) || prefersSystemReducedMotion();

        if (!sess.hasMovedPastThreshold) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) {
            return;
          }
          sess.hasMovedPastThreshold = true;
          sess.sourceEl.classList.remove('is-drag-pressed');
          sess.sourceEl.classList.add('is-drag-source-dim');
          sess.cloneEl = createFloatingClone(sess.sourceEl, sess.startRect, reduced);
        }

        sess.lastDx = dx;
        sess.lastDy = dy;
        if (sess.cloneEl) {
          const dragScale = reduced ? 1 : 1.08;
          sess.cloneEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${dragScale})`;
        }

        const targets = optionsRef.current.getDropTargets();
        const hit = hitTestDropTargets(targets, e.clientX, e.clientY);
        const nextHoverId = hit?.id ?? null;
        if (nextHoverId !== sess.lastHoverId || nextHoverId !== null) {
          sess.lastHoverId = nextHoverId;
          optionsRef.current.onHoverChange?.(nextHoverId, e.clientX, e.clientY, sess.payload);
        }
      },

      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
        const sess = sessionRef.current;
        if (!sess || sess.pointerId !== e.pointerId) return;

        sess.sourceEl.classList.remove('is-drag-pressed');
        try {
          if (sess.sourceEl.hasPointerCapture(e.pointerId)) {
            sess.sourceEl.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }

        if (!sess.hasMovedPastThreshold) {
          sessionRef.current = null;
          return;
        }

        // Suppress trailing native click after a real drag gesture
        suppressClickUntilRef.current = Date.now() + 140;

        const targets = optionsRef.current.getDropTargets();
        const hit = hitTestDropTargets(targets, e.clientX, e.clientY);
        const targetId = hit?.id ?? null;
        optionsRef.current.onHoverChange?.(null, e.clientX, e.clientY, sess.payload);

        const clone = sess.cloneEl;
        const sourceEl = sess.sourceEl;
        const startRect = sess.startRect;
        const fromDx = sess.lastDx;
        const fromDy = sess.lastDy;
        const payload = sess.payload;
        sessionRef.current = null;

        const reduced =
          Boolean(optionsRef.current.reducedMotion) || prefersSystemReducedMotion();
        const outcome = optionsRef.current.onDrop(targetId, payload, e.clientX, e.clientY);

        if (!clone || reduced) {
          sourceEl.classList.remove('is-drag-source-dim');
          if (clone && clone.parentNode) {
            clone.parentNode.removeChild(clone);
          }
          return;
        }

        if (outcome.accepted) {
          let rafId = 0;
          let timerId: number | null = null;
          let anim: Animation | null = null;
          let hiddenLandEl: HTMLElement | null = null;

          const finish = () => {
            if (rafId) window.cancelAnimationFrame(rafId);
            if (timerId !== null) window.clearTimeout(timerId);
            if (anim) {
              try {
                anim.cancel();
              } catch {
                // Ignore
              }
            }
            if (hiddenLandEl) {
              hiddenLandEl.style.opacity = '';
              hiddenLandEl = null;
            }
            sourceEl.classList.remove('is-drag-source-dim');
            if (clone.parentNode) clone.parentNode.removeChild(clone);
            cleanupFnsRef.current.delete(finish);
          };

          cleanupFnsRef.current.add(finish);

          rafId = window.requestAnimationFrame(() => {
            rafId = 0;
            const landEl = outcome.resolveLandElement?.() ?? null;
            const landRect = landEl?.getBoundingClientRect() ?? hit?.el.getBoundingClientRect();
            if (!landRect || typeof clone.animate !== 'function') {
              finish();
              return;
            }
            if (landEl) {
              hiddenLandEl = landEl;
              landEl.style.opacity = '0';
            }
            const toDx = landRect.left - startRect.left;
            const toDy = landRect.top - startRect.top;
            const scaleX = startRect.width > 0 ? landRect.width / startRect.width : 1;
            const scaleY = startRect.height > 0 ? landRect.height / startRect.height : 1;
            const endScale = Number.isFinite(scaleX) && Number.isFinite(scaleY)
              ? Math.max(0.75, Math.min(1.25, (scaleX + scaleY) / 2))
              : 1;

            anim = clone.animate(
              [
                { transform: `translate3d(${fromDx}px, ${fromDy}px, 0) scale(1.08)` },
                { transform: `translate3d(${toDx}px, ${toDy}px, 0) scale(${endScale})` },
              ],
              { duration: DRAG_DROP_SETTLE_MS, easing: 'ease-out', fill: 'forwards' }
            );
            timerId = window.setTimeout(finish, DRAG_DROP_SETTLE_MS + 10);
          });
        } else {
          // Invalid drop: 250ms ease-out glide back to origin
          let timerId: number | null = null;
          let anim: Animation | null = null;
          const finish = () => {
            if (timerId !== null) window.clearTimeout(timerId);
            if (anim) {
              try {
                anim.cancel();
              } catch {
                // Ignore
              }
            }
            sourceEl.classList.remove('is-drag-source-dim');
            if (clone.parentNode) clone.parentNode.removeChild(clone);
            cleanupFnsRef.current.delete(finish);
          };
          cleanupFnsRef.current.add(finish);

          if (typeof clone.animate === 'function') {
            anim = clone.animate(
              [
                { transform: `translate3d(${fromDx}px, ${fromDy}px, 0) scale(1.08)` },
                { transform: 'translate3d(0px, 0px, 0) scale(1)' },
              ],
              { duration: DRAG_RETURN_MS, easing: 'ease-out', fill: 'forwards' }
            );
            timerId = window.setTimeout(finish, DRAG_RETURN_MS + 10);
          } else {
            finish();
          }
        }
      },

      onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
        const sess = sessionRef.current;
        if (!sess || sess.pointerId !== e.pointerId) return;
        optionsRef.current.onHoverChange?.(null, e.clientX, e.clientY, sess.payload);
        cleanupAllDragEffects();
      },
    }),
    [cleanupAllDragEffects]
  );

  return {
    getPointerProps,
    shouldSuppressClick,
    cancelActiveDrag: cleanupAllDragEffects,
  };
}

/** Capture bounding rects of keyed children before a DOM/state change */
export function captureFlipRects(
  rootEl: HTMLElement | null,
  selector = '[data-flip-key]'
): Map<string, DOMRect> {
  const map = new Map<string, DOMRect>();
  if (!rootEl) return map;
  const nodes = rootEl.querySelectorAll<HTMLElement>(selector);
  nodes.forEach((node) => {
    const key = node.dataset.flipKey;
    if (key) {
      map.set(key, node.getBoundingClientRect());
    }
  });
  return map;
}

/**
 * Play FLIP (First-Last-Invert-Play) transitions on elements whose rects shifted.
 * Returns a cleanup callback that cancels active WAAPI animations on unmount.
 */
export function playFlipTransitions(
  rootEl: HTMLElement | null,
  prevRects: Map<string, DOMRect>,
  options: {
    durationMs: number;
    reducedMotion?: boolean;
    selector?: string;
    skipKey?: string | null;
    overrideOriginRect?: { key: string; rect: DOMRect } | null;
  }
): () => void {
  const {
    durationMs,
    reducedMotion = false,
    selector = '[data-flip-key]',
    skipKey = null,
    overrideOriginRect = null,
  } = options;

  if (!rootEl || reducedMotion || prefersSystemReducedMotion()) {
    return () => {};
  }

  const animations: Animation[] = [];
  const nodes = rootEl.querySelectorAll<HTMLElement>(selector);

  nodes.forEach((node) => {
    const key = node.dataset.flipKey;
    if (!key || key === skipKey) return;
    if (typeof node.animate !== 'function') return;

    const firstRect =
      overrideOriginRect && overrideOriginRect.key === key
        ? overrideOriginRect.rect
        : prevRects.get(key);
    if (!firstRect) return;

    const lastRect = node.getBoundingClientRect();
    const dx = firstRect.left - lastRect.left;
    const dy = firstRect.top - lastRect.top;
    if (Math.abs(dx) < 0.75 && Math.abs(dy) < 0.75) return;

    const anim = node.animate(
      [
        { transform: `translate3d(${dx}px, ${dy}px, 0)` },
        { transform: 'translate3d(0px, 0px, 0)' },
      ],
      { duration: durationMs, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
    animations.push(anim);
  });

  return () => {
    for (const anim of animations) {
      try {
        anim.cancel();
      } catch {
        // Ignore
      }
    }
  };
}
