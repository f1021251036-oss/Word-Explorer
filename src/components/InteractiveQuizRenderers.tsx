import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { FLIP_DURATION_MS, FLIP_REDUCED_DURATION_MS, FlipCard } from '../ui/FlipCard';
import {
  captureFlipRects,
  FLIP_LETTER_FLIGHT_MS,
  FLIP_SORT_MS,
  playFlipTransitions,
  useDragController,
} from '../ui/drag/useDragItem';
import { POPOVER_TRANSITION } from '../utils/motionPresets';
import {
  CheckmarkIcon,
  CompassIcon,
  CrossIcon,
  LockIcon,
  ResetIcon,
  ScrollIcon,
  SoundIcon,
} from './ExpeditionIcons';
import { PictureTapArtwork } from './pictureTap/PictureTapArtwork';
import { ParchmentDossierCard } from './SignatureWidgets';
import { javaStringHashCode, shuffleWithRng } from '../data/questionGenerator';
import type { PictureOption, Question } from '../data/vocabCatalog';
import type { ActiveQuestionSkillEffect } from '../skills/skillController';
import { translateCategoryBucketLabel, useT } from '../i18n/strings';

function deterministicRng(seedStr: string): () => number {
  let state = (Math.abs(javaStringHashCode(seedStr)) + 1) >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/* =========================================================
   TWO-STEP CLUE DRAWER (Shared by FillBlank & ListenAndType)
   ========================================================= */
function ClueDrawer({
  question,
  clueStep,
  onAdvanceClue,
}: {
  question: Question;
  clueStep: number;
  onAdvanceClue: () => void;
}) {
  const { lang, t } = useT();
  if (!question.hintsEnabled) {
    return <p className="quiz-no-hint-note">{t('ir.noHintsMaster')}</p>;
  }
  const clue1 = question.clue ?? question.hint;
  if (!clue1) return null;
  const clue2 =
    question.clue2 ??
    (lang === 'en'
      ? `This word has ${question.targetWord.length} letters.`
      : `Kata ini terdiri dari ${question.targetWord.length} huruf.`);

  return (
    <div className="clue-drawer">
      <button
        type="button"
        className="clue-toggle-btn"
        onClick={onAdvanceClue}
        data-testid="fill_blank_hint_button"
      >
        <ScrollIcon size={16} />
        <span>
          {clueStep === 0
            ? t('ir.clueStep0')
            : clueStep === 1
            ? t('ir.clueStep1')
            : t('ir.clueStep2')}
        </span>
      </button>

      <AnimatePresence>
        {clueStep > 0 && (
          <m.div
            key={`clue-${clueStep}`}
            className="clue-box"
            data-lenis-prevent=""
            initial={{ opacity: 0, scale: 0.97, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -4 }}
            transition={POPOVER_TRANSITION}
          >
            <p>
              <strong>{t('ir.clueFuncLabel')}</strong> {clue1}
            </p>
            {clueStep >= 2 && (
              <p style={{ marginTop: '6px' }}>
                <strong>{t('ir.clueExtraLabel')}</strong> {clue2}
              </p>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* =========================================================
   1. DRAG AND MATCH (Mouse DnD + Touch/Click + Keyboard)
   ========================================================= */
export function DragAndMatchRenderer({
  question,
  matchingSelectedEnglish,
  matchingAnswers,
  isAnswerChecked,
  skillEffect,
  onSelectEnglish,
  onPairIndonesian,
  onAssignDirect,
  onUnpair,
  onSpeak,
}: {
  question: Question;
  matchingSelectedEnglish: string | null;
  matchingAnswers: Record<string, string>;
  isAnswerChecked: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onSelectEnglish: (eng: string) => void;
  onPairIndonesian: (indo: string) => void;
  onAssignDirect: (eng: string, indo: string) => void;
  onUnpair: (eng: string) => void;
  onSpeak: (word: string) => void;
}) {
  const { t } = useT();
  const [dragHoverIndo, setDragHoverIndo] = useState<string | null>(null);
  const pairs = question.matchingPairs ?? {};
  const englishWords = useMemo(() => Object.keys(pairs), [pairs]);
  const indonesianWords = useMemo(
    () => shuffleWithRng(Object.values(pairs), deterministicRng(`${question.id}_match`)),
    [pairs, question.id]
  );
  const eliminatedIndoSet = useMemo(
    () => new Set(skillEffect?.eliminatedIndoOptions ?? []),
    [skillEffect?.eliminatedIndoOptions]
  );

  return (
    <div className="quiz-block" data-lenis-prevent="">
      <p className="quiz-instruction">{t('ir.matchInstruction')}</p>

      <div className="match-columns">
        <div className="match-col">
          {englishWords.map((eng) => {
            const isSelected = matchingSelectedEnglish === eng;
            const isPaired = Boolean(matchingAnswers[eng]);
            return (
              <button
                key={eng}
                type="button"
                draggable={!isAnswerChecked}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', eng);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onClick={() => {
                  if (!isAnswerChecked) {
                    onSelectEnglish(eng);
                    onSpeak(eng);
                  }
                }}
                className={`match-card match-card--eng ${isSelected ? 'is-selected' : ''} ${
                  isPaired ? 'is-paired' : ''
                }`}
                data-testid={`match_eng_${eng}`}
              >
                <span className="match-eng-text">{eng}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {isPaired && <CheckmarkIcon size={15} />}
                  {isSelected && !isPaired && (
                    <span className="state-tag state-tag--selected">{t('ir.selectedTag')}</span>
                  )}
                  <SoundIcon size={16} enabled />
                </span>
              </button>
            );
          })}
        </div>

        <div className="match-col">
          {indonesianWords.map((indo) => {
            const pairedEntry = Object.entries(matchingAnswers).find(([, val]) => val === indo);
            const pairedEng = pairedEntry?.[0] ?? null;
            const isDragOver = dragHoverIndo === indo;
            const matchesEliminatedTarget =
              !skillEffect?.eliminatedForEnglish ||
              skillEffect.eliminatedForEnglish === matchingSelectedEnglish;
            const isEliminated =
              eliminatedIndoSet.has(indo) &&
              Boolean(matchingSelectedEnglish) &&
              matchesEliminatedTarget &&
              !pairedEng;

            return (
              <button
                key={indo}
                type="button"
                disabled={isEliminated}
                onDragOver={(e) => {
                  if (!isAnswerChecked && !isEliminated) {
                    e.preventDefault();
                    setDragHoverIndo(indo);
                  }
                }}
                onDragLeave={() => setDragHoverIndo((prev) => (prev === indo ? null : prev))}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragHoverIndo(null);
                  if (isAnswerChecked || isEliminated) return;
                  const droppedEng = e.dataTransfer.getData('text/plain');
                  if (droppedEng && englishWords.includes(droppedEng)) {
                    onAssignDirect(droppedEng, indo);
                  }
                }}
                onClick={() => {
                  if (isAnswerChecked || isEliminated) return;
                  if (matchingSelectedEnglish) {
                    onPairIndonesian(indo);
                  } else if (pairedEng) {
                    onUnpair(pairedEng);
                  }
                }}
                className={`match-card match-card--indo ${pairedEng ? 'is-selected' : ''} ${
                  isDragOver ? 'is-drop-hover' : ''
                } ${isEliminated ? 'is-skill-eliminated' : ''}`}
                data-testid={`match_indo_${indo}`}
              >
                <span className="match-indo-text">{indo}</span>
                {isEliminated && (
                  <span className="state-tag state-tag--wrong">{t('ir.eliminatedTag')}</span>
                )}
                {pairedEng && (
                  <span className="match-paired-tag">
                    ➔ {pairedEng} {!isAnswerChecked && <small>({t('ir.unpairHint')})</small>}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   2. FILL IN THE BLANK
   ========================================================= */
export function InteractiveFillBlankRenderer({
  question,
  typedAnswer,
  clueStep,
  isAnswerChecked,
  skillEffect,
  onTypedChange,
  onAdvanceClue,
  onSpeak,
  onSubmitEnter,
}: {
  question: Question;
  typedAnswer: string;
  clueStep: number;
  isAnswerChecked: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onTypedChange: (value: string) => void;
  onAdvanceClue: () => void;
  onSpeak: (word: string) => void;
  onSubmitEnter?: () => void;
}) {
  void skillEffect;
  const { t } = useT();
  return (
    <div className="quiz-block">
      <div className="quiz-surface-card">
        <span className="quiz-surface-kicker">{t('ir.fillBlankKicker')}</span>
        <p className="quiz-sentence-text">{question.sentenceWithBlank ?? question.prompt}</p>
      </div>

      <div className="quiz-input-wrap">
        <input
          type="text"
          value={typedAnswer}
          disabled={isAnswerChecked}
          onChange={(e) => onTypedChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onSubmitEnter) {
              e.preventDefault();
              onSubmitEnter();
            }
          }}
          placeholder={t('ir.fillBlankPlaceholder')}
          aria-label={t('ir.fillBlankAria')}
          className="quiz-text-input"
          data-testid="fill_blank_input_field"
        />
        <button
          type="button"
          className="quiz-input-speak-btn"
          aria-label={t('ir.listenKeywordAria')}
          onClick={() => onSpeak(question.correctAnswer)}
        >
          <SoundIcon size={18} enabled />
        </button>
      </div>

      {isAnswerChecked && (
        <p className="quiz-answer-key">
          {t('ir.answerKeyPrefix')} {question.correctAnswer}
        </p>
      )}

      <ClueDrawer question={question} clueStep={clueStep} onAdvanceClue={onAdvanceClue} />
    </div>
  );
}

/* =========================================================
   3. WORD UNSCRAMBLE / SCRAMBLED LETTERS
   ========================================================= */
type ScrambleDragPayload =
  | { source: 'pool'; id: number; char: string }
  | { source: 'slot'; slotIndex: number; char: string };

export function WordUnscrambleRenderer({
  slots,
  availableLetters,
  isAnswerChecked,
  reducedMotion = false,
  skillEffect,
  lockedFirstSlot,
  onPickLetter,
  onPlaceLetterAt,
  onSwapSlots,
  onRemoveSlot,
  onReset,
}: {
  slots: string[];
  availableLetters: Array<{ id: number; char: string }>;
  isAnswerChecked: boolean;
  reducedMotion?: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  lockedFirstSlot?: boolean;
  onPickLetter: (id: number, char: string) => void;
  onPlaceLetterAt: (id: number, char: string, slotIndex: number) => void;
  onSwapSlots: (fromIndex: number, toIndex: number) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onReset: () => void;
}) {
  const { t } = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  const [hoveredTarget, setHoveredTarget] = useState<string | null>(null);
  const lastRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const skipFlipKeyRef = useRef<string | null>(null);
  const pendingFlightRef = useRef<{
    kind: 'to-slot' | 'to-pool';
    targetKey?: string;
    char: string;
    rect: DOMRect;
    prevPoolIds?: Set<number>;
  } | null>(null);

  const partialCorrectSet = useMemo(
    () => new Set(skillEffect?.partialScrambledCorrectIndices ?? []),
    [skillEffect?.partialScrambledCorrectIndices]
  );

  const filledCount = slots.filter((c) => c.length > 0).length;
  const totalSlots = Math.max(slots.length, filledCount + availableLetters.length);
  const slotIndices = useMemo(
    () => Array.from({ length: totalSlots }, (_, i) => i),
    [totalSlots]
  );

  const drag = useDragController<ScrambleDragPayload>({
    disabled: isAnswerChecked,
    reducedMotion,
    pressScale: true,
    getDropTargets: () => {
      const root = rootRef.current;
      if (!root) return [];
      const targets: Array<{ id: string; el: HTMLElement }> = [];
      root.querySelectorAll<HTMLElement>('[data-scramble-slot]').forEach((el) => {
        const idx = Number(el.dataset.scrambleSlot);
        if (lockedFirstSlot && idx === 0) return;
        targets.push({ id: `slot:${idx}`, el });
      });
      const poolEl = root.querySelector<HTMLElement>('[data-scramble-pool]');
      if (poolEl) {
        targets.push({ id: 'pool', el: poolEl });
      }
      return targets;
    },
    onHoverChange: (targetId, _x, _y, payload) => {
      if (!targetId) {
        setHoveredTarget(null);
        return;
      }
      if (targetId === 'pool' && payload.source !== 'slot') {
        setHoveredTarget(null);
        return;
      }
      setHoveredTarget(targetId);
    },
    onDrop: (targetId, payload) => {
      if (!targetId) return { accepted: false };

      if (targetId === 'pool') {
        if (payload.source !== 'slot') return { accepted: false };
        if (lockedFirstSlot && payload.slotIndex === 0) return { accepted: false };
        const prevIds = new Set(availableLetters.map((a) => a.id));
        skipFlipKeyRef.current = null;
        onRemoveSlot(payload.slotIndex);
        return {
          accepted: true,
          resolveLandElement: () => {
            const root = rootRef.current;
            if (!root) return null;
            const poolButtons = Array.from(root.querySelectorAll<HTMLElement>('[data-pool-id]'));
            return (
              poolButtons.find((el) => !prevIds.has(Number(el.dataset.poolId))) ??
              root.querySelector<HTMLElement>('[data-scramble-pool]')
            );
          },
        };
      }

      if (targetId.startsWith('slot:')) {
        const targetIdx = Number(targetId.slice(5));
        if (!Number.isFinite(targetIdx) || (lockedFirstSlot && targetIdx === 0)) {
          return { accepted: false };
        }
        skipFlipKeyRef.current = `slot_${targetIdx}`;
        if (payload.source === 'pool') {
          onPlaceLetterAt(payload.id, payload.char, targetIdx);
        } else {
          if (payload.slotIndex === targetIdx) return { accepted: false };
          onSwapSlots(payload.slotIndex, targetIdx);
        }
        return {
          accepted: true,
          resolveLandElement: () =>
            rootRef.current?.querySelector<HTMLElement>(`[data-scramble-slot="${targetIdx}"]`) ?? null,
        };
      }

      return { accepted: false };
    },
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const currentRects = captureFlipRects(root);
    let overrideOrigin: { key: string; rect: DOMRect } | null = null;
    const pending = pendingFlightRef.current;

    if (pending) {
      if (pending.kind === 'to-slot' && pending.targetKey) {
        overrideOrigin = { key: pending.targetKey, rect: pending.rect };
      } else if (pending.kind === 'to-pool' && pending.prevPoolIds) {
        const returned = availableLetters.find((item) => !pending.prevPoolIds?.has(item.id));
        if (returned) {
          overrideOrigin = { key: `pool_${returned.id}`, rect: pending.rect };
        }
      }
      pendingFlightRef.current = null;
    }

    const skip = skipFlipKeyRef.current;
    skipFlipKeyRef.current = null;

    const cleanup = playFlipTransitions(root, lastRectsRef.current, {
      durationMs: FLIP_LETTER_FLIGHT_MS,
      reducedMotion,
      skipKey: skip,
      overrideOriginRect: overrideOrigin,
    });
    lastRectsRef.current = currentRects;
    return cleanup;
  }, [availableLetters, reducedMotion, slots]);

  return (
    <div ref={rootRef} className="quiz-block">
      <p className="quiz-instruction">{t('ir.scrambleInstruction')}</p>

      <div className="scramble-slots-box">
        <div className="scramble-row">
          {slotIndices.map((idx) => {
            const char = slots[idx] ?? '';
            const isFilled = char.length > 0;
            const isLockedFirst = Boolean(lockedFirstSlot && idx === 0);
            const isPartialRight = isFilled && partialCorrectSet.has(idx);
            const isHover = hoveredTarget === `slot:${idx}`;

            if (!isFilled) {
              return (
                <div
                  key={`empty_${idx}`}
                  data-scramble-slot={idx}
                  className={`scramble-empty-slot ${isHover ? 'is-drop-hover' : ''}`}
                  aria-label={t('ir.scramblePlaceholder')}
                />
              );
            }

            const canInteract = !isAnswerChecked && !isLockedFirst;
            const dragProps = canInteract
              ? drag.getPointerProps({ source: 'slot', slotIndex: idx, char })
              : {};

            return (
              <button
                key={`slot_${idx}`}
                type="button"
                disabled={!canInteract}
                data-scramble-slot={idx}
                data-flip-key={`slot_${idx}`}
                {...dragProps}
                className={`scramble-tile is-placed ${canInteract ? 'drag-item-touch-none' : ''} ${
                  isLockedFirst ? 'is-skill-locked' : ''
                } ${isPartialRight ? 'is-skill-partial-ok' : ''} ${isHover ? 'is-drop-hover' : ''}`}
                onClick={(e) => {
                  if (drag.shouldSuppressClick()) return;
                  if (!isLockedFirst) {
                    pendingFlightRef.current = {
                      kind: 'to-pool',
                      char,
                      rect: e.currentTarget.getBoundingClientRect(),
                      prevPoolIds: new Set(availableLetters.map((l) => l.id)),
                    };
                    onRemoveSlot(idx);
                  }
                }}
                data-testid={`scramble_slot_${idx}`}
                aria-label={
                  isLockedFirst
                    ? t('ir.scrambleLockedAria', { char })
                    : isPartialRight
                    ? t('ir.scrambleRightAria', { char, pos: idx + 1 })
                    : t('ir.scrambleRemoveAria', { char, pos: idx + 1 })
                }
              >
                <span>{char}</span>
                {isLockedFirst && <LockIcon size={12} />}
                {isPartialRight && (
                  <span className="skill-partial-tag">
                    <CheckmarkIcon size={11} />
                    <span>{t('ir.rightTag')}</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div
        data-scramble-pool=""
        className={`scramble-row scramble-pool-row ${hoveredTarget === 'pool' ? 'is-drop-hover' : ''}`}
      >
        {availableLetters.map((item) => {
          const dragProps = !isAnswerChecked
            ? drag.getPointerProps({ source: 'pool', id: item.id, char: item.char })
            : {};
          return (
            <button
              key={item.id}
              type="button"
              disabled={isAnswerChecked}
              data-pool-id={item.id}
              data-flip-key={`pool_${item.id}`}
              {...dragProps}
              className={`scramble-tile is-available ${!isAnswerChecked ? 'drag-item-touch-none' : ''}`}
              onClick={(e) => {
                if (drag.shouldSuppressClick()) return;
                const firstEmpty = slotIndices.find((i) => !(slots[i] ?? ''));
                const targetIdx = firstEmpty ?? slots.length;
                pendingFlightRef.current = {
                  kind: 'to-slot',
                  targetKey: `slot_${targetIdx}`,
                  char: item.char,
                  rect: e.currentTarget.getBoundingClientRect(),
                };
                onPickLetter(item.id, item.char);
              }}
              data-testid={`letter_tile_${item.id}`}
            >
              {item.char}
            </button>
          );
        })}
      </div>

      {!isAnswerChecked && filledCount > 0 && (
        <button type="button" className="quiz-reset-btn" onClick={onReset}>
          <ResetIcon size={16} />
          <span>{t('ir.resetOrder')}</span>
        </button>
      )}
    </div>
  );
}

/* =========================================================
   4. SENTENCE BUILDER (Pointer Drag + FLIP + Tap/Click)
   ========================================================= */
type SentenceDragPayload =
  | { source: 'pool'; id: number; token: string }
  | { source: 'slot'; slotIndex: number; token: string; flipKey: string };

function buildSentenceSlotKeys(slots: string[]): Array<{ token: string; idx: number; flipKey: string }> {
  const counts = new Map<string, number>();
  return slots.map((token, idx) => {
    const occ = counts.get(token) ?? 0;
    counts.set(token, occ + 1);
    return { token, idx, flipKey: `sent_slot_${token}_${occ}` };
  });
}

export function SentenceBuilderRenderer({
  slots,
  availableChips,
  isAnswerChecked,
  reducedMotion = false,
  skillEffect,
  onPickChip,
  onInsertChipAt,
  onReorderSlot,
  onRemoveSlot,
  onReset,
}: {
  slots: string[];
  availableChips: Array<{ id: number; token: string }>;
  isAnswerChecked: boolean;
  reducedMotion?: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onPickChip: (id: number, token: string) => void;
  onInsertChipAt: (id: number, token: string, targetIndex: number) => void;
  onReorderSlot: (fromIndex: number, toIndex: number) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onReset: () => void;
}) {
  const { t } = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  const [hoveredTarget, setHoveredTarget] = useState<'dropzone' | 'pool' | null>(null);
  const [gapIndex, setGapIndex] = useState<number | null>(null);
  const lastRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const skipFlipKeyRef = useRef<string | null>(null);
  const pendingFlightRef = useRef<{
    kind: 'to-slot' | 'to-pool';
    flipKey?: string;
    rect: DOMRect;
    prevPoolIds?: Set<number>;
  } | null>(null);

  const partialCorrectSet = useMemo(
    () => new Set(skillEffect?.partialSentenceCorrectIndices ?? []),
    [skillEffect?.partialSentenceCorrectIndices]
  );
  const firstHintToken = skillEffect?.highlightSentenceChipToken?.toLowerCase();
  const highlightedChipId = useMemo(() => {
    if (!firstHintToken) return null;
    return availableChips.find((c) => c.token.toLowerCase() === firstHintToken)?.id ?? null;
  }, [availableChips, firstHintToken]);

  const keyedSlots = useMemo(() => buildSentenceSlotKeys(slots), [slots]);

  const computeInsertIndex = (clientX: number, clientY: number): number => {
    const root = rootRef.current;
    if (!root) return slots.length;
    const placedNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-sentence-slot-idx]'));
    for (let i = 0; i < placedNodes.length; i += 1) {
      const rect = placedNodes[i].getBoundingClientRect();
      const idx = Number(placedNodes[i].dataset.sentenceSlotIdx);
      if (clientY < rect.top - 4) {
        return idx;
      }
      if (clientY <= rect.bottom + 4 && clientX < rect.left + rect.width / 2) {
        return idx;
      }
    }
    return slots.length;
  };

  const drag = useDragController<SentenceDragPayload>({
    disabled: isAnswerChecked,
    reducedMotion,
    getDropTargets: () => {
      const root = rootRef.current;
      if (!root) return [];
      const targets: Array<{ id: string; el: HTMLElement }> = [];
      const dropzoneEl = root.querySelector<HTMLElement>('[data-sentence-dropzone]');
      if (dropzoneEl) targets.push({ id: 'dropzone', el: dropzoneEl });
      const poolEl = root.querySelector<HTMLElement>('[data-sentence-pool]');
      if (poolEl) targets.push({ id: 'pool', el: poolEl });
      return targets;
    },
    onHoverChange: (targetId, x, y, payload) => {
      if (targetId === 'dropzone') {
        setHoveredTarget('dropzone');
        setGapIndex(computeInsertIndex(x, y));
      } else if (targetId === 'pool' && payload.source === 'slot') {
        setHoveredTarget('pool');
        setGapIndex(null);
      } else {
        setHoveredTarget(null);
        setGapIndex(null);
      }
    },
    onDrop: (targetId, payload, x, y) => {
      setGapIndex(null);
      if (!targetId) return { accepted: false };

      if (targetId === 'dropzone') {
        const insertIdx = computeInsertIndex(x, y);
        const occCount = slots.filter((tok) => tok === payload.token).length;
        if (payload.source === 'pool') {
          const targetFlipKey = `sent_slot_${payload.token}_${occCount}`;
          skipFlipKeyRef.current = targetFlipKey;
          onInsertChipAt(payload.id, payload.token, insertIdx);
          return {
            accepted: true,
            resolveLandElement: () =>
              rootRef.current?.querySelector<HTMLElement>(`[data-flip-key="${targetFlipKey}"]`) ??
              rootRef.current?.querySelector<HTMLElement>('[data-sentence-dropzone]') ??
              null,
          };
        }
        skipFlipKeyRef.current = payload.flipKey;
        onReorderSlot(payload.slotIndex, insertIdx);
        return {
          accepted: true,
          resolveLandElement: () =>
            rootRef.current?.querySelector<HTMLElement>(`[data-flip-key="${payload.flipKey}"]`) ??
            null,
        };
      }

      if (targetId === 'pool' && payload.source === 'slot') {
        const prevIds = new Set(availableChips.map((c) => c.id));
        skipFlipKeyRef.current = null;
        onRemoveSlot(payload.slotIndex);
        return {
          accepted: true,
          resolveLandElement: () => {
            const root = rootRef.current;
            if (!root) return null;
            const poolEls = Array.from(root.querySelectorAll<HTMLElement>('[data-sentence-pool-id]'));
            return (
              poolEls.find((el) => !prevIds.has(Number(el.dataset.sentencePoolId))) ??
              root.querySelector<HTMLElement>('[data-sentence-pool]')
            );
          },
        };
      }

      return { accepted: false };
    },
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const currentRects = captureFlipRects(root);
    let overrideOrigin: { key: string; rect: DOMRect } | null = null;
    const pending = pendingFlightRef.current;
    if (pending) {
      if (pending.kind === 'to-slot' && pending.flipKey) {
        overrideOrigin = { key: pending.flipKey, rect: pending.rect };
      } else if (pending.kind === 'to-pool' && pending.prevPoolIds) {
        const returned = availableChips.find((c) => !pending.prevPoolIds?.has(c.id));
        if (returned) {
          overrideOrigin = { key: `sent_pool_${returned.id}`, rect: pending.rect };
        }
      }
      pendingFlightRef.current = null;
    }

    const skip = skipFlipKeyRef.current;
    skipFlipKeyRef.current = null;

    const cleanup = playFlipTransitions(root, lastRectsRef.current, {
      durationMs: FLIP_SORT_MS,
      reducedMotion,
      skipKey: skip,
      overrideOriginRect: overrideOrigin,
    });
    lastRectsRef.current = currentRects;
    return cleanup;
  }, [availableChips, gapIndex, reducedMotion, slots]);

  return (
    <div ref={rootRef} className="quiz-block" data-lenis-prevent="">
      <p className="quiz-instruction">{t('ir.sentenceInstruction')}</p>

      <div
        data-sentence-dropzone=""
        className={`sentence-dropzone ${hoveredTarget === 'dropzone' ? 'is-drop-hover' : ''}`}
      >
        {slots.length === 0 && gapIndex === null ? (
          <span className="quiz-placeholder-text">{t('ir.sentencePlaceholder')}</span>
        ) : (
          <div className="chip-wrap-row">
            {keyedSlots.map(({ token, idx, flipKey }) => {
              const isPartialRight = partialCorrectSet.has(idx);
              const dragProps = !isAnswerChecked
                ? drag.getPointerProps({ source: 'slot', slotIndex: idx, token, flipKey })
                : {};
              return (
                <div key={flipKey} style={{ display: 'contents' }}>
                  {gapIndex === idx && <span className="sentence-gap-preview" aria-hidden="true" />}
                  <button
                    type="button"
                    disabled={isAnswerChecked}
                    data-sentence-slot-idx={idx}
                    data-flip-key={flipKey}
                    {...dragProps}
                    className={`sentence-chip is-placed ${
                      !isAnswerChecked ? 'drag-item-touch-none' : ''
                    } ${isPartialRight ? 'is-skill-partial-ok' : ''}`}
                    onClick={(e) => {
                      if (drag.shouldSuppressClick()) return;
                      pendingFlightRef.current = {
                        kind: 'to-pool',
                        rect: e.currentTarget.getBoundingClientRect(),
                        prevPoolIds: new Set(availableChips.map((c) => c.id)),
                      };
                      onRemoveSlot(idx);
                    }}
                    data-testid={`sentence_slot_${idx}`}
                  >
                    <span>{token}</span>
                    {isPartialRight && (
                      <span className="skill-partial-tag">
                        <CheckmarkIcon size={11} />
                        <span>{t('ir.rightTag')}</span>
                      </span>
                    )}
                    {!isAnswerChecked && <span className="chip-remove-mark">✕</span>}
                  </button>
                </div>
              );
            })}
            {gapIndex !== null && gapIndex >= keyedSlots.length && (
              <span className="sentence-gap-preview" aria-hidden="true" />
            )}
          </div>
        )}
      </div>

      <div
        data-sentence-pool=""
        className={`sentence-pool-card ${hoveredTarget === 'pool' ? 'is-drop-hover' : ''}`}
      >
        <span className="quiz-surface-kicker">{t('ir.sentencePoolKicker')}</span>
        <div className="chip-wrap-row" style={{ marginTop: '8px' }}>
          {availableChips.map((chip) => {
            const isHighlighted = highlightedChipId === chip.id;
            const dragProps = !isAnswerChecked
              ? drag.getPointerProps({ source: 'pool', id: chip.id, token: chip.token })
              : {};
            return (
              <button
                key={chip.id}
                type="button"
                disabled={isAnswerChecked}
                data-sentence-pool-id={chip.id}
                data-flip-key={`sent_pool_${chip.id}`}
                {...dragProps}
                className={`sentence-chip is-available ${
                  !isAnswerChecked ? 'drag-item-touch-none' : ''
                } ${isHighlighted ? 'is-skill-highlighted' : ''}`}
                onClick={(e) => {
                  if (drag.shouldSuppressClick()) return;
                  const occCount = slots.filter((tok) => tok === chip.token).length;
                  pendingFlightRef.current = {
                    kind: 'to-slot',
                    flipKey: `sent_slot_${chip.token}_${occCount}`,
                    rect: e.currentTarget.getBoundingClientRect(),
                  };
                  onPickChip(chip.id, chip.token);
                }}
                data-testid={`sentence_chip_${chip.id}`}
              >
                <span>{chip.token}</span>
                {isHighlighted && (
                  <span className="state-tag state-tag--selected">{t('ir.sentenceOpenerTag')}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {!isAnswerChecked && slots.length > 0 && (
        <button type="button" className="quiz-reset-btn" onClick={onReset}>
          <ResetIcon size={16} />
          <span>{t('ir.resetSentence')}</span>
        </button>
      )}
    </div>
  );
}

/* =========================================================
   5. LISTEN AND TYPE
   ========================================================= */
export function ListenAndTypeRenderer({
  question,
  typedAnswer,
  clueStep,
  isAnswerChecked,
  skillEffect,
  onTypedChange,
  onAdvanceClue,
  onSpeak,
  onSubmitEnter,
}: {
  question: Question;
  typedAnswer: string;
  clueStep: number;
  isAnswerChecked: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onTypedChange: (value: string) => void;
  onAdvanceClue: () => void;
  onSpeak: (word: string) => void;
  onSubmitEnter?: () => void;
}) {
  void skillEffect;
  const { t } = useT();
  return (
    <div className="quiz-block quiz-block--centered">
      <button
        type="button"
        className="listen-big-btn"
        aria-label={t('ir.listenReplayAria')}
        onClick={() => onSpeak(question.audioPromptWord ?? question.targetWord)}
        data-testid="listen_audio_replay_button"
      >
        <SoundIcon size={36} enabled />
      </button>
      <p className="quiz-instruction" style={{ textAlign: 'center' }}>
        {t('ir.listenInstruction')}
      </p>

      <div className="quiz-input-wrap" style={{ width: '100%' }}>
        <input
          type="text"
          value={typedAnswer}
          disabled={isAnswerChecked}
          onChange={(e) => onTypedChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onSubmitEnter) {
              e.preventDefault();
              onSubmitEnter();
            }
          }}
          placeholder={t('ir.listenPlaceholder')}
          aria-label={t('ir.listenInputAria')}
          className="quiz-text-input"
          data-testid="listen_type_input_field"
        />
      </div>

      <ClueDrawer question={question} clueStep={clueStep} onAdvanceClue={onAdvanceClue} />
    </div>
  );
}

/* =========================================================
   6. PICTURE TAP (2x2 Vector Grid)
   ========================================================= */
export function PictureTapRenderer({
  question,
  selectedOption,
  isAnswerChecked,
  isAnswerCorrect,
  skillEffect,
  onSelectOption,
}: {
  question: Question;
  selectedOption: string | null;
  isAnswerChecked: boolean;
  isAnswerCorrect: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onSelectOption: (label: string) => void;
}) {
  const { t } = useT();
  const options: PictureOption[] = question.pictureOptions ?? [
    { id: 'opt_compass', vectorIconKey: 'compass', label: 'Compass' },
    { id: 'opt_tree', vectorIconKey: 'tree', label: 'Tree' },
    { id: 'opt_tent', vectorIconKey: 'tent', label: 'Tent' },
    { id: 'opt_map', vectorIconKey: 'map', label: 'Map' },
  ];
  const eliminatedSet = useMemo(
    () => new Set(skillEffect?.eliminatedOptions ?? []),
    [skillEffect?.eliminatedOptions]
  );

  return (
    <div className="picture-tap-grid">
      {options.map((opt, idx) => {
        const isSelected = selectedOption === opt.label;
        const isRight = opt.label === question.correctAnswer;
        const isEliminated = !isAnswerChecked && eliminatedSet.has(opt.label);
        let stateClass = '';
        if (isAnswerChecked) {
          if (isRight) stateClass = 'is-correct';
          else if (isSelected && !isAnswerCorrect) stateClass = 'is-wrong';
        } else if (isEliminated) {
          stateClass = 'is-skill-eliminated';
        } else if (isSelected) {
          stateClass = 'is-selected';
        }
        return (
          <m.button
            key={opt.id}
            type="button"
            disabled={isAnswerChecked || isEliminated}
            className={`picture-tap-card ${stateClass}`}
            onClick={() => onSelectOption(opt.label)}
            data-testid={`picture_option_${idx}`}
            animate={
              isAnswerChecked && isSelected && !isAnswerCorrect
                ? { x: [0, -6, 6, -4, 4, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.3, ease: 'easeInOut' }}
          >
            <span className={`picture-tap-icon ${isSelected ? 'is-selected' : ''}`}>
              <PictureTapArtwork iconKey={opt.vectorIconKey} label={opt.label} size={52} />
            </span>
            <span className="picture-tap-label">{opt.label}</span>
            {isEliminated && (
              <span className="state-tag state-tag--wrong">{t('ir.eliminatedTag')}</span>
            )}
            {isAnswerChecked && isRight && (
              <m.span
                className="state-tag state-tag--correct"
                initial={{ scale: 0.65, opacity: 0 }}
                animate={{ scale: [0.65, 1.16, 1], opacity: 1 }}
                transition={{ duration: 0.24 }}
              >
                <CheckmarkIcon size={12} /> {t('ir.correctTag')}
              </m.span>
            )}
            {isAnswerChecked && isSelected && !isAnswerCorrect && (
              <span className="state-tag state-tag--wrong">
                <CrossIcon size={12} /> {t('ir.wrongTag')}
              </span>
            )}
            {!isAnswerChecked && !isEliminated && isSelected && (
              <span className="state-tag state-tag--selected">
                <CheckmarkIcon size={12} /> {t('ir.selectedTag')}
              </span>
            )}
          </m.button>
        );
      })}
    </div>
  );
}

/* =========================================================
   7. CATEGORY SORT (Pointer Drag + FLIP + Tap/Click)
   ========================================================= */
interface CategoryDragPayload {
  word: string;
  fromBucket: string | null;
}

export function CategorySortRenderer({
  question,
  assignments,
  selectedWord,
  isAnswerChecked,
  reducedMotion = false,
  skillEffect,
  onSelectWord,
  onAssignWord,
  onUnassignWord,
}: {
  question: Question;
  assignments: Record<string, string>;
  selectedWord: string | null;
  isAnswerChecked: boolean;
  reducedMotion?: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onSelectWord: (word: string) => void;
  onAssignWord: (word: string, bucket: string) => void;
  onUnassignWord: (word: string) => void;
}) {
  void skillEffect;
  const { lang, t } = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  const [hoveredBucket, setHoveredBucket] = useState<string | null>(null);
  const lastRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const skipFlipKeyRef = useRef<string | null>(null);

  const buckets = question.categoryBuckets ?? {};
  const bucketNames = useMemo(() => Object.keys(buckets), [buckets]);
  const allWords = useMemo(
    () => shuffleWithRng(Object.values(buckets).flat(), deterministicRng(`${question.id}_cat`)),
    [buckets, question.id]
  );
  const unassigned = allWords.filter((w) => !assignments[w]);

  const drag = useDragController<CategoryDragPayload>({
    disabled: isAnswerChecked,
    reducedMotion,
    getDropTargets: () => {
      const root = rootRef.current;
      if (!root) return [];
      const targets: Array<{ id: string; el: HTMLElement }> = [];
      root.querySelectorAll<HTMLElement>('[data-sort-bucket]').forEach((el) => {
        const b = el.dataset.sortBucket;
        if (b) targets.push({ id: `bucket:${b}`, el });
      });
      const poolEl = root.querySelector<HTMLElement>('[data-sort-pool]');
      if (poolEl) {
        targets.push({ id: 'pool', el: poolEl });
      }
      return targets;
    },
    onHoverChange: (targetId, _x, _y, payload) => {
      if (!targetId) {
        setHoveredBucket(null);
        return;
      }
      if (targetId === 'pool' && !payload.fromBucket) {
        setHoveredBucket(null);
        return;
      }
      setHoveredBucket(targetId);
    },
    onDrop: (targetId, payload) => {
      if (!targetId) return { accepted: false };

      if (targetId === 'pool') {
        if (!payload.fromBucket) return { accepted: false };
        skipFlipKeyRef.current = payload.word;
        onUnassignWord(payload.word);
        return {
          accepted: true,
          resolveLandElement: () =>
            rootRef.current?.querySelector<HTMLElement>(`[data-flip-key="${CSS.escape(payload.word)}"]`) ??
            rootRef.current?.querySelector<HTMLElement>('[data-sort-pool]') ??
            null,
        };
      }

      if (targetId.startsWith('bucket:')) {
        const bucket = targetId.slice(7);
        if (payload.fromBucket === bucket) return { accepted: false };
        skipFlipKeyRef.current = payload.word;
        onAssignWord(payload.word, bucket);
        return {
          accepted: true,
          resolveLandElement: () =>
            rootRef.current?.querySelector<HTMLElement>(`[data-flip-key="${CSS.escape(payload.word)}"]`) ??
            null,
        };
      }

      return { accepted: false };
    },
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const currentRects = captureFlipRects(root);
    const skip = skipFlipKeyRef.current;
    skipFlipKeyRef.current = null;
    const cleanup = playFlipTransitions(root, lastRectsRef.current, {
      durationMs: FLIP_SORT_MS,
      reducedMotion,
      skipKey: skip,
    });
    lastRectsRef.current = currentRects;
    return cleanup;
  }, [assignments, reducedMotion]);

  return (
    <div ref={rootRef} className="quiz-block" data-lenis-prevent="">
      <p className="quiz-instruction">{t('ir.sortInstruction')}</p>

      <div
        data-sort-pool=""
        className={`sort-pool-card ${hoveredBucket === 'pool' ? 'is-drop-hover' : ''}`}
      >
        <span className="quiz-surface-kicker">{t('ir.sortPoolKicker')}</span>
        {unassigned.length === 0 ? (
          <p className="quiz-placeholder-text" style={{ margin: '8px 0 0' }}>
            {t('ir.sortPoolEmpty')}
          </p>
        ) : (
          <div className="chip-wrap-row" style={{ marginTop: '8px' }}>
            {unassigned.map((w) => {
              const isSelected = selectedWord === w;
              const dragProps = !isAnswerChecked
                ? drag.getPointerProps({ word: w, fromBucket: null })
                : {};
              return (
                <button
                  key={w}
                  type="button"
                  disabled={isAnswerChecked}
                  data-flip-key={w}
                  {...dragProps}
                  onClick={() => {
                    if (drag.shouldSuppressClick()) return;
                    onSelectWord(w);
                  }}
                  className={`sort-word-chip ${!isAnswerChecked ? 'drag-item-touch-none' : ''} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  data-testid={`sort_word_${w}`}
                >
                  {isSelected && <CheckmarkIcon size={14} />}
                  <span>{w}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="sort-buckets-grid">
        {bucketNames.map((bucket) => {
          const assignedWords = Object.entries(assignments)
            .filter(([, b]) => b === bucket)
            .map(([w]) => w);
          const isHover = hoveredBucket === `bucket:${bucket}`;
          return (
            <div
              key={bucket}
              role="button"
              tabIndex={isAnswerChecked ? -1 : 0}
              data-sort-bucket={bucket}
              onClick={() => {
                if (!isAnswerChecked && selectedWord) {
                  onAssignWord(selectedWord, bucket);
                }
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isAnswerChecked && selectedWord) {
                  e.preventDefault();
                  onAssignWord(selectedWord, bucket);
                }
              }}
              className={`sort-bucket-box ${selectedWord ? 'is-armed' : ''} ${
                isHover ? 'is-drop-hover' : ''
              }`}
              data-testid={`bucket_${bucket}`}
            >
              <span className="sort-bucket-title">
                {translateCategoryBucketLabel(bucket, lang)}
              </span>
              {assignedWords.length === 0 ? (
                <span className="sort-bucket-empty">{t('ir.sortBucketEmpty')}</span>
              ) : (
                <div className="sort-bucket-items">
                  {assignedWords.map((w) => {
                    const dragProps = !isAnswerChecked
                      ? drag.getPointerProps({ word: w, fromBucket: bucket })
                      : {};
                    return (
                      <button
                        key={w}
                        type="button"
                        disabled={isAnswerChecked}
                        data-flip-key={w}
                        {...dragProps}
                        className={`sort-assigned-chip ${!isAnswerChecked ? 'drag-item-touch-none' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (drag.shouldSuppressClick()) return;
                          if (!isAnswerChecked) onUnassignWord(w);
                        }}
                      >
                        <span>{w}</span>
                        {!isAnswerChecked && <span style={{ color: 'var(--color-error-text)' }}>✕</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================
   8. MEMORY FLIP
   ========================================================= */
export function MemoryFlipRenderer({
  question,
  flippedIndices,
  matchedCards,
  isAnswerChecked,
  reducedMotion = false,
  skillEffect,
  onFlipCard,
}: {
  question: Question;
  flippedIndices: number[];
  matchedCards: string[];
  isAnswerChecked: boolean;
  reducedMotion?: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onFlipCard: (cardIndex: number, cardText: string, pairs: Record<string, string>) => void;
}) {
  void skillEffect;
  const { t } = useT();
  const pairs = question.matchingPairs ?? {};
  const allCards = useMemo(
    () =>
      Object.entries(pairs)
        .flatMap(([k, v]) => [k, v])
        .sort(),
    [pairs]
  );

  const pairRevealUntilRef = useRef<number>(0);
  const prevPairCountRef = useRef<number>(flippedIndices.length);

  useEffect(() => {
    if (flippedIndices.length === 2 && prevPairCountRef.current < 2) {
      const waitMs = reducedMotion ? FLIP_REDUCED_DURATION_MS : FLIP_DURATION_MS;
      pairRevealUntilRef.current = Date.now() + waitMs;
    } else if (flippedIndices.length < 2) {
      pairRevealUntilRef.current = 0;
    }
    prevPairCountRef.current = flippedIndices.length;
  }, [flippedIndices.length, reducedMotion]);

  const handleCardTap = (idx: number, cardText: string) => {
    if (isAnswerChecked) return;
    if (flippedIndices.length === 2 && Date.now() < pairRevealUntilRef.current) {
      return;
    }
    onFlipCard(idx, cardText, pairs);
  };

  return (
    <div className="quiz-block">
      <p className="quiz-instruction">{t('ir.memoryInstruction')}</p>
      <div className="memory-grid">
        {allCards.map((cardText, idx) => {
          const isMatched = matchedCards.includes(cardText);
          const isFlipped = flippedIndices.includes(idx) || isMatched;
          return (
            <FlipCard
              key={`${idx}_${cardText}`}
              flipped={isFlipped}
              disabled={isAnswerChecked}
              reducedMotion={reducedMotion}
              className={`memory-card ${isMatched ? 'is-matched' : isFlipped ? 'is-flipped' : ''}`}
              backClassName="memory-card-face memory-card-face--back"
              frontClassName={`memory-card-face memory-card-face--front ${isMatched ? 'is-matched' : ''}`}
              onTap={() => handleCardTap(idx, cardText)}
              testId={`memory_card_${idx}`}
              ariaLabel={isFlipped ? cardText : t('ir.memoryClosedAria', { num: idx + 1 })}
              back={<CompassIcon size={24} />}
              front={
                <span className="memory-card-text" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {isMatched && <CheckmarkIcon size={14} />}
                  <span>{cardText}</span>
                </span>
              }
            />
          );
        })}
      </div>
    </div>
  );
}

/* =========================================================
   9. TRUE OR FALSE
   ========================================================= */
export function TrueFalseRenderer({
  question,
  selectedTrueFalse,
  isAnswerChecked,
  isAnswerCorrect,
  skillEffect,
  onSelectTrueFalse,
}: {
  question: Question;
  selectedTrueFalse: boolean | null;
  isAnswerChecked: boolean;
  isAnswerCorrect: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onSelectTrueFalse: (value: boolean) => void;
}) {
  void skillEffect;
  const { t } = useT();
  const renderChoice = (val: boolean, label: string, testId: string) => {
    const isSelected = selectedTrueFalse === val;
    const isRight = question.isStatementTrue === val;
    let stateClass = '';
    if (isAnswerChecked) {
      if (isRight) stateClass = 'is-correct';
      else if (isSelected && !isAnswerCorrect) stateClass = 'is-wrong';
    } else if (isSelected) {
      stateClass = 'is-selected';
    }
    return (
      <m.button
        type="button"
        disabled={isAnswerChecked}
        className={`tf-btn ${stateClass}`}
        onClick={() => onSelectTrueFalse(val)}
        data-testid={testId}
        animate={
          isAnswerChecked && isSelected && !isAnswerCorrect
            ? { x: [0, -6, 6, -4, 4, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.3, ease: 'easeInOut' }}
      >
        {isAnswerChecked && isRight && (
          <m.span
            style={{ display: 'inline-flex', alignItems: 'center' }}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: [0.6, 1.18, 1], opacity: 1 }}
            transition={{ duration: 0.24 }}
          >
            <CheckmarkIcon size={18} />
          </m.span>
        )}
        {isAnswerChecked && isSelected && !isAnswerCorrect && <CrossIcon size={18} />}
        {!isAnswerChecked && isSelected && <CheckmarkIcon size={18} />}
        <span>{label}</span>
      </m.button>
    );
  };

  return (
    <div className="quiz-block">
      <div className="quiz-surface-card">
        <span className="quiz-surface-kicker">{t('ir.tfKicker')}</span>
        <p className="quiz-sentence-text">{question.subText ?? question.prompt}</p>
      </div>
      <div className="tf-grid">
        {renderChoice(true, t('ir.tfTrue'), 'true_button')}
        {renderChoice(false, t('ir.tfFalse'), 'false_button')}
      </div>
    </div>
  );
}

/* =========================================================
   10. WORD HUNT (Responsive Grid 6x6 / 8x8)
   ========================================================= */
export function WordHuntRenderer({
  question,
  selectedCoords,
  isAnswerChecked,
  skillEffect,
  onToggleCoord,
  onClearCoords,
}: {
  question: Question;
  selectedCoords: Array<[number, number]>;
  isAnswerChecked: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onToggleCoord: (row: number, col: number) => void;
  onClearCoords: () => void;
}) {
  const { t } = useT();
  const grid = question.gridLetters ?? [
    ['F', 'T', 'R', 'E', 'E'],
    ['P', 'O', 'M', 'A', 'P'],
    ['A', 'T', 'O', 'S', 'S'],
    ['T', 'M', 'O', 'S', 'S'],
    ['H', 'W', 'O', 'O', 'D'],
  ];
  const cols = grid[0]?.length ?? 5;
  const currentSpelled = selectedCoords
    .map(([r, c]) => grid[r]?.[c] ?? '')
    .join('');

  const [pulseActive, setPulseActive] = useState(false);
  const pulseCoord = skillEffect?.wordHuntPulseCoord;
  useEffect(() => {
    if (!pulseCoord) {
      setPulseActive(false);
      return undefined;
    }
    setPulseActive(true);
    const id = window.setTimeout(() => setPulseActive(false), 2000);
    return () => window.clearTimeout(id);
  }, [pulseCoord]);

  const sieveKeepSet = useMemo(
    () =>
      skillEffect?.wordHuntSieveKeepCoords
        ? new Set(skillEffect.wordHuntSieveKeepCoords)
        : null,
    [skillEffect?.wordHuntSieveKeepCoords]
  );

  return (
    <div className="quiz-block quiz-block--centered" data-lenis-prevent="">
      <div className="word-hunt-status">
        <span>
          {t('ir.whSelectedLabel')}{' '}
          <strong>{currentSpelled || t('ir.whPlaceholder')}</strong>
        </span>
        {!isAnswerChecked && selectedCoords.length > 0 && (
          <button type="button" className="word-hunt-reset" onClick={onClearCoords}>
            {t('ir.whReset')}
          </button>
        )}
      </div>

      <div
        className="word-hunt-board"
        style={{ '--wh-cols': cols } as CSSProperties}
      >
        {grid.map((rowList, r) =>
          rowList.map((char, c) => {
            const isSelected = selectedCoords.some(([sr, sc]) => sr === r && sc === c);
            const isPulsed =
              pulseActive && pulseCoord && pulseCoord[0] === r && pulseCoord[1] === c;
            const isSievedOut = sieveKeepSet !== null && !sieveKeepSet.has(`${r}_${c}`);
            return (
              <button
                key={`${r}_${c}`}
                type="button"
                disabled={isAnswerChecked}
                className={`word-hunt-tile ${isSelected ? 'is-selected' : ''} ${
                  isPulsed ? 'is-skill-pulsed' : ''
                } ${isSievedOut ? 'is-skill-sieved' : ''}`}
                onClick={() => onToggleCoord(r, c)}
                data-testid={`grid_tile_${r}_${c}`}
                aria-pressed={isSelected}
              >
                {char}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

/* =========================================================
   11 & 12. MULTIPLE CHOICE / SENTENCE COMPLETION / IMAGE VOCAB
   ========================================================= */
export function ImageVocabularyRenderer({
  question,
  selectedOption,
  isAnswerChecked,
  isAnswerCorrect,
  skillEffect,
  onOptionSelected,
}: {
  question: Question;
  selectedOption: string | null;
  isAnswerChecked: boolean;
  isAnswerCorrect: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onOptionSelected: (opt: string) => void;
}) {
  return (
    <div className="quiz-block">
      <ParchmentDossierCard>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', textAlign: 'center' }}>
          <span className="picture-tap-icon is-selected">
            <CompassIcon size={34} />
          </span>
          <p style={{ margin: 0, fontWeight: 600 }}>{question.subText ?? ''}</p>
        </div>
      </ParchmentDossierCard>
      <SentenceCompletionRenderer
        question={question}
        selectedOption={selectedOption}
        isAnswerChecked={isAnswerChecked}
        isAnswerCorrect={isAnswerCorrect}
        skillEffect={skillEffect}
        onOptionSelected={onOptionSelected}
      />
    </div>
  );
}

export function SentenceCompletionRenderer({
  question,
  selectedOption,
  isAnswerChecked,
  isAnswerCorrect,
  skillEffect,
  onOptionSelected,
}: {
  question: Question;
  selectedOption: string | null;
  isAnswerChecked: boolean;
  isAnswerCorrect: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onOptionSelected: (opt: string) => void;
}) {
  const { t } = useT();
  const eliminatedSet = useMemo(
    () => new Set(skillEffect?.eliminatedOptions ?? []),
    [skillEffect?.eliminatedOptions]
  );

  return (
    <div className="quiz-options-list">
      {question.options.map((opt, idx) => {
        const isSelected = selectedOption === opt;
        const isRight = opt === question.correctAnswer;
        const isEliminated = !isAnswerChecked && eliminatedSet.has(opt);
        let stateClass = '';
        if (isAnswerChecked) {
          if (isRight) stateClass = 'is-correct';
          else if (isSelected && !isAnswerCorrect) stateClass = 'is-wrong';
        } else if (isEliminated) {
          stateClass = 'is-skill-eliminated';
        } else if (isSelected) {
          stateClass = 'is-selected';
        }
        return (
          <m.button
            key={opt}
            type="button"
            disabled={isAnswerChecked || isEliminated}
            className={`quiz-option-btn ${stateClass}`}
            onClick={() => onOptionSelected(opt)}
            data-testid={`quiz_option_${idx}`}
            animate={
              isAnswerChecked && isSelected && !isAnswerCorrect
                ? { x: [0, -6, 6, -4, 4, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.3, ease: 'easeInOut' }}
          >
            <span className={`option-letter ${isSelected ? 'is-selected' : ''}`}>
              {String.fromCharCode(65 + idx)}
            </span>
            <span className="quiz-option-label">{opt}</span>
            {isEliminated && (
              <span className="state-tag state-tag--wrong">{t('ir.eliminatedTag')}</span>
            )}
            {!isAnswerChecked && !isEliminated && isSelected && (
              <span className="state-tag state-tag--selected">
                <CheckmarkIcon size={12} /> {t('ir.selectedTag')}
              </span>
            )}
            {isAnswerChecked && isRight && (
              <m.span
                style={{ display: 'inline-flex', alignItems: 'center', color: 'var(--color-on-success)', flexShrink: 0 }}
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: [0.6, 1.18, 1], opacity: 1 }}
                transition={{ duration: 0.24 }}
              >
                <CheckmarkIcon size={18} />
              </m.span>
            )}
            {isAnswerChecked && isSelected && !isAnswerCorrect && (
              <CrossIcon size={18} style={{ color: 'var(--color-error-text)', flexShrink: 0 }} />
            )}
          </m.button>
        );
      })}
    </div>
  );
}
