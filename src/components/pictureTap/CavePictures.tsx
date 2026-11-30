import { C, type PictureDrawFn } from './svgPrimitives';

export const CAVE_PICTURES: Record<string, PictureDrawFn> = {
  // 5-1 Subterranean Entrances
  cavern: () => (
    <>
      <path d="M8 52 V24 C12 10, 52 10, 56 24 V52 Z" fill={C.base700} stroke={C.ink} strokeWidth="2.4" />
      <path d="M18 52 C18 26, 46 26, 46 52 Z" fill={C.base900} stroke={C.ink} strokeWidth="2" />
      <polygon points="24,26 27,36 30,26" fill={C.lagoonLight} />
      <polygon points="34,26 37,34 40,26" fill={C.lagoonLight} />
    </>
  ),
  grotto: () => (
    <>
      <path d="M10 50 V28 C16 14, 48 14, 54 28 V50 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M18 46 C18 28, 46 28, 46 46 Z" fill={C.base900} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="32" cy="48" rx="16" ry="5" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  threshold: () => (
    <>
      <rect x="10" y="14" width="44" height="38" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M22 52 V28 A10 10 0 0 1 42 28 V52 Z" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="18" y="48" width="28" height="6" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  abyss: () => (
    <>
      <polygon points="8,16 26,16 20,54 8,54" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="56,16 38,16 44,54 56,54" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <rect x="20" y="16" width="24" height="38" fill={C.ink} />
      <path d="M26 26 V42 M38 26 V42" stroke={C.base500} strokeWidth="2" strokeDasharray="3 3" />
    </>
  ),
  tunnel: () => (
    <>
      <rect x="10" y="12" width="44" height="40" rx="6" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M18 52 V28 A14 14 0 0 1 46 28 V52 Z" fill={C.base900} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="32" cy="36" rx="6" ry="9" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  chamber: () => (
    <>
      <path d="M8 52 V24 C16 10, 48 10, 56 24 V52 Z" fill={C.base500} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="22,48 26,34 30,48" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.6" />
      <polygon points="36,48 40,30 44,48" fill={C.plumLight} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  chasm: () => (
    <>
      <polygon points="8,14 30,14 26,32 31,52 8,52" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="56,14 36,14 33,34 38,52 56,52" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  crevice: () => (
    <>
      <rect x="10" y="12" width="44" height="40" rx="4" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="30,12 36,12 31,32 37,42 31,52 27,52 32,40 26,30" fill={C.ink} />
    </>
  ),

  // 5-2 Speleothems
  stalactite: () => (
    <>
      <rect x="8" y="10" width="48" height="8" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <polygon points="16,18 22,42 28,18" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <polygon points="29,18 35,52 41,18" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="42,18 47,36 52,18" fill={C.sand} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  stalagmite: () => (
    <>
      <rect x="8" y="46" width="48" height="8" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <polygon points="16,46 21,26 26,46" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <polygon points="28,46 34,14 40,46" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="42,46 47,30 52,46" fill={C.sand} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  column: () => (
    <>
      <rect x="8" y="10" width="48" height="7" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <rect x="8" y="47" width="48" height="7" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <path d="M24 17 Q28 32 24 47 H40 Q36 32 40 17 Z" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  dripstone: () => (
    <>
      <path d="M16 14 H48 L44 38 L38 30 L32 44 L26 30 L20 38 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="32" cy="51" r="3" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  calcite: () => (
    <>
      <polygon points="32,12 50,26 42,50 22,50 14,26" fill={C.white} stroke={C.ink} strokeWidth="2.4" />
      <polyline points="14,26 32,34 50,26" stroke={C.mist} strokeWidth="2" />
      <line x1="32" y1="34" x2="32" y2="50" stroke={C.mist} strokeWidth="2" />
    </>
  ),
  vein: () => (
    <>
      <rect x="10" y="12" width="44" height="40" rx="6" fill={C.base700} stroke={C.ink} strokeWidth="2.4" />
      <polyline points="14,44 26,34 32,38 42,22 50,16" stroke={C.lagoonLight} strokeWidth="4.5" />
      <polyline points="26,34 22,20" stroke={C.lagoonLight} strokeWidth="3" />
    </>
  ),
  cluster: () => (
    <>
      <polygon points="28,50 26,18 32,10 38,18 36,50" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="16,50 14,28 21,22 26,50" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <polygon points="48,50 50,26 43,20 38,50" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  droplet: () => (
    <>
      <path d="M32 12 C42 26, 46 36, 46 42 A14 14 0 1 1 18 42 C18 36, 22 26, 32 12 Z" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="27" cy="40" r="3" fill={C.white} />
    </>
  ),

  // 5-3 Underground Rivers
  aquifer: () => (
    <>
      <rect x="10" y="12" width="44" height="12" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <rect x="10" y="24" width="44" height="16" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <rect x="10" y="40" width="44" height="12" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <path d="M16 32 Q24 28 32 32 T48 32" stroke={C.lagoonLight} strokeWidth="2.4" />
    </>
  ),
  sump: () => (
    <>
      <path d="M8 18 H56 V50 H8 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M12 24 C20 42, 44 42, 52 24 V38 C44 48, 20 48, 12 38 Z" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  reservoir: () => (
    <>
      <path d="M10 20 H54 V46 C54 50, 10 50, 10 46 Z" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <rect x="14" y="28" width="36" height="16" rx="3" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <line x1="18" y1="34" x2="46" y2="34" stroke={C.lagoonLight} strokeWidth="2" />
    </>
  ),
  basin: () => (
    <>
      <path d="M12 26 H52 C50 44, 42 50, 32 50 C22 50, 14 44, 12 26 Z" fill={C.mist} stroke={C.ink} strokeWidth="2.4" />
      <ellipse cx="32" cy="26" rx="20" ry="6" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),

  // 5-5 Cave Wildlife
  bat: () => (
    <>
      <path d="M8 28 C14 18, 22 22, 27 28 L32 22 L37 28 C42 22, 50 18, 56 28 C50 34, 44 34, 40 38 L32 46 L24 38 C20 34, 14 34, 8 28 Z" fill={C.plumDark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="30" cy="31" r="1.6" fill={C.honey} />
      <circle cx="34" cy="31" r="1.6" fill={C.honey} />
    </>
  ),
  cricket: () => (
    <>
      <ellipse cx="32" cy="34" rx="14" ry="7" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <path d="M24 30 L12 18 M40 30 L52 18" stroke={C.ink} strokeWidth="2" />
      <polyline points="24,40 16,50 12,48" stroke={C.ink} strokeWidth="2.4" />
      <polyline points="40,40 48,50 52,48" stroke={C.ink} strokeWidth="2.4" />
    </>
  ),
  blindfish: () => (
    <>
      <path d="M16 32 C22 20, 40 20, 48 32 C40 44, 22 44, 16 32 Z" fill={C.terracottaLight} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="16,32 8,24 8,40" fill={C.terracottaLight} stroke={C.ink} strokeWidth="2" />
      <line x1="28" y1="26" x2="28" y2="38" stroke={C.mist} strokeWidth="1.8" />
      <line x1="34" y1="26" x2="34" y2="38" stroke={C.mist} strokeWidth="1.8" />
    </>
  ),
  salamander: () => (
    <>
      <path d="M12 40 C20 26, 36 24, 48 34 C44 40, 32 38, 22 44 Z" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="46" cy="32" r="5" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <circle cx="48" cy="31" r="1.5" fill={C.ink} />
      <line x1="24" y1="38" x2="20" y2="48" stroke={C.ink} strokeWidth="2.4" />
      <line x1="38" y1="36" x2="40" y2="46" stroke={C.ink} strokeWidth="2.4" />
    </>
  ),
  fungi: () => (
    <>
      <rect x="20" y="34" width="6" height="16" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <path d="M12 34 C12 22, 34 22, 34 34 Z" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="38" y="38" width="6" height="12" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <path d="M32 38 C32 28, 50 28, 50 38 Z" fill={C.plumLight} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  spore: () => (
    <>
      <circle cx="32" cy="42" r="9" fill={C.plum} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="22" cy="24" r="3" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="34" cy="18" r="3.5" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.6" />
      <circle cx="44" cy="26" r="2.8" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  colony: () => (
    <>
      <rect x="10" y="10" width="44" height="7" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="20" cy="26" rx="5" ry="9" fill={C.plumDark} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="32" cy="28" rx="5" ry="9" fill={C.plumDark} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="44" cy="26" rx="5" ry="9" fill={C.plumDark} stroke={C.ink} strokeWidth="2" />
    </>
  ),

  // 5-6 Ancient Runes & Relics
  hieroglyph: () => (
    <>
      <rect x="14" y="12" width="36" height="40" rx="4" fill={C.sand} stroke={C.ink} strokeWidth="2.4" />
      <path d="M22 26 Q32 18 42 26 Q32 34 22 26 Z" stroke={C.ink} strokeWidth="2.2" fill={C.cream} />
      <circle cx="32" cy="26" r="3" fill={C.ink} />
      <circle cx="32" cy="39" r="4" stroke={C.ink} strokeWidth="2" />
      <line x1="32" y1="43" x2="32" y2="49" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  rune: () => (
    <>
      <polygon points="18,48 22,16 32,10 42,16 46,48" fill={C.mist} stroke={C.ink} strokeWidth="2.4" />
      <line x1="32" y1="20" x2="32" y2="42" stroke={C.lagoonLight} strokeWidth="3" />
      <polyline points="26,28 32,20 38,28" stroke={C.lagoonLight} strokeWidth="2.6" />
    </>
  ),
  inscription: () => (
    <>
      <rect x="12" y="14" width="40" height="36" rx="3" fill={C.barkLight} stroke={C.ink} strokeWidth="2.4" />
      <line x1="18" y1="24" x2="46" y2="24" stroke={C.ink} strokeWidth="2.4" />
      <line x1="18" y1="32" x2="42" y2="32" stroke={C.ink} strokeWidth="2.4" />
      <line x1="18" y1="40" x2="46" y2="40" stroke={C.ink} strokeWidth="2.4" />
    </>
  ),
  crypt: () => (
    <>
      <path d="M12 52 V24 L32 12 L52 24 V52 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.4" />
      <rect x="24" y="30" width="16" height="22" fill={C.base900} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  relic: () => (
    <>
      <path d="M20 16 H44 L40 32 C38 36 26 36 24 32 Z" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <line x1="32" y1="35" x2="32" y2="46" stroke={C.ink} strokeWidth="3.5" />
      <rect x="22" y="46" width="20" height="6" rx="2" fill={C.honeyDark} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  artifact: () => (
    <>
      <circle cx="32" cy="32" r="18" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="10" fill={C.terracotta} stroke={C.ink} strokeWidth="2" />
      <polygon points="32,24 37,32 32,40 27,32" fill={C.cream} />
    </>
  ),
  tablet: () => (
    <>
      <path d="M16 14 H48 V48 C48 51 45 52 42 52 H22 C19 52 16 51 16 48 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.4" />
      <path d="M22 24 H42 M22 32 H36 M22 40 H42" stroke={C.bark} strokeWidth="2.8" />
    </>
  ),
  papyrus: () => (
    <>
      <rect x="16" y="14" width="32" height="36" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <rect x="12" y="10" width="40" height="7" rx="3" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <rect x="12" y="47" width="40" height="7" rx="3" fill={C.sand} stroke={C.ink} strokeWidth="2" />
    </>
  ),

  // 5-7 Speleology Tools
  headlamp: () => (
    <>
      <ellipse cx="32" cy="34" rx="20" ry="8" stroke={C.ink} strokeWidth="4" />
      <rect x="22" y="22" width="20" height="16" rx="4" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="30" r="5" fill={C.cream} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  sonar: () => (
    <>
      <circle cx="32" cy="44" r="5" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <path d="M20 34 A16 16 0 0 1 44 34" stroke={C.lagoon} strokeWidth="3" />
      <path d="M13 26 A25 25 0 0 1 51 26" stroke={C.lagoonLight} strokeWidth="3" />
    </>
  ),
  battery: () => (
    <>
      <rect x="27" y="10" width="10" height="5" rx="1" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
      <rect x="18" y="15" width="28" height="38" rx="4" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="34,23 26,34 33,34 29,44 39,32 32,32" fill={C.ink} />
    </>
  ),
  piton: () => (
    <>
      <circle cx="24" cy="18" r="7" stroke={C.ink} strokeWidth="4" fill={C.mistLight} />
      <polygon points="28,22 48,48 22,28" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  tether: () => (
    <>
      <path d="M16 46 C18 22, 46 42, 48 18" stroke={C.terracotta} strokeWidth="4" />
      <circle cx="16" cy="46" r="5" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <circle cx="48" cy="18" r="5" fill={C.honey} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  sensor: () => (
    <>
      <rect x="24" y="24" width="16" height="28" rx="4" fill={C.base700} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="32" cy="18" r="6" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="34" r="3" fill={C.honey} />
    </>
  ),

  // 5-8 Gemstones & Geodes
  amethyst: () => (
    <>
      <polygon points="32,10 42,24 38,50 26,50 22,24" fill={C.plum} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="14,50 18,28 24,26 26,50" fill={C.plumLight} stroke={C.ink} strokeWidth="2" />
      <polygon points="38,50 40,26 46,28 50,50" fill={C.plumDark} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  emerald: () => (
    <>
      <polygon points="20,14 44,14 50,22 50,42 44,50 20,50 14,42 14,22" fill={C.leaf} stroke={C.ink} strokeWidth="2.4" />
      <rect x="22" y="22" width="20" height="20" fill={C.leafDark} stroke={C.cream} strokeWidth="1.6" />
    </>
  ),
  sapphire: () => (
    <>
      <ellipse cx="32" cy="32" rx="16" ry="20" fill={C.base500} stroke={C.ink} strokeWidth="2.4" />
      <ellipse cx="32" cy="32" rx="9" ry="12" fill={C.lagoonLight} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  ruby: () => (
    <>
      <polygon points="32,12 48,24 42,48 22,48 16,24" fill={C.brick} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="32,18 40,26 36,42 28,42 24,26" fill={C.terracottaLight} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  diamond: () => (
    <>
      <polygon points="20,16 44,16 54,28 32,52 10,28" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.4" />
      <line x1="10" y1="28" x2="54" y2="28" stroke={C.ink} strokeWidth="2" />
      <polyline points="20,16 26,28 32,52 38,28 44,16" stroke={C.white} strokeWidth="2" />
    </>
  ),
  geode: () => (
    <>
      <circle cx="32" cy="32" r="20" fill={C.mistDark} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="13" fill={C.plumLight} stroke={C.ink} strokeWidth="2" />
      <polygon points="24,32 28,24 32,30 36,23 40,32 34,40 28,39" fill={C.plum} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  prism: () => (
    <>
      <line x1="8" y1="26" x2="24" y2="30" stroke={C.white} strokeWidth="3.5" />
      <polygon points="32,14 50,48 14,48" fill={C.lagoonLight} stroke={C.ink} strokeWidth="2.4" />
      <line x1="42" y1="32" x2="56" y2="26" stroke={C.brick} strokeWidth="2.6" />
      <line x1="44" y1="36" x2="56" y2="36" stroke={C.honey} strokeWidth="2.6" />
      <line x1="46" y1="40" x2="56" y2="46" stroke={C.lagoon} strokeWidth="2.6" />
    </>
  ),
  facet: () => (
    <>
      <polygon points="32,10 52,24 44,50 20,50 12,24" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="32,20 42,28 38,42 26,42 22,28" fill={C.cream} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  lode: () => (
    <>
      <polygon points="10,48 18,16 46,16 54,48" fill={C.base700} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="22,24 30,20 36,30 28,36" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <polygon points="34,36 42,32 45,42 36,44" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),

  // 5-10 Grand Lexicon Vault
  lexicon: () => (
    <>
      <rect x="14" y="10" width="36" height="44" rx="4" fill={C.plum} stroke={C.ink} strokeWidth="2.4" />
      <rect x="14" y="10" width="8" height="44" rx="2" fill={C.plumDark} stroke={C.ink} strokeWidth="2" />
      <circle cx="35" cy="28" r="8" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <line x1="27" y1="42" x2="43" y2="42" stroke={C.cream} strokeWidth="2.5" />
    </>
  ),
  treasure: () => (
    <>
      <path d="M12 28 C12 16, 52 16, 52 28 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.4" />
      <rect x="12" y="28" width="40" height="22" rx="3" fill={C.terracotta} stroke={C.ink} strokeWidth="2.4" />
      <rect x="28" y="25" width="8" height="10" rx="1" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <circle cx="22" cy="28" r="3" fill={C.honey} />
      <circle cx="42" cy="28" r="3" fill={C.honey} />
    </>
  ),
  explorer: () => (
    <>
      <circle cx="32" cy="22" r="8" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="32" cy="15" rx="13" ry="3" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <path d="M23 14 L26 8 H38 L41 14 Z" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <path d="M20 52 L22 33 Q32 30 42 33 L44 52 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
};
