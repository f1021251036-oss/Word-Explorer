export type PaletteColorName =
  | 'ink'
  | 'base-900'
  | 'base-700'
  | 'base-500'
  | 'mist'
  | 'mist-light'
  | 'mist-dark'
  | 'leaf'
  | 'leaf-dark'
  | 'cream'
  | 'parchment'
  | 'sand'
  | 'white'
  | 'honey'
  | 'honey-dark'
  | 'terracotta'
  | 'terracotta-light'
  | 'bark'
  | 'bark-light'
  | 'lagoon'
  | 'lagoon-dark'
  | 'lagoon-light'
  | 'plum'
  | 'plum-dark'
  | 'plum-light'
  | 'brick'
  | 'brick-dark'
  | 'brick-light';

const PALETTE_FALLBACK_HEX: Record<PaletteColorName, string> = {
  ink: '#08141F',
  'base-900': '#0B2236',
  'base-700': '#17384F',
  'base-500': '#1F4E73',
  mist: '#7F9DB5',
  'mist-light': '#C9D8E3',
  'mist-dark': '#4F6F8A',
  leaf: '#4A8236',
  'leaf-dark': '#2F6B21',
  cream: '#FFF2B4',
  parchment: '#F6E7A6',
  sand: '#E5CD82',
  white: '#FFFFFF',
  honey: '#D9A441',
  'honey-dark': '#8A5A12',
  terracotta: '#B8582F',
  'terracotta-light': '#F0C7B8',
  bark: '#6B4A2B',
  'bark-light': '#D8C3A0',
  lagoon: '#2F7A78',
  'lagoon-dark': '#1F5654',
  'lagoon-light': '#CFE5E1',
  plum: '#7B5A8C',
  'plum-dark': '#4F3660',
  'plum-light': '#E3D6EA',
  brick: '#A8403A',
  'brick-dark': '#7A2B27',
  'brick-light': '#F2CFCB',
};

function normalizeHex(raw: string, fallback: string): string {
  const val = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(val)) return val;
  if (/^#[0-9a-fA-F]{3}$/.test(val)) {
    return `#${val[1]}${val[1]}${val[2]}${val[2]}${val[3]}${val[3]}`;
  }
  const rgbMatch = val.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    const r = Math.max(0, Math.min(255, Number(rgbMatch[1]))).toString(16).padStart(2, '0');
    const g = Math.max(0, Math.min(255, Number(rgbMatch[2]))).toString(16).padStart(2, '0');
    const b = Math.max(0, Math.min(255, Number(rgbMatch[3]))).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
  }
  return fallback;
}

/**
 * Reads a raw palette token from colors.css at runtime with a strict fallback hex.
 */
export function getPaletteColor(name: PaletteColorName): string {
  const fallback = PALETTE_FALLBACK_HEX[name];
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return fallback;
  }
  try {
    const computed = window.getComputedStyle(document.documentElement).getPropertyValue(`--${name}`);
    return normalizeHex(computed, fallback);
  } catch {
    return fallback;
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = normalizeHex(hex, '#08141F').slice(1);
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function mixPaletteHex(hexA: string, hexB: string, ratioB: number): string {
  const t = Math.max(0, Math.min(1, ratioB));
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const r = Math.round(r1 * (1 - t) + r2 * t).toString(16).padStart(2, '0');
  const g = Math.round(g1 * (1 - t) + g2 * t).toString(16).padStart(2, '0');
  const b = Math.round(b1 * (1 - t) + b2 * t).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}

export function shadeColor(name: PaletteColorName, ratioTowardInk = 0.2): string {
  return mixPaletteHex(getPaletteColor(name), getPaletteColor('ink'), ratioTowardInk);
}

export function tintColor(name: PaletteColorName, ratioTowardCream = 0.25): string {
  return mixPaletteHex(getPaletteColor(name), getPaletteColor('cream'), ratioTowardCream);
}

export function getActiveSeasonKey(): string {
  if (typeof document === 'undefined') return 'summer';
  return document.documentElement.getAttribute('data-season') || 'summer';
}
