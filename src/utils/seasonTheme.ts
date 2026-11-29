export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter' | 'holiday';
export type SeasonPreference = 'auto' | SeasonId;

export interface SeasonThemeConfig {
  id: SeasonId;
  label: string;
  shortLabel: string;
  emoji: string;
  mapBannerTitle: string;
  mapBannerSubtitle: string;
  isFestive: boolean;
  particles: string[];
  themeColorHex: string;
}

export const SEASON_THEME_CONFIGS: Record<SeasonId, SeasonThemeConfig> = {
  spring: {
    id: 'spring',
    label: 'Musim Semi',
    shortLabel: 'Semi',
    emoji: '🌸',
    mapBannerTitle: 'Ekspedisi Musim Semi',
    mapBannerSubtitle: 'Kelopak bunga bermekaran di sepanjang jalur petualangan.',
    isFestive: false,
    particles: ['🌸', '✿', '🌿', '🌸', '✨', '✿', '🌸', '🌿'],
    themeColorHex: '#143B31',
  },
  summer: {
    id: 'summer',
    label: 'Musim Panas',
    shortLabel: 'Panas',
    emoji: '☀️',
    mapBannerTitle: 'Ekspedisi Musim Panas',
    mapBannerSubtitle: 'Samudra cerah & sinar keemasan menemani penjelajahanmu.',
    isFestive: false,
    particles: ['✨', '☀️', '✨', '🌊', '✨', '☀️', '✨', '⭐'],
    themeColorHex: '#17384F',
  },
  autumn: {
    id: 'autumn',
    label: 'Musim Gugur',
    shortLabel: 'Gugur',
    emoji: '🍂',
    mapBannerTitle: 'Ekspedisi Musim Gugur',
    mapBannerSubtitle: 'Dedaunan amber berguguran di hutan & lembah kuno.',
    isFestive: false,
    particles: ['🍂', '🍁', '🍂', '✨', '🍁', '🍂', '🍁', '🍂'],
    themeColorHex: '#34241D',
  },
  winter: {
    id: 'winter',
    label: 'Musim Dingin',
    shortLabel: 'Dingin',
    emoji: '❄️',
    mapBannerTitle: 'Ekspedisi Musim Dingin',
    mapBannerSubtitle: 'Salju lembut menyelimuti puncak gunung & gua kristal.',
    isFestive: false,
    particles: ['❄️', '❅', '❆', '❄️', '✨', '❅', '❄️', '❆'],
    themeColorHex: '#162C46',
  },
  holiday: {
    id: 'holiday',
    label: 'Musim Liburan',
    shortLabel: 'Liburan',
    emoji: '🎄',
    mapBannerTitle: 'Festival Akhir Tahun',
    mapBannerSubtitle: 'Lampu perayaan & kilau salju menghiasi seluruh peta!',
    isFestive: true,
    particles: ['❄️', '✨', '🎄', '⭐', '❄️', '🎁', '✨', '❄️'],
    themeColorHex: '#14382A',
  },
};

export const SEASON_OPTIONS: Array<{ id: SeasonPreference; label: string; emoji: string }> = [
  { id: 'auto', label: 'Otomatis (Kalender)', emoji: '🗓️' },
  { id: 'holiday', label: 'Musim Liburan', emoji: '🎄' },
  { id: 'spring', label: 'Musim Semi', emoji: '🌸' },
  { id: 'summer', label: 'Musim Panas', emoji: '☀️' },
  { id: 'autumn', label: 'Musim Gugur', emoji: '🍂' },
  { id: 'winter', label: 'Musim Dingin', emoji: '❄️' },
];

export function isValidSeasonPreference(value: unknown): value is SeasonPreference {
  return (
    value === 'auto' ||
    value === 'spring' ||
    value === 'summer' ||
    value === 'autumn' ||
    value === 'winter' ||
    value === 'holiday'
  );
}

/**
 * Determines the active season from a calendar date.
 * December (month 11) activates the festive holiday theme;
 * the remaining months map to winter, spring, summer, and autumn.
 */
export function getSeasonForDate(date: Date = new Date()): SeasonId {
  const month = date.getMonth();
  if (month === 11) return 'holiday';
  if (month === 0 || month === 1) return 'winter';
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  return 'autumn';
}

export function resolveActiveSeason(
  preference: SeasonPreference,
  date: Date = new Date()
): SeasonId {
  return preference === 'auto' ? getSeasonForDate(date) : preference;
}

/**
 * Switches the application's active seasonal palette and theme-color metadata
 * based on the user's preference or current calendar date.
 */
export function switchSeasonTheme(
  preference: SeasonPreference = 'auto',
  date: Date = new Date()
): SeasonId {
  const season = resolveActiveSeason(preference, date);
  const config = SEASON_THEME_CONFIGS[season];

  if (typeof document !== 'undefined') {
    document.documentElement.dataset.season = season;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', config.themeColorHex);
    }
  }

  return season;
}
