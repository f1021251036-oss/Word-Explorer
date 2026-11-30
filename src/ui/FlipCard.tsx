import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { soundManager } from '../utils/sound';

export const FLIP_DURATION_MS = 700;
export const FLIP_REDUCED_DURATION_MS = 150;

export interface FlipCardProps {
  flipped: boolean;
  back: ReactNode;
  front: ReactNode;
  disabled?: boolean;
  reducedMotion?: boolean;
  playSoundOnFlip?: boolean;
  asButton?: boolean;
  className?: string;
  backClassName?: string;
  frontClassName?: string;
  ariaLabel?: string;
  testId?: string;
  onTap?: () => void;
}

function prefersSystemReducedMotion(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.dataset.reducedMotion === 'true') {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export function FlipCard({
  flipped,
  back,
  front,
  disabled = false,
  reducedMotion = false,
  playSoundOnFlip = true,
  asButton = true,
  className = '',
  backClassName = '',
  frontClassName = '',
  ariaLabel,
  testId,
  onTap,
}: FlipCardProps) {
  const innerRef = useRef<HTMLSpanElement>(null);
  const backFaceRef = useRef<HTMLSpanElement>(null);
  const frontFaceRef = useRef<HTMLSpanElement>(null);
  const activeAnimsRef = useRef<Animation[]>([]);
  const flipTimerRef = useRef<number | null>(null);
  const isFlippingRef = useRef(false);
  const prevFlippedRef = useRef(flipped);
  const [isFlipping, setIsFlipping] = useState(false);

  const effectiveReduced = reducedMotion || prefersSystemReducedMotion();

  const stopAnimations = () => {
    for (const anim of activeAnimsRef.current) {
      try {
        anim.cancel();
      } catch {
        // Ignore cancelled animation errors
      }
    }
    activeAnimsRef.current = [];
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopAnimations();
      isFlippingRef.current = false;
    };
  }, []);

  useLayoutEffect(() => {
    if (prevFlippedRef.current === flipped) {
      return;
    }
    const goingToFront = flipped;
    prevFlippedRef.current = flipped;

    stopAnimations();

    if (playSoundOnFlip) {
      soundManager.playCardFlip();
    }

    const durationMs = effectiveReduced ? FLIP_REDUCED_DURATION_MS : FLIP_DURATION_MS;
    isFlippingRef.current = true;
    setIsFlipping(true);

    flipTimerRef.current = window.setTimeout(() => {
      isFlippingRef.current = false;
      setIsFlipping(false);
      flipTimerRef.current = null;
    }, durationMs);

    const innerEl = innerRef.current;
    const backEl = backFaceRef.current;
    const frontEl = frontFaceRef.current;

    if (effectiveReduced) {
      const incoming = goingToFront ? frontEl : backEl;
      const outgoing = goingToFront ? backEl : frontEl;
      if (incoming && typeof incoming.animate === 'function') {
        const inAnim = incoming.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: FLIP_REDUCED_DURATION_MS,
          easing: 'ease-out',
        });
        activeAnimsRef.current.push(inAnim);
      }
      if (outgoing && typeof outgoing.animate === 'function') {
        const outAnim = outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: FLIP_REDUCED_DURATION_MS,
          easing: 'ease-out',
        });
        activeAnimsRef.current.push(outAnim);
      }
    } else if (innerEl && typeof innerEl.animate === 'function') {
      const keyframes: Keyframe[] = goingToFront
        ? [
            { offset: 0, transform: 'rotateY(0deg) rotateZ(0deg) scale(1)' },
            { offset: 0.16, transform: 'rotateY(24deg) rotateZ(3deg) scale(1.02)' },
            { offset: 0.5, transform: 'rotateY(90deg) rotateZ(1.5deg) scale(1.04)' },
            { offset: 0.86, transform: 'rotateY(184deg) rotateZ(-0.5deg) scale(1.01)' },
            { offset: 1, transform: 'rotateY(180deg) rotateZ(0deg) scale(1)' },
          ]
        : [
            { offset: 0, transform: 'rotateY(180deg) rotateZ(0deg) scale(1)' },
            { offset: 0.16, transform: 'rotateY(156deg) rotateZ(-3deg) scale(1.02)' },
            { offset: 0.5, transform: 'rotateY(90deg) rotateZ(-1.5deg) scale(1.04)' },
            { offset: 0.86, transform: 'rotateY(-4deg) rotateZ(0.5deg) scale(1.01)' },
            { offset: 1, transform: 'rotateY(0deg) rotateZ(0deg) scale(1)' },
          ];
      const flipAnim = innerEl.animate(keyframes, {
        duration: FLIP_DURATION_MS,
        easing: 'cubic-bezier(0.45, 0, 0.2, 1)',
      });
      activeAnimsRef.current.push(flipAnim);
    }
  }, [effectiveReduced, flipped, playSoundOnFlip]);

  const handleClick = () => {
    if (disabled || isFlippingRef.current || !onTap) return;
    onTap();
  };

  const innerStyle = effectiveReduced
    ? undefined
    : { transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' };

  const backFaceStyle = effectiveReduced
    ? { opacity: flipped ? 0 : 1, pointerEvents: flipped ? ('none' as const) : ('auto' as const) }
    : undefined;

  const frontFaceStyle = effectiveReduced
    ? {
        transform: 'none',
        opacity: flipped ? 1 : 0,
        pointerEvents: flipped ? ('auto' as const) : ('none' as const),
      }
    : undefined;

  const content = (
    <span
      ref={innerRef}
      className={`flip-card-inner ${effectiveReduced ? 'is-reduced' : ''}`}
      style={innerStyle}
    >
      <span
        ref={backFaceRef}
        className={`flip-card-face flip-card-face--back ${backClassName}`}
        style={backFaceStyle}
        aria-hidden={flipped}
      >
        {back}
      </span>
      <span
        ref={frontFaceRef}
        className={`flip-card-face flip-card-face--front ${frontClassName}`}
        style={frontFaceStyle}
        aria-hidden={!flipped}
      >
        {front}
      </span>
    </span>
  );

  if (!asButton) {
    return (
      <div
        className={`flip-card-wrapper ${flipped ? 'is-flipped' : ''} ${isFlipping ? 'is-flipping' : ''} ${className}`}
        data-testid={testId}
        aria-busy={isFlipping || undefined}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      className={`flip-card-wrapper flip-card-btn ${flipped ? 'is-flipped' : ''} ${isFlipping ? 'is-flipping' : ''} ${className}`}
      onClick={handleClick}
      data-testid={testId}
      aria-label={ariaLabel}
      aria-busy={isFlipping || undefined}
    >
      {content}
    </button>
  );
}
