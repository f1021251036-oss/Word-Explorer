import { AnimatePresence, m } from 'motion/react';
import { EXPEDITION_EASE, TRAIL_SPRING } from '../utils/motionPresets';
import {
  BackpackIcon,
  BookIcon,
  CheckmarkIcon,
  CompassIcon,
  CrossIcon,
  ExitIcon,
  MapIcon,
  ScrollIcon,
  SoundIcon,
  StarIcon,
} from '../components/ExpeditionIcons';
import {
  CategorySortRenderer,
  DragAndMatchRenderer,
  ImageVocabularyRenderer,
  InteractiveFillBlankRenderer,
  ListenAndTypeRenderer,
  MemoryFlipRenderer,
  PictureTapRenderer,
  SentenceBuilderRenderer,
  SentenceCompletionRenderer,
  TrueFalseRenderer,
  WordHuntRenderer,
  WordUnscrambleRenderer,
} from '../components/InteractiveQuizRenderers';
import { PreLevelSkillSheet } from '../components/PreLevelSkillSheet';
import { QuizSkillBar } from '../components/QuizSkillBar';
import { ParchmentDossierCard, TactileSignpostButton } from '../components/SignatureWidgets';
import type { CompanionAnimal, QuestionType, QuizUiState } from '../data/models';
import {
  findVocabForQuestion,
  type ActiveQuestionSkillEffect,
  type SkillAvailability,
} from '../skills/skillController';
import type { BeastSkillConfig } from '../skills/skillsConfig';
import {
  getLocalizedQuestionTypeBadge,
  localizeQuestionForUi,
  useT,
} from '../i18n/strings';

interface QuizScreenProps {
  state: QuizUiState;
  isSoundEnabled: boolean;
  onToggleSound: () => void;
  onOptionSelected: (opt: string) => void;
  onCheckAnswer: () => void;
  onNextQuestion: () => void;
  onExit: () => void;
  // Interactive Question State
  matchingSelectedEnglish: string | null;
  matchingAnswers: Record<string, string>;
  onSelectMatchingEnglish: (eng: string) => void;
  onPairMatchingIndonesian: (indo: string) => void;
  onAssignMatchingDirect: (eng: string, indo: string) => void;
  onUnpairMatching: (eng: string) => void;
  typedAnswer: string;
  onTypedAnswerChange: (val: string) => void;
  clueStep: number;
  onAdvanceClue: () => void;
  scrambledSlots: string[];
  availableLetters: Array<{ id: number; char: string }>;
  onPickScrambledLetter: (id: number, char: string) => void;
  onPlaceScrambledLetterAt: (id: number, char: string, slotIndex: number) => void;
  onSwapScrambledSlots: (fromIndex: number, toIndex: number) => void;
  onRemoveScrambledLetter: (slotIndex: number) => void;
  onResetScrambledLetters: () => void;
  sentenceBuilderSlots: string[];
  availableSentenceChips: Array<{ id: number; token: string }>;
  onPickSentenceChip: (id: number, token: string) => void;
  onInsertSentenceChipAt: (id: number, token: string, targetIndex: number) => void;
  onReorderSentenceSlot: (fromIndex: number, toIndex: number) => void;
  onRemoveSentenceChip: (slotIndex: number) => void;
  onResetSentenceBuilder: () => void;
  categoryBucketAssignments: Record<string, string>;
  selectedCategoryWord: string | null;
  onSelectCategoryWord: (word: string) => void;
  onAssignCategoryWord: (word: string, bucket: string) => void;
  onUnassignCategoryWord: (word: string) => void;
  memoryFlippedIndices: number[];
  memoryMatchedCards: string[];
  onFlipMemoryCard: (cardIndex: number, cardText: string, pairs: Record<string, string>) => void;
  selectedTrueFalse: boolean | null;
  onSelectTrueFalse: (value: boolean) => void;
  selectedGridCoords: Array<[number, number]>;
  onToggleGridCoord: (row: number, col: number) => void;
  onClearGridCoords: () => void;
  // Remedial
  onSelectRemedialOption: (opt: string) => void;
  onCheckRemedialAnswer: () => void;
  onRetryRemedialTask: () => void;
  onNextRemedialTask: () => void;
  onSpeak: (word: string) => void;
  // Companion Skills
  activeCompanion: CompanionAnimal;
  companionSkills: BeastSkillConfig[];
  skillAvailabilities: Record<string, SkillAvailability>;
  activeSkillEffect: ActiveQuestionSkillEffect | null;
  skillStatusMessage: string | null;
  secondChanceMessage: string | null;
  preLevelSkill: BeastSkillConfig | null;
  reducedMotion: boolean;
  onActivateSkill: (skillId: string) => void;
  onDismissPreLevelSkill: () => void;
}

const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  DRAG_AND_MATCH: 'PENCOCOKAN KATA',
  FILL_BLANK: 'MELENGKAPI LOG',
  IMAGE_VOCABULARY: 'IDENTIFIKASI VISUAL',
  WORD_UNSCRAMBLE: 'DEKODE HURUF',
  SCRAMBLED_LETTERS: 'DEKODE HURUF',
  SENTENCE_COMPLETION: 'SINTAKSIS KALIMAT',
  MULTIPLE_CHOICE: 'INQUIRI JALUR',
  SENTENCE_BUILDER: 'SUSUN KALIMAT',
  LISTEN_AND_TYPE: 'DENGAR & KETIK',
  PICTURE_TAP: 'KETUK GAMBAR',
  CATEGORY_SORT: 'SORTIR KATEGORI',
  MEMORY_FLIP: 'KARTU MEMORI',
  TRUE_OR_FALSE: 'BENAR ATAU SALAH',
  WORD_HUNT: 'CARI KATA',
};

function renderTypeBadgeIcon(type: QuestionType) {
  switch (type) {
    case 'DRAG_AND_MATCH':
    case 'WORD_HUNT':
      return <MapIcon size={14} />;
    case 'FILL_BLANK':
    case 'SENTENCE_COMPLETION':
    case 'SENTENCE_BUILDER':
      return <ScrollIcon size={14} />;
    case 'WORD_UNSCRAMBLE':
    case 'SCRAMBLED_LETTERS':
    case 'MEMORY_FLIP':
      return <BookIcon size={14} />;
    case 'LISTEN_AND_TYPE':
      return <SoundIcon size={14} enabled />;
    case 'CATEGORY_SORT':
      return <BackpackIcon size={14} />;
    default:
      return <CompassIcon size={14} />;
  }
}

export function QuizScreen(props: QuizScreenProps) {
  const { lang, t } = useT();
  const { state } = props;

  if (!state.isQuizFinished && props.preLevelSkill && state.questions.length > 0) {
    return (
      <PreLevelSkillSheet
        skill={props.preLevelSkill}
        questions={state.questions}
        reducedMotion={props.reducedMotion}
        onSpeak={props.onSpeak}
        onFinish={props.onDismissPreLevelSkill}
      />
    );
  }

  if (!state.isQuizFinished) {
    const currentQ = state.questions[state.currentQuestionIndex];
    if (!currentQ) return null;
    const localizedQ = localizeQuestionForUi(currentQ, findVocabForQuestion(currentQ), lang);
    const totalQuestions = state.questions.length;
    const pct = Math.round(((state.currentQuestionIndex + 1) / Math.max(1, totalQuestions)) * 100);
    const progressRatio =
      totalQuestions > 1 ? state.currentQuestionIndex / (totalQuestions - 1) : 1;
    const lockedFirstSlot = Boolean(props.activeSkillEffect?.lockScrambledFirstChar);

    const canCheck = (() => {
      switch (currentQ.type) {
        case 'DRAG_AND_MATCH': {
          const pairs = currentQ.matchingPairs ?? {};
          const keys = Object.keys(pairs);
          return keys.length > 0 && Object.keys(props.matchingAnswers).length === keys.length;
        }
        case 'FILL_BLANK':
        case 'LISTEN_AND_TYPE':
          return props.typedAnswer.trim().length > 0;
        case 'WORD_UNSCRAMBLE':
        case 'SCRAMBLED_LETTERS':
          return props.scrambledSlots.some((ch) => ch.length > 0);
        case 'SENTENCE_BUILDER':
          return props.sentenceBuilderSlots.length > 0;
        case 'CATEGORY_SORT': {
          const totalWords = Object.values(currentQ.categoryBuckets ?? {}).reduce(
            (sum, list) => sum + list.length,
            0
          );
          return (
            totalWords > 0 && Object.keys(props.categoryBucketAssignments).length === totalWords
          );
        }
        case 'MEMORY_FLIP': {
          const count = Object.keys(currentQ.matchingPairs ?? {}).length;
          return count > 0 && props.memoryMatchedCards.length === count * 2;
        }
        case 'TRUE_OR_FALSE':
          return props.selectedTrueFalse !== null;
        case 'WORD_HUNT':
          return props.selectedGridCoords.length === currentQ.targetWord.length;
        default:
          return state.selectedOption !== null;
      }
    })();

    return (
      <div className="quiz-page">
        <div className="quiz-container">
          {/* Surveyor Header Bar */}
          <header className="quiz-header-bar">
            <div className="quiz-header-actions">
              <button
                type="button"
                className="icon-btn quiz-icon-btn"
                aria-label={t('quiz.exitAria')}
                onClick={props.onExit}
                data-testid="exit_quiz_button"
              >
                <ExitIcon size={20} />
              </button>
              <button
                type="button"
                className="icon-btn quiz-icon-btn"
                aria-label={
                  props.isSoundEnabled ? t('quiz.soundMuteAria') : t('quiz.soundEnableAria')
                }
                onClick={props.onToggleSound}
                data-testid="quiz_sound_toggle_button"
              >
                <SoundIcon size={20} enabled={props.isSoundEnabled} />
              </button>
            </div>

            <span className="quiz-stage-seal">
              {t('quiz.stageSeal', { stage: state.stage, level: state.level })}
            </span>

            <span className="quiz-score-seal">
              {t('quiz.scoreSeal', { score: state.firstAttemptScore })}
            </span>
          </header>

          {/* Expedition Waypoint Track */}
          <div
            className="waypoint-track"
            aria-label={t('quiz.trackAria', {
              current: state.currentQuestionIndex + 1,
              total: totalQuestions,
            })}
          >
            <div className="waypoint-track-labels">
              <span>
                {t('quiz.trackLabel', {
                  current: state.currentQuestionIndex + 1,
                  total: totalQuestions,
                })}
              </span>
              <span>{t('quiz.trackPct', { pct })}</span>
            </div>
            <div className="waypoint-track-bar">
              <div className="waypoint-track-dash" aria-hidden="true" />
              <m.div
                className="waypoint-track-fill"
                initial={false}
                animate={{ scaleX: progressRatio }}
                transition={TRAIL_SPRING}
                aria-hidden="true"
              />
              <div className="waypoint-dots-row">
                {Array.from({ length: totalQuestions }, (_, idx) => {
                  const isDone = idx < state.currentQuestionIndex;
                  const isCurrent = idx === state.currentQuestionIndex;
                  return (
                    <span
                      key={idx}
                      className={`waypoint-dot ${
                        isCurrent ? 'is-current' : isDone ? 'is-done' : ''
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Question Dossier Sheet */}
          <ParchmentDossierCard className="quiz-prompt-card">
            <div className="quiz-prompt-top">
              <span className="quiz-type-badge">
                {renderTypeBadgeIcon(currentQ.type)}
                <span>
                  {getLocalizedQuestionTypeBadge(currentQ.type, QUESTION_TYPE_LABEL, lang)}
                </span>
              </span>
              <button
                type="button"
                className="quiz-listen-badge"
                onClick={() => props.onSpeak(currentQ.targetWord)}
                data-testid="pronunciation_speaker_button"
              >
                <SoundIcon size={14} enabled />
                <span>{t('quiz.listenBtn')}</span>
              </button>
            </div>

            <h1 className="quiz-prompt-heading">{localizedQ.prompt}</h1>
            {localizedQ.subText && <p className="quiz-prompt-sub">{localizedQ.subText}</p>}
          </ParchmentDossierCard>

          {/* Active Beast Skill Bar */}
          <QuizSkillBar
            activeBeast={props.activeCompanion}
            skills={props.companionSkills}
            availabilities={props.skillAvailabilities}
            activeEffect={props.activeSkillEffect}
            reducedMotion={props.reducedMotion}
            onActivateSkill={props.onActivateSkill}
            statusMessage={props.skillStatusMessage}
          />

          {/* CLUE_BOOST Existing Hint Box */}
          {props.activeSkillEffect?.mechanic === 'CLUE_BOOST' &&
            props.activeSkillEffect.clueBoostLines && (
              <div className="clue-box" role="region" aria-label={t('quiz.clueBoxAria')}>
                {props.activeSkillEffect.clueBoostLines.map((line, i) => (
                  <p key={i} style={i > 0 ? { marginTop: '6px' } : undefined}>
                    {line}
                  </p>
                ))}
              </div>
            )}

          {/* SECOND_CHANCE Retry Prompt (does not touch scoring or feedback flow) */}
          {props.secondChanceMessage && !state.isAnswerChecked && (
            <div
              className="quiz-second-chance-banner"
              role="status"
              aria-live="polite"
              data-testid="second_chance_banner"
            >
              <strong>{t('quiz.secondChanceStrong')}</strong> {props.secondChanceMessage}
            </div>
          )}

          {/* Interactive Exercise Renderer */}
          <div className="quiz-renderer-stage">
            {(() => {
              switch (currentQ.type) {
                case 'DRAG_AND_MATCH':
                  return (
                    <DragAndMatchRenderer
                      question={localizedQ}
                      matchingSelectedEnglish={props.matchingSelectedEnglish}
                      matchingAnswers={props.matchingAnswers}
                      isAnswerChecked={state.isAnswerChecked}
                      skillEffect={props.activeSkillEffect}
                      onSelectEnglish={props.onSelectMatchingEnglish}
                      onPairIndonesian={props.onPairMatchingIndonesian}
                      onAssignDirect={props.onAssignMatchingDirect}
                      onUnpair={props.onUnpairMatching}
                      onSpeak={props.onSpeak}
                    />
                  );
                case 'FILL_BLANK':
                  return (
                    <InteractiveFillBlankRenderer
                      question={localizedQ}
                      typedAnswer={props.typedAnswer}
                      clueStep={props.clueStep}
                      isAnswerChecked={state.isAnswerChecked}
                      skillEffect={props.activeSkillEffect}
                      onTypedChange={props.onTypedAnswerChange}
                      onAdvanceClue={props.onAdvanceClue}
                      onSpeak={props.onSpeak}
                      onSubmitEnter={() => {
                        if (!state.isAnswerChecked) {
                          if (canCheck) props.onCheckAnswer();
                        } else {
                          props.onNextQuestion();
                        }
                      }}
                    />
                  );
                case 'WORD_UNSCRAMBLE':
                case 'SCRAMBLED_LETTERS':
                  return (
                    <WordUnscrambleRenderer
                      slots={props.scrambledSlots}
                      availableLetters={props.availableLetters}
                      isAnswerChecked={state.isAnswerChecked}
                      reducedMotion={props.reducedMotion}
                      skillEffect={props.activeSkillEffect}
                      lockedFirstSlot={lockedFirstSlot}
                      onPickLetter={props.onPickScrambledLetter}
                      onPlaceLetterAt={props.onPlaceScrambledLetterAt}
                      onSwapSlots={props.onSwapScrambledSlots}
                      onRemoveSlot={props.onRemoveScrambledLetter}
                      onReset={props.onResetScrambledLetters}
                    />
                  );
                case 'SENTENCE_BUILDER':
                  return (
                    <SentenceBuilderRenderer
                      slots={props.sentenceBuilderSlots}
                      availableChips={props.availableSentenceChips}
                      isAnswerChecked={state.isAnswerChecked}
                      reducedMotion={props.reducedMotion}
                      skillEffect={props.activeSkillEffect}
                      onPickChip={props.onPickSentenceChip}
                      onInsertChipAt={props.onInsertSentenceChipAt}
                      onReorderSlot={props.onReorderSentenceSlot}
                      onRemoveSlot={props.onRemoveSentenceChip}
                      onReset={props.onResetSentenceBuilder}
                    />
                  );
                case 'LISTEN_AND_TYPE':
                  return (
                    <ListenAndTypeRenderer
                      question={localizedQ}
                      typedAnswer={props.typedAnswer}
                      clueStep={props.clueStep}
                      isAnswerChecked={state.isAnswerChecked}
                      skillEffect={props.activeSkillEffect}
                      onTypedChange={props.onTypedAnswerChange}
                      onAdvanceClue={props.onAdvanceClue}
                      onSpeak={props.onSpeak}
                      onSubmitEnter={() => {
                        if (!state.isAnswerChecked) {
                          if (canCheck) props.onCheckAnswer();
                        } else {
                          props.onNextQuestion();
                        }
                      }}
                    />
                  );
                case 'PICTURE_TAP':
                  return (
                    <PictureTapRenderer
                      question={localizedQ}
                      selectedOption={state.selectedOption}
                      isAnswerChecked={state.isAnswerChecked}
                      isAnswerCorrect={state.isAnswerCorrect}
                      skillEffect={props.activeSkillEffect}
                      onSelectOption={props.onOptionSelected}
                    />
                  );
                case 'CATEGORY_SORT':
                  return (
                    <CategorySortRenderer
                      question={localizedQ}
                      assignments={props.categoryBucketAssignments}
                      selectedWord={props.selectedCategoryWord}
                      isAnswerChecked={state.isAnswerChecked}
                      reducedMotion={props.reducedMotion}
                      skillEffect={props.activeSkillEffect}
                      onSelectWord={props.onSelectCategoryWord}
                      onAssignWord={props.onAssignCategoryWord}
                      onUnassignWord={props.onUnassignCategoryWord}
                    />
                  );
                case 'MEMORY_FLIP':
                  return (
                    <MemoryFlipRenderer
                      question={localizedQ}
                      flippedIndices={props.memoryFlippedIndices}
                      matchedCards={props.memoryMatchedCards}
                      isAnswerChecked={state.isAnswerChecked}
                      reducedMotion={props.reducedMotion}
                      skillEffect={props.activeSkillEffect}
                      onFlipCard={props.onFlipMemoryCard}
                    />
                  );
                case 'TRUE_OR_FALSE':
                  return (
                    <TrueFalseRenderer
                      question={localizedQ}
                      selectedTrueFalse={props.selectedTrueFalse}
                      isAnswerChecked={state.isAnswerChecked}
                      isAnswerCorrect={state.isAnswerCorrect}
                      skillEffect={props.activeSkillEffect}
                      onSelectTrueFalse={props.onSelectTrueFalse}
                    />
                  );
                case 'WORD_HUNT':
                  return (
                    <WordHuntRenderer
                      question={localizedQ}
                      selectedCoords={props.selectedGridCoords}
                      isAnswerChecked={state.isAnswerChecked}
                      skillEffect={props.activeSkillEffect}
                      onToggleCoord={props.onToggleGridCoord}
                      onClearCoords={props.onClearGridCoords}
                    />
                  );
                case 'IMAGE_VOCABULARY':
                  return (
                    <ImageVocabularyRenderer
                      question={localizedQ}
                      selectedOption={state.selectedOption}
                      isAnswerChecked={state.isAnswerChecked}
                      isAnswerCorrect={state.isAnswerCorrect}
                      skillEffect={props.activeSkillEffect}
                      onOptionSelected={props.onOptionSelected}
                    />
                  );
                default:
                  return (
                    <SentenceCompletionRenderer
                      question={localizedQ}
                      selectedOption={state.selectedOption}
                      isAnswerChecked={state.isAnswerChecked}
                      isAnswerCorrect={state.isAnswerCorrect}
                      skillEffect={props.activeSkillEffect}
                      onOptionSelected={props.onOptionSelected}
                    />
                  );
              }
            })()}
          </div>

          {/* Immediate Feedback Card */}
          <AnimatePresence mode="wait">
            {state.isAnswerChecked && (
              <m.div
                key={`feedback-${state.currentQuestionIndex}-${state.isAnswerCorrect ? 'ok' : 'wrong'}`}
                className={`quiz-feedback-card ${state.isAnswerCorrect ? 'is-correct' : 'is-wrong'}`}
                role="status"
                initial={
                  state.isAnswerCorrect
                    ? { opacity: 0, scale: 0.95 }
                    : { opacity: 0, x: 0 }
                }
                animate={
                  state.isAnswerCorrect
                    ? { opacity: 1, scale: [0.95, 1.02, 1] }
                    : { opacity: 1, x: [0, -6, 6, -4, 4, 0] }
                }
                exit={{ opacity: 0 }}
                transition={
                  state.isAnswerCorrect
                    ? { duration: 0.24, ease: EXPEDITION_EASE }
                    : { duration: 0.3, ease: 'easeInOut' }
                }
              >
                <div className="quiz-feedback-head">
                  {state.isAnswerCorrect ? (
                    <m.span
                      style={{ display: 'inline-flex', alignItems: 'center' }}
                      initial={{ scale: 0.55 }}
                      animate={{ scale: [0.55, 1.2, 1] }}
                      transition={{ duration: 0.24, ease: EXPEDITION_EASE }}
                    >
                      <CheckmarkIcon size={20} />
                    </m.span>
                  ) : (
                    <CrossIcon size={20} />
                  )}
                  <strong>
                    {state.isAnswerCorrect
                      ? t('quiz.feedbackCorrectHead')
                      : t('quiz.feedbackWrongHead')}
                  </strong>
                </div>
                <p className="quiz-feedback-body">
                  {state.isAnswerCorrect
                    ? localizedQ.explanation
                    : localizedQ.failureFeedback ?? localizedQ.explanation}
                </p>
              </m.div>
            )}
          </AnimatePresence>

          {/* Action CTA */}
          <div className="quiz-action-footer">
            {!state.isAnswerChecked ? (
              <TactileSignpostButton
                label={t('quiz.checkBtn')}
                onClick={props.onCheckAnswer}
                disabled={!canCheck}
                testTag="quiz_check_button"
              />
            ) : (
              <TactileSignpostButton
                label={
                  state.currentQuestionIndex < totalQuestions - 1
                    ? t('quiz.nextBtn')
                    : t('quiz.finishBtn')
                }
                onClick={props.onNextQuestion}
                testTag="quiz_next_button"
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     REMEDIAL OBLIGATION MODE
     ========================================================= */
  if (state.isRemedialMode && !state.isLevelCompleted) {
    const task = state.remedialTasks[state.currentRemedialIndex];
    if (!task) return null;
    const localizedTaskQ = localizeQuestionForUi(
      task.question,
      findVocabForQuestion(task.question),
      lang
    );

    return (
      <div className="quiz-page">
        <div className="quiz-container">
          <header className="quiz-header-bar">
            <button
              type="button"
              className="icon-btn quiz-icon-btn"
              aria-label={t('quiz.remedialExitAria')}
              onClick={props.onExit}
            >
              <ExitIcon size={20} />
            </button>
            <span className="quiz-stage-seal">
              {t('quiz.remedialHeader', {
                current: state.currentRemedialIndex + 1,
                total: state.initialRemedialCount,
              })}
            </span>
            <span className="quiz-score-seal">
              {t('quiz.remedialInitialScore', { score: state.firstAttemptScore })}
            </span>
          </header>

          <ParchmentDossierCard>
            <div className="remedial-banner-row">
              <span className="remedial-compass-seal">
                <CompassIcon size={22} />
              </span>
              <div>
                <h1 className="dossier-card-heading">{t('quiz.remedialTitle')}</h1>
                <p className="dossier-subtext">
                  {t('quiz.remedialSub', {
                    current: state.currentRemedialIndex + 1,
                    total: state.initialRemedialCount,
                  })}
                </p>
              </div>
            </div>
          </ParchmentDossierCard>

          <ParchmentDossierCard>
            <h2 className="quiz-prompt-heading">{localizedTaskQ.prompt}</h2>
            {localizedTaskQ.subText && (
              <p className="quiz-prompt-sub">{localizedTaskQ.subText}</p>
            )}
          </ParchmentDossierCard>

          <div className="quiz-options-list">
            {task.question.options.map((opt, idx) => {
              const isSelected = state.remedialSelectedOption === opt;
              const isRight = opt === task.question.correctAnswer;
              let stateClass = '';
              if (state.isRemedialChecked) {
                if (isRight) stateClass = 'is-correct';
                else if (isSelected && !state.isRemedialCorrect) stateClass = 'is-wrong';
              } else if (isSelected) {
                stateClass = 'is-selected';
              }
              return (
                <m.button
                  key={opt}
                  type="button"
                  disabled={state.isRemedialChecked}
                  className={`quiz-option-btn ${stateClass}`}
                  onClick={() => props.onSelectRemedialOption(opt)}
                  data-testid={`remedial_option_${idx}`}
                  animate={
                    state.isRemedialChecked && isSelected && !state.isRemedialCorrect
                      ? { x: [0, -6, 6, -4, 4, 0] }
                      : { x: 0 }
                  }
                  transition={{ duration: 0.3, ease: 'easeInOut' }}
                >
                  <span className={`option-letter ${isSelected ? 'is-selected' : ''}`}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="quiz-option-label">{opt}</span>
                  {state.isRemedialChecked && isRight && (
                    <m.span
                      style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--color-on-success)', flexShrink: 0 }}
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: [0.6, 1.18, 1], opacity: 1 }}
                      transition={{ duration: 0.24 }}
                    >
                      <CheckmarkIcon size={18} />
                    </m.span>
                  )}
                  {state.isRemedialChecked && isSelected && !state.isRemedialCorrect && (
                    <CrossIcon size={18} style={{ color: 'var(--color-error-text)', flexShrink: 0 }} />
                  )}
                </m.button>
              );
            })}
          </div>

          <div className="quiz-action-footer">
            {!state.isRemedialChecked ? (
              <TactileSignpostButton
                label={t('quiz.remedialCheckBtn')}
                onClick={props.onCheckRemedialAnswer}
                disabled={state.remedialSelectedOption === null}
                testTag="remedial_check_button"
              />
            ) : state.isRemedialCorrect ? (
              <TactileSignpostButton
                label={t('quiz.remedialNextBtn')}
                onClick={props.onNextRemedialTask}
                testTag="remedial_next_button"
              />
            ) : (
              <TactileSignpostButton
                label={t('quiz.remedialRetryBtn')}
                variant="terracotta"
                onClick={props.onRetryRemedialTask}
                testTag="remedial_retry_button"
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================
     LEVEL CELEBRATION CERTIFICATE
     ========================================================= */
  return (
    <div className="quiz-page quiz-page--celebration">
      <div className="quiz-container quiz-container--narrow">
        <ParchmentDossierCard className="celebration-card">
          <div className="celebration-seal">
            <StarIcon size={40} />
          </div>
          <span className="celebration-kicker">{t('quiz.celebrationKicker')}</span>
          <h1 className="celebration-title">{t('quiz.celebrationTitle')}</h1>
          <p className="celebration-body">
            {t('quiz.celebrationBody', {
              stage: state.stage,
              level: state.level,
              score: state.firstAttemptScore,
            })}
          </p>

          <div
            className="celebration-stars-row"
            aria-label={t('quiz.celebrationStarsAria', { stars: state.starsAwarded })}
          >
            {[0, 1, 2].map((idx) => {
              const earned = idx < state.starsAwarded;
              return (
                <m.span
                  key={idx}
                  className={`celebration-star-pip ${earned ? 'is-earned' : ''}`}
                  initial={
                    earned
                      ? { opacity: 0, scale: 0.45, y: 6 }
                      : { opacity: 0.65, scale: 0.92 }
                  }
                  animate={
                    earned
                      ? { opacity: 1, scale: [0.45, 1.18, 1], y: 0 }
                      : { opacity: 0.65, scale: 1 }
                  }
                  transition={{
                    duration: 0.32,
                    delay: 0.14 + idx * 0.14,
                    ease: EXPEDITION_EASE,
                  }}
                >
                  <StarIcon size={26} filled={earned} />
                </m.span>
              );
            })}
          </div>

          <p className="celebration-stars-label">
            {t('quiz.celebrationStarsLabel', { stars: state.starsAwarded })}
          </p>

          <TactileSignpostButton
            label={t('quiz.celebrationBackBtn')}
            onClick={props.onExit}
            testTag="celebration_card_back_button"
          />
        </ParchmentDossierCard>
      </div>
    </div>
  );
}
