import { getPaletteColor, tintColor } from './palette';

interface FallbackBeastSvgProps {
  beastId: string;
  locked?: boolean;
  mythic?: boolean;
  sizePx?: number;
  ariaLabel?: string;
}

export function FallbackBeastSvg({
  beastId,
  locked = false,
  mythic = false,
  sizePx = 96,
  ariaLabel,
}: FallbackBeastSvgProps) {
  const ink = getPaletteColor('ink');
  const cream = getPaletteColor('cream');
  const sand = getPaletteColor('sand');
  const honey = getPaletteColor('honey');
  const terracotta = getPaletteColor('terracotta');
  const terracottaLight = getPaletteColor('terracotta-light');
  const leaf = getPaletteColor('leaf');
  const bark = getPaletteColor('bark');
  const lagoon = getPaletteColor('lagoon');
  const lagoonLight = getPaletteColor('lagoon-light');
  const brick = getPaletteColor('brick');
  const plumLight = getPaletteColor('plum-light');
  const parchment = getPaletteColor('parchment');
  const mist = getPaletteColor('mist');
  const base700 = getPaletteColor('base-700');

  const darkFill = ink;
  const darkMid = base700;
  const lockStroke = mist;

  const pedestalFill = mythic && !locked ? honey : lagoon;
  const pedestalRim = mythic ? honey : locked ? mist : ink;

  const renderBody = () => {
    if (locked) {
      switch (beastId) {
        case 'parrot':
          return (
            <g stroke={lockStroke} strokeWidth="2.5" strokeLinejoin="round">
              <path d="M52 24 C66 24 72 35 70 48 C68 62 60 76 48 80 L44 64 C38 52 40 28 52 24 Z" fill={darkFill} />
              <path d="M70 36 C78 36 80 44 73 48" fill={darkMid} />
              <path d="M42 48 C32 42 30 58 43 62 Z" fill={darkMid} />
            </g>
          );
        case 'otter':
          return (
            <g stroke={lockStroke} strokeWidth="2.5" strokeLinejoin="round">
              <ellipse cx="50" cy="60" rx="16" ry="20" fill={darkFill} />
              <circle cx="50" cy="36" r="16" fill={darkFill} />
              <circle cx="36" cy="28" r="5" fill={darkMid} />
              <circle cx="64" cy="28" r="5" fill={darkMid} />
              <circle cx="68" cy="54" r="7" fill={darkMid} />
            </g>
          );
        case 'fennec':
          return (
            <g stroke={lockStroke} strokeWidth="2.5" strokeLinejoin="round">
              <polygon points="24,14 44,32 32,44" fill={darkMid} />
              <polygon points="76,14 56,32 68,44" fill={darkMid} />
              <ellipse cx="50" cy="66" rx="15" ry="15" fill={darkFill} />
              <circle cx="50" cy="42" r="16" fill={darkFill} />
            </g>
          );
        case 'hawk':
          return (
            <g stroke={lockStroke} strokeWidth="2.5" strokeLinejoin="round">
              <path d="M20 42 L40 48 L40 66 L22 58 Z" fill={darkMid} />
              <path d="M80 42 L60 48 L60 66 L78 58 Z" fill={darkMid} />
              <ellipse cx="50" cy="60" rx="14" ry="19" fill={darkFill} />
              <circle cx="50" cy="36" r="14" fill={darkFill} />
            </g>
          );
        case 'griffin':
          return (
            <g stroke={lockStroke} strokeWidth="2.5" strokeLinejoin="round">
              <path d="M22 36 C28 32 38 42 40 58 L26 60 Z" fill={darkMid} />
              <path d="M78 36 C72 32 62 42 60 58 L74 60 Z" fill={darkMid} />
              <ellipse cx="50" cy="62" rx="15" ry="17" fill={darkFill} />
              <circle cx="50" cy="37" r="15" fill={darkFill} />
              <path d="M36 25 Q50 18 64 25" fill="none" />
            </g>
          );
        case 'phoenix':
          return (
            <g stroke={lockStroke} strokeWidth="2.5" strokeLinejoin="round">
              <circle cx="50" cy="36" r="22" fill="none" strokeDasharray="5 4" />
              <path d="M34 78 L42 60 L58 60 L66 78 L50 72 Z" fill={darkMid} />
              <ellipse cx="50" cy="58" rx="13" ry="16" fill={darkFill} />
              <circle cx="50" cy="36" r="14" fill={darkFill} />
            </g>
          );
        case 'dragon':
          return (
            <g stroke={lockStroke} strokeWidth="2.5" strokeLinejoin="round">
              <polygon points="36,16 42,30 32,30" fill={darkMid} />
              <polygon points="64,16 58,30 68,30" fill={darkMid} />
              <polygon points="22,42 38,48 34,62" fill={darkMid} />
              <polygon points="78,42 62,48 66,62" fill={darkMid} />
              <ellipse cx="50" cy="62" rx="16" ry="17" fill={darkFill} />
              <circle cx="50" cy="39" r="15" fill={darkFill} />
            </g>
          );
        default:
          return (
            <g stroke={lockStroke} strokeWidth="2.5" strokeLinejoin="round">
              <polygon points="30,18 42,32 28,40" fill={darkMid} />
              <polygon points="70,18 58,32 72,40" fill={darkMid} />
              <ellipse cx="50" cy="64" rx="16" ry="16" fill={darkFill} />
              <circle cx="50" cy="40" r="16" fill={darkFill} />
            </g>
          );
      }
    }

    switch (beastId) {
      case 'parrot':
        return (
          <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M40 50 C28 42 26 62 40 66 Z" fill={lagoon} />
            <ellipse cx="52" cy="60" rx="14" ry="18" fill={brick} />
            <path d="M58 52 C68 50 70 68 56 72 Z" fill={honey} />
            <circle cx="50" cy="36" r="15" fill={brick} />
            <ellipse cx="55" cy="37" rx="9" ry="8" fill={cream} />
            <path d="M62 34 C74 34 75 45 64 47 Z" fill={sand} />
            <path d="M36 33 Q50 20 63 32" fill="none" strokeWidth="3.5" />
            <circle cx="36" cy="35" r="5" fill={sand} />
            <circle cx="54" cy="35" r="3" fill={ink} />
            <circle cx="55" cy="34" r="1" fill={cream} stroke="none" />
          </g>
        );
      case 'otter':
        return (
          <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
            <ellipse cx="50" cy="60" rx="15" ry="18" fill={bark} />
            <ellipse cx="50" cy="62" rx="9" ry="12" fill={cream} stroke="none" />
            <circle cx="36" cy="28" r="5" fill={bark} />
            <circle cx="64" cy="28" r="5" fill={bark} />
            <circle cx="50" cy="38" r="16" fill={bark} />
            <ellipse cx="50" cy="42" rx="10" ry="7" fill={cream} stroke="none" />
            <rect x="37" y="25" width="26" height="8" rx="4" fill={lagoonLight} stroke={lagoon} />
            <circle cx="43" cy="37" r="2.8" fill={ink} />
            <circle cx="57" cy="37" r="2.8" fill={ink} />
            <circle cx="44" cy="36" r="1" fill={cream} stroke="none" />
            <circle cx="58" cy="36" r="1" fill={cream} stroke="none" />
            <circle cx="69" cy="54" r="7" fill={honey} />
          </g>
        );
      case 'fennec':
        return (
          <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
            <polygon points="20,12 43,32 30,44" fill={sand} />
            <polygon points="24,18 40,32 32,40" fill={terracottaLight} stroke="none" />
            <polygon points="80,12 57,32 70,44" fill={sand} />
            <polygon points="76,18 60,32 68,40" fill={terracottaLight} stroke="none" />
            <ellipse cx="50" cy="64" rx="14" ry="15" fill={sand} />
            <path d="M36 52 Q50 58 64 52 L60 62 Q50 66 40 62 Z" fill={honey} />
            <circle cx="50" cy="41" r="15" fill={parchment} />
            <circle cx="42" cy="28" r="5" fill={lagoonLight} />
            <circle cx="58" cy="28" r="5" fill={lagoonLight} />
            <circle cx="43" cy="40" r="2.8" fill={ink} />
            <circle cx="57" cy="40" r="2.8" fill={ink} />
            <polygon points="48,45 52,45 50,48" fill={ink} />
          </g>
        );
      case 'hawk':
        return (
          <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M18 44 L40 48 L40 66 L22 60 Z" fill={bark} />
            <path d="M82 44 L60 48 L60 66 L78 60 Z" fill={bark} />
            <ellipse cx="50" cy="61" rx="14" ry="17" fill={bark} />
            <ellipse cx="50" cy="62" rx="8" ry="11" fill={cream} stroke="none" />
            <circle cx="50" cy="36" r="14" fill={honey} />
            <path d="M37 31 Q50 22 63 31 Z" fill={bark} />
            <polygon points="46,39 54,39 50,46" fill={sand} />
            <circle cx="44" cy="36" r="2.5" fill={ink} />
            <circle cx="56" cy="36" r="2.5" fill={ink} />
          </g>
        );
      case 'griffin':
        return (
          <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M20 34 C30 30 38 42 40 58 L24 60 Z" fill={plumLight} />
            <path d="M80 34 C70 30 62 42 60 58 L76 60 Z" fill={plumLight} />
            <ellipse cx="50" cy="62" rx="15" ry="16" fill={sand} />
            <circle cx="50" cy="37" r="15" fill={cream} />
            <path d="M36 27 Q50 18 64 27" fill="none" stroke={leaf} strokeWidth="4" />
            <polygon points="46,40 54,40 50,47" fill={honey} />
            <circle cx="44" cy="36" r="2.8" fill={ink} />
            <circle cx="56" cy="36" r="2.8" fill={ink} />
          </g>
        );
      case 'phoenix':
        return (
          <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
            <circle cx="50" cy="36" r="21" fill="none" stroke={honey} strokeWidth="3.5" />
            <path d="M30 76 L42 58 L58 58 L70 76 L50 70 Z" fill={terracotta} />
            <ellipse cx="50" cy="58" rx="13" ry="16" fill={brick} />
            <circle cx="50" cy="36" r="14" fill={honey} />
            <polygon points="44,23 50,11 56,23" fill={terracotta} />
            <polygon points="47,39 53,39 50,45" fill={sand} />
            <circle cx="44" cy="35" r="2.6" fill={ink} />
            <circle cx="56" cy="35" r="2.6" fill={ink} />
          </g>
        );
      case 'dragon':
        return (
          <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
            <polygon points="35,14 42,29 31,29" fill={plumLight} />
            <polygon points="65,14 58,29 69,29" fill={plumLight} />
            <polygon points="20,42 38,48 34,64" fill={plumLight} />
            <polygon points="80,42 62,48 66,64" fill={plumLight} />
            <ellipse cx="50" cy="61" rx="16" ry="16" fill={lagoon} />
            <circle cx="50" cy="39" r="15" fill={lagoon} />
            <ellipse cx="50" cy="43" rx="10" ry="7" fill={tintColor('lagoon', 0.35)} stroke="none" />
            <circle cx="43" cy="37" r="2.8" fill={ink} />
            <circle cx="57" cy="37" r="2.8" fill={ink} />
            <circle cx="50" cy="55" r="4" fill={honey} />
          </g>
        );
      default:
        // Rusty the Forest Fox
        return (
          <g stroke={ink} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M62 66 C78 64 80 78 60 79 Z" fill={terracotta} />
            <ellipse cx="50" cy="63" rx="15" ry="16" fill={terracotta} />
            <ellipse cx="50" cy="64" rx="8" ry="10" fill={cream} stroke="none" />
            <path d="M36 51 Q50 58 64 51 L60 58 Q50 63 40 58 Z" fill={leaf} />
            <polygon points="30,17 43,31 28,39" fill={terracotta} />
            <polygon points="30,17 36,24 29,27" fill={ink} stroke="none" />
            <polygon points="70,17 57,31 72,39" fill={terracotta} />
            <polygon points="70,17 64,24 71,27" fill={ink} stroke="none" />
            <circle cx="50" cy="39" r="16" fill={terracotta} />
            <ellipse cx="50" cy="44" rx="11" ry="7" fill={cream} stroke="none" />
            <rect x="37" y="25" width="11" height="6" rx="2" fill={sand} />
            <rect x="52" y="25" width="11" height="6" rx="2" fill={sand} />
            <circle cx="43" cy="39" r="2.8" fill={ink} />
            <circle cx="57" cy="39" r="2.8" fill={ink} />
            <circle cx="44" cy="38" r="1" fill={cream} stroke="none" />
            <circle cx="58" cy="38" r="1" fill={cream} stroke="none" />
            <polygon points="48,44 52,44 50,47" fill={ink} />
          </g>
        );
    }
  };

  return (
    <svg
      width={sizePx}
      height={sizePx}
      viewBox="0 0 100 100"
      role="img"
      aria-label={ariaLabel ?? `Ilustrasi ${beastId}`}
      className="beast-fallback-svg"
    >
      <ellipse
        cx="50"
        cy="82"
        rx="28"
        ry="8"
        fill={pedestalFill}
        stroke={pedestalRim}
        strokeWidth="2.5"
      />
      {renderBody()}
    </svg>
  );
}

export function getFallbackBeastHeadSvgDataUrl(beastId: string): string {
  const ink = getPaletteColor('ink');
  const cream = getPaletteColor('cream');
  const sand = getPaletteColor('sand');
  const honey = getPaletteColor('honey');
  const terracotta = getPaletteColor('terracotta');
  const leaf = getPaletteColor('leaf');
  const bark = getPaletteColor('bark');
  const lagoon = getPaletteColor('lagoon');
  const plumLight = getPaletteColor('plum-light');
  const parchment = getPaletteColor('parchment');

  let inner = '';
  switch (beastId) {
    case 'parrot':
      inner = `
        <circle cx="50" cy="50" r="24" fill="${honey}" stroke="${ink}" stroke-width="2.5"/>
        <path d="M42 22 C48 18 56 18 54 28 Z" fill="${leaf}" stroke="${ink}" stroke-width="2"/>
        <path d="M50 44 C66 44 68 56 54 62 L48 54 Z" fill="${terracotta}" stroke="${ink}" stroke-width="2"/>
        <path d="M48 48 C36 48 38 60 52 58 Z" fill="${ink}"/>
        <path d="M30 46 Q50 32 70 46" fill="none" stroke="${bark}" stroke-width="3"/>
        <rect x="25" y="44" width="7" height="12" rx="3" fill="${sand}" stroke="${ink}" stroke-width="2"/>
        <rect x="68" y="44" width="7" height="12" rx="3" fill="${sand}" stroke="${ink}" stroke-width="2"/>
        <circle cx="43" cy="46" r="3" fill="${ink}"/>
        <circle cx="57" cy="46" r="3" fill="${ink}"/>
      `;
      break;
    case 'otter':
      inner = `
        <circle cx="50" cy="52" r="25" fill="${bark}" stroke="${ink}" stroke-width="2.5"/>
        <circle cx="28" cy="38" r="6" fill="${bark}" stroke="${ink}" stroke-width="2"/>
        <circle cx="72" cy="38" r="6" fill="${bark}" stroke="${ink}" stroke-width="2"/>
        <ellipse cx="50" cy="58" rx="14" ry="10" fill="${cream}" stroke="${ink}" stroke-width="2"/>
        <ellipse cx="50" cy="54" rx="5" ry="3.5" fill="${ink}"/>
        <rect x="32" y="38" width="36" height="10" rx="5" fill="${lagoon}" stroke="${ink}" stroke-width="2"/>
        <circle cx="42" cy="48" r="3" fill="${ink}"/>
        <circle cx="58" cy="48" r="3" fill="${ink}"/>
      `;
      break;
    case 'fennec':
      inner = `
        <polygon points="20,16 46,38 28,52" fill="${sand}" stroke="${ink}" stroke-width="2.5"/>
        <polygon points="28,24 44,38 34,48" fill="${terracotta}" stroke="none"/>
        <polygon points="80,16 54,38 72,52" fill="${sand}" stroke="${ink}" stroke-width="2.5"/>
        <polygon points="72,24 56,38 66,48" fill="${terracotta}" stroke="none"/>
        <circle cx="50" cy="56" r="23" fill="${parchment}" stroke="${ink}" stroke-width="2.5"/>
        <ellipse cx="50" cy="62" rx="9" ry="6" fill="${sand}" stroke="${ink}" stroke-width="1.5"/>
        <circle cx="50" cy="59" r="3" fill="${ink}"/>
        <circle cx="40" cy="52" r="3.2" fill="${ink}"/>
        <circle cx="60" cy="52" r="3.2" fill="${ink}"/>
        <circle cx="38" cy="40" r="6" fill="${bark}" stroke="${ink}" stroke-width="2"/>
        <circle cx="62" cy="40" r="6" fill="${bark}" stroke="${ink}" stroke-width="2"/>
      `;
      break;
    case 'hawk':
      inner = `
        <circle cx="50" cy="50" r="24" fill="${honey}" stroke="${ink}" stroke-width="2.5"/>
        <path d="M28 44 C28 32 72 32 72 44 Z" fill="${bark}" stroke="${ink}" stroke-width="2"/>
        <polygon points="32,32 30,16 38,28" fill="${terracotta}" stroke="${ink}" stroke-width="1.5"/>
        <polygon points="46,50 54,50 50,66" fill="${sand}" stroke="${ink}" stroke-width="2"/>
        <circle cx="42" cy="46" r="3.2" fill="${ink}"/>
        <circle cx="58" cy="46" r="3.2" fill="${ink}"/>
      `;
      break;
    case 'griffin':
      inner = `
        <circle cx="50" cy="52" r="24" fill="${cream}" stroke="${ink}" stroke-width="2.5"/>
        <path d="M30 36 Q50 24 70 36" fill="none" stroke="${leaf}" stroke-width="5" stroke-linecap="round"/>
        <polygon points="45,52 55,52 50,68" fill="${honey}" stroke="${ink}" stroke-width="2"/>
        <circle cx="42" cy="48" r="3.2" fill="${ink}"/>
        <circle cx="58" cy="48" r="3.2" fill="${ink}"/>
      `;
      break;
    case 'phoenix':
      inner = `
        <circle cx="50" cy="50" r="34" fill="none" stroke="${honey}" stroke-width="4" stroke-dasharray="8 4"/>
        <polygon points="44,22 50,8 56,22" fill="${terracotta}" stroke="${ink}" stroke-width="2"/>
        <circle cx="50" cy="50" r="23" fill="${honey}" stroke="${ink}" stroke-width="2.5"/>
        <polygon points="46,52 54,52 50,64" fill="${sand}" stroke="${ink}" stroke-width="2"/>
        <circle cx="43" cy="48" r="3.2" fill="${ink}"/>
        <circle cx="57" cy="48" r="3.2" fill="${ink}"/>
      `;
      break;
    case 'dragon':
      inner = `
        <polygon points="32,18 42,34 29,34" fill="${plumLight}" stroke="${ink}" stroke-width="2"/>
        <polygon points="68,18 58,34 71,34" fill="${plumLight}" stroke="${ink}" stroke-width="2"/>
        <circle cx="50" cy="52" r="25" fill="${lagoon}" stroke="${ink}" stroke-width="2.5"/>
        <ellipse cx="50" cy="60" rx="12" ry="8" fill="${cream}" stroke="${ink}" stroke-width="1.5"/>
        <circle cx="42" cy="48" r="3.4" fill="${ink}"/>
        <circle cx="58" cy="48" r="3.4" fill="${ink}"/>
      `;
      break;
    default:
      // fox
      inner = `
        <polygon points="26,22 43,38 24,46" fill="${terracotta}" stroke="${ink}" stroke-width="2.5"/>
        <polygon points="26,22 34,30 25,34" fill="${ink}" stroke="none"/>
        <polygon points="74,22 57,38 76,46" fill="${terracotta}" stroke="${ink}" stroke-width="2.5"/>
        <polygon points="74,22 66,30 75,34" fill="${ink}" stroke="none"/>
        <circle cx="50" cy="54" r="25" fill="${terracotta}" stroke="${ink}" stroke-width="2.5"/>
        <ellipse cx="50" cy="62" rx="14" ry="9" fill="${cream}" stroke="none"/>
        <rect x="34" y="38" width="13" height="7" rx="2" fill="${sand}" stroke="${ink}" stroke-width="1.5"/>
        <rect x="53" y="38" width="13" height="7" rx="2" fill="${sand}" stroke="${ink}" stroke-width="1.5"/>
        <circle cx="42" cy="52" r="3.4" fill="${ink}"/>
        <circle cx="58" cy="52" r="3.4" fill="${ink}"/>
        <polygon points="48,60 52,60 50,64" fill="${ink}"/>
      `;
      break;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="256" height="256"><circle cx="50" cy="50" r="48" fill="${cream}"/>${inner}</svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.trim());
}
