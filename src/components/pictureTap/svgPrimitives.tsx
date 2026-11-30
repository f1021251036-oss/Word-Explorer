import type { ReactNode } from 'react';

export const C = {
  ink: 'var(--ink)',
  base900: 'var(--base-900)',
  base700: 'var(--base-700)',
  base500: 'var(--base-500)',
  mist: 'var(--mist)',
  mistLight: 'var(--mist-light)',
  mistDark: 'var(--mist-dark)',
  leaf: 'var(--leaf)',
  leafDark: 'var(--leaf-dark)',
  cream: 'var(--cream)',
  parchment: 'var(--parchment)',
  sand: 'var(--sand)',
  white: 'var(--white)',
  honey: 'var(--honey)',
  honeyDark: 'var(--honey-dark)',
  terracotta: 'var(--terracotta)',
  terracottaLight: 'var(--terracotta-light)',
  bark: 'var(--bark)',
  barkLight: 'var(--bark-light)',
  lagoon: 'var(--lagoon)',
  lagoonDark: 'var(--lagoon-dark)',
  lagoonLight: 'var(--lagoon-light)',
  plum: 'var(--plum)',
  plumDark: 'var(--plum-dark)',
  plumLight: 'var(--plum-light)',
  brick: 'var(--brick)',
  brickDark: 'var(--brick-dark)',
  brickLight: 'var(--brick-light)',
} as const;

export type PictureDrawFn = () => ReactNode;

export function PictureFrame({
  size = 48,
  children,
}: {
  size?: number;
  children: ReactNode;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="picture-tap-svg"
    >
      {children}
    </svg>
  );
}
