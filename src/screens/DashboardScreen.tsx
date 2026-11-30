import { useEffect, useRef, useState } from 'react';
import { m } from 'motion/react';
import { getCardStaggerTransition } from '../utils/motionPresets';
import {
  BookIcon,
  CheckmarkIcon,
  CompassIcon,
  FlameIcon,
  HelpIcon,
  LanternIcon,
  LockIcon,
  MapIcon,
  StarIcon,
  TentIcon,
} from '../components/ExpeditionIcons';
import { MidnightCountdown } from '../components/MidnightCountdown';
import {
  HandDrawnWindingTrail,
  ParchmentDossierCard,
  TactileSignpostButton,
  WaxSealBadge,
} from '../components/SignatureWidgets';
import {
  canAccessPath,
  DAILY_LEVEL_LIMIT,
  LEARNING_PATH_META,
  type DailyVocabAssignment,
  type LearningPath,
  type LevelInfo,
  type UserProfile,
} from '../data/models';
import { getLocalizedLearningPathMeta, useT } from '../i18n/strings';

interface DashboardScreenProps {
  profile: UserProfile | null;
  levels: LevelInfo[];
  selectedPath: LearningPath;
  dailyCompletedCount: number;
  timeUntilMidnightReset?: string;
  dailyVocabAssignments: DailyVocabAssignment[];
  onContinueToMap: (level: LevelInfo | null) => void;
  onReplayGuide: () => void;
  onChangePath: (path: LearningPath) => void;
}

const CHAPTER_LABELS: Record<number, string> = {
  1: 'Chapter 1 — Whispering Woods',
  2: 'Chapter 2 — Lost Island',
  3: 'Chapter 3 — Ancient Rome',
  4: 'Chapter 4 — Mountain Peaks',
  5: 'Chapter 5 — Crystal Cave',
};

export function DashboardScreen({
  profile,
  levels,
  selectedPath,
  dailyCompletedCount,
  timeUntilMidnightReset: _timeUntilMidnightReset,
  dailyVocabAssignments,
  onContinueToMap,
  onReplayGuide,
  onChangePath,
}: DashboardScreenProps) {
  const { t, lang } = useT();
  const pathMeta = getLocalizedLearningPathMeta(LEARNING_PATH_META[selectedPath], lang);
  const totalAssignedVocab =
    dailyVocabAssignments.length > 0 ? dailyVocabAssignments.length : pathMeta.dailyWordPoolSize;
  const completedVocabCount = dailyVocabAssignments.filter(
    (v) => v.status === 'MASTERED' || v.status === 'LEARNING'
  ).length;
  const masteredVocabCount = dailyVocabAssignments.filter((v) => v.status === 'MASTERED').length;
  const remainingDailyLevels = Math.max(0, DAILY_LEVEL_LIMIT - dailyCompletedCount);

  const completedLevels = levels.filter((lvl) => lvl.status === 'COMPLETED').length;
  const totalStars = levels.reduce((acc, lvl) => acc + lvl.stars, 0);
  const nextAvailableLevel =
    levels.find((lvl) => lvl.status === 'AVAILABLE') ?? levels[0] ?? null;
  const currentChapterName = CHAPTER_LABELS[nextAvailableLevel?.stageNumber ?? 1] ?? CHAPTER_LABELS[1];

  const currentStreak = profile?.currentStreak ?? 0;
  const dailyLevelsGoalAchieved = dailyCompletedCount >= DAILY_LEVEL_LIMIT;
  const dailyVocabGoalAchieved =
    totalAssignedVocab > 0 && completedVocabCount >= totalAssignedVocab;
  const isDailyGoalAchieved = dailyLevelsGoalAchieved || dailyVocabGoalAchieved;

  const [isStreakBurstActive, setIsStreakBurstActive] = useState(isDailyGoalAchieved);
  const prevGoalRef = useRef(isDailyGoalAchieved);
  const prevStreakRef = useRef(currentStreak);

  useEffect(() => {
    const newlyAchievedGoal = isDailyGoalAchieved && !prevGoalRef.current;
    const streakIncreased = currentStreak > prevStreakRef.current;

    if (newlyAchievedGoal || streakIncreased) {
      setIsStreakBurstActive(true);
    } else if (!isDailyGoalAchieved) {
      setIsStreakBurstActive(false);
    }

    prevGoalRef.current = isDailyGoalAchieved;
    prevStreakRef.current = currentStreak;
  }, [isDailyGoalAchieved, currentStreak]);

  useEffect(() => {
    if (!isStreakBurstActive) return;
    const timer = window.setTimeout(() => {
      setIsStreakBurstActive(false);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [isStreakBurstActive]);

  return (
    <div className="app-content-frame">
      <div className="camp-grid">
        {/* 1. Adventurer Dossier Sheet */}
        <ParchmentDossierCard className="camp-card--dossier" motionIndex={0}>
          <div className="dossier-profile-row">
            <div className="dossier-avatar-ring">
              <img
                src="/assets/char_adventurer_explorer.jpg"
                alt={t('camp.avatarAlt')}
                className="dossier-avatar-img"
                width={68}
                height={68}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="dossier-profile-meta">
              <div className="dossier-name-row">
                <h1 className="dossier-name">{profile?.displayName ?? 'Explorer'}</h1>
                <WaxSealBadge
                  size={28}
                  icon={<StarIcon size={14} />}
                />
              </div>
              <div className="dossier-tier-row">
                <CompassIcon size={14} style={{ color: 'var(--color-success-strong)' }} />
                <span>
                  {pathMeta.title} • {pathMeta.cefrLabel} • {profile?.xp ?? 0} XP
                </span>
              </div>
              <p className="dossier-subtext">
                {t('camp.dailyTargetLine', { words: totalAssignedVocab, limit: DAILY_LEVEL_LIMIT })}
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn--secondary"
            style={{ width: '100%', marginTop: '14px' }}
            onClick={onReplayGuide}
            data-testid="camp_replay_guide_button"
          >
            <HelpIcon size={18} />
            <span>{t('camp.replayGuideBtn')}</span>
          </button>
        </ParchmentDossierCard>

        {/* 2. Signature Dark Expedition Log */}
        <m.section
          className="expedition-log-card camp-motion-card"
          data-testid="daily_progress_dashboard_card"
          aria-label={t('camp.logCardAria')}
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={getCardStaggerTransition(1)}
          whileTap={{ scale: 0.97 }}
        >
          <div className="expedition-log-head">
            <div className="expedition-log-title">
              <TentIcon size={20} style={{ color: 'var(--accent-camp)' }} />
              <h2>{t('camp.logTitle')}</h2>
            </div>
            <span className="pocketwatch-badge" title={t('camp.resetTitle')}>
              <LanternIcon size={14} />
              <span><MidnightCountdown /></span>
            </span>
          </div>

          <div className="expedition-log-inserts">
            <div className="log-insert-card">
              <div className="log-insert-kicker">
                <BookIcon size={14} />
                <span>{t('camp.vocabKicker')}</span>
              </div>
              <strong className="log-insert-value">{t('camp.vocabWords', { count: totalAssignedVocab })}</strong>
              <span className="log-insert-stat">
                <CheckmarkIcon size={12} style={{ color: 'var(--color-success-strong)' }} />{' '}
                {t('camp.vocabActive', { count: completedVocabCount })}
              </span>
              <span className="log-insert-muted">{t('camp.vocabMastered', { count: masteredVocabCount })}</span>
            </div>

            <div className={`log-insert-card ${dailyCompletedCount >= DAILY_LEVEL_LIMIT ? 'is-complete' : ''}`}>
              <div className="log-insert-kicker">
                <MapIcon size={14} />
                <span>{t('camp.waypointsKicker')}</span>
              </div>
              <strong className="log-insert-value">
                {t('camp.waypointsDone', { done: dailyCompletedCount, limit: DAILY_LEVEL_LIMIT })}
              </strong>
              <HandDrawnWindingTrail
                completedSteps={dailyCompletedCount}
                totalSteps={DAILY_LEVEL_LIMIT}
                className="log-insert-trail"
              />
              <span
                className="log-insert-stat"
                style={{ color: remainingDailyLevels === 0 ? 'var(--color-success-strong)' : 'var(--color-text-on-paper)' }}
              >
                {remainingDailyLevels === 0
                  ? t('camp.dailyLimitReached')
                  : t('camp.waypointsRemaining', { remaining: remainingDailyLevels })}
              </span>
            </div>
          </div>

          <div className="expedition-log-footer">
            <div>
              <span className="log-footer-kicker">{t('camp.activeRegionKicker')}</span>
              <strong className="log-footer-value">{currentChapterName}</strong>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className="log-footer-kicker">{t('camp.activePostKicker')}</span>
              <strong className="log-footer-stage">Level {nextAvailableLevel?.id ?? '1-1'}</strong>
            </div>
          </div>
        </m.section>

        {/* 3. Primary Tactile Signpost CTA (Full-width across grid on desktop/tablet) */}
        <m.div
          className="camp-cta-row"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={getCardStaggerTransition(2)}
        >
          <TactileSignpostButton
            onClick={() => onContinueToMap(nextAvailableLevel)}
            label={
              dailyCompletedCount >= DAILY_LEVEL_LIMIT
                ? t('camp.ctaViewMap')
                : t('camp.ctaContinue')
            }
            subLabel={
              dailyCompletedCount >= DAILY_LEVEL_LIMIT ? (
                <>
                  {t('camp.ctaDonePrefix')} <MidnightCountdown />
                </>
              ) : (
                t('camp.ctaToward', { title: nextAvailableLevel?.title ?? 'Stage 1-1' })
              )
            }
            testTag="continue_adventure_button"
            icon={<CompassIcon size={24} />}
          />
        </m.div>

        {/* 4. Streak & Stars Wax Medal Cards */}
        <ParchmentDossierCard
          motionIndex={3}
          className={`stat-seal-card streak-display-card ${
            isDailyGoalAchieved ? 'is-goal-achieved' : ''
          } ${isStreakBurstActive ? 'is-celebrating' : ''}`}
        >
          <span className="streak-shimmer-layer" aria-hidden="true" />
          <div className="stat-seal-header">
            <WaxSealBadge
              size={34}
              className={`streak-wax-seal ${isDailyGoalAchieved ? 'is-lit' : ''}`}
              icon={
                <span className="streak-flame-wrap">
                  <FlameIcon size={16} />
                </span>
              }
            />
            <span className="stat-seal-label">{t('camp.streakCardLabel')}</span>
          </div>
          <p className="stat-seal-number streak-number-value" data-testid="dashboard_streak_value">
            {t('camp.streakDays', { count: currentStreak })}
          </p>
          <p className="stat-seal-caption">{t('camp.bestRecord', { count: profile?.bestStreak ?? 0 })}</p>
          {isDailyGoalAchieved && (
            <span className="streak-goal-badge" role="status" data-testid="streak_goal_achieved_badge">
              <CheckmarkIcon size={12} />
              <span>
                {dailyLevelsGoalAchieved && dailyVocabGoalAchieved
                  ? t('camp.goalBoth')
                  : dailyLevelsGoalAchieved
                    ? t('camp.goalLevels')
                    : t('camp.goalVocab')}
              </span>
            </span>
          )}
        </ParchmentDossierCard>

        <ParchmentDossierCard motionIndex={4}>
          <div className="stat-seal-header">
            <WaxSealBadge size={34} icon={<StarIcon size={16} />} />
            <span className="stat-seal-label">{t('camp.totalStarsLabel')}</span>
          </div>
          <p className="stat-seal-number">{totalStars} / 150</p>
          <p className="stat-seal-caption">{t('camp.levelsCompletedCaption', { done: completedLevels })}</p>
        </ParchmentDossierCard>

        {/* 5. Expedition World Route */}
        <ParchmentDossierCard motionIndex={5}>
          <div className="world-route-head">
            <div>
              <h2 className="dossier-card-heading">{t('camp.worldRouteHeading')}</h2>
              <p className="dossier-subtext">
                {t('camp.worldRouteSub', { limit: DAILY_LEVEL_LIMIT })}
              </p>
            </div>
            <WaxSealBadge size={36} label={`${completedLevels}/50`} />
          </div>
          <HandDrawnWindingTrail
            completedSteps={Math.floor((completedLevels / 50) * 5)}
            totalSteps={5}
            className="world-route-trail"
          />
          <div className="world-route-labels">
            <span>Forest</span>
            <span>Island</span>
            <span>Rome</span>
            <span>Mountain</span>
            <span>Cave</span>
          </div>
        </ParchmentDossierCard>

        {/* 6. Active Expedition Cadence / Learning Path Selector */}
        <ParchmentDossierCard motionIndex={6}>
          <h2 className="dossier-card-heading">{t('camp.pathCardHeading')}</h2>
          <p className="dossier-subtext" style={{ marginBottom: '10px' }}>
            {t('camp.pathCardSub')}
          </p>
          <div className="path-selector-list">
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
                    <small>
                      {t('camp.dailyWordsSummary', {
                        count: meta.dailyWordPoolSize,
                        uiLang: meta.uiLanguage,
                      })}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </ParchmentDossierCard>
      </div>
    </div>
  );
}
