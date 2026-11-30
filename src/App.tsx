import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { domAnimation, LazyMotion, m, MotionConfig } from 'motion/react';
import { AppShell } from './components/AppShell';
import { resolveUiLanguage, UiLangProvider, useT } from './i18n/strings';
import { AuthScreen } from './screens/AuthScreen';
import { MapScreen } from './screens/MapScreen';
import { useExplorerStore } from './state/useExplorerStore';
import { getActiveLenis, useLenisManager } from './utils/lenisScroll';
import { ROUTE_TRANSITION } from './utils/motionPresets';
import { useMotion } from './ui/motion/motionPolicy';
import { MotionDebugPanel } from './dev/MotionDebugPanel';
import {
  consumeLastNavigationMode,
  getSavedScrollForCurrentEntry,
  initHistoryScrollManager,
  normalizePathname,
} from './utils/router';

const CompanionsScreen = lazy(() =>
  import('./screens/CompanionsScreen').then((mod) => ({ default: mod.CompanionsScreen }))
);
const DashboardScreen = lazy(() =>
  import('./screens/DashboardScreen').then((mod) => ({ default: mod.DashboardScreen }))
);
const DiagnosticScreen = lazy(() =>
  import('./screens/OnboardingFlowScreens').then((mod) => ({ default: mod.DiagnosticScreen }))
);
const OnboardingScreen = lazy(() =>
  import('./screens/OnboardingFlowScreens').then((mod) => ({ default: mod.OnboardingScreen }))
);
const QuestionnaireScreen = lazy(() =>
  import('./screens/OnboardingFlowScreens').then((mod) => ({ default: mod.QuestionnaireScreen }))
);
const QuizScreen = lazy(() =>
  import('./screens/QuizScreen').then((mod) => ({ default: mod.QuizScreen }))
);
const SettingsScreen = lazy(() =>
  import('./screens/SettingsScreen').then((mod) => ({ default: mod.SettingsScreen }))
);
const StoriesScreen = lazy(() =>
  import('./screens/StoriesScreen').then((mod) => ({ default: mod.StoriesScreen }))
);
const VocabularyScreen = lazy(() =>
  import('./screens/VocabularyScreen').then((mod) => ({ default: mod.VocabularyScreen }))
);

function ScreenSuspenseFallback() {
  const { t } = useT();
  return (
    <div className="app-loading-fallback" role="status" aria-live="polite">
      <div className="loading-spinner-compass" aria-hidden="true">🧭</div>
      <p>{t('common.loadingPage')}</p>
    </div>
  );
}

export function App() {
  const store = useExplorerStore();
  const uiLang = resolveUiLanguage(store.selectedPath);
  const currentPathname =
    typeof window !== 'undefined' ? normalizePathname(window.location.pathname) : '/';
  const prevPathnameRef = useRef<string>(currentPathname);

  const motion = useMotion();
  useLenisManager();

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = uiLang;
    }
  }, [uiLang]);

  useEffect(() => {
    return initHistoryScrollManager();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleHashChange = () => {
      const rawHash = window.location.hash;
      if (rawHash.length <= 1) return;
      const targetId = decodeURIComponent(rawHash.slice(1));
      const hashTarget = document.getElementById(targetId);
      if (!hashTarget) return;
      const lenis = getActiveLenis();
      if (lenis) {
        lenis.scrollTo(hashTarget, { immediate: store.reducedMotion, force: true });
      } else {
        hashTarget.scrollIntoView({ behavior: store.reducedMotion ? 'auto' : 'smooth' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [store.reducedMotion]);

  useLayoutEffect(() => {
    if (prevPathnameRef.current === currentPathname) {
      return;
    }
    prevPathnameRef.current = currentPathname;

    const navMode = consumeLastNavigationMode();
    const rawHash = typeof window !== 'undefined' ? window.location.hash : '';
    let cancelPendingRestore: (() => void) | null = null;

    const scrollImmediateTo = (y: number) => {
      const lenis = getActiveLenis();
      if (lenis) {
        lenis.scrollTo(y, { immediate: true, force: true });
      } else {
        window.scrollTo({ top: y, left: 0, behavior: 'auto' });
      }
    };

    if (rawHash.length > 1) {
      const targetId = decodeURIComponent(rawHash.slice(1));
      const hashTarget = document.getElementById(targetId);
      if (hashTarget) {
        const lenis = getActiveLenis();
        if (lenis) {
          lenis.scrollTo(hashTarget, { immediate: store.reducedMotion, force: true });
        } else {
          hashTarget.scrollIntoView({ behavior: 'auto' });
        }
      } else {
        scrollImmediateTo(0);
      }
    } else if (navMode === 'pop') {
      const savedY = getSavedScrollForCurrentEntry();
      scrollImmediateTo(savedY);

      if (savedY > 0 && document.documentElement.scrollHeight < savedY + window.innerHeight) {
        let cancelled = false;
        const cancelOnUserInput = () => {
          cancelled = true;
        };
        window.addEventListener('wheel', cancelOnUserInput, { passive: true, once: true });
        window.addEventListener('touchstart', cancelOnUserInput, { passive: true, once: true });
        const rafId = window.requestAnimationFrame(() => {
          if (!cancelled) {
            scrollImmediateTo(savedY);
          }
        });
        const timerId = window.setTimeout(() => {
          if (!cancelled) {
            scrollImmediateTo(savedY);
          }
          window.removeEventListener('wheel', cancelOnUserInput);
          window.removeEventListener('touchstart', cancelOnUserInput);
        }, 120);
        cancelPendingRestore = () => {
          window.cancelAnimationFrame(rafId);
          window.clearTimeout(timerId);
          window.removeEventListener('wheel', cancelOnUserInput);
          window.removeEventListener('touchstart', cancelOnUserInput);
        };
      }
    } else {
      scrollImmediateTo(0);
    }

    const focusTarget = document.querySelector<HTMLElement>('main h1, h1, main');
    if (focusTarget) {
      if (!focusTarget.hasAttribute('tabindex')) {
        focusTarget.setAttribute('tabindex', '-1');
      }
      focusTarget.focus({ preventScroll: true });
    }

    return () => {
      cancelPendingRestore?.();
    };
  }, [currentPathname, store.reducedMotion]);

  const { setActiveStory } = store;
  const handleCloseStory = useCallback(() => {
    setActiveStory(null);
  }, [setActiveStory]);

  const accessibilityAttrs = {
    'data-high-contrast': store.highContrast ? 'true' : 'false',
    'data-reduced-motion': store.reducedMotion ? 'true' : 'false',
    'data-season': store.activeSeason,
  };

  const renderScreenBody = () => {
    if (store.notFoundPath) {
      return (
        <NotFoundRouteScreen
          notFoundPath={store.notFoundPath}
          hasProfile={Boolean(store.profile)}
          onboardingCompleted={Boolean(store.profile?.onboardingCompleted)}
          onRecover={store.recoverFromNotFound}
        />
      );
    }

    if (store.appScreen === 'auth' || !store.profile) {
      return (
        <m.div
          key="auth"
          className="route-transition-stage"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={ROUTE_TRANSITION}
        >
          <AuthScreen
            mode={store.authMode}
            error={store.authError}
            successMessage={store.authSuccessMessage}
            isLoading={store.isAuthLoading}
            backendStatus={store.backendStatus}
            googleWebClientId={store.googleWebClientId}
            showBackendDialog={store.showBackendStatusDialog}
            onGoogleSignIn={store.signInWithGoogle}
            onGoogleCredential={store.verifyGoogleCredential}
            onQuickDemo={store.quickDemoLogin}
            onToggleBackendDialog={store.setShowBackendStatusDialog}
          />
        </m.div>
      );
    }

    if (store.appScreen === 'onboarding') {
      return (
        <m.div
          key="onboarding"
          className="route-transition-stage"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={ROUTE_TRANSITION}
        >
          <Suspense fallback={<ScreenSuspenseFallback />}>
            <OnboardingScreen onComplete={store.completeOnboardingIntro} />
          </Suspense>
        </m.div>
      );
    }

    if (store.appScreen === 'questionnaire') {
      return (
        <m.div
          key="questionnaire"
          className="route-transition-stage"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={ROUTE_TRANSITION}
        >
          <Suspense fallback={<ScreenSuspenseFallback />}>
            <QuestionnaireScreen
              answers={store.questionnaireAnswers}
              onSelectAnswer={store.submitQuestionnaireAnswer}
              onComplete={store.completeQuestionnaire}
            />
          </Suspense>
        </m.div>
      );
    }

    if (store.appScreen === 'diagnostic') {
      return (
        <m.div
          key="diagnostic"
          className="route-transition-stage"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={ROUTE_TRANSITION}
        >
          <Suspense fallback={<ScreenSuspenseFallback />}>
            <DiagnosticScreen
              qIndex={store.diagnosticIndex}
              score={store.diagnosticScore}
              finished={store.diagnosticFinished}
              recommendedPath={store.recommendedPath}
              onAnswer={store.answerDiagnosticQuestion}
              onStartAdventure={store.enterAdventureAfterDiagnostic}
            />
          </Suspense>
        </m.div>
      );
    }

    if (store.appScreen === 'quiz') {
      return (
        <m.div
          key="quiz"
          className="route-transition-stage"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={ROUTE_TRANSITION}
        >
          <Suspense fallback={<ScreenSuspenseFallback />}>
            <QuizScreen
              state={store.quizState}
              isSoundEnabled={store.isSoundEnabled}
              onToggleSound={store.toggleSound}
              onOptionSelected={store.selectQuizOption}
              onCheckAnswer={store.submitQuizAnswerAttempt}
              onNextQuestion={store.nextQuizQuestion}
              onExit={store.exitQuizToMap}
              matchingSelectedEnglish={store.matchingSelectedEnglish}
              matchingAnswers={store.matchingAnswers}
              onSelectMatchingEnglish={store.selectMatchingEnglish}
              onPairMatchingIndonesian={store.pairMatchingIndonesian}
              onAssignMatchingDirect={store.assignMatchingDirect}
              onUnpairMatching={store.unpairMatching}
              typedAnswer={store.typedAnswer}
              onTypedAnswerChange={store.setTypedAnswer}
              clueStep={store.clueStep}
              onAdvanceClue={store.advanceClueStep}
              scrambledSlots={store.scrambledSlots}
              availableLetters={store.availableLetters}
              onPickScrambledLetter={store.pickScrambledLetter}
              onPlaceScrambledLetterAt={store.placeScrambledLetterAt}
              onSwapScrambledSlots={store.swapScrambledSlots}
              onRemoveScrambledLetter={store.removeScrambledLetter}
              onResetScrambledLetters={store.resetScrambledLetters}
              sentenceBuilderSlots={store.sentenceBuilderSlots}
              availableSentenceChips={store.availableSentenceChips}
              onPickSentenceChip={store.pickSentenceChip}
              onInsertSentenceChipAt={store.insertSentenceChipAt}
              onReorderSentenceSlot={store.reorderSentenceSlot}
              onRemoveSentenceChip={store.removeSentenceChip}
              onResetSentenceBuilder={store.resetSentenceBuilder}
              categoryBucketAssignments={store.categoryBucketAssignments}
              selectedCategoryWord={store.selectedCategoryWord}
              onSelectCategoryWord={store.selectCategoryWord}
              onAssignCategoryWord={store.assignCategoryWord}
              onUnassignCategoryWord={store.unassignCategoryWord}
              memoryFlippedIndices={store.memoryFlippedIndices}
              memoryMatchedCards={store.memoryMatchedCards}
              onFlipMemoryCard={store.flipMemoryCard}
              selectedTrueFalse={store.selectedTrueFalse}
              onSelectTrueFalse={store.selectTrueFalse}
              selectedGridCoords={store.selectedGridCoords}
              onToggleGridCoord={store.toggleGridCoord}
              onClearGridCoords={store.clearGridCoords}
              onSelectRemedialOption={store.selectRemedialOption}
              onCheckRemedialAnswer={store.checkRemedialAnswer}
              onRetryRemedialTask={store.retryRemedialTask}
              onNextRemedialTask={store.nextRemedialTask}
              onSpeak={store.speakWord}
              activeCompanion={store.activeCompanion}
              companionSkills={store.companionSkills}
              skillAvailabilities={store.skillAvailabilities}
              activeSkillEffect={store.activeSkillEffect}
              skillStatusMessage={store.skillStatusMessage}
              secondChanceMessage={store.secondChanceMessage}
              preLevelSkill={store.preLevelSkill}
              reducedMotion={store.reducedMotion}
              onActivateSkill={store.activateQuizSkill}
              onDismissPreLevelSkill={store.dismissPreLevelSkill}
            />
          </Suspense>
        </m.div>
      );
    }

    return (
      <AppShell
        profile={store.profile}
        currentTab={store.currentTab}
        selectedPath={store.selectedPath}
        isSoundEnabled={store.isSoundEnabled}
        onSelectTab={store.setCurrentTab}
        onSelectPath={store.switchPath}
        onToggleSound={store.toggleSound}
        onLogout={store.logout}
      >
        {store.storageWarning && (
          <DismissibleBanner
            className="storage-warning-banner"
            message={store.storageWarning}
            onClose={store.dismissStorageWarning}
          />
        )}

        {store.dailyLimitError && (
          <DismissibleBanner
            className="daily-limit-banner"
            message={store.dailyLimitError}
            onClose={() => store.setDailyLimitError(null)}
          />
        )}

        <m.div
          key={store.currentTab}
          className={`route-transition-stage ${
            store.currentTab === 'map' ? 'route-transition-stage--map' : ''
          }`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={ROUTE_TRANSITION}
        >
          <Suspense fallback={<ScreenSuspenseFallback />}>
            {store.currentTab === 'map' && (
              <MapScreen
                levels={store.levels}
                activeCompanionId={store.profile.activeCompanionId}
                dailyCompletedCount={store.dailyCompletedCount}
                selectedLevel={store.selectedLevel}
                selectedRegion={store.selectedRegion}
                showFirstTimeGuide={store.showFirstTimeGuide}
                guideStep={store.guideStep}
                isNextStepChipDismissed={store.isNextStepChipDismissed}
                seasonTheme={store.seasonTheme}
                reducedMotion={store.reducedMotion}
                isRegionUnlocked={store.checkRegionUnlocked}
                onSelectLevel={store.setSelectedLevel}
                onSelectRegion={store.setSelectedRegion}
                onStartQuiz={store.startQuizForLevel}
                onAdvanceGuide={store.advanceGuide}
                onCompleteGuide={store.completeGuide}
                onReplayGuide={store.replayGuide}
                onDismissNextStepChip={store.dismissNextStepChip}
              />
            )}

            {store.currentTab === 'camp' && (
              <DashboardScreen
                profile={store.profile}
                levels={store.levels}
                selectedPath={store.selectedPath}
                dailyCompletedCount={store.dailyCompletedCount}
                timeUntilMidnightReset={store.timeUntilMidnightReset}
                dailyVocabAssignments={store.dailyVocabAssignments}
                onContinueToMap={(lvl) => {
                  if (lvl) store.setSelectedLevel(lvl);
                  store.setCurrentTab('map');
                }}
                onReplayGuide={store.replayGuide}
                onChangePath={store.switchPath}
              />
            )}

            {store.currentTab === 'lexicon' && (
              <VocabularyScreen
                allVocabulary={store.vocabularyList}
                filteredVocabulary={store.filteredVocabulary}
                searchQuery={store.vocabSearchQuery}
                activeCategory={store.vocabCategoryFilter}
                timeUntilMidnightReset={store.timeUntilMidnightReset}
                onSearchChange={store.setVocabSearchQuery}
                onCategoryChange={store.setVocabCategoryFilter}
                onToggleLearned={store.toggleLearnedWord}
                onSpeak={store.speakWord}
              />
            )}

            {store.currentTab === 'lore' && (
              <StoriesScreen
                completedStoryIds={store.loreReadStoryIds}
                activeStory={store.activeStory}
                allVocabulary={store.vocabularyList}
                isRegionUnlocked={store.checkRegionUnlocked}
                onOpenStory={store.setActiveStory}
                onCloseStory={handleCloseStory}
                onCompleteStory={store.markLoreStoryRead}
                onSpeak={store.speakWord}
              />
            )}

            {store.currentTab === 'beasts' && (
              <CompanionsScreen
                companions={store.companionsList}
                activeCompanionId={store.profile.activeCompanionId}
                currentStreak={store.profile.currentStreak}
                reducedMotion={store.reducedMotion}
                onEquipCompanion={store.equipCompanion}
              />
            )}

            {store.currentTab === 'settings' && (
              <SettingsScreen
                profile={store.profile}
                selectedPath={store.selectedPath}
                isSoundEnabled={store.isSoundEnabled}
                highContrast={store.highContrast}
                reducedMotion={store.reducedMotion}
                seasonPreference={store.seasonPreference}
                activeSeason={store.activeSeason}
                seasonTheme={store.seasonTheme}
                onToggleSound={store.toggleSound}
                onToggleHighContrast={store.toggleHighContrast}
                onToggleReducedMotion={store.toggleReducedMotion}
                onChangeSeasonPreference={store.setSeasonThemePreference}
                onChangePath={store.switchPath}
                onReplayGuide={store.replayGuide}
                onExportBackup={store.exportProgressBackup}
                onImportBackup={store.importProgressBackup}
                onLogout={store.logout}
              />
            )}
          </Suspense>
        </m.div>
      </AppShell>
    );
  };

  return (
    <UiLangProvider lang={uiLang}>
      <MotionConfig reducedMotion={motion.reduced ? 'always' : 'user'}>
        <LazyMotion features={domAnimation} strict>
          <div className="app-root" {...accessibilityAttrs}>
            {renderScreenBody()}
            <MotionDebugPanel />
          </div>
        </LazyMotion>
      </MotionConfig>
    </UiLangProvider>
  );
}

function DismissibleBanner({
  className,
  message,
  onClose,
}: {
  className: string;
  message: string;
  onClose: () => void;
}) {
  const { t } = useT();
  return (
    <div className={className} role="alert">
      <span>{message}</span>
      <button
        type="button"
        className="btn btn--secondary daily-limit-banner__close"
        onClick={onClose}
      >
        {t('common.close')}
      </button>
    </div>
  );
}

function NotFoundRouteScreen({
  notFoundPath,
  hasProfile,
  onboardingCompleted,
  onRecover,
}: {
  notFoundPath: string;
  hasProfile: boolean;
  onboardingCompleted: boolean;
  onRecover: () => void;
}) {
  const { t } = useT();
  return (
    <m.div
      key="not_found"
      className="route-transition-stage"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={ROUTE_TRANSITION}
    >
      <div className="flow-page">
        <main className="flow-container flow-container--centered">
          <div className="onboarding-card">
            <div className="onboarding-emblem" aria-hidden="true">
              <span>🧭</span>
            </div>
            <h1 className="flow-heading">{t('notFound.heading')}</h1>
            <p className="flow-subcopy">
              {t('notFound.bodyPrefix')} <strong>{notFoundPath}</strong> {t('notFound.bodyMiddle')}{' '}
              <em>Word Explorer</em>
              {t('notFound.bodySuffix')}
            </p>
            <button
              type="button"
              className="btn btn--primary flow-cta-btn"
              data-testid="not_found_recover_button"
              onClick={onRecover}
            >
              {hasProfile
                ? onboardingCompleted
                  ? t('notFound.backToMap')
                  : t('notFound.continueOnboarding')
                : t('notFound.backToLogin')}
            </button>
          </div>
        </main>
      </div>
    </m.div>
  );
}

export default App;
