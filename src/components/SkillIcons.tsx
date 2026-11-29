import type { SkillIconKey } from '../skills/skillsConfig';

export function SkillIcon({
  iconKey,
  size = 18,
}: {
  iconKey: SkillIconKey;
  size?: number;
}) {
  const base = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };

  switch (iconKey) {
    case 'trail':
      return (
        <svg {...base}>
          <circle cx="6" cy="18" r="2.2" fill="currentColor" />
          <circle cx="12" cy="12" r="2.2" />
          <circle cx="18" cy="6" r="2.2" fill="currentColor" />
          <path d="M8 16l2.5-2.5M14 10l2.5-2.5" />
        </svg>
      );
    case 'nose':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15 9 13.2 14.2 8.5 15.5 10.5 10.2 15 9" fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'echo':
      return (
        <svg {...base}>
          <polygon points="10 6 6 9.5 3 9.5 3 14.5 6 14.5 10 18 10 6" fill="currentColor" fillOpacity="0.2" />
          <path d="M14.5 8.5a4.5 4.5 0 0 1 0 7" />
          <path d="M18 5.5a8.5 8.5 0 0 1 0 13" />
        </svg>
      );
    case 'warmup':
      return (
        <svg {...base}>
          <rect x="4" y="4" width="12" height="15" rx="2" fill="currentColor" fillOpacity="0.16" />
          <path d="M9 8h4M9 12h4" />
          <path d="M16 7h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9" />
        </svg>
      );
    case 'coin':
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.2" />
          <circle cx="12" cy="12" r="5" />
          <path d="M12 9v6" />
        </svg>
      );
    case 'sieve':
      return (
        <svg {...base}>
          <polygon points="3 5 21 5 14 13 14 19 10 21 10 13 3 5" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
    case 'ears':
      return (
        <svg {...base}>
          <path d="M6 12a6 6 0 0 1 12 0c0 3-2 5-3 6.5-.5.8-1 2-2.5 2S10 19 10 17.5" />
          <path d="M10 12a2.5 2.5 0 0 1 5 0c0 1.5-1 2.2-1.5 3" />
        </svg>
      );
    case 'whisper':
      return (
        <svg {...base}>
          <path d="M3 10h12a3 3 0 1 0-3-3" />
          <path d="M3 15h15a3 3 0 1 1-3 3" />
          <line x1="3" y1="20" x2="9" y2="20" />
        </svg>
      );
    case 'eye':
      return (
        <svg {...base}>
          <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
      );
    case 'map':
      return (
        <svg {...base}>
          <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6" />
          <line x1="9" y1="3" x2="9" y2="18" />
          <line x1="15" y1="6" x2="15" y2="21" />
        </svg>
      );
    case 'root':
      return (
        <svg {...base}>
          <path d="M12 3v9" />
          <path d="M12 12c0 3-4 4-6 8" />
          <path d="M12 12c0 3 4 4 6 8" />
          <path d="M7 7c2 0 4 1.5 5 3 1-1.5 3-3 5-3" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...base}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="currentColor" fillOpacity="0.2" />
          <polyline points="9 12 11 14 15 10" />
        </svg>
      );
    case 'rebirth':
      return (
        <svg {...base}>
          <path d="M12 3c2.5 3 5 5.5 5 9a5 5 0 1 1-10 0c0-2.2 1.2-4.5 3-6.3" fill="currentColor" fillOpacity="0.2" />
          <polyline points="17 5 17 9 13 9" />
        </svg>
      );
    case 'flame':
      return (
        <svg {...base}>
          <path d="M12 2c2 3.2 5 5.6 5 10a5 5 0 1 1-10 0c0-2.5 1.3-4.6 3-6.3 0 1.6 1 2.7 2 2.9-.8-1.9-.4-4.2 0-6.6z" fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'omni':
      return (
        <svg {...base}>
          <polygon points="12 2 15 8.5 22 9.5 17 14.5 18 21.5 12 18 6 21.5 7 14.5 2 9.5 9 8.5 12 2" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
    case 'vault':
      return (
        <svg {...base}>
          <polygon points="12 2 20 8 17 20 7 20 4 8 12 2" fill="currentColor" fillOpacity="0.2" />
          <line x1="12" y1="2" x2="12" y2="20" />
          <line x1="4" y1="8" x2="20" y2="8" />
        </svg>
      );
  }
}
