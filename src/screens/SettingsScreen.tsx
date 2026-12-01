import { useRef, useState, type ChangeEvent } from 'react';
import { ParchmentDossierCard } from '../components/SignatureWidgets';
import {
  CheckmarkIcon,
  CompassIcon,
  ExitIcon,
  HelpIcon,
  LockIcon,
  SoundIcon,
} from '../components/ExpeditionIcons';
import {
  canAccessPath,
  LEARNING_PATH_META,
  type LearningPath,
  type UserProfile,
} from '../data/models';
import {
  getLocalizedLearningPathMeta,
  getLocalizedSeasonConfig,
  getLocalizedSeasonOptions,
  useT,
} from '../i18n/strings';
import {
  SEASON_OPTIONS,
  SEASON_THEME_CONFIGS,
  type SeasonId,
  type SeasonPreference,
  type SeasonThemeConfig,
} from '../utils/seasonTheme';
import { useMotion } from '../ui/motion/motionPolicy';
import {
  useMapAnimationsPreference,
  type MapAnimationsPreference,
} from '../hooks/useMapFxEnabled';

interface SettingsScreenProps {
  profile: UserProfile | null;
  selectedPath: LearningPath;
  isSoundEnabled: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  seasonPreference?: SeasonPreference;
  activeSeason?: SeasonId;
  seasonTheme?: SeasonThemeConfig;
  onToggleSound: () => void;
  onToggleHighContrast: () => void;
  onToggleReducedMotion: () => void;
  onChangeSeasonPreference?: (pref: SeasonPreference) => void;
  onChangePath: (path: LearningPath) => void;
  onReplayGuide: () => void;
  onExportBackup: () => string | null;
  onImportBackup: (rawJson: string) => { ok: boolean; message: string };
  onLogout: () => void;
}

export function SettingsScreen({
  profile,
  selectedPath,
  isSoundEnabled,
  highContrast,
  reducedMotion,
  seasonPreference = 'auto',
  activeSeason = 'summer',
  seasonTheme = SEASON_THEME_CONFIGS.summer,
  onToggleSound,
  onToggleHighContrast,
  onToggleReducedMotion,
  onChangeSeasonPreference,
  onChangePath,
  onReplayGuide,
  onExportBackup,
  onImportBackup,
  onLogout,
}: SettingsScreenProps) {
  const { t, lang } = useT();
  const motion = useMotion();
  const [mapAnimationsPref, setMapAnimationsPref] = useMapAnimationsPreference();
  void reducedMotion;
  void onToggleReducedMotion;
  const localizedSeasonTheme = getLocalizedSeasonConfig(seasonTheme, lang);
  const localizedSeasonOptions = getLocalizedSeasonOptions(SEASON_OPTIONS, lang);
  const localizedActiveSeasonLabel = getLocalizedSeasonConfig(
    SEASON_THEME_CONFIGS[activeSeason],
    lang
  ).label;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupStatus, setBackupStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const handleExportClick = () => {
    const json = onExportBackup();
    if (!json) {
      setBackupStatus({ ok: false, message: t('settings.backupNoData') });
      return;
    }
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `word-explorer-backup-${dateStamp}.json`;
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setBackupStatus({ ok: true, message: t('settings.backupDownloaded', { filename }) });
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportBackup(content);
      setBackupStatus(result);
    };
    reader.onerror = () => {
      setBackupStatus({ ok: false, message: t('settings.backupReadError') });
    };
    reader.readAsText(file);
  };

  return (
    <div className="app-content-frame">
      <div className="settings-stack">
        <header className="section-header-row">
          <div>
            <h1 className="section-title">{t('settings.title')}</h1>
            <p className="section-subtitle">{t('settings.subtitle')}</p>
          </div>
        </header>

        {/* Audio & Accessibility */}
        <ParchmentDossierCard>
          <h2 className="dossier-card-heading">{t('settings.audioSection')}</h2>

          <div className="settings-row">
            <div>
              <strong className="settings-item-title">{t('settings.soundTitle')}</strong>
              <p className="settings-item-desc">{t('settings.soundDesc')}</p>
            </div>
            <button
              type="button"
              className={`btn ${isSoundEnabled ? 'btn--primary' : 'btn--secondary'}`}
              onClick={onToggleSound}
              aria-pressed={isSoundEnabled}
            >
              <SoundIcon size={18} enabled={isSoundEnabled} />
              <span>{isSoundEnabled ? t('common.active') : t('settings.soundOff')}</span>
            </button>
          </div>

          <div className="settings-row">
            <div>
              <strong className="settings-item-title">{t('settings.contrastTitle')}</strong>
              <p className="settings-item-desc">{t('settings.contrastDesc')}</p>
            </div>
            <button
              type="button"
              className={`btn ${highContrast ? 'btn--primary' : 'btn--secondary'}`}
              onClick={onToggleHighContrast}
              aria-pressed={highContrast}
            >
              <span>{highContrast ? t('common.active') : t('settings.standard')}</span>
            </button>
          </div>

          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <strong className="settings-item-title">{t('settings.motionTitle')}</strong>
                <p className="settings-item-desc" style={{ marginTop: '2px' }}>{t('settings.motionDesc')}</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }} role="radiogroup" aria-label={t('settings.motionTitle')}>
              {(['on', 'auto', 'off'] as const).map((m) => {
                const active = motion.mode === m;
                const label = m === 'on' ? t('settings.motionOn') : m === 'auto' ? t('settings.motionAuto') : t('settings.motionOff');
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`btn ${active ? 'btn--primary' : 'btn--secondary'}`}
                    style={{ flex: 1, minWidth: '90px', minHeight: '40px' }}
                    onClick={() => motion.setMode(m)}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
            {motion.mode === 'on' && motion.systemReduced && (
              <p style={{ fontSize: '0.82rem', color: 'var(--color-primary-dark, #2b5420)', fontStyle: 'italic', margin: '2px 0 0' }}>
                ℹ️ {t('settings.motionSystemOverrideNote')}
              </p>
            )}
          </div>

          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div>
                <strong className="settings-item-title">{t('settings.mapAnimationsTitle')}</strong>
                <p className="settings-item-desc" style={{ marginTop: '2px' }}>{t('settings.mapAnimationsDesc')}</p>
              </div>
            </div>
            <div
              style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}
              role="radiogroup"
              aria-label={t('settings.mapAnimationsTitle')}
            >
              {(['auto', 'full', 'lite', 'off'] as MapAnimationsPreference[]).map((opt) => {
                const active = mapAnimationsPref === opt;
                const label =
                  opt === 'auto'
                    ? t('settings.mapAnimationsAuto')
                    : opt === 'full'
                      ? t('settings.mapAnimationsFull')
                      : opt === 'lite'
                        ? t('settings.mapAnimationsLite')
                        : t('settings.mapAnimationsOff');
                return (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`map_animations_${opt}`}
                    className={`btn ${active ? 'btn--primary' : 'btn--secondary'}`}
                    style={{ flex: 1, minWidth: '72px', minHeight: '40px' }}
                    onClick={() => setMapAnimationsPref(opt)}
                  >
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </ParchmentDossierCard>

        {/* Seasonal Palette & Map Decorations */}
        {onChangeSeasonPreference && (
          <ParchmentDossierCard>
            <h2 className="dossier-card-heading">{t('settings.seasonSection')}</h2>
            <p className="settings-item-desc" style={{ marginTop: '6px' }}>
              {t('settings.seasonDescPrefix')}{' '}
              <strong>
                {localizedSeasonTheme.emoji} {localizedSeasonTheme.label}
              </strong>{' '}
              (
              {seasonPreference === 'auto'
                ? t('settings.seasonAutoNote')
                : t('settings.seasonPreviewNote', { season: localizedActiveSeasonLabel })}
              ). {t('settings.seasonHolidayNote')}
            </p>
            <div className="season-selector-grid" role="radiogroup" aria-label={t('settings.seasonRadioAria')}>
              {localizedSeasonOptions.map((opt) => {
                const selected = seasonPreference === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`season_option_${opt.id}`}
                    className={`season-option-chip ${selected ? 'is-selected' : ''}`}
                    onClick={() => onChangeSeasonPreference(opt.id)}
                  >
                    <span aria-hidden="true">{opt.emoji}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </ParchmentDossierCard>
        )}

        {/* Learning Path & Tutorial */}
        <ParchmentDossierCard>
          <h2 className="dossier-card-heading">{t('settings.pathSection')}</h2>
          <div className="path-selector-list" style={{ marginTop: '10px' }}>
            {(['LOW', 'MIDDLE', 'HIGH'] as LearningPath[]).map((pathCode) => {
              const meta = getLocalizedLearningPathMeta(LEARNING_PATH_META[pathCode], lang);
              const isSelected = selectedPath === pathCode;
              const unlocked = profile ? canAccessPath(profile.initialPath, pathCode) : pathCode === 'LOW';
              return (
                <button
                  key={pathCode}
                  type="button"
                  disabled={!unlocked}
                  className={`path-selector-btn ${isSelected ? 'is-selected' : ''} ${
                    !unlocked ? 'is-locked' : ''
                  }`}
                  onClick={() => unlocked && onChangePath(pathCode)}
                >
                  <span className="path-selector-seal">
                    {isSelected ? (
                      <CheckmarkIcon size={14} />
                    ) : !unlocked ? (
                      <LockIcon size={14} />
                    ) : null}
                  </span>
                  <span className="path-selector-copy">
                    <strong>
                      {meta.title} ({meta.cefrLabel})
                    </strong>
                    <small>{meta.description}</small>
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn--secondary"
            style={{ width: '100%', marginTop: '14px' }}
            onClick={onReplayGuide}
          >
            <HelpIcon size={18} />
            <span>{t('camp.replayGuideBtn')}</span>
          </button>
        </ParchmentDossierCard>

        {/* Progress Backup & Restore (JSON) */}
        <ParchmentDossierCard>
          <h2 className="dossier-card-heading">{t('settings.backupSection')}</h2>
          <p className="settings-item-desc" style={{ marginTop: '6px' }}>
            {t('settings.backupDesc')}
          </p>
          <div className="backup-actions-row">
            <button
              type="button"
              className="btn btn--primary"
              data-testid="export_backup_button"
              onClick={handleExportClick}
            >
              {t('settings.backupDownloadBtn')}
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              data-testid="import_backup_button"
              onClick={() => fileInputRef.current?.click()}
            >
              {t('settings.backupRestoreBtn')}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              aria-label={t('settings.backupFileInputAria')}
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
          </div>
          {backupStatus && (
            <p
              className={`backup-status-msg ${backupStatus.ok ? 'is-ok' : 'is-error'}`}
              role="status"
            >
              {backupStatus.message}
            </p>
          )}
        </ParchmentDossierCard>

        {/* Account Summary & Sign Out */}
        <ParchmentDossierCard>
          <h2 className="dossier-card-heading">{t('settings.accountSection')}</h2>
          <div className="settings-account-box">
            <CompassIcon size={24} style={{ color: 'var(--color-outline)', flexShrink: 0 }} />
            <div>
              <strong>{profile?.displayName ?? 'Explorer'}</strong>
              <p className="settings-item-desc" style={{ margin: '2px 0 0' }}>
                {profile?.email ?? t('settings.notSignedIn')} • {profile?.xp ?? 0} XP •{' '}
                {t('settings.accountRecord', { days: profile?.bestStreak ?? 0 })}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn--secondary"
            style={{
              width: '100%',
              marginTop: '14px',
              borderColor: 'var(--color-error)',
              color: 'var(--color-error-text)',
            }}
            onClick={onLogout}
          >
            <ExitIcon size={18} />
            <span>{t('settings.logoutBtn')}</span>
          </button>
        </ParchmentDossierCard>
      </div>
    </div>
  );
}
