import { C, type PictureDrawFn } from './svgPrimitives';

export const MOUNTAIN_PICTURES: Record<string, PictureDrawFn> = {
  // 4-1 Alpine Summits & Relief
  summit: () => (
    <>
      <polygon points="8,52 32,12 56,52" fill={C.mistDark} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="24,26 32,12 40,26 36,29 32,25 28,29" fill={C.white} stroke={C.ink} strokeWidth="1.8" />
      <line x1="32" y1="12" x2="32" y2="5" stroke={C.ink} strokeWidth="2.2" />
      <polygon points="32,5 42,8 32,11" fill={C.terracotta} stroke={C.ink} strokeWidth="1.4" />
    </>
  ),
  peak: () => (
    <>
      <polygon points="6,52 24,22 36,38 46,16 58,52" fill={C.mist} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="41,28 46,16 51,28 46,26" fill={C.white} stroke={C.ink} strokeWidth="1.6" />
      <polygon points="20,30 24,22 28,30 24,28" fill={C.white} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  ridge: () => (
    <>
      <path d="M6 48 L22 26 L36 30 L58 18 V52 H6 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <polyline points="6,48 22,26 36,30 58,18" stroke={C.white} strokeWidth="3" />
    </>
  ),
  valley: () => (
    <>
      <polygon points="6,16 28,46 6,52" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="58,16 36,46 58,52" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M18 52 Q32 42 46 52 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="24" r="6" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  glacier: () => (
    <>
      <polygon points="8,50 18,22 32,14 48,26 56,50" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.4" />
      <polyline points="32,14 29,34 36,50" stroke={C.lagoon} strokeWidth="2.4" />
      <polygon points="20,42 32,34 44,44 54,50 10,50" fill={C.white} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  slope: () => (
    <>
      <polygon points="8,16 56,50 8,50" fill={C.leaf} stroke={C.ink} strokeWidth="2.4" />
      <line x1="12" y1="14" x2="54" y2="44" stroke={C.honey} strokeWidth="3" strokeDasharray="4 3" />
    </>
  ),
  canyon: () => (
    <>
      <polygon points="8,14 26,14 30,50 8,50" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="56,14 38,14 34,50 56,50" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <path d="M29 50 Q32 34 35 50" fill={C.lagoon} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  plateau: () => (
    <>
      <polygon points="10,50 18,24 46,24 54,50" fill={C.terracotta} stroke={C.ink} strokeWidth="2.4" />
      <rect x="18" y="21" width="28" height="6" rx="2" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
    </>
  ),

  // 4-2 Snow Phenomena
  blizzard: () => (
    <>
      <path d="M10 22 Q28 16 48 22" stroke={C.lagoonLight} strokeWidth="3.5" />
      <path d="M14 34 Q34 28 54 34" stroke={C.mistLight} strokeWidth="3.5" />
      <circle cx="18" cy="44" r="3" fill={C.white} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="32" cy="48" r="3" fill={C.white} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="46" cy="42" r="3" fill={C.white} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  avalanche: () => (
    <>
      <polygon points="8,14 54,52 8,52" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="28" cy="22" r="7" fill={C.white} stroke={C.ink} strokeWidth="2" />
      <circle cx="38" cy="30" r="9" fill={C.white} stroke={C.ink} strokeWidth="2" />
      <circle cx="48" cy="40" r="8" fill={C.white} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  frost: () => (
    <>
      <line x1="32" y1="10" x2="32" y2="54" stroke={C.lagoonLight} strokeWidth="3.5" />
      <line x1="13" y1="21" x2="51" y2="43" stroke={C.lagoonLight} strokeWidth="3.5" />
      <line x1="51" y1="21" x2="13" y2="43" stroke={C.lagoonLight} strokeWidth="3.5" />
      <polyline points="26,16 32,22 38,16" stroke={C.ink} strokeWidth="2" />
      <polyline points="26,48 32,42 38,48" stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="32" r="4" fill={C.white} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  hail: () => (
    <>
      <path d="M16 28 H48 C53 28 54 20 49 18 C47 12 39 10 34 14 C30 10 21 12 20 18 C14 19 13 26 16 28 Z" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="22,36 26,40 22,44 18,40" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.8" />
      <polygon points="34,40 38,44 34,48 30,44" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.8" />
      <polygon points="44,34 48,38 44,42 40,38" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  snowdrift: () => (
    <>
      <path d="M6 48 C18 28, 36 24, 58 48 Z" fill={C.white} stroke={C.ink} strokeWidth="2.4" />
      <path d="M16 42 Q32 34 46 42" stroke={C.mistLight} strokeWidth="2.5" />
    </>
  ),
  iceberg: () => (
    <>
      <polygon points="16,38 24,14 38,12 48,38" fill={C.white} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="16,38 48,38 40,54 22,52" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2" />
      <line x1="8" y1="38" x2="56" y2="38" stroke={C.lagoon} strokeWidth="4" />
    </>
  ),
  fog: () => (
    <>
      <rect x="10" y="18" width="44" height="7" rx="3.5" fill={C.mistLight} stroke={C.ink} strokeWidth="1.8" />
      <rect x="16" y="29" width="38" height="7" rx="3.5" fill={C.mist} stroke={C.ink} strokeWidth="1.8" />
      <rect x="8" y="40" width="42" height="7" rx="3.5" fill={C.mistLight} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),

  // 4-3 Mountaineering Gear
  carabiner: () => (
    <>
      <path d="M22 14 C16 14, 16 50, 26 50 H38 C46 50, 46 14, 34 14 Z" stroke={C.ink} strokeWidth="7" />
      <path d="M22 14 C16 14, 16 50, 26 50 H38 C46 50, 46 14, 34 14 Z" stroke={C.honey} strokeWidth="3.8" />
      <line x1="42" y1="22" x2="42" y2="40" stroke={C.mistLight} strokeWidth="4.5" />
    </>
  ),
  harness: () => (
    <>
      <rect x="16" y="18" width="32" height="8" rx="3" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="22" cy="40" rx="9" ry="12" stroke={C.lagoon} strokeWidth="5" />
      <ellipse cx="42" cy="40" rx="9" ry="12" stroke={C.lagoon} strokeWidth="5" />
      <circle cx="32" cy="24" r="4" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  crampons: () => (
    <>
      <rect x="14" y="20" width="36" height="10" rx="4" fill={C.base700} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="18,30 22,46 26,30" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <polygon points="28,30 32,46 36,30" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <polygon points="38,30 42,46 46,30" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  thermos: () => (
    <>
      <rect x="24" y="10" width="16" height="8" rx="2" fill={C.mistLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="22" y="18" width="20" height="36" rx="4" fill={C.brick} stroke={C.ink} strokeWidth="2.4" />
      <rect x="22" y="28" width="20" height="8" fill={C.sand} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  flare: () => (
    <>
      <rect x="27" y="28" width="10" height="26" rx="2" fill={C.brick} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="32,8 37,18 46,16 38,24 44,30 32,27 20,30 26,24 18,16 27,18" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  knapsack: () => (
    <>
      <rect x="16" y="18" width="32" height="34" rx="7" fill={C.leafDark} stroke={C.ink} strokeWidth="2.4" />
      <path d="M16 28 Q32 35 48 28" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <line x1="24" y1="22" x2="24" y2="38" stroke={C.sand} strokeWidth="3" />
      <line x1="40" y1="22" x2="40" y2="38" stroke={C.sand} strokeWidth="3" />
    </>
  ),

  // 4-4 Alpine Flora & Fauna
  pine: () => (
    <>
      <rect x="29" y="44" width="6" height="11" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <polygon points="32,10 18,28 46,28" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="32,20 14,38 50,38" fill={C.leafDark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="32,30 12,46 52,46" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  fir: () => (
    <>
      <rect x="29" y="44" width="6" height="11" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <polygon points="32,8 22,44 42,44" fill={C.leafDark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="32,8 26,20 38,20" fill={C.white} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  edelweiss: () => (
    <>
      <line x1="32" y1="32" x2="32" y2="54" stroke={C.leafDark} strokeWidth="3" />
      <ellipse cx="32" cy="18" rx="4" ry="8" fill={C.white} stroke={C.ink} strokeWidth="1.8" />
      <ellipse cx="32" cy="36" rx="4" ry="8" fill={C.white} stroke={C.ink} strokeWidth="1.8" />
      <ellipse cx="22" cy="27" rx="8" ry="4" fill={C.white} stroke={C.ink} strokeWidth="1.8" />
      <ellipse cx="42" cy="27" rx="8" ry="4" fill={C.white} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="32" cy="27" r="5" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  cedar: () => (
    <>
      <rect x="28" y="34" width="8" height="20" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="32" cy="28" rx="20" ry="7" fill={C.leafDark} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="32" cy="18" rx="14" ry="6" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  falcon: () => (
    <>
      <path d="M22 50 L26 22 C26 14, 38 14, 38 22 L42 50 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="36,18 44,21 36,24" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="34" cy="19" r="1.8" fill={C.ink} />
      <path d="M26 32 L14 44 L24 44 Z" fill={C.base700} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  ibex: () => (
    <>
      <path d="M24 22 C16 10, 44 8, 48 24" stroke={C.bark} strokeWidth="4.5" />
      <path d="M20 26 H40 L36 48 H24 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="26" cy="33" r="2" fill={C.ink} />
      <circle cx="35" cy="33" r="2" fill={C.ink} />
      <polygon points="28,48 32,54 34,48" fill={C.bark} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  leopard: () => (
    <>
      <circle cx="20" cy="20" r="5" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <circle cx="44" cy="20" r="5" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="34" r="15" fill={C.mistLight} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="26" cy="32" r="2.2" fill={C.lagoon} stroke={C.ink} strokeWidth="1.2" />
      <circle cx="38" cy="32" r="2.2" fill={C.lagoon} stroke={C.ink} strokeWidth="1.2" />
      <circle cx="22" cy="25" r="2" fill={C.mistDark} />
      <circle cx="42" cy="25" r="2" fill={C.mistDark} />
      <polygon points="29,39 35,39 32,43" fill={C.ink} />
    </>
  ),
  marmot: () => (
    <>
      <ellipse cx="32" cy="38" rx="13" ry="15" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="32" cy="22" r="10" fill={C.barkLight} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="28" cy="20" r="1.8" fill={C.ink} />
      <circle cx="36" cy="20" r="1.8" fill={C.ink} />
      <rect x="29" y="25" width="6" height="4" fill={C.white} stroke={C.ink} strokeWidth="1.4" />
    </>
  ),
  lichen: () => (
    <>
      <ellipse cx="32" cy="40" rx="22" ry="12" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="24" cy="36" r="6" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="36" cy="34" r="7" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="43" cy="42" r="4" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  tundra: () => (
    <>
      <path d="M8 46 Q24 34 38 42 Q48 36 56 46 V52 H8 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="16,38 26,22 36,38" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="44" cy="44" rx="7" ry="4" fill={C.leafDark} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),

  // 4-7 Alpine Rescue
  signal: () => (
    <>
      <circle cx="32" cy="36" r="14" fill={C.mistLight} stroke={C.ink} strokeWidth="2.4" />
      <line x1="24" y1="28" x2="40" y2="44" stroke={C.white} strokeWidth="3" />
      <path d="M18 18 Q32 10 46 18" stroke={C.honey} strokeWidth="3" />
      <path d="M23 13 Q32 8 41 13" stroke={C.terracotta} strokeWidth="2.4" />
    </>
  ),
  firstaid: () => (
    <>
      <path d="M25 18 V12 H39 V18" stroke={C.ink} strokeWidth="2.4" />
      <rect x="12" y="18" width="40" height="32" rx="5" fill={C.white} stroke={C.ink} strokeWidth="2.4" />
      <rect x="28" y="25" width="8" height="18" rx="1" fill={C.brick} />
      <rect x="23" y="30" width="18" height="8" rx="1" fill={C.brick} />
    </>
  ),
  stretcher: () => (
    <>
      <line x1="8" y1="26" x2="56" y2="26" stroke={C.bark} strokeWidth="4" />
      <line x1="8" y1="38" x2="56" y2="38" stroke={C.bark} strokeWidth="4" />
      <rect x="16" y="23" width="32" height="18" rx="2" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  radio: () => (
    <>
      <line x1="24" y1="8" x2="24" y2="22" stroke={C.ink} strokeWidth="3" />
      <rect x="19" y="22" width="26" height="32" rx="4" fill={C.base700} stroke={C.ink} strokeWidth="2.4" />
      <rect x="24" y="27" width="16" height="9" rx="2" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.6" />
      <line x1="25" y1="42" x2="39" y2="42" stroke={C.mist} strokeWidth="2.4" />
      <line x1="25" y1="47" x2="39" y2="47" stroke={C.mist} strokeWidth="2.4" />
    </>
  ),

  // 4-8 Geological Strata & Minerals
  granite: () => (
    <>
      <polygon points="12,46 18,20 42,16 52,38 44,50" fill={C.mist} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="24" cy="30" r="2" fill={C.ink} />
      <circle cx="34" cy="26" r="2" fill={C.white} />
      <circle cx="38" cy="38" r="2" fill={C.ink} />
      <circle cx="28" cy="42" r="2" fill={C.terracotta} />
    </>
  ),
  basalt: () => (
    <>
      <polygon points="16,52 16,22 24,18 32,22 32,52" fill={C.base700} stroke={C.ink} strokeWidth="2" />
      <polygon points="32,52 32,16 40,12 48,16 48,52" fill={C.base900} stroke={C.ink} strokeWidth="2" />
      <polygon points="24,52 24,30 32,26 40,30 40,52" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  limestone: () => (
    <>
      <rect x="12" y="18" width="40" height="30" rx="4" fill={C.parchment} stroke={C.ink} strokeWidth="2.4" />
      <line x1="12" y1="28" x2="52" y2="28" stroke={C.sand} strokeWidth="2.4" />
      <line x1="12" y1="38" x2="52" y2="38" stroke={C.sand} strokeWidth="2.4" />
    </>
  ),
  quartz: () => (
    <>
      <polygon points="32,10 42,24 42,50 22,50 22,24" fill={C.white} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="14,50 18,30 24,26 24,50" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <polygon points="40,50 40,26 46,30 50,50" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <line x1="32" y1="10" x2="32" y2="50" stroke={C.lagoonLight} strokeWidth="2" />
    </>
  ),
  strata: () => (
    <>
      <rect x="10" y="14" width="44" height="10" fill={C.terracotta} stroke={C.ink} strokeWidth="2" />
      <rect x="10" y="24" width="44" height="9" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <rect x="10" y="33" width="44" height="9" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <rect x="10" y="42" width="44" height="10" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  magma: () => (
    <>
      <polygon points="10,50 22,18 42,18 54,50" fill={C.base900} stroke={C.ink} strokeWidth="2.4" />
      <path d="M26 18 Q32 10 38 18 L34 38 L28 32 Z" fill={C.terracotta} stroke={C.honey} strokeWidth="2" />
      <circle cx="32" cy="14" r="3" fill={C.honey} />
    </>
  ),
  fossil: () => (
    <>
      <circle cx="32" cy="32" r="20" fill={C.sand} stroke={C.ink} strokeWidth="2.4" />
      <path d="M32 32 C32 27, 38 27, 38 32 C38 39, 26 40, 25 32 C24 22, 41 20, 43 32 C44 43, 24 46, 20 36" stroke={C.bark} strokeWidth="2.8" />
    </>
  ),
};
