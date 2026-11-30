import { C, type PictureDrawFn } from './svgPrimitives';

export const ISLAND_PICTURES: Record<string, PictureDrawFn> = {
  // 2-1 Maritime Weather
  storm: () => (
    <>
      <path d="M16 32 H48 C53 32 55 25 50 22 C49 15 41 12 35 16 C31 11 21 13 20 20 C14 21 12 29 16 32 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="34,33 27,44 33,44 29,55 41,41 34,41" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <line x1="20" y1="38" x2="17" y2="48" stroke={C.lagoon} strokeWidth="2.4" />
      <line x1="46" y1="38" x2="43" y2="48" stroke={C.lagoon} strokeWidth="2.4" />
    </>
  ),
  tide: () => (
    <>
      <path d="M8 22 Q16 14 24 22 T40 22 T56 22" stroke={C.lagoon} strokeWidth="3.5" />
      <path d="M8 34 Q16 26 24 34 T40 34 T56 34 V52 H8 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <polygon points="48,11 54,19 42,19" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
      <polygon points="48,47 54,39 42,39" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  wave: () => (
    <>
      <path d="M8 44 C14 26, 26 14, 42 18 C36 22, 34 29, 40 33 C47 36, 52 32, 56 38 V50 H8 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.4" />
      <path d="M18 32 C24 22, 32 19, 39 20" stroke={C.lagoonLight} strokeWidth="2.6" />
    </>
  ),
  monsoon: () => (
    <>
      <path d="M14 28 H50 C55 28 56 21 51 18 C49 12 41 10 35 14 C30 9 21 12 20 18 C14 19 12 26 14 28 Z" fill={C.base500} stroke={C.ink} strokeWidth="2.2" />
      <line x1="18" y1="34" x2="14" y2="50" stroke={C.lagoon} strokeWidth="2.6" />
      <line x1="28" y1="34" x2="24" y2="50" stroke={C.lagoon} strokeWidth="2.6" />
      <line x1="38" y1="34" x2="34" y2="50" stroke={C.lagoon} strokeWidth="2.6" />
      <line x1="48" y1="34" x2="44" y2="50" stroke={C.lagoon} strokeWidth="2.6" />
    </>
  ),
  rainbow: () => (
    <>
      <path d="M10 46 A22 22 0 0 1 54 46" stroke={C.brick} strokeWidth="5" />
      <path d="M15 46 A17 17 0 0 1 49 46" stroke={C.honey} strokeWidth="5" />
      <path d="M20 46 A12 12 0 0 1 44 46" stroke={C.leaf} strokeWidth="5" />
      <path d="M25 46 A7 7 0 0 1 39 46" stroke={C.lagoon} strokeWidth="5" />
      <ellipse cx="14" cy="48" rx="8" ry="5" fill={C.white} stroke={C.ink} strokeWidth="1.8" />
      <ellipse cx="50" cy="48" rx="8" ry="5" fill={C.white} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  sunshine: () => (
    <>
      <circle cx="32" cy="32" r="13" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <line x1="32" y1="8" x2="32" y2="15" stroke={C.honey} strokeWidth="3.2" />
      <line x1="32" y1="49" x2="32" y2="56" stroke={C.honey} strokeWidth="3.2" />
      <line x1="8" y1="32" x2="15" y2="32" stroke={C.honey} strokeWidth="3.2" />
      <line x1="49" y1="32" x2="56" y2="32" stroke={C.honey} strokeWidth="3.2" />
      <line x1="15" y1="15" x2="20" y2="20" stroke={C.honey} strokeWidth="3.2" />
      <line x1="44" y1="44" x2="49" y2="49" stroke={C.honey} strokeWidth="3.2" />
      <line x1="49" y1="15" x2="44" y2="20" stroke={C.honey} strokeWidth="3.2" />
      <line x1="20" y1="44" x2="15" y2="49" stroke={C.honey} strokeWidth="3.2" />
    </>
  ),

  // 2-2 Coastal Gear & Apparel
  cloak: () => (
    <>
      <path d="M24 14 Q32 8 40 14 L52 52 H12 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.4" />
      <path d="M24 14 Q32 21 40 14" stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="22" r="3" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  sandals: () => (
    <>
      <rect x="13" y="14" width="16" height="36" rx="8" fill={C.barkLight} stroke={C.ink} strokeWidth="2.2" />
      <path d="M14 28 L21 22 L28 28" stroke={C.terracotta} strokeWidth="3" />
      <rect x="35" y="14" width="16" height="36" rx="8" fill={C.barkLight} stroke={C.ink} strokeWidth="2.2" />
      <path d="M36 28 L43 22 L50 28" stroke={C.terracotta} strokeWidth="3" />
    </>
  ),
  goggles: () => (
    <>
      <path d="M10 31 H54" stroke={C.ink} strokeWidth="4" />
      <rect x="11" y="22" width="18" height="20" rx="6" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.4" />
      <rect x="35" y="22" width="18" height="20" rx="6" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.4" />
      <path d="M29 31 Q32 28 35 31" stroke={C.ink} strokeWidth="2.6" />
    </>
  ),
  poncho: () => (
    <>
      <path d="M32 10 L54 32 L46 52 H18 L10 32 Z" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="18" r="5" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <line x1="18" y1="36" x2="46" y2="36" stroke={C.terracotta} strokeWidth="3" />
    </>
  ),
  vest: () => (
    <>
      <path d="M18 14 H26 Q32 22 38 14 H46 L50 28 L46 52 H18 L14 28 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2.4" />
      <line x1="32" y1="20" x2="32" y2="52" stroke={C.ink} strokeWidth="2.2" />
      <rect x="20" y="34" width="8" height="8" rx="1" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
      <rect x="36" y="34" width="8" height="8" rx="1" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  hat: () => (
    <>
      <path d="M21 32 L25 14 H39 L43 32 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <rect x="22" y="27" width="20" height="5" fill={C.bark} stroke={C.ink} strokeWidth="1.6" />
      <ellipse cx="32" cy="35" rx="24" ry="7" fill={C.sand} stroke={C.ink} strokeWidth="2.4" />
    </>
  ),
  towel: () => (
    <>
      <rect x="18" y="12" width="28" height="38" rx="4" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="18" y="12" width="28" height="9" rx="3" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <line x1="18" y1="40" x2="46" y2="40" stroke={C.terracotta} strokeWidth="3" />
      <line x1="22" y1="50" x2="22" y2="54" stroke={C.ink} strokeWidth="2" />
      <line x1="32" y1="50" x2="32" y2="54" stroke={C.ink} strokeWidth="2" />
      <line x1="42" y1="50" x2="42" y2="54" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  belt: () => (
    <>
      <rect x="8" y="25" width="48" height="14" rx="4" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <rect x="24" y="22" width="16" height="20" rx="3" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <rect x="28" y="26" width="8" height="12" rx="1" fill={C.cream} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  fabric: () => (
    <>
      <rect x="14" y="18" width="36" height="28" rx="4" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <line x1="14" y1="28" x2="50" y2="28" stroke={C.lagoon} strokeWidth="2" />
      <line x1="14" y1="36" x2="50" y2="36" stroke={C.lagoon} strokeWidth="2" />
      <line x1="26" y1="18" x2="26" y2="46" stroke={C.terracotta} strokeWidth="2" />
      <line x1="38" y1="18" x2="38" y2="46" stroke={C.terracotta} strokeWidth="2" />
    </>
  ),
  drybag: () => (
    <>
      <rect x="20" y="10" width="24" height="7" rx="3" fill={C.ink} />
      <path d="M20 17 H44 L48 48 C48 52 44 54 40 54 H24 C20 54 16 52 16 48 Z" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <path d="M32 28 C36 33 38 38 32 42 C26 38 28 33 32 28 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),

  // 2-3 Marine Wonders & Coral Reef
  coral: () => (
    <>
      <path d="M12 52 H52" stroke={C.sand} strokeWidth="4" />
      <path d="M32 50 V26 M32 36 L20 24 M20 30 L15 20 M32 30 L45 20 M40 26 L46 14" stroke={C.terracotta} strokeWidth="5.5" />
      <path d="M32 50 V26 M32 36 L20 24 M32 30 L45 20" stroke={C.terracottaLight} strokeWidth="2" />
    </>
  ),
  reef: () => (
    <>
      <rect x="6" y="42" width="52" height="12" rx="4" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <path d="M12 42 L18 24 L26 32 L34 18 L42 30 L50 22 L54 42 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="24" cy="36" r="4" fill={C.terracotta} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="42" cy="37" r="3.5" fill={C.plum} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  shell: () => (
    <>
      <path d="M12 42 C10 22, 22 14, 32 14 C42 14, 54 22, 52 42 L42 50 H22 Z" fill={C.terracottaLight} stroke={C.ink} strokeWidth="2.4" />
      <line x1="32" y1="14" x2="32" y2="50" stroke={C.ink} strokeWidth="1.8" />
      <line x1="22" y1="17" x2="26" y2="50" stroke={C.ink} strokeWidth="1.8" />
      <line x1="42" y1="17" x2="38" y2="50" stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  lagoon: () => (
    <>
      <ellipse cx="32" cy="36" rx="24" ry="15" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="32" cy="36" rx="17" ry="9" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2" />
      <path d="M22 36 Q32 32 42 36" stroke={C.lagoon} strokeWidth="2" />
    </>
  ),
  turtle: () => (
    <>
      <ellipse cx="17" cy="24" rx="5" ry="4" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="47" cy="24" rx="5" ry="4" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="19" cy="44" rx="4" ry="4" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="45" cy="44" rx="4" ry="4" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="14" r="5" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="32" cy="34" rx="14" ry="16" fill={C.leafDark} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="32,24 38,31 35,41 29,41 26,31" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  dolphin: () => (
    <>
      <path d="M12 42 C16 20, 38 12, 52 24 C55 26, 56 29, 51 30 C44 30, 38 28, 32 32 C26 36, 22 44, 16 48 L10 46 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="30,19 35,10 38,19" fill={C.lagoonDark} stroke={C.ink} strokeWidth="2" />
      <circle cx="45" cy="24" r="1.8" fill={C.ink} />
    </>
  ),
  crab: () => (
    <>
      <path d="M14 24 C10 18, 16 12, 22 18" stroke={C.brick} strokeWidth="3.5" />
      <path d="M50 24 C54 18, 48 12, 42 18" stroke={C.brick} strokeWidth="3.5" />
      <line x1="16" y1="36" x2="8" y2="33" stroke={C.ink} strokeWidth="2.4" />
      <line x1="16" y1="42" x2="9" y2="45" stroke={C.ink} strokeWidth="2.4" />
      <line x1="48" y1="36" x2="56" y2="33" stroke={C.ink} strokeWidth="2.4" />
      <line x1="48" y1="42" x2="55" y2="45" stroke={C.ink} strokeWidth="2.4" />
      <ellipse cx="32" cy="38" rx="16" ry="11" fill={C.brick} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="26" cy="29" r="2.2" fill={C.ink} />
      <circle cx="38" cy="29" r="2.2" fill={C.ink} />
    </>
  ),
  seabed: () => (
    <>
      <rect x="8" y="12" width="48" height="40" rx="6" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.2" />
      <path d="M8 42 Q22 36 34 42 T56 42 V52 H8 Z" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <polygon points="22,46 25,39 28,46" fill={C.terracotta} stroke={C.ink} strokeWidth="1.5" />
      <circle cx="44" cy="45" r="3" fill={C.mistDark} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  anchor: () => (
    <>
      <circle cx="32" cy="14" r="4.5" stroke={C.ink} strokeWidth="2.4" fill={C.honey} />
      <line x1="32" y1="19" x2="32" y2="50" stroke={C.ink} strokeWidth="3.5" />
      <line x1="20" y1="26" x2="44" y2="26" stroke={C.ink} strokeWidth="3.2" />
      <path d="M14 38 C14 52, 50 52, 50 38" stroke={C.ink} strokeWidth="3.5" />
      <polygon points="10,41 14,34 19,40" fill={C.ink} />
      <polygon points="54,41 50,34 45,40" fill={C.ink} />
    </>
  ),
  harbor: () => (
    <>
      <path d="M8 20 C24 14, 40 14, 56 20 V52 H8 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <path d="M8 14 H56 V26 C40 20, 24 20, 8 26 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <rect x="26" y="24" width="12" height="16" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <polygon points="20,44 44,44 40,50 24,50" fill={C.cream} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),

  // 2-4 Beach Geography
  shore: () => (
    <>
      <rect x="8" y="14" width="48" height="36" rx="6" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <path d="M8 34 Q32 28 56 36 V50 H8 Z" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <path d="M12 31 Q32 25 52 33" stroke={C.white} strokeWidth="2.4" />
    </>
  ),
  coast: () => (
    <>
      <path d="M8 12 H56 V52 H8 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <path d="M8 12 H30 L24 26 L36 38 L22 52 H8 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <path d="M30 12 L24 26 L36 38 L22 52" stroke={C.sand} strokeWidth="3.5" />
    </>
  ),
  sand: () => (
    <>
      <path d="M8 48 Q22 24 38 38 Q48 28 56 48 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="24" cy="40" r="1.5" fill={C.bark} />
      <circle cx="32" cy="44" r="1.5" fill={C.bark} />
      <circle cx="44" cy="42" r="1.5" fill={C.bark} />
      <circle cx="28" cy="36" r="1.5" fill={C.bark} />
    </>
  ),
  cliff: () => (
    <>
      <path d="M10 14 H36 L44 52 H10 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <line x1="16" y1="24" x2="34" y2="24" stroke={C.barkLight} strokeWidth="2" />
      <line x1="16" y1="36" x2="38" y2="36" stroke={C.barkLight} strokeWidth="2" />
      <path d="M40 46 Q48 42 56 46 V52 H40 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  bay: () => (
    <>
      <rect x="8" y="14" width="48" height="36" rx="6" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <path d="M18 50 C16 24, 48 24, 46 50 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  dune: () => (
    <>
      <path d="M6 50 C16 28, 28 24, 42 36 C48 28, 54 32, 58 50 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.4" />
      <path d="M16 42 Q26 30 38 40" stroke={C.honeyDark} strokeWidth="2" />
    </>
  ),
  cove: () => (
    <>
      <rect x="8" y="14" width="48" height="36" rx="6" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <path d="M8 14 H56 V32 C44 20, 20 20, 8 32 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M18 28 Q32 20 46 28" stroke={C.sand} strokeWidth="3" />
    </>
  ),
  peninsula: () => (
    <>
      <rect x="8" y="12" width="48" height="40" rx="6" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <path d="M8 44 H22 C28 38, 30 22, 40 22 C46 22, 46 34, 34 44 V52 H8 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  sandbar: () => (
    <>
      <rect x="8" y="16" width="48" height="32" rx="6" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="32" cy="32" rx="18" ry="6" fill={C.sand} stroke={C.ink} strokeWidth="2" />
    </>
  ),

  // 2-8 Surveying & Charting
  chart: () => (
    <>
      <rect x="10" y="12" width="44" height="40" rx="3" fill={C.cream} stroke={C.ink} strokeWidth="2.4" />
      <rect x="14" y="16" width="36" height="32" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.6" />
      <path d="M16 40 Q28 24 44 26" stroke={C.brick} strokeWidth="2.4" strokeDasharray="3 3" />
      <circle cx="44" cy="26" r="3" fill={C.honey} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  sketch: () => (
    <>
      <rect x="12" y="14" width="34" height="40" rx="3" fill={C.white} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="18,42 28,26 38,42" stroke={C.mistDark} strokeWidth="2" fill={C.parchment} />
      <polygon points="40,46 52,18 56,21 44,49 38,52" fill={C.honey} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  grid: () => (
    <>
      <rect x="12" y="12" width="40" height="40" rx="3" fill={C.cream} stroke={C.ink} strokeWidth="2.4" />
      <line x1="25" y1="12" x2="25" y2="52" stroke={C.base500} strokeWidth="1.8" />
      <line x1="39" y1="12" x2="39" y2="52" stroke={C.base500} strokeWidth="1.8" />
      <line x1="12" y1="25" x2="52" y2="25" stroke={C.base500} strokeWidth="1.8" />
      <line x1="12" y1="39" x2="52" y2="39" stroke={C.base500} strokeWidth="1.8" />
      <circle cx="32" cy="32" r="3" fill={C.brick} />
    </>
  ),
  legend: () => (
    <>
      <rect x="12" y="14" width="40" height="36" rx="4" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="21" cy="24" r="3.5" fill={C.leaf} stroke={C.ink} strokeWidth="1.5" />
      <line x1="29" y1="24" x2="46" y2="24" stroke={C.ink} strokeWidth="2.4" />
      <polygon points="21,31 25,38 17,38" fill={C.terracotta} stroke={C.ink} strokeWidth="1.5" />
      <line x1="29" y1="35" x2="46" y2="35" stroke={C.ink} strokeWidth="2.4" />
      <rect x="18" y="42" width="6" height="4" fill={C.lagoon} stroke={C.ink} strokeWidth="1.4" />
      <line x1="29" y1="44" x2="46" y2="44" stroke={C.ink} strokeWidth="2.4" />
    </>
  ),
  scale: () => (
    <>
      <rect x="8" y="24" width="48" height="16" rx="2" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <line x1="16" y1="24" x2="16" y2="32" stroke={C.ink} strokeWidth="2" />
      <line x1="24" y1="24" x2="24" y2="30" stroke={C.ink} strokeWidth="2" />
      <line x1="32" y1="24" x2="32" y2="34" stroke={C.ink} strokeWidth="2" />
      <line x1="40" y1="24" x2="40" y2="30" stroke={C.ink} strokeWidth="2" />
      <line x1="48" y1="24" x2="48" y2="32" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  symbol: () => (
    <>
      <circle cx="32" cy="32" r="19" fill={C.mistLight} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="32,16 36,28 48,32 36,36 32,48 28,36 16,32 28,28" fill={C.honey} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  journal: () => (
    <>
      <rect x="16" y="10" width="34" height="44" rx="4" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <rect x="16" y="10" width="7" height="44" rx="2" fill={C.terracotta} stroke={C.ink} strokeWidth="2" />
      <rect x="28" y="20" width="16" height="8" rx="1" fill={C.cream} stroke={C.ink} strokeWidth="1.6" />
      <line x1="16" y1="36" x2="50" y2="36" stroke={C.honey} strokeWidth="2.5" />
    </>
  ),

  // 2-9 Maritime Vessels
  vessel: () => (
    <>
      <line x1="32" y1="12" x2="32" y2="40" stroke={C.bark} strokeWidth="3" />
      <polygon points="32,14 48,36 32,36" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <polygon points="29,18 16,36 29,36" fill={C.parchment} stroke={C.ink} strokeWidth="2" />
      <polygon points="10,40 54,40 46,52 18,52" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
    </>
  ),
  sail: () => (
    <>
      <line x1="20" y1="10" x2="20" y2="54" stroke={C.bark} strokeWidth="3.5" />
      <path d="M22 14 Q48 26 22 44 Z" fill={C.cream} stroke={C.ink} strokeWidth="2.4" />
      <path d="M26 26 H40" stroke={C.terracotta} strokeWidth="3" />
    </>
  ),
  rudder: () => (
    <>
      <path d="M22 14 H36 V48 L22 52 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <rect x="36" y="16" width="16" height="6" rx="2" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <line x1="22" y1="28" x2="36" y2="28" stroke={C.ink} strokeWidth="2" />
      <line x1="22" y1="38" x2="36" y2="38" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  mast: () => (
    <>
      <line x1="32" y1="10" x2="32" y2="54" stroke={C.bark} strokeWidth="5" />
      <line x1="16" y1="22" x2="48" y2="22" stroke={C.bark} strokeWidth="3.5" />
      <rect x="25" y="14" width="14" height="7" rx="2" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <polygon points="33,10 44,13 33,16" fill={C.terracotta} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  canoe: () => (
    <>
      <path d="M8 36 Q32 52 56 36 Q32 42 8 36 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2.4" />
      <line x1="20" y1="22" x2="44" y2="46" stroke={C.bark} strokeWidth="3" />
      <ellipse cx="45" cy="47" rx="5" ry="3" transform="rotate(45 45 47)" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  raft: () => (
    <>
      <rect x="12" y="20" width="40" height="7" rx="3" fill={C.barkLight} stroke={C.ink} strokeWidth="2" />
      <rect x="12" y="29" width="40" height="7" rx="3" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <rect x="12" y="38" width="40" height="7" rx="3" fill={C.barkLight} stroke={C.ink} strokeWidth="2" />
      <line x1="20" y1="18" x2="20" y2="47" stroke={C.bark} strokeWidth="3.5" />
      <line x1="44" y1="18" x2="44" y2="47" stroke={C.bark} strokeWidth="3.5" />
    </>
  ),
  hull: () => (
    <>
      <path d="M10 24 H54 L46 48 H18 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <line x1="13" y1="33" x2="51" y2="33" stroke={C.honey} strokeWidth="2.5" />
      <path d="M8 48 Q32 44 56 48" stroke={C.lagoon} strokeWidth="3" />
    </>
  ),
  helm: () => (
    <>
      <circle cx="32" cy="32" r="15" stroke={C.bark} strokeWidth="4.5" />
      <circle cx="32" cy="32" r="5" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <line x1="32" y1="10" x2="32" y2="54" stroke={C.bark} strokeWidth="3" />
      <line x1="10" y1="32" x2="54" y2="32" stroke={C.bark} strokeWidth="3" />
      <line x1="16" y1="16" x2="48" y2="48" stroke={C.bark} strokeWidth="2.6" />
      <line x1="48" y1="16" x2="16" y2="48" stroke={C.bark} strokeWidth="2.6" />
    </>
  ),
  dock: () => (
    <>
      <rect x="8" y="42" width="48" height="10" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <rect x="12" y="28" width="40" height="7" fill={C.barkLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="16" y="20" width="6" height="28" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <rect x="42" y="20" width="6" height="28" fill={C.bark} stroke={C.ink} strokeWidth="2" />
    </>
  ),

  // 2-10 Island Sanctuary
  haven: () => (
    <>
      <path d="M8 14 H56 V50 H8 Z" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.2" />
      <path d="M10 42 C10 18, 54 18, 54 42 H44 C44 26, 20 26, 20 42 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="27,44 37,44 35,49 29,49" fill={C.bark} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  sanctuary: () => (
    <>
      <polygon points="10,22 32,10 54,22" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <rect x="15" y="22" width="6" height="26" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <rect x="29" y="22" width="6" height="26" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <rect x="43" y="22" width="6" height="26" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <rect x="10" y="48" width="44" height="6" fill={C.mist} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  totem: () => (
    <>
      <rect x="24" y="10" width="16" height="44" rx="4" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="10,22 24,20 24,28 14,30" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <polygon points="54,22 40,20 40,28 50,30" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <circle cx="29" cy="18" r="2" fill={C.cream} />
      <circle cx="35" cy="18" r="2" fill={C.cream} />
      <line x1="27" y1="36" x2="37" y2="36" stroke={C.terracottaLight} strokeWidth="3" />
    </>
  ),
  causeway: () => (
    <>
      <rect x="8" y="34" width="48" height="16" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <polygon points="18,16 46,16 54,36 10,36" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <rect x="14" y="36" width="8" height="14" fill={C.mistDark} stroke={C.ink} strokeWidth="1.8" />
      <rect x="42" y="36" width="8" height="14" fill={C.mistDark} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  pier: () => (
    <>
      <polygon points="14,50 24,20 40,20 50,50" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <line x1="20" y1="30" x2="44" y2="30" stroke={C.bark} strokeWidth="2" />
      <line x1="17" y1="40" x2="47" y2="40" stroke={C.bark} strokeWidth="2" />
      <rect x="18" y="14" width="4" height="10" fill={C.bark} stroke={C.ink} strokeWidth="1.6" />
      <rect x="42" y="14" width="4" height="10" fill={C.bark} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  altar: () => (
    <>
      <rect x="12" y="22" width="40" height="8" rx="2" fill={C.mistLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="18" y="30" width="28" height="18" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <rect x="10" y="48" width="44" height="6" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <path d="M32 10 C36 14 36 19 32 22 C28 19 28 14 32 10 Z" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  talisman: () => (
    <>
      <path d="M22 12 C22 8, 42 8, 42 12 L36 22 H28 Z" stroke={C.honey} strokeWidth="2.4" />
      <polygon points="32,20 46,34 32,52 18,34" fill={C.lagoon} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="35" r="5" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  citadel: () => (
    <>
      <rect x="10" y="24" width="44" height="28" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <rect x="10" y="16" width="12" height="10" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <rect x="26" y="12" width="12" height="14" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <rect x="42" y="16" width="12" height="10" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <path d="M27 52 V38 A5 5 0 0 1 37 38 V52 Z" fill={C.bark} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  archway: () => (
    <>
      <path d="M12 52 V28 A20 20 0 0 1 52 28 V52 H40 V30 A8 8 0 0 0 24 30 V52 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.4" />
      <line x1="12" y1="36" x2="24" y2="36" stroke={C.ink} strokeWidth="1.8" />
      <line x1="40" y1="36" x2="52" y2="36" stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
};
