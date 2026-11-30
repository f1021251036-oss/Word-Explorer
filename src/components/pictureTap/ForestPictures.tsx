import { C, type PictureDrawFn } from './svgPrimitives';

export const FOREST_PICTURES: Record<string, PictureDrawFn> = {
  // 1-1 Forest Entrance & Navigation
  compass: () => (
    <>
      <circle cx="32" cy="11" r="4" stroke={C.ink} strokeWidth="2.2" fill={C.honey} />
      <circle cx="32" cy="34" r="20" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="34" r="15" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <polygon points="32,21 37,34 32,31 27,34" fill={C.brick} stroke={C.ink} strokeWidth="1.6" />
      <polygon points="32,47 37,34 32,37 27,34" fill={C.base700} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="32" cy="34" r="2.5" fill={C.honey} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  forest: () => (
    <>
      <rect x="8" y="48" width="48" height="8" rx="4" fill={C.leafDark} stroke={C.ink} strokeWidth="2" />
      <polygon points="18,16 8,36 28,36" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <polygon points="18,26 7,48 29,48" fill={C.leafDark} stroke={C.ink} strokeWidth="2" />
      <polygon points="46,16 36,36 56,36" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <polygon points="46,26 35,48 57,48" fill={C.leafDark} stroke={C.ink} strokeWidth="2" />
      <polygon points="32,10 21,31 43,31" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="32,22 19,49 45,49" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  path: () => (
    <>
      <path d="M6 54 L24 12 L40 12 L58 54 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <path d="M26 12 Q34 26 24 38 T30 54 L46 54 Q40 38 46 26 T36 12 Z" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="33" cy="22" rx="4" ry="2.2" fill={C.barkLight} stroke={C.ink} strokeWidth="1.5" />
      <ellipse cx="30" cy="34" rx="5" ry="2.8" fill={C.barkLight} stroke={C.ink} strokeWidth="1.5" />
      <ellipse cx="36" cy="46" rx="6" ry="3.2" fill={C.barkLight} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  tree: () => (
    <>
      <rect x="27" y="38" width="10" height="18" rx="2" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M27 56 Q22 57 18 56 M37 56 Q42 57 46 56" stroke={C.ink} strokeWidth="2.2" />
      <circle cx="22" cy="31" r="11" fill={C.leafDark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="42" cy="31" r="11" fill={C.leafDark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="32" cy="21" r="13" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  map: () => (
    <>
      <polygon points="8,14 24,9 40,15 56,10 56,50 40,55 24,49 8,54" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <line x1="24" y1="9" x2="24" y2="49" stroke={C.bark} strokeWidth="1.8" />
      <line x1="40" y1="15" x2="40" y2="55" stroke={C.bark} strokeWidth="1.8" />
      <path d="M14 40 Q26 24 34 34 T48 22" stroke={C.terracotta} strokeWidth="2.4" strokeDasharray="4 3" />
      <path d="M44 18 L51 25 M51 18 L44 25" stroke={C.brick} strokeWidth="2.8" />
    </>
  ),
  trail: () => (
    <>
      <path d="M10 52 C14 38, 48 40, 48 24 C48 16, 36 14, 28 16" stroke={C.bark} strokeWidth="7" />
      <path d="M10 52 C14 38, 48 40, 48 24 C48 16, 36 14, 28 16" stroke={C.sand} strokeWidth="3.5" strokeDasharray="5 3" />
      <rect x="16" y="14" width="4" height="24" fill={C.bark} stroke={C.ink} strokeWidth="1.8" />
      <polygon points="10,13 28,13 33,17 28,21 10,21" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  moss: () => (
    <>
      <path d="M10 50 Q12 30 32 30 Q52 30 54 50 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M14 36 Q20 23 29 29 Q35 20 44 28 Q51 28 50 38 Q38 42 26 39 Q18 42 14 36 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <circle cx="23" cy="31" r="2.5" fill={C.leafDark} />
      <circle cx="36" cy="29" r="2.5" fill={C.leafDark} />
      <circle cx="43" cy="34" r="2" fill={C.leafDark} />
    </>
  ),
  woods: () => (
    <>
      <rect x="14" y="34" width="6" height="20" fill={C.bark} stroke={C.ink} strokeWidth="1.8" />
      <rect x="44" y="34" width="6" height="20" fill={C.bark} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="17" cy="25" r="10" fill={C.leafDark} stroke={C.ink} strokeWidth="2" />
      <circle cx="47" cy="25" r="10" fill={C.leafDark} stroke={C.ink} strokeWidth="2" />
      <rect x="29" y="38" width="6" height="18" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="32" cy="29" rx="12" ry="13" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <path d="M8 54 H56" stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  branch: () => (
    <>
      <path d="M8 46 Q26 36 54 20" stroke={C.bark} strokeWidth="5.5" />
      <path d="M8 46 Q26 36 54 20" stroke={C.ink} strokeWidth="2" />
      <path d="M26 36 Q32 24 38 14" stroke={C.bark} strokeWidth="3.5" />
      <path d="M38 14 C32 10 26 14 29 20 C34 22 39 18 38 14 Z" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
      <path d="M54 20 C56 12 48 9 45 16 C48 22 53 23 54 20 Z" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
      <path d="M39 30 C46 33 49 40 42 42 C36 40 36 33 39 30 Z" fill={C.leafDark} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  guide: () => (
    <>
      <circle cx="32" cy="21" r="7" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="32" cy="15" rx="12" ry="3" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <path d="M24 14 L27 8 H37 L40 14 Z" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <path d="M21 54 L23 32 Q32 29 41 32 L43 54 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <line x1="49" y1="18" x2="49" y2="55" stroke={C.bark} strokeWidth="3.2" />
      <circle cx="49" cy="18" r="2.5" fill={C.honey} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),

  // 1-2 Campsite & Nightfall
  camp: () => (
    <>
      <polygon points="8,48 25,18 42,48" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="21,48 25,32 29,48" fill={C.base900} stroke={C.ink} strokeWidth="1.8" />
      <path d="M48 31 C53 36 53 43 48 45 C43 43 43 36 48 31 Z" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <line x1="41" y1="49" x2="55" y2="46" stroke={C.bark} strokeWidth="3" />
      <line x1="41" y1="46" x2="55" y2="49" stroke={C.bark} strokeWidth="3" />
      <path d="M6 52 H58" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  tent: () => (
    <>
      <polygon points="32,12 9,50 55,50" fill={C.terracotta} stroke={C.ink} strokeWidth="2.4" />
      <line x1="32" y1="12" x2="32" y2="50" stroke={C.ink} strokeWidth="2" />
      <polygon points="23,50 32,30 41,50" fill={C.base900} stroke={C.ink} strokeWidth="2" />
      <line x1="9" y1="50" x2="5" y2="54" stroke={C.ink} strokeWidth="2" />
      <line x1="55" y1="50" x2="59" y2="54" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  torch: () => (
    <>
      <polygon points="28,30 36,30 34,56 30,56" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <rect x="26" y="25" width="12" height="6" rx="2" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <path d="M32 7 C39 14 41 21 32 25 C23 21 25 14 32 7 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2" />
      <path d="M32 13 C35 17 36 22 32 24 C28 22 29 17 32 13 Z" fill={C.honey} />
    </>
  ),
  lantern: () => (
    <>
      <path d="M25 14 C25 8 39 8 39 14" stroke={C.ink} strokeWidth="2.4" />
      <rect x="21" y="14" width="22" height="5" rx="2" fill={C.honeyDark} stroke={C.ink} strokeWidth="2" />
      <rect x="19" y="19" width="26" height="26" rx="4" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <rect x="23" y="22" width="18" height="20" rx="2" fill={C.cream} stroke={C.ink} strokeWidth="1.6" />
      <path d="M32 25 C36 29 36 35 32 37 C28 35 28 29 32 25 Z" fill={C.terracotta} />
      <rect x="18" y="45" width="28" height="7" rx="2" fill={C.honeyDark} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  fire: () => (
    <>
      <line x1="14" y1="51" x2="50" y2="43" stroke={C.bark} strokeWidth="6" />
      <line x1="14" y1="43" x2="50" y2="51" stroke={C.bark} strokeWidth="6" />
      <line x1="14" y1="51" x2="50" y2="43" stroke={C.ink} strokeWidth="1.6" />
      <path d="M32 10 C42 21 48 33 41 43 C36 47 28 47 23 43 C16 33 22 21 32 10 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <path d="M32 21 C38 28 40 36 32 42 C24 36 26 28 32 21 Z" fill={C.honey} />
    </>
  ),
  shelter: () => (
    <>
      <path d="M10 52 H54" stroke={C.ink} strokeWidth="2.4" />
      <line x1="16" y1="30" x2="16" y2="52" stroke={C.bark} strokeWidth="4" />
      <line x1="48" y1="38" x2="48" y2="52" stroke={C.bark} strokeWidth="4" />
      <polygon points="8,31 56,22 58,28 10,37" fill={C.leafDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M22 52 L22 40 L42 36 L42 52 Z" fill={C.barkLight} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  timber: () => (
    <>
      <rect x="12" y="34" width="38" height="12" rx="6" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="48" cy="40" r="6" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <rect x="18" y="21" width="36" height="12" rx="6" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="52" cy="27" r="6" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <circle cx="52" cy="27" r="2.2" stroke={C.bark} strokeWidth="1.5" />
      <circle cx="48" cy="40" r="2.2" stroke={C.bark} strokeWidth="1.5" />
    </>
  ),
  smoke: () => (
    <>
      <rect x="20" y="48" width="24" height="6" rx="3" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <path d="M26 44 C20 36 34 32 26 24 C20 18 28 11 35 12 C42 13 44 21 37 26 C31 30 42 36 35 44 Z" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <circle cx="44" cy="14" r="4" fill={C.mist} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  sparks: () => (
    <>
      <rect x="18" y="48" width="28" height="6" rx="3" fill={C.terracotta} stroke={C.ink} strokeWidth="2" />
      <polygon points="32,10 34,17 41,19 34,21 32,28 30,21 23,19 30,17" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <polygon points="18,22 20,27 25,29 20,31 18,36 16,31 11,29 16,27" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
      <polygon points="46,24 48,29 53,31 48,33 46,38 44,33 39,31 44,29" fill={C.terracottaLight} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="32" cy="39" r="3" fill={C.honey} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),

  // 1-3 Trail Gear & Explorer Tools
  backpack: () => (
    <>
      <path d="M24 16 V11 C24 8 40 8 40 11 V16" stroke={C.ink} strokeWidth="2.4" />
      <rect x="16" y="16" width="32" height="38" rx="9" fill={C.terracotta} stroke={C.ink} strokeWidth="2.4" />
      <path d="M16 26 Q32 32 48 26" stroke={C.ink} strokeWidth="2" fill={C.honey} />
      <rect x="21" y="34" width="22" height="14" rx="4" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <rect x="29" y="25" width="6" height="6" rx="1" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  rope: () => (
    <>
      <ellipse cx="32" cy="32" rx="18" ry="14" stroke={C.ink} strokeWidth="7" />
      <ellipse cx="32" cy="32" rx="18" ry="14" stroke={C.sand} strokeWidth="4" />
      <ellipse cx="32" cy="32" rx="11" ry="8" stroke={C.ink} strokeWidth="6" />
      <ellipse cx="32" cy="32" rx="11" ry="8" stroke={C.honey} strokeWidth="3.5" />
      <path d="M44 42 Q52 48 54 55" stroke={C.ink} strokeWidth="5" />
      <path d="M44 42 Q52 48 54 55" stroke={C.sand} strokeWidth="2.6" />
    </>
  ),
  boots: () => (
    <>
      <path d="M16 14 H32 V35 L46 38 C50 39 52 43 52 48 V52 H16 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <rect x="15" y="48" width="38" height="5" rx="2" fill={C.ink} />
      <line x1="25" y1="22" x2="31" y2="22" stroke={C.sand} strokeWidth="2.4" />
      <line x1="25" y1="28" x2="31" y2="28" stroke={C.sand} strokeWidth="2.4" />
      <line x1="25" y1="34" x2="31" y2="34" stroke={C.sand} strokeWidth="2.4" />
    </>
  ),
  flask: () => (
    <>
      <rect x="27" y="10" width="10" height="7" rx="2" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <path d="M24 17 H40 L48 27 V49 C48 52 45 54 42 54 H22 C19 54 16 52 16 49 V27 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.4" />
      <rect x="20" y="31" width="24" height="14" rx="2" fill={C.barkLight} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  knife: () => (
    <>
      <path d="M14 48 L30 32 L36 38 L20 54 C16 56 12 52 14 48 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <path d="M30 32 L50 12 C54 17 50 28 36 38 Z" fill={C.mistLight} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="22" cy="46" r="2.2" fill={C.honey} stroke={C.ink} strokeWidth="1.4" />
    </>
  ),
  strap: () => (
    <>
      <path d="M12 46 L46 12 L53 19 L19 53 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="23" cy="42" r="2" fill={C.cream} />
      <circle cx="29" cy="36" r="2" fill={C.cream} />
      <circle cx="35" cy="30" r="2" fill={C.cream} />
      <rect x="38" y="13" width="11" height="11" rx="2" transform="rotate(45 43 18)" stroke={C.honey} strokeWidth="3" />
    </>
  ),
  buckle: () => (
    <>
      <rect x="14" y="16" width="36" height="32" rx="6" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <rect x="21" y="23" width="22" height="18" rx="3" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <line x1="14" y1="32" x2="36" y2="32" stroke={C.ink} strokeWidth="4" />
      <circle cx="36" cy="32" r="2.4" fill={C.terracotta} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  pouch: () => (
    <>
      <path d="M24 14 L22 22 H42 L40 14 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <path d="M22 22 C13 29 12 52 24 54 H40 C52 52 51 29 42 22 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <path d="M20 22 H44" stroke={C.honey} strokeWidth="3.5" />
      <path d="M40 22 L46 30" stroke={C.honey} strokeWidth="2.2" />
    </>
  ),
  whistle: () => (
    <>
      <path d="M12 28 H36 A13 13 0 1 1 25 46 L23 36 H12 Z" fill={C.mistLight} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="36" cy="36" r="5" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <path d="M24 28 V24 H31 V28" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  gear: () => (
    <>
      <circle cx="24" cy="24" r="11" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="24" cy="24" r="4.5" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <rect x="33" y="29" width="18" height="22" rx="6" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <line x1="39" y1="36" x2="45" y2="36" stroke={C.cream} strokeWidth="2.4" />
      <line x1="39" y1="43" x2="45" y2="43" stroke={C.cream} strokeWidth="2.4" />
    </>
  ),

  // 1-4 River Crossing & Bridges
  river: () => (
    <>
      <rect x="8" y="10" width="48" height="44" rx="8" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <path d="M22 10 C32 22, 14 34, 28 54 H44 C30 34, 48 22, 38 10 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <path d="M28 20 Q34 25 29 30 M32 37 Q37 42 33 47" stroke={C.lagoonLight} strokeWidth="2" />
    </>
  ),
  bridge: () => (
    <>
      <rect x="6" y="40" width="52" height="14" rx="4" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <path d="M8 38 Q32 18 56 38" stroke={C.bark} strokeWidth="5" />
      <path d="M8 38 Q32 18 56 38" stroke={C.ink} strokeWidth="2" />
      <path d="M10 30 Q32 10 54 30" stroke={C.barkLight} strokeWidth="2.2" />
      <line x1="16" y1="24" x2="16" y2="34" stroke={C.bark} strokeWidth="2.2" />
      <line x1="32" y1="20" x2="32" y2="28" stroke={C.bark} strokeWidth="2.2" />
      <line x1="48" y1="24" x2="48" y2="34" stroke={C.bark} strokeWidth="2.2" />
    </>
  ),
  stream: () => (
    <>
      <ellipse cx="14" cy="24" rx="7" ry="5" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="50" cy="36" rx="8" ry="6" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <path d="M36 8 C28 18, 40 28, 30 40 C24 46, 26 52, 24 56 H38 C40 50, 38 44, 42 38 C50 26, 40 16, 44 8 Z" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  bank: () => (
    <>
      <path d="M6 16 H34 C38 28 30 40 24 52 H6 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <path d="M34 16 H58 V52 H24 C30 40 38 28 34 16 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <path d="M14 26 V20 M18 26 V21 M16 42 V36" stroke={C.leafDark} strokeWidth="2" />
    </>
  ),
  plank: () => (
    <>
      <polygon points="8,36 48,16 56,24 16,44" fill={C.barkLight} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="8,36 16,44 16,50 8,42" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <polygon points="16,44 56,24 56,30 16,50" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <line x1="22" y1="34" x2="38" y2="26" stroke={C.ink} strokeWidth="1.4" />
    </>
  ),
  waterfall: () => (
    <>
      <path d="M8 14 H28 V52 H8 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M26 14 H46 V48 H26 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <line x1="32" y1="18" x2="32" y2="44" stroke={C.lagoonLight} strokeWidth="2.4" />
      <line x1="40" y1="18" x2="40" y2="44" stroke={C.lagoonLight} strokeWidth="2.4" />
      <ellipse cx="38" cy="51" rx="16" ry="5" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  pebble: () => (
    <>
      <ellipse cx="26" cy="40" rx="15" ry="10" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="43" cy="43" rx="11" ry="8" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="33" cy="27" rx="10" ry="7" fill={C.mistLight} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),

  // 1-5 Forest Canopy & Plant Life
  canopy: () => (
    <>
      <line x1="16" y1="30" x2="16" y2="56" stroke={C.bark} strokeWidth="4" />
      <line x1="48" y1="30" x2="48" y2="56" stroke={C.bark} strokeWidth="4" />
      <line x1="32" y1="28" x2="32" y2="56" stroke={C.bark} strokeWidth="5" />
      <path d="M6 28 Q16 14 28 22 Q32 10 42 20 Q52 14 58 28 Q46 34 32 32 Q18 34 6 28 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  vine: () => (
    <>
      <path d="M18 8 C28 18, 12 32, 24 44 C30 50, 26 54, 24 56" stroke={C.leafDark} strokeWidth="3.2" />
      <path d="M44 8 C34 20, 48 34, 38 48" stroke={C.leafDark} strokeWidth="3" />
      <ellipse cx="14" cy="22" rx="5" ry="3" transform="rotate(-20 14 22)" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
      <ellipse cx="28" cy="34" rx="5" ry="3" transform="rotate(20 28 34)" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
      <ellipse cx="48" cy="26" rx="5" ry="3" transform="rotate(20 48 26)" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  fern: () => (
    <>
      <path d="M32 54 Q30 32 34 10" stroke={C.leafDark} strokeWidth="3" />
      <path d="M32 42 L18 36 M32 34 L17 26 M32 26 L20 18 M32 18 L24 12" stroke={C.leaf} strokeWidth="4" />
      <path d="M32 42 L46 36 M32 34 L47 26 M32 26 L44 18 M32 18 L40 12" stroke={C.leaf} strokeWidth="4" />
      <circle cx="34" cy="10" r="3" fill={C.leafDark} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  root: () => (
    <>
      <rect x="24" y="10" width="16" height="22" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M24 32 C22 42, 12 48, 8 54" stroke={C.bark} strokeWidth="4.5" />
      <path d="M32 32 C32 44, 28 50, 28 56" stroke={C.bark} strokeWidth="4" />
      <path d="M40 32 C42 42, 52 48, 56 54" stroke={C.bark} strokeWidth="4.5" />
      <path d="M18 46 Q14 52 16 56 M46 46 Q50 52 48 56" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  leaf: () => (
    <>
      <path d="M14 50 C14 26, 30 12, 52 12 C52 34, 38 50, 14 50 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2.4" />
      <path d="M10 54 L46 18" stroke={C.ink} strokeWidth="2.2" />
      <path d="M26 38 L25 27 M34 30 L33 20 M28 36 L39 35" stroke={C.leafDark} strokeWidth="2" />
    </>
  ),
  trunk: () => (
    <>
      <path d="M22 10 L24 54 H40 L42 10 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <line x1="28" y1="16" x2="28" y2="38" stroke={C.barkLight} strokeWidth="2" />
      <line x1="35" y1="22" x2="35" y2="48" stroke={C.barkLight} strokeWidth="2" />
      <ellipse cx="32" cy="10" rx="10" ry="3.5" fill={C.sand} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  bark: () => (
    <>
      <rect x="16" y="10" width="32" height="44" rx="5" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <path d="M23 15 V30 L26 35 V48 M33 14 V24 L30 30 V46 M41 18 V44" stroke={C.barkLight} strokeWidth="2.4" />
      <path d="M20 26 L16 32 L20 38" fill={C.sand} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  seed: () => (
    <>
      <path d="M32 12 C42 22, 46 38, 32 52 C18 38, 22 22, 32 12 Z" fill={C.barkLight} stroke={C.ink} strokeWidth="2.4" />
      <path d="M32 14 C35 28, 35 40, 32 50" stroke={C.bark} strokeWidth="2" />
    </>
  ),
  sprout: () => (
    <>
      <ellipse cx="32" cy="52" rx="18" ry="5" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <path d="M32 50 V26" stroke={C.leafDark} strokeWidth="3.2" />
      <path d="M32 30 C20 28, 16 18, 22 14 C28 16, 32 22, 32 30 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
      <path d="M32 26 C44 24, 48 14, 42 10 C36 12, 32 18, 32 26 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  jungle: () => (
    <>
      <rect x="10" y="12" width="44" height="42" rx="8" fill={C.leafDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M12 52 Q20 30 32 42 Q44 26 52 52 Z" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <path d="M22 12 C28 24, 18 32, 24 44" stroke={C.honey} strokeWidth="2.6" />
      <path d="M42 12 C36 22, 44 30, 40 40" stroke={C.honey} strokeWidth="2.6" />
    </>
  ),

  // 1-7 Trail Rations & Hydration
  water: () => (
    <>
      <path d="M32 10 C43 25, 48 34, 48 41 A16 16 0 1 1 16 41 C16 34, 21 25, 32 10 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.4" />
      <path d="M24 39 A8 8 0 0 0 32 49" stroke={C.lagoonLight} strokeWidth="3" />
    </>
  ),
  rations: () => (
    <>
      <rect x="12" y="24" width="40" height="24" rx="5" fill={C.sand} stroke={C.ink} strokeWidth="2.4" />
      <rect x="12" y="24" width="40" height="8" rx="3" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <circle cx="24" cy="40" r="3.5" fill={C.terracotta} stroke={C.ink} strokeWidth="1.5" />
      <circle cx="34" cy="40" r="3.5" fill={C.leaf} stroke={C.ink} strokeWidth="1.5" />
      <circle cx="43" cy="40" r="3" fill={C.bark} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  canteen: () => (
    <>
      <rect x="28" y="10" width="8" height="6" rx="2" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="36" r="18" fill={C.leaf} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="36" r="11" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <path d="M16 28 Q32 22 48 28" stroke={C.bark} strokeWidth="3" />
    </>
  ),
  provisions: () => (
    <>
      <rect x="12" y="26" width="40" height="26" rx="3" fill={C.barkLight} stroke={C.ink} strokeWidth="2.4" />
      <line x1="12" y1="38" x2="52" y2="38" stroke={C.ink} strokeWidth="2" />
      <line x1="32" y1="26" x2="32" y2="52" stroke={C.ink} strokeWidth="2" />
      <circle cx="24" cy="21" r="6" fill={C.brick} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="39" cy="21" rx="7" ry="5" fill={C.honey} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  spring: () => (
    <>
      <path d="M10 42 Q12 22 24 22 Q32 22 34 36 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M28 28 C38 28, 44 34, 46 46" stroke={C.lagoonLight} strokeWidth="5" />
      <ellipse cx="38" cy="49" rx="18" ry="6" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="38" cy="40" r="2.2" fill={C.white} />
      <circle cx="44" cy="34" r="1.8" fill={C.white} />
    </>
  ),
  filter: () => (
    <>
      <rect x="24" y="12" width="16" height="32" rx="4" fill={C.mistLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="26" y="22" width="12" height="14" fill={C.lagoon} stroke={C.ink} strokeWidth="1.6" />
      <line x1="32" y1="6" x2="32" y2="12" stroke={C.ink} strokeWidth="3" />
      <line x1="26" y1="6" x2="38" y2="6" stroke={C.ink} strokeWidth="3" />
      <path d="M32 48 C35 51, 35 55, 32 56 C29 55, 29 51, 32 48 Z" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  feast: () => (
    <>
      <ellipse cx="32" cy="44" rx="22" ry="8" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="32" cy="38" rx="11" ry="7" fill={C.terracotta} stroke={C.ink} strokeWidth="2" />
      <circle cx="20" cy="41" r="4" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="44" cy="41" r="4" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
      <path d="M46 22 H54 L52 32 H48 Z" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),

  // 1-8 Wilderness Foraging
  berry: () => (
    <>
      <path d="M22 22 Q32 14 42 22" stroke={C.leafDark} strokeWidth="3" />
      <path d="M32 18 L28 11 L36 13 Z" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="24" cy="34" r="9" fill={C.plum} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="40" cy="34" r="9" fill={C.plum} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="32" cy="43" r="9" fill={C.plumDark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="21" cy="31" r="2" fill={C.plumLight} />
      <circle cx="37" cy="31" r="2" fill={C.plumLight} />
    </>
  ),
  herb: () => (
    <>
      <path d="M32 54 V16" stroke={C.leafDark} strokeWidth="3" />
      <ellipse cx="22" cy="38" rx="8" ry="4" transform="rotate(-25 22 38)" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="42" cy="38" rx="8" ry="4" transform="rotate(25 42 38)" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="23" cy="24" rx="7" ry="3.5" transform="rotate(-30 23 24)" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="41" cy="24" rx="7" ry="3.5" transform="rotate(30 41 24)" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="14" r="4" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  mushroom: () => (
    <>
      <path d="M26 34 H38 L40 52 H24 Z" fill={C.cream} stroke={C.ink} strokeWidth="2.2" />
      <path d="M12 34 C12 16, 52 16, 52 34 Z" fill={C.brick} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="24" cy="25" r="3" fill={C.cream} />
      <circle cx="35" cy="21" r="2.5" fill={C.cream} />
      <circle cx="42" cy="28" r="2.5" fill={C.cream} />
    </>
  ),
  nut: () => (
    <>
      <path d="M32 10 V15" stroke={C.ink} strokeWidth="3" />
      <path d="M20 26 C20 15, 44 15, 44 26 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M21 26 H43 C43 42, 37 51, 32 53 C27 51, 21 42, 21 26 Z" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  flora: () => (
    <>
      <path d="M22 52 V32 M42 52 V28" stroke={C.leafDark} strokeWidth="2.8" />
      <circle cx="22" cy="28" r="6" fill={C.terracottaLight} stroke={C.ink} strokeWidth="2" />
      <circle cx="22" cy="28" r="2.5" fill={C.honey} />
      <circle cx="42" cy="24" r="7" fill={C.plumLight} stroke={C.ink} strokeWidth="2" />
      <circle cx="42" cy="24" r="2.8" fill={C.honey} />
      <ellipse cx="32" cy="46" rx="9" ry="4" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  sap: () => (
    <>
      <rect x="12" y="10" width="18" height="44" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="28,24 44,27 44,31 28,30" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <path d="M43 34 C48 41, 49 47, 43 50 C37 47, 38 41, 43 34 Z" fill={C.honey} stroke={C.ink} strokeWidth="2" />
    </>
  ),

  // 1-9 Wildlife & Tracks
  track: () => (
    <>
      <ellipse cx="22" cy="40" rx="5" ry="6" fill={C.bark} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="17" cy="30" r="2.3" fill={C.bark} />
      <circle cx="22" cy="28" r="2.3" fill={C.bark} />
      <circle cx="27" cy="30" r="2.3" fill={C.bark} />
      <ellipse cx="42" cy="25" rx="5" ry="6" fill={C.bark} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="37" cy="15" r="2.3" fill={C.bark} />
      <circle cx="42" cy="13" r="2.3" fill={C.bark} />
      <circle cx="47" cy="15" r="2.3" fill={C.bark} />
    </>
  ),
  deer: () => (
    <>
      <path d="M22 24 L16 11 M16 15 L12 13 M18 18 L22 14" stroke={C.bark} strokeWidth="2.5" />
      <path d="M42 24 L48 11 M48 15 L52 13 M46 18 L42 14" stroke={C.bark} strokeWidth="2.5" />
      <path d="M22 26 H42 L38 48 H26 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="27" cy="33" r="2" fill={C.ink} />
      <circle cx="37" cy="33" r="2" fill={C.ink} />
      <ellipse cx="32" cy="44" rx="4" ry="3" fill={C.ink} />
    </>
  ),
  wolf: () => (
    <>
      <polygon points="16,28 20,12 28,22" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="48,28 44,12 36,22" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="16,28 32,20 48,28 42,48 32,52 22,48" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="26" cy="33" r="2.2" fill={C.honey} stroke={C.ink} strokeWidth="1.2" />
      <circle cx="38" cy="33" r="2.2" fill={C.honey} stroke={C.ink} strokeWidth="1.2" />
      <polygon points="29,43 35,43 32,47" fill={C.ink} />
    </>
  ),
  hawk: () => (
    <>
      <path d="M8 24 C18 16, 26 22, 32 28 C38 22, 46 16, 56 24 C46 34, 40 36, 32 36 C24 36, 18 34, 8 24 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="32" cy="34" rx="6" ry="12" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <polygon points="32,22 36,26 32,28 28,26" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  fox: () => (
    <>
      <polygon points="15,28 19,12 28,22" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="49,28 45,12 36,22" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="15,28 32,20 49,28 32,50" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="21,36 32,50 43,36 32,40" fill={C.cream} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="26" cy="31" r="2" fill={C.ink} />
      <circle cx="38" cy="31" r="2" fill={C.ink} />
      <circle cx="32" cy="49" r="2.5" fill={C.ink} />
    </>
  ),
  paw: () => (
    <>
      <ellipse cx="32" cy="40" rx="12" ry="10" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="16" cy="25" rx="4" ry="5.5" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="26" cy="18" rx="4" ry="6" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="38" cy="18" rx="4" ry="6" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="48" cy="25" rx="4" ry="5.5" fill={C.bark} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  nest: () => (
    <>
      <ellipse cx="27" cy="27" rx="5" ry="6.5" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="37" cy="28" rx="5" ry="6.5" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <path d="M12 32 C12 46, 52 46, 52 32 C42 36, 22 36, 12 32 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M16 37 Q32 42 48 37" stroke={C.sand} strokeWidth="2" />
    </>
  ),
  burrow: () => (
    <>
      <path d="M10 50 C14 26, 50 26, 54 50 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <path d="M22 50 C22 36, 42 36, 42 50 Z" fill={C.base900} stroke={C.ink} strokeWidth="2.2" />
      <path d="M6 50 H58" stroke={C.leaf} strokeWidth="3.5" />
    </>
  ),

  // 1-10 Forest Outpost & Checkpoint
  outpost: () => (
    <>
      <line x1="20" y1="32" x2="16" y2="54" stroke={C.bark} strokeWidth="4" />
      <line x1="44" y1="32" x2="48" y2="54" stroke={C.bark} strokeWidth="4" />
      <rect x="18" y="20" width="28" height="14" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="14,20 32,8 50,20" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <rect x="28" y="24" width="8" height="6" fill={C.base900} />
    </>
  ),
  beacon: () => (
    <>
      <polygon points="24,54 27,26 37,26 40,54" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <rect x="22" y="22" width="20" height="5" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <path d="M32 7 C38 13 38 19 32 22 C26 19 26 13 32 7 Z" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <line x1="14" y1="14" x2="22" y2="16" stroke={C.honey} strokeWidth="2.2" />
      <line x1="50" y1="14" x2="42" y2="16" stroke={C.honey} strokeWidth="2.2" />
    </>
  ),
  gateway: () => (
    <>
      <path d="M12 54 V16 H52 V54 H38 V34 A6 6 0 0 0 26 34 V54 Z" fill={C.mist} stroke={C.ink} strokeWidth="2.4" />
      <rect x="10" y="12" width="44" height="6" fill={C.barkLight} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  checkpoint: () => (
    <>
      <rect x="14" y="24" width="6" height="30" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <rect x="12" y="30" width="42" height="7" rx="2" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <line x1="24" y1="30" x2="20" y2="37" stroke={C.brick} strokeWidth="4" />
      <line x1="36" y1="30" x2="32" y2="37" stroke={C.brick} strokeWidth="4" />
      <line x1="48" y1="30" x2="44" y2="37" stroke={C.brick} strokeWidth="4" />
    </>
  ),
  shoreline: () => (
    <>
      <path d="M6 14 H58 V50 H6 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <path d="M6 14 H36 C28 26, 40 36, 32 50 H6 Z" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <path d="M36 16 C30 27, 42 37, 34 49" stroke={C.white} strokeWidth="2.6" />
    </>
  ),
  banner: () => (
    <>
      <line x1="16" y1="10" x2="16" y2="56" stroke={C.ink} strokeWidth="3.2" />
      <polygon points="18,14 52,20 44,28 52,36 18,40" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="28,22 30,26 34,27 30,29 28,33 26,29 22,27 26,26" fill={C.honey} />
    </>
  ),
  milestone: () => (
    <>
      <path d="M20 52 V24 A12 12 0 0 1 44 24 V52 Z" fill={C.mistLight} stroke={C.ink} strokeWidth="2.4" />
      <line x1="26" y1="24" x2="38" y2="24" stroke={C.ink} strokeWidth="2.2" />
      <line x1="26" y1="31" x2="38" y2="31" stroke={C.ink} strokeWidth="2.2" />
      <path d="M12 52 H52" stroke={C.leaf} strokeWidth="3.5" />
    </>
  ),
  passage: () => (
    <>
      <polygon points="10,24 32,12 54,24" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <rect x="14" y="24" width="36" height="22" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <path d="M24 46 V32 A8 8 0 0 1 40 32 V46 Z" fill={C.base900} stroke={C.ink} strokeWidth="2" />
      <path d="M8 52 H56" stroke={C.lagoon} strokeWidth="4" />
    </>
  ),
};
