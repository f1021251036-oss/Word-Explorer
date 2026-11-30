export const EXPEDITION_EASE = [0.22, 1, 0.36, 1] as const;

export const ROUTE_TRANSITION = {
  duration: 0.24,
  ease: EXPEDITION_EASE,
} as const;

export const DIALOG_TRANSITION = {
  duration: 0.2,
  ease: EXPEDITION_EASE,
} as const;

export const POPOVER_TRANSITION = {
  duration: 0.17,
  ease: EXPEDITION_EASE,
} as const;

export const TRAIL_SPRING = {
  type: 'spring',
  stiffness: 280,
  damping: 26,
} as const;

export const PILL_SPRING = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
} as const;

export const MAX_CARD_STAGGER = 12;

export function getCardStaggerTransition(index: number) {
  return {
    duration: 0.28,
    delay: Math.min(index, MAX_CARD_STAGGER - 1) * 0.03,
    ease: EXPEDITION_EASE,
  } as const;
}
