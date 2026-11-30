import { C, type PictureDrawFn } from './svgPrimitives';

export const ROME_PICTURES: Record<string, PictureDrawFn> = {
  // 3-1 Classical Roman Architecture
  colosseum: () => (
    <>
      <rect x="8" y="48" width="48" height="6" rx="2" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <path d="M10 48 V20 H54 V48 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <path d="M16 48 V38 A3 3 0 0 1 22 38 V48 M29 48 V38 A3 3 0 0 1 35 38 V48 M42 48 V38 A3 3 0 0 1 48 38 V48" fill={C.base900} stroke={C.ink} strokeWidth="1.6" />
      <path d="M16 32 V25 A3 3 0 0 1 22 25 V32 M29 32 V25 A3 3 0 0 1 35 25 V32 M42 32 V25 A3 3 0 0 1 48 25 V32" fill={C.base900} stroke={C.ink} strokeWidth="1.6" />
      <path d="M40 20 V14 L54 17 V20" fill={C.parchment} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  pillar: () => (
    <>
      <rect x="18" y="10" width="28" height="7" rx="2" fill={C.cream} stroke={C.ink} strokeWidth="2.2" />
      <rect x="23" y="17" width="18" height="30" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <line x1="28" y1="19" x2="28" y2="45" stroke={C.sand} strokeWidth="2" />
      <line x1="36" y1="19" x2="36" y2="45" stroke={C.sand} strokeWidth="2" />
      <rect x="18" y="47" width="28" height="7" rx="2" fill={C.cream} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  arch: () => (
    <>
      <path d="M10 52 V30 A22 22 0 0 1 54 30 V52 H40 V32 A8 8 0 0 0 24 32 V52 Z" fill={C.parchment} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="29,8 35,8 34,20 30,20" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  aqueduct: () => (
    <>
      <rect x="6" y="16" width="52" height="7" fill={C.lagoon} stroke={C.ink} strokeWidth="2" />
      <path d="M8 23 H56 V50 H48 V36 A5 5 0 0 0 38 36 V50 H26 V36 A5 5 0 0 0 16 36 V50 H8 Z" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  monument: () => (
    <>
      <rect x="16" y="46" width="32" height="8" rx="2" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="25,46 28,16 32,9 36,16 39,46" fill={C.cream} stroke={C.ink} strokeWidth="2.2" />
      <line x1="32" y1="16" x2="32" y2="44" stroke={C.sand} strokeWidth="1.8" />
    </>
  ),
  marble: () => (
    <>
      <rect x="12" y="16" width="40" height="32" rx="4" fill={C.white} stroke={C.ink} strokeWidth="2.4" />
      <path d="M14 28 Q26 22 34 32 T50 24" stroke={C.mist} strokeWidth="2" />
      <path d="M18 42 Q32 34 48 44" stroke={C.mistLight} strokeWidth="2.4" />
    </>
  ),
  arena: () => (
    <>
      <ellipse cx="32" cy="34" rx="24" ry="15" fill={C.parchment} stroke={C.ink} strokeWidth="2.4" />
      <ellipse cx="32" cy="34" rx="15" ry="9" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="32" cy="34" rx="9" ry="5" fill={C.terracottaLight} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  gate: () => (
    <>
      <rect x="10" y="14" width="12" height="40" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <rect x="42" y="14" width="12" height="40" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <path d="M22 54 V24 A10 10 0 0 1 42 24 V54 Z" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <line x1="32" y1="14" x2="32" y2="54" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  temple: () => (
    <>
      <polygon points="8,24 32,10 56,24" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <rect x="14" y="24" width="6" height="24" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <rect x="29" y="24" width="6" height="24" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <rect x="44" y="24" width="6" height="24" fill={C.cream} stroke={C.ink} strokeWidth="2" />
      <rect x="8" y="48" width="48" height="6" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  ruins: () => (
    <>
      <rect x="12" y="22" width="10" height="30" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="28,34 38,28 38,52 28,52" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <polygon points="44,40 52,37 52,52 44,52" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <path d="M12 30 Q18 36 22 44" stroke={C.leaf} strokeWidth="2.6" />
      <rect x="8" y="52" width="48" height="4" fill={C.mistDark} />
    </>
  ),

  // 3-2 Imperial History
  emperor: () => (
    <>
      <circle cx="32" cy="30" r="11" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <path d="M16 54 C16 42, 48 42, 48 54 Z" fill={C.plum} stroke={C.ink} strokeWidth="2.2" />
      <path d="M21 20 Q32 10 43 20" stroke={C.leaf} strokeWidth="3.5" />
      <polygon points="27,15 32,9 37,15" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  gladiator: () => (
    <>
      <path d="M18 34 C18 16, 46 16, 46 34 V48 H18 Z" fill={C.mist} stroke={C.ink} strokeWidth="2.4" />
      <path d="M26 16 C28 9, 38 9, 44 18" stroke={C.brick} strokeWidth="4.5" />
      <rect x="23" y="28" width="18" height="12" rx="3" fill={C.base900} stroke={C.ink} strokeWidth="1.8" />
      <line x1="32" y1="28" x2="32" y2="40" stroke={C.mistLight} strokeWidth="2" />
      <line x1="23" y1="34" x2="41" y2="34" stroke={C.mistLight} strokeWidth="2" />
    </>
  ),
  shield: () => (
    <>
      <path d="M14 14 H50 V34 C50 46, 32 54, 32 54 C32 54, 14 46, 14 34 Z" fill={C.brick} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="7" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <line x1="32" y1="14" x2="32" y2="25" stroke={C.honey} strokeWidth="2.5" />
      <line x1="32" y1="39" x2="32" y2="52" stroke={C.honey} strokeWidth="2.5" />
    </>
  ),
  sword: () => (
    <>
      <polygon points="48,10 54,10 54,16 28,42 22,36" fill={C.mistLight} stroke={C.ink} strokeWidth="2.2" />
      <line x1="18" y1="32" x2="32" y2="46" stroke={C.honey} strokeWidth="5" />
      <line x1="18" y1="32" x2="32" y2="46" stroke={C.ink} strokeWidth="2" />
      <line x1="23" y1="41" x2="13" y2="51" stroke={C.bark} strokeWidth="5" />
      <circle cx="12" cy="52" r="3.5" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  armor: () => (
    <>
      <path d="M18 14 H26 Q32 20 38 14 H46 L52 24 L46 32 V52 H18 V32 L12 24 Z" fill={C.mist} stroke={C.ink} strokeWidth="2.4" />
      <path d="M22 28 Q32 34 42 28" stroke={C.honey} strokeWidth="2.8" />
      <line x1="32" y1="20" x2="32" y2="52" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  centurion: () => (
    <>
      <path d="M18 22 C18 10, 46 10, 46 22" stroke={C.brick} strokeWidth="6" />
      <path d="M20 34 C20 20, 44 20, 44 34 V48 H38 V38 H26 V48 H20 Z" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <rect x="26" y="31" width="12" height="5" fill={C.ink} />
    </>
  ),

  // 3-3 Roman Crafts & Trade
  blacksmith: () => (
    <>
      <path d="M12 34 H48 L42 42 H22 Z" fill={C.mistDark} stroke={C.ink} strokeWidth="2.2" />
      <rect x="24" y="42" width="16" height="10" fill={C.base700} stroke={C.ink} strokeWidth="2.2" />
      <rect x="16" y="14" width="16" height="10" rx="2" fill={C.mist} stroke={C.ink} strokeWidth="2" />
      <line x1="24" y1="24" x2="36" y2="34" stroke={C.bark} strokeWidth="3.5" />
    </>
  ),
  sculptor: () => (
    <>
      <rect x="18" y="42" width="22" height="10" fill={C.mist} stroke={C.ink} strokeWidth="2" />
      <circle cx="29" cy="24" r="9" fill={C.white} stroke={C.ink} strokeWidth="2.2" />
      <rect x="23" y="33" width="12" height="9" fill={C.white} stroke={C.ink} strokeWidth="2" />
      <line x1="44" y1="16" x2="54" y2="32" stroke={C.bark} strokeWidth="3.5" />
      <rect x="39" y="12" width="10" height="7" rx="1" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  builder: () => (
    <>
      <rect x="12" y="34" width="20" height="10" fill={C.terracotta} stroke={C.ink} strokeWidth="2" />
      <rect x="32" y="34" width="20" height="10" fill={C.terracotta} stroke={C.ink} strokeWidth="2" />
      <rect x="22" y="24" width="20" height="10" fill={C.brick} stroke={C.ink} strokeWidth="2" />
      <polygon points="36,12 52,18 42,24" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  merchant: () => (
    <>
      <polygon points="10,24 18,12 46,12 54,24" fill={C.brick} stroke={C.ink} strokeWidth="2.2" />
      <rect x="14" y="24" width="36" height="26" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="26" cy="39" r="5" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="38" cy="39" r="5" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  weaver: () => (
    <>
      <rect x="14" y="12" width="36" height="40" rx="2" stroke={C.bark} strokeWidth="4" fill={C.parchment} />
      <line x1="22" y1="14" x2="22" y2="50" stroke={C.ink} strokeWidth="1.6" />
      <line x1="32" y1="14" x2="32" y2="50" stroke={C.ink} strokeWidth="1.6" />
      <line x1="42" y1="14" x2="42" y2="50" stroke={C.ink} strokeWidth="1.6" />
      <rect x="14" y="24" width="36" height="6" fill={C.plum} stroke={C.ink} strokeWidth="1.8" />
      <rect x="14" y="34" width="36" height="6" fill={C.terracotta} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  pottery: () => (
    <>
      <path d="M24 14 H40 L37 22 C45 27, 46 46, 36 52 H28 C18 46, 19 27, 27 22 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2.4" />
      <path d="M24 19 C16 19, 16 30, 23 30" stroke={C.ink} strokeWidth="2.4" />
      <path d="M40 19 C48 19, 48 30, 41 30" stroke={C.ink} strokeWidth="2.4" />
      <line x1="22" y1="36" x2="42" y2="36" stroke={C.honey} strokeWidth="2.5" />
    </>
  ),
  stone: () => (
    <>
      <polygon points="12,38 22,18 44,16 54,34 46,48 18,48" fill={C.mist} stroke={C.ink} strokeWidth="2.4" />
      <polyline points="22,18 32,32 46,48" stroke={C.mistDark} strokeWidth="2" />
      <line x1="32" y1="32" x2="54" y2="34" stroke={C.mistDark} strokeWidth="2" />
    </>
  ),
  chisel: () => (
    <>
      <polygon points="12,50 18,40 24,46" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <rect x="25" y="20" width="8" height="28" transform="rotate(45 29 34)" fill={C.mist} stroke={C.ink} strokeWidth="2" />
      <rect x="40" y="10" width="12" height="16" rx="3" transform="rotate(45 46 18)" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  workshop: () => (
    <>
      <rect x="10" y="34" width="44" height="7" rx="2" fill={C.barkLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="14" y="41" width="6" height="13" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <rect x="44" y="41" width="6" height="13" fill={C.bark} stroke={C.ink} strokeWidth="2" />
      <rect x="18" y="20" width="12" height="14" fill={C.mist} stroke={C.ink} strokeWidth="2" />
      <circle cx="42" cy="25" r="7" fill={C.honey} stroke={C.ink} strokeWidth="2" />
    </>
  ),

  // 3-4 Roman Urban Life
  plaza: () => (
    <>
      <polygon points="8,48 20,24 44,24 56,48" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <line x1="16" y1="34" x2="48" y2="34" stroke={C.barkLight} strokeWidth="1.8" />
      <rect x="28" y="12" width="8" height="20" fill={C.cream} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  boulevard: () => (
    <>
      <polygon points="24,14 40,14 54,54 10,54" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <rect x="10" y="18" width="6" height="26" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
      <rect x="48" y="18" width="6" height="26" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
      <line x1="32" y1="18" x2="32" y2="50" stroke={C.cream} strokeWidth="2" strokeDasharray="5 4" />
    </>
  ),
  fountain: () => (
    <>
      <ellipse cx="32" cy="48" rx="22" ry="6" fill={C.mistLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="28" y="28" width="8" height="20" fill={C.mist} stroke={C.ink} strokeWidth="2" />
      <path d="M32 14 C24 14, 18 22, 16 34 M32 14 C40 14, 46 22, 48 34" stroke={C.lagoon} strokeWidth="3.2" />
      <ellipse cx="32" cy="48" rx="16" ry="3.5" fill={C.lagoonLight} />
    </>
  ),
  bathhouse: () => (
    <>
      <path d="M12 24 V14 H52 V24" stroke={C.ink} strokeWidth="2.2" fill={C.sand} />
      <rect x="12" y="34" width="40" height="18" rx="3" fill={C.lagoon} stroke={C.ink} strokeWidth="2.2" />
      <path d="M22 30 Q20 25 23 21 M32 30 Q30 25 33 21 M42 30 Q40 25 43 21" stroke={C.white} strokeWidth="2.2" />
    </>
  ),
  stadium: () => (
    <>
      <ellipse cx="32" cy="32" rx="24" ry="16" fill={C.mistLight} stroke={C.ink} strokeWidth="2.4" />
      <ellipse cx="32" cy="32" rx="16" ry="9" fill={C.leaf} stroke={C.ink} strokeWidth="2" />
      <ellipse cx="32" cy="32" rx="11" ry="5" stroke={C.sand} strokeWidth="2" />
    </>
  ),
  wall: () => (
    <>
      <rect x="10" y="20" width="44" height="32" fill={C.terracottaLight} stroke={C.ink} strokeWidth="2.2" />
      <rect x="10" y="13" width="10" height="7" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <rect x="27" y="13" width="10" height="7" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <rect x="44" y="13" width="10" height="7" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <line x1="10" y1="31" x2="54" y2="31" stroke={C.ink} strokeWidth="1.8" />
      <line x1="10" y1="42" x2="54" y2="42" stroke={C.ink} strokeWidth="1.8" />
      <line x1="32" y1="20" x2="32" y2="31" stroke={C.ink} strokeWidth="1.8" />
      <line x1="22" y1="31" x2="22" y2="42" stroke={C.ink} strokeWidth="1.8" />
      <line x1="42" y1="31" x2="42" y2="42" stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  road: () => (
    <>
      <polygon points="22,12 42,12 56,54 8,54" fill={C.mistDark} stroke={C.ink} strokeWidth="2.4" />
      <ellipse cx="26" cy="46" rx="7" ry="4" fill={C.mist} stroke={C.ink} strokeWidth="1.6" />
      <ellipse cx="40" cy="44" rx="6" ry="4" fill={C.mist} stroke={C.ink} strokeWidth="1.6" />
      <ellipse cx="32" cy="32" rx="6" ry="3.5" fill={C.mist} stroke={C.ink} strokeWidth="1.6" />
      <ellipse cx="32" cy="21" rx="5" ry="3" fill={C.mist} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),

  // 3-6 Classical Science & Inventions
  sundial: () => (
    <>
      <ellipse cx="32" cy="42" rx="22" ry="10" fill={C.parchment} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="32,16 32,40 44,40" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <line x1="16" y1="42" x2="22" y2="42" stroke={C.ink} strokeWidth="2" />
      <line x1="42" y1="42" x2="48" y2="42" stroke={C.ink} strokeWidth="2" />
    </>
  ),
  lever: () => (
    <>
      <polygon points="26,48 32,34 38,48" fill={C.bark} stroke={C.ink} strokeWidth="2.2" />
      <line x1="10" y1="42" x2="54" y2="26" stroke={C.honey} strokeWidth="5" />
      <line x1="10" y1="42" x2="54" y2="26" stroke={C.ink} strokeWidth="2" />
      <rect x="10" y="31" width="12" height="10" rx="2" fill={C.mistDark} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  wheel: () => (
    <>
      <circle cx="32" cy="32" r="20" stroke={C.bark} strokeWidth="5" />
      <circle cx="32" cy="32" r="20" stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="32" r="5" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <line x1="32" y1="12" x2="32" y2="52" stroke={C.bark} strokeWidth="2.5" />
      <line x1="12" y1="32" x2="52" y2="32" stroke={C.bark} strokeWidth="2.5" />
      <line x1="18" y1="18" x2="46" y2="46" stroke={C.bark} strokeWidth="2.5" />
      <line x1="46" y1="18" x2="18" y2="46" stroke={C.bark} strokeWidth="2.5" />
    </>
  ),
  pulley: () => (
    <>
      <line x1="32" y1="8" x2="32" y2="16" stroke={C.ink} strokeWidth="3" />
      <circle cx="32" cy="24" r="9" fill={C.mist} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="24" r="3" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
      <line x1="23" y1="24" x2="23" y2="48" stroke={C.sand} strokeWidth="3" />
      <line x1="41" y1="24" x2="41" y2="54" stroke={C.sand} strokeWidth="3" />
      <rect x="17" y="44" width="12" height="10" rx="2" fill={C.bark} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  gear: () => (
    <>
      <circle cx="32" cy="32" r="14" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <rect x="29" y="10" width="6" height="8" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <rect x="29" y="46" width="6" height="8" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <rect x="10" y="29" width="8" height="6" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <rect x="46" y="29" width="8" height="6" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <circle cx="32" cy="32" r="6" fill={C.cream} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  bronze: () => (
    <>
      <polygon points="16,24 48,24 54,44 10,44" fill={C.honeyDark} stroke={C.ink} strokeWidth="2.4" />
      <polygon points="20,24 44,24 46,34 18,34" fill={C.honey} stroke={C.ink} strokeWidth="1.8" />
      <line x1="24" y1="29" x2="40" y2="29" stroke={C.cream} strokeWidth="2" />
    </>
  ),
  paved: () => (
    <>
      <rect x="10" y="16" width="20" height="14" rx="2" fill={C.mist} stroke={C.ink} strokeWidth="2" />
      <rect x="34" y="16" width="20" height="14" rx="2" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <rect x="10" y="34" width="14" height="14" rx="2" fill={C.mistLight} stroke={C.ink} strokeWidth="2" />
      <rect x="28" y="34" width="26" height="14" rx="2" fill={C.mist} stroke={C.ink} strokeWidth="2" />
    </>
  ),

  // 3-7 Mythology & Classical Drama
  hero: () => (
    <>
      <polygon points="20,22 44,22 50,52 14,52" fill={C.brick} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="32" cy="18" r="8" fill={C.sand} stroke={C.ink} strokeWidth="2.2" />
      <path d="M26 30 H38 L35 46 H29 Z" fill={C.honey} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  theater: () => (
    <>
      <path d="M10 46 A22 22 0 0 1 54 46" stroke={C.sand} strokeWidth="8" />
      <path d="M10 46 A22 22 0 0 1 54 46" stroke={C.ink} strokeWidth="2" />
      <path d="M18 46 A14 14 0 0 1 46 46" stroke={C.parchment} strokeWidth="6" />
      <path d="M18 46 A14 14 0 0 1 46 46" stroke={C.ink} strokeWidth="1.8" />
      <rect x="22" y="46" width="20" height="6" fill={C.terracotta} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  lyre: () => (
    <>
      <path d="M20 14 C14 26, 18 44, 32 48 C46 44, 50 26, 44 14" stroke={C.honey} strokeWidth="4.5" />
      <path d="M20 14 C14 26, 18 44, 32 48 C46 44, 50 26, 44 14" stroke={C.ink} strokeWidth="2" />
      <line x1="18" y1="16" x2="46" y2="16" stroke={C.bark} strokeWidth="3.5" />
      <line x1="27" y1="18" x2="27" y2="46" stroke={C.ink} strokeWidth="1.6" />
      <line x1="32" y1="18" x2="32" y2="48" stroke={C.ink} strokeWidth="1.6" />
      <line x1="37" y1="18" x2="37" y2="46" stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  chorus: () => (
    <>
      <circle cx="18" cy="24" r="6" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <path d="M11 48 C11 35, 25 35, 25 48 Z" fill={C.plum} stroke={C.ink} strokeWidth="2" />
      <circle cx="46" cy="24" r="6" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <path d="M39 48 C39 35, 53 35, 53 48 Z" fill={C.plum} stroke={C.ink} strokeWidth="2" />
      <circle cx="32" cy="21" r="7" fill={C.cream} stroke={C.ink} strokeWidth="2.2" />
      <path d="M23 50 C23 34, 41 34, 41 50 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  mask: () => (
    <>
      <path d="M16 14 H48 V32 C48 45, 32 52, 32 52 C32 52, 16 45, 16 32 Z" fill={C.cream} stroke={C.ink} strokeWidth="2.4" />
      <ellipse cx="25" cy="27" rx="3.5" ry="2.5" fill={C.ink} />
      <ellipse cx="39" cy="27" rx="3.5" ry="2.5" fill={C.ink} />
      <path d="M24 37 Q32 45 40 37" stroke={C.brick} strokeWidth="2.8" />
    </>
  ),

  // 3-8 Imperial Banquets & Triumphs
  banquet: () => (
    <>
      <rect x="8" y="34" width="48" height="7" rx="2" fill={C.barkLight} stroke={C.ink} strokeWidth="2.2" />
      <line x1="16" y1="41" x2="16" y2="52" stroke={C.bark} strokeWidth="3.5" />
      <line x1="48" y1="41" x2="48" y2="52" stroke={C.bark} strokeWidth="3.5" />
      <ellipse cx="32" cy="30" rx="10" ry="5" fill={C.honey} stroke={C.ink} strokeWidth="2" />
      <path d="M15 24 H21 L19 34 H17 Z" fill={C.plum} stroke={C.ink} strokeWidth="1.6" />
      <path d="M43 24 H49 L47 34 H45 Z" fill={C.plum} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  chariot: () => (
    <>
      <path d="M16 18 H44 L40 38 H16 Z" fill={C.terracotta} stroke={C.ink} strokeWidth="2.2" />
      <line x1="42" y1="32" x2="56" y2="28" stroke={C.bark} strokeWidth="3" />
      <circle cx="28" cy="42" r="10" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="28" cy="42" r="3" fill={C.ink} />
    </>
  ),
  laurel: () => (
    <>
      <path d="M28 50 C14 44, 12 22, 24 14" stroke={C.leafDark} strokeWidth="3.2" />
      <path d="M36 50 C50 44, 52 22, 40 14" stroke={C.leafDark} strokeWidth="3.2" />
      <ellipse cx="16" cy="32" rx="5" ry="3" transform="rotate(-30 16 32)" fill={C.leaf} stroke={C.ink} strokeWidth="1.6" />
      <ellipse cx="20" cy="21" rx="5" ry="3" transform="rotate(-10 20 21)" fill={C.leaf} stroke={C.ink} strokeWidth="1.6" />
      <ellipse cx="48" cy="32" rx="5" ry="3" transform="rotate(30 48 32)" fill={C.leaf} stroke={C.ink} strokeWidth="1.6" />
      <ellipse cx="44" cy="21" rx="5" ry="3" transform="rotate(10 44 21)" fill={C.leaf} stroke={C.ink} strokeWidth="1.6" />
    </>
  ),
  crown: () => (
    <>
      <polygon points="10,46 12,20 23,32 32,14 41,32 52,20 54,46" fill={C.honey} stroke={C.ink} strokeWidth="2.4" />
      <rect x="10" y="42" width="44" height="8" rx="2" fill={C.honeyDark} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="32" cy="31" r="3" fill={C.brick} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  horn: () => (
    <>
      <path d="M12 42 C24 44, 42 36, 48 16 L54 20 C48 44, 28 52, 12 46 Z" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <ellipse cx="51" cy="18" rx="4" ry="7" transform="rotate(25 51 18)" fill={C.sand} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  toast: () => (
    <>
      <path d="M14 20 H26 L23 34 H17 Z" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <line x1="20" y1="34" x2="20" y2="48" stroke={C.ink} strokeWidth="2.4" />
      <line x1="14" y1="48" x2="26" y2="48" stroke={C.ink} strokeWidth="2.4" />
      <path d="M38 20 H50 L47 34 H41 Z" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <line x1="44" y1="34" x2="44" y2="48" stroke={C.ink} strokeWidth="2.4" />
      <line x1="38" y1="48" x2="50" y2="48" stroke={C.ink} strokeWidth="2.4" />
      <line x1="32" y1="10" x2="32" y2="16" stroke={C.terracotta} strokeWidth="2.4" />
    </>
  ),

  // 3-9 Mosaics, Statues & Artifacts
  mosaic: () => (
    <>
      <rect x="12" y="12" width="40" height="40" rx="3" fill={C.cream} stroke={C.ink} strokeWidth="2.4" />
      <rect x="16" y="16" width="10" height="10" fill={C.terracotta} stroke={C.ink} strokeWidth="1.5" />
      <rect x="27" y="16" width="10" height="10" fill={C.honey} stroke={C.ink} strokeWidth="1.5" />
      <rect x="38" y="16" width="10" height="10" fill={C.lagoon} stroke={C.ink} strokeWidth="1.5" />
      <rect x="16" y="27" width="10" height="10" fill={C.lagoon} stroke={C.ink} strokeWidth="1.5" />
      <rect x="27" y="27" width="10" height="10" fill={C.plum} stroke={C.ink} strokeWidth="1.5" />
      <rect x="38" y="27" width="10" height="10" fill={C.honey} stroke={C.ink} strokeWidth="1.5" />
      <rect x="16" y="38" width="10" height="10" fill={C.honey} stroke={C.ink} strokeWidth="1.5" />
      <rect x="27" y="38" width="10" height="10" fill={C.terracotta} stroke={C.ink} strokeWidth="1.5" />
      <rect x="38" y="38" width="10" height="10" fill={C.leaf} stroke={C.ink} strokeWidth="1.5" />
    </>
  ),
  statue: () => (
    <>
      <rect x="18" y="42" width="28" height="12" fill={C.mist} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="32" cy="17" r="7" fill={C.white} stroke={C.ink} strokeWidth="2.2" />
      <path d="M22 42 L24 25 H40 L42 42 Z" fill={C.white} stroke={C.ink} strokeWidth="2.2" />
    </>
  ),
  carving: () => (
    <>
      <rect x="14" y="14" width="36" height="36" rx="4" fill={C.sand} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="32" cy="32" r="10" stroke={C.bark} strokeWidth="3" fill={C.parchment} />
      <polygon points="32,24 37,35 27,35" fill={C.bark} />
    </>
  ),
  fresco: () => (
    <>
      <path d="M12 52 V28 A20 20 0 0 1 52 28 V52 Z" fill={C.terracottaLight} stroke={C.ink} strokeWidth="2.4" />
      <circle cx="24" cy="24" r="5" fill={C.honey} stroke={C.ink} strokeWidth="1.6" />
      <path d="M16 50 L28 32 L38 42 L48 34 L50 50 Z" fill={C.leaf} stroke={C.ink} strokeWidth="1.8" />
    </>
  ),
  gallery: () => (
    <>
      <rect x="8" y="14" width="48" height="36" fill={C.parchment} stroke={C.ink} strokeWidth="2.2" />
      <rect x="13" y="20" width="14" height="18" fill={C.lagoonLight} stroke={C.bark} strokeWidth="2.4" />
      <rect x="37" y="20" width="14" height="18" fill={C.terracottaLight} stroke={C.bark} strokeWidth="2.4" />
    </>
  ),
  ornament: () => (
    <>
      <polygon points="32,10 42,24 54,32 42,40 32,54 22,40 10,32 22,24" fill={C.honey} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="32" cy="32" r="7" fill={C.plum} stroke={C.ink} strokeWidth="2" />
    </>
  ),
  canvas: () => (
    <>
      <line x1="22" y1="42" x2="14" y2="54" stroke={C.bark} strokeWidth="3" />
      <line x1="42" y1="42" x2="50" y2="54" stroke={C.bark} strokeWidth="3" />
      <rect x="14" y="12" width="36" height="30" rx="2" fill={C.white} stroke={C.bark} strokeWidth="3" />
      <circle cx="26" cy="23" r="4" fill={C.honey} />
      <polygon points="18,38 30,24 44,38" fill={C.lagoon} />
    </>
  ),
  relief: () => (
    <>
      <rect x="12" y="14" width="40" height="36" rx="3" fill={C.mistLight} stroke={C.ink} strokeWidth="2.4" />
      <rect x="20" y="22" width="10" height="20" rx="2" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <circle cx="40" cy="28" r="6" fill={C.sand} stroke={C.ink} strokeWidth="2" />
      <rect x="36" y="34" width="8" height="10" fill={C.sand} stroke={C.ink} strokeWidth="2" />
    </>
  ),
};
