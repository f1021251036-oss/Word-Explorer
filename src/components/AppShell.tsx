import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  LEARNING_PATH_META,
  canAccessPath,
  type LearningPath,
  type NavTab,
  type UserProfile,
} from '../data/models';
import { getLocalizedLearningPathMeta, useT } from '../i18n/strings';
import { PILL_SPRING, POPOVER_TRANSITION } from '../utils/motionPresets';
import { getTabHref } from '../utils/router';
import {
  BeastPawIcon,
  BookIcon,
  CampIcon,
  CheckmarkIcon,
  ChevronDownIcon,
  CompassIcon,
  ExitIcon,
  FlameIcon,
  LockIcon,
  MapIcon,
  ScrollIcon,
  SettingsIcon,
  SoundIcon,
} from './ExpeditionIcons';

interface AppShellProps {
  profile: UserProfile;
  currentTab: NavTab;
  selectedPath: LearningPath;
  isSoundEnabled: boolean;
  onSelectTab: (tab: NavTab) => void;
  onSelectPath: (path: LearningPath) => void;
  onToggleSound: () => void;
  onLogout: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string }> = [
  { id: 'map', label: 'MAP' },
  { id: 'camp', label: 'CAMP' },
  { id: 'lexicon', label: 'LEXICON' },
  { id: 'lore', label: 'LORE' },
  { id: 'beasts', label: 'BEASTS' },
];

function renderNavIcon(tab: NavTab) {
  switch (tab) {
    case 'map':
      return <MapIcon size={24} className="nav-icon-svg" />;
    case 'camp':
      return <CampIcon size={24} className="nav-icon-svg" />;
    case 'lexicon':
      return <BookIcon size={24} className="nav-icon-svg" />;
    case 'lore':
      return <ScrollIcon size={24} className="nav-icon-svg" />;
    case 'beasts':
      return <BeastPawIcon size={24} className="nav-icon-svg" />;
    case 'settings':
      return <SettingsIcon size={24} className="nav-icon-svg" />;
  }
}

export function AppShell({
  profile,
  currentTab,
  selectedPath,
  isSoundEnabled,
  onSelectTab,
  onSelectPath,
  onToggleSound,
  onLogout,
  children,
}: AppShellProps) {
  const { lang, t } = useT();
  const [tierOpen, setTierOpen] = useState(false);
  const tierWrapperRef = useRef<HTMLDivElement>(null);
  const sidebarTierRef = useRef<HTMLDivElement>(null);
  const bottombarRef = useRef<HTMLElement>(null);
  const [pillState, setPillState] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
    visible: boolean;
  } | null>(null);

  const measureBottomPill = useCallback(() => {
    const bar = bottombarRef.current;
    if (!bar) return;
    const barRect = bar.getBoundingClientRect();
    if (barRect.width <= 0 || barRect.height <= 0) return;

    const activePill = bar.querySelector<HTMLElement>(
      `[data-tab="${currentTab}"] .bottombar-icon-pill`
    );
    if (!activePill) {
      setPillState((prev) => (prev ? { ...prev, visible: false } : null));
      return;
    }

    const pillRect = activePill.getBoundingClientRect();
    if (pillRect.width <= 0 || pillRect.height <= 0) return;

    const next = {
      x: pillRect.left - barRect.left,
      y: pillRect.top - barRect.top,
      width: pillRect.width,
      height: pillRect.height,
      visible: true,
    };

    setPillState((prev) => {
      if (
        prev &&
        Math.abs(prev.x - next.x) < 0.5 &&
        Math.abs(prev.y - next.y) < 0.5 &&
        Math.abs(prev.width - next.width) < 0.5 &&
        Math.abs(prev.height - next.height) < 0.5 &&
        prev.visible === next.visible
      ) {
        return prev;
      }
      return next;
    });
  }, [currentTab]);

  useLayoutEffect(() => {
    measureBottomPill();
    const bar = bottombarRef.current;
    if (!bar) return;

    window.addEventListener('resize', measureBottomPill);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => measureBottomPill());
      observer.observe(bar);
    }

    return () => {
      window.removeEventListener('resize', measureBottomPill);
      observer?.disconnect();
    };
  }, [measureBottomPill]);

  useEffect(() => {
    if (!tierOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        !tierWrapperRef.current?.contains(target) &&
        !sidebarTierRef.current?.contains(target)
      ) {
        setTierOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTierOpen(false);
    };
    window.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [tierOpen]);

  const renderTierMenu = (menuKey: string) => {
    const paths: LearningPath[] = ['LOW', 'MIDDLE', 'HIGH'];
    return (
      <AnimatePresence>
        {tierOpen && (
          <m.div
            key={menuKey}
            className="tier-menu"
            role="menu"
            aria-label={t('shell.choosePathMenuAria')}
            data-lenis-prevent=""
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={POPOVER_TRANSITION}
          >
            <div className="tier-menu-header">
              <span className="tier-menu-kicker">{t('shell.choosePathHeader')}</span>
              <span className="tier-menu-sub">{t('shell.choosePathSub')}</span>
            </div>
            {paths.map((pathCode) => {
              const meta = getLocalizedLearningPathMeta(LEARNING_PATH_META[pathCode], lang);
              const isCurrent = selectedPath === pathCode;
              const isUnlocked = canAccessPath(profile.initialPath, pathCode);
              return (
                <button
                  key={pathCode}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isCurrent}
                  disabled={!isUnlocked}
                  data-testid={`tier_option_${pathCode.toLowerCase()}`}
                  className={`tier-option-btn ${
                    isCurrent ? 'is-active' : isUnlocked ? 'is-available' : 'is-locked'
                  }`}
                  onClick={() => {
                    if (!isUnlocked) return;
                    onSelectPath(pathCode);
                    setTierOpen(false);
                  }}
                >
                  <div>
                    <span className="tier-option-title">{meta.title}</span>
                    <span className="tier-option-desc">{meta.uiLanguage}</span>
                  </div>
                  <div className="tier-option-badges">
                    <span
                      className={`pill-badge ${
                        isCurrent
                          ? 'pill-badge--active'
                          : isUnlocked
                            ? 'pill-badge--available'
                            : 'pill-badge--locked'
                      }`}
                    >
                      {isCurrent && <CheckmarkIcon size={12} />}
                      {!isUnlocked && <LockIcon size={12} />}
                      {isCurrent
                        ? t('common.active')
                        : isUnlocked
                          ? t('common.available')
                          : t('common.locked')}
                    </span>
                    <span className="pill-badge pill-badge--cefr">{meta.cefrLabel}</span>
                  </div>
                </button>
              );
            })}
          </m.div>
        )}
      </AnimatePresence>
    );
  };

  const handleAnchorClick =
    (tab: NavTab) => (event: ReactMouseEvent<HTMLAnchorElement>) => {
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      ) {
        return;
      }
      event.preventDefault();
      onSelectTab(tab);
    };

  return (
    <div className={`app-shell ${currentTab === 'map' ? 'app-shell--map' : ''}`}>
      <a href="#main-content" className="skip-link">
        {t('shell.skipToMain')}
      </a>
      {/* Phone & Short-Landscape TopBar */}
      <header className="app-topbar">
        <div className="tier-wrapper" ref={tierWrapperRef}>
          <button
            type="button"
            className="tier-chip-btn"
            aria-label={t('shell.learningPathAria', {
              title: LEARNING_PATH_META[selectedPath].title,
            })}
            aria-expanded={tierOpen}
            aria-haspopup="menu"
            data-testid="path_selector_button"
            onClick={() => setTierOpen((prev) => !prev)}
          >
            <CompassIcon size={20} className="topbar-icon-svg" />
            <span className="tier-chip-label">{selectedPath}</span>
            <ChevronDownIcon size={16} className={`tier-chevron ${tierOpen ? 'is-open' : ''}`} />
          </button>
          {renderTierMenu('topbar-tier-menu')}
        </div>

        <div className="topbar-actions">
          <div
            className="streak-badge"
            aria-label={t('shell.streakAria', { days: profile.currentStreak })}
          >
            <FlameIcon size={18} className="streak-flame-svg" />
            <span>{profile.currentStreak}d</span>
          </div>

          <button
            type="button"
            className={`icon-btn ${isSoundEnabled ? 'icon-btn--accent' : ''}`}
            aria-label={isSoundEnabled ? t('shell.soundMuteAria') : t('shell.soundEnableAria')}
            data-testid="sound_toggle_button"
            onClick={onToggleSound}
          >
            <SoundIcon size={20} enabled={isSoundEnabled} className="topbar-icon-svg" />
          </button>

          <a
            href={getTabHref('settings')}
            className={`icon-btn ${currentTab === 'settings' ? 'icon-btn--active' : ''}`}
            aria-label={t('shell.settingsAria')}
            data-testid="topbar_settings_button"
            onClick={handleAnchorClick('settings')}
          >
            <SettingsIcon size={20} className="topbar-icon-svg" />
          </a>

          <button
            type="button"
            className="icon-btn"
            aria-label={t('shell.logoutAria')}
            data-testid="logout_icon_button"
            onClick={onLogout}
          >
            <ExitIcon size={20} className="topbar-icon-svg" />
          </button>
        </div>
      </header>

      {/* Tablet Compact Rail (600px+) & Desktop Left Sidebar (1024px+) */}
      <aside className="app-sidebar" aria-label={t('shell.mainNavAria')} data-lenis-prevent="">
        <div className="sidebar-top-group">
          <div className="sidebar-brand">
            <div className="sidebar-logo-mark" aria-hidden="true">
              <CompassIcon size={22} />
            </div>
            <div>
              <div className="sidebar-title">WORD EXPLORER</div>
              <div className="sidebar-subtitle">{t('shell.appSubtitle')}</div>
            </div>
          </div>

          <div className="sidebar-tier-block tier-wrapper" ref={sidebarTierRef}>
            <button
              type="button"
              className="tier-chip-btn sidebar-tier-btn"
              aria-label={t('shell.learningPathAria', {
                title: LEARNING_PATH_META[selectedPath].title,
              })}
              aria-expanded={tierOpen}
              aria-haspopup="menu"
              onClick={() => setTierOpen((prev) => !prev)}
            >
              <span className="sidebar-tier-btn__lead">
                <CompassIcon size={18} />
                <span className="sidebar-tier-prefix">{t('shell.pathPrefix')}</span>
                <span className="tier-chip-label">{selectedPath}</span>
              </span>
              <ChevronDownIcon size={16} className={`tier-chevron ${tierOpen ? 'is-open' : ''}`} />
            </button>
            {renderTierMenu('sidebar-tier-menu')}
          </div>
        </div>

        <nav className="sidebar-nav" aria-label={t('shell.exploreMenuAria')}>
          {NAV_ITEMS.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <a
                key={item.id}
                href={getTabHref(item.id)}
                className={`sidebar-link ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                data-testid={`nav_tab_${item.id}`}
                onClick={handleAnchorClick(item.id)}
              >
                {renderNavIcon(item.id)}
                <span>{item.label}</span>
              </a>
            );
          })}
          <a
            href={getTabHref('settings')}
            className={`sidebar-link ${currentTab === 'settings' ? 'is-active' : ''}`}
            aria-current={currentTab === 'settings' ? 'page' : undefined}
            data-testid="nav_tab_settings"
            onClick={handleAnchorClick('settings')}
          >
            {renderNavIcon('settings')}
            <span>SETTINGS</span>
          </a>
        </nav>

        <div className="sidebar-footer">
          <div
            className="sidebar-streak-card"
            aria-label={t('shell.sidebarStreakAria', {
              days: profile.currentStreak,
              xp: profile.xp,
            })}
          >
            <span className="sidebar-streak-compact">
              <FlameIcon size={16} className="streak-flame-svg" />
              <span>{profile.currentStreak}d</span>
            </span>
            <span className="sidebar-streak-text">
              {t('shell.streakDaysLabel', { days: profile.currentStreak })}
            </span>
            <span className="sidebar-streak-text" style={{ color: 'var(--color-reward)' }}>
              {profile.xp} XP
            </span>
          </div>
          <div className="sidebar-utility-row">
            <button
              type="button"
              className={`icon-btn ${isSoundEnabled ? 'icon-btn--accent' : ''}`}
              aria-label={isSoundEnabled ? t('shell.soundMuteAria') : t('shell.soundEnableAria')}
              onClick={onToggleSound}
            >
              <SoundIcon size={20} enabled={isSoundEnabled} className="topbar-icon-svg" />
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label={t('shell.logoutAria')}
              onClick={onLogout}
            >
              <ExitIcon size={20} className="topbar-icon-svg" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main
        id="main-content"
        tabIndex={-1}
        className={`app-main ${currentTab === 'map' ? 'app-main--map' : ''}`}
      >
        {children}
      </main>

      {/* Phone & Short-Landscape Bottom Navigation */}
      <nav
        ref={bottombarRef}
        className={`app-bottombar ${pillState ? 'has-pill-indicator' : ''}`}
        aria-label={t('shell.bottomNavAria')}
      >
        {pillState && (
          <m.span
            className="bottombar-floating-pill"
            aria-hidden="true"
            initial={false}
            animate={{
              x: pillState.x,
              y: pillState.y,
              opacity: pillState.visible ? 1 : 0,
            }}
            transition={PILL_SPRING}
            style={{
              width: `${pillState.width}px`,
              height: `${pillState.height}px`,
            }}
          />
        )}
        {NAV_ITEMS.map((item) => {
          const isActive = currentTab === item.id;
          return (
            <a
              key={item.id}
              href={getTabHref(item.id)}
              data-tab={item.id}
              className={`bottombar-link ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              data-testid={`bottom_nav_${item.id}`}
              onClick={handleAnchorClick(item.id)}
            >
              <span className="bottombar-icon-pill" aria-hidden="true">
                {renderNavIcon(item.id)}
              </span>
              <span className="bottombar-label">{item.label}</span>
            </a>
          );
        })}
      </nav>
    </div>
  );
}
