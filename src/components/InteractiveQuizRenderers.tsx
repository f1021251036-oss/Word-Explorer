import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { AnimatePresence, m } from 'motion/react';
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
  if (!question.hintsEnabled) {
    return (
      <p className="quiz-no-hint-note">
        Tidak ada kisi-kisi di tingkat master
      </p>
    );
  }
  const clue1 = question.clue ?? question.hint;
  if (!clue1) return null;
  const clue2 =
    question.clue2 ?? `Kata ini terdiri dari ${question.targetWord.length} huruf.`;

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
            ? 'BUTUH KISI-KISI?'
            : clueStep === 1
            ? 'KISI-KISI TAMBAHAN (2/2)'
            : 'TUTUP KISI-KISI'}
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
              <strong>Petunjuk Fungsi:</strong> {clue1}
            </p>
            {clueStep >= 2 && (
              <p style={{ marginTop: '6px' }}>
                <strong>Detail Tambahan:</strong> {clue2}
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
      <p className="quiz-instruction">
        Seret kata Inggris ke artinya (mouse) atau ketuk berpasangan (sentuh/keyboard):
      </p>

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
                    <span className="state-tag state-tag--selected">Dipilih</span>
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
                  <span className="state-tag state-tag--wrong">Dieliminasi</span>
                )}
                {pairedEng && (
                  <span className="match-paired-tag">
                    ➔ {pairedEng} {!isAnswerChecked && <small>(Batal)</small>}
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
  return (
    <div className="quiz-block">
      <div className="quiz-surface-card">
        <span className="quiz-surface-kicker">LENGKAPI LOG KALIMAT SURVEYOR:</span>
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
          placeholder="Ketik kata bahasa Inggris..."
          aria-label="Ketik jawaban"
          className="quiz-text-input"
          data-testid="fill_blank_input_field"
        />
        <button
          type="button"
          className="quiz-input-speak-btn"
          aria-label="Dengarkan kata kunci"
          onClick={() => onSpeak(question.correctAnswer)}
        >
          <SoundIcon size={18} enabled />
        </button>
      </div>

      {isAnswerChecked && (
        <p className="quiz-answer-key">Kunci Jawaban: {question.correctAnswer}</p>
      )}

      <ClueDrawer question={question} clueStep={clueStep} onAdvanceClue={onAdvanceClue} />
    </div>
  );
}

/* =========================================================
   3. WORD UNSCRAMBLE / SCRAMBLED LETTERS
   ========================================================= */
export function WordUnscrambleRenderer({
  slots,
  availableLetters,
  isAnswerChecked,
  skillEffect,
  lockedFirstSlot,
  onPickLetter,
  onRemoveSlot,
  onReset,
}: {
  slots: string[];
  availableLetters: Array<{ id: number; char: string }>;
  isAnswerChecked: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  lockedFirstSlot?: boolean;
  onPickLetter: (id: number, char: string) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onReset: () => void;
}) {
  const partialCorrectSet = useMemo(
    () => new Set(skillEffect?.partialScrambledCorrectIndices ?? []),
    [skillEffect?.partialScrambledCorrectIndices]
  );

  return (
    <div className="quiz-block">
      <p className="quiz-instruction">Ketuk huruf di bawah untuk menyusun kata:</p>

      <div className="scramble-slots-box">
        {slots.length === 0 ? (
          <span className="quiz-placeholder-text">Ketuk huruf-huruf di bawah...</span>
        ) : (
          <div className="scramble-row">
            {slots.map((char, idx) => {
              const isLockedFirst = Boolean(lockedFirstSlot && idx === 0);
              const isPartialRight = partialCorrectSet.has(idx);
              return (
                <button
                  key={`${idx}_${char}`}
                  type="button"
                  disabled={isAnswerChecked || isLockedFirst}
                  className={`scramble-tile is-placed ${isLockedFirst ? 'is-skill-locked' : ''} ${
                    isPartialRight ? 'is-skill-partial-ok' : ''
                  }`}
                  onClick={() => {
                    if (!isLockedFirst) onRemoveSlot(idx);
                  }}
                  data-testid={`scramble_slot_${idx}`}
                  aria-label={
                    isLockedFirst
                      ? `Huruf ${char} terkunci di posisi 1`
                      : isPartialRight
                      ? `Huruf ${char} tepat di posisi ${idx + 1}`
                      : `Hapus huruf ${char} di posisi ${idx + 1}`
                  }
                >
                  <span>{char}</span>
                  {isLockedFirst && <LockIcon size={12} />}
                  {isPartialRight && (
                    <span className="skill-partial-tag">
                      <CheckmarkIcon size={11} />
                      <span>Tepat</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="scramble-row">
        {availableLetters.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={isAnswerChecked}
            className="scramble-tile is-available"
            onClick={() => onPickLetter(item.id, item.char)}
            data-testid={`letter_tile_${item.id}`}
          >
            {item.char}
          </button>
        ))}
      </div>

      {!isAnswerChecked && slots.length > 0 && (
        <button type="button" className="quiz-reset-btn" onClick={onReset}>
          <ResetIcon size={16} />
          <span>ULANGI SUSUNAN</span>
        </button>
      )}
    </div>
  );
}

/* =========================================================
   4. SENTENCE BUILDER (Mouse DnD + Tap/Click)
   ========================================================= */
export function SentenceBuilderRenderer({
  slots,
  availableChips,
  isAnswerChecked,
  skillEffect,
  onPickChip,
  onRemoveSlot,
  onReset,
}: {
  slots: string[];
  availableChips: Array<{ id: number; token: string }>;
  isAnswerChecked: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onPickChip: (id: number, token: string) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onReset: () => void;
}) {
  const [dropActive, setDropActive] = useState(false);
  const partialCorrectSet = useMemo(
    () => new Set(skillEffect?.partialSentenceCorrectIndices ?? []),
    [skillEffect?.partialSentenceCorrectIndices]
  );
  const firstHintToken = skillEffect?.highlightSentenceChipToken?.toLowerCase();
  const highlightedChipId = useMemo(() => {
    if (!firstHintToken) return null;
    return availableChips.find((c) => c.token.toLowerCase() === firstHintToken)?.id ?? null;
  }, [availableChips, firstHintToken]);

  return (
    <div className="quiz-block" data-lenis-prevent="">
      <p className="quiz-instruction">
        Seret atau ketuk kepingan kata berurutan untuk menyusun kalimat ekspedisi:
      </p>

      <div
        className={`sentence-dropzone ${dropActive ? 'is-drop-hover' : ''}`}
        onDragOver={(e) => {
          if (!isAnswerChecked) {
            e.preventDefault();
            setDropActive(true);
          }
        }}
        onDragLeave={() => setDropActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDropActive(false);
          if (isAnswerChecked) return;
          const idStr = e.dataTransfer.getData('application/x-chip-id');
          const token = e.dataTransfer.getData('text/plain');
          const idNum = Number(idStr);
          if (Number.isFinite(idNum) && token) {
            onPickChip(idNum, token);
          }
        }}
      >
        {slots.length === 0 ? (
          <span className="quiz-placeholder-text">Kalimat akan tersusun di sini...</span>
        ) : (
          <div className="chip-wrap-row">
            {slots.map((token, idx) => {
              const isPartialRight = partialCorrectSet.has(idx);
              return (
                <button
                  key={`${idx}_${token}`}
                  type="button"
                  disabled={isAnswerChecked}
                  className={`sentence-chip is-placed ${
                    isPartialRight ? 'is-skill-partial-ok' : ''
                  }`}
                  onClick={() => onRemoveSlot(idx)}
                  data-testid={`sentence_slot_${idx}`}
                >
                  <span>{token}</span>
                  {isPartialRight && (
                    <span className="skill-partial-tag">
                      <CheckmarkIcon size={11} />
                      <span>Tepat</span>
                    </span>
                  )}
                  {!isAnswerChecked && <span className="chip-remove-mark">✕</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="sentence-pool-card">
        <span className="quiz-surface-kicker">KEPINGAN KATA TERSEDIA:</span>
        <div className="chip-wrap-row" style={{ marginTop: '8px' }}>
          {availableChips.map((chip) => {
            const isHighlighted = highlightedChipId === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                draggable={!isAnswerChecked}
                disabled={isAnswerChecked}
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-chip-id', String(chip.id));
                  e.dataTransfer.setData('text/plain', chip.token);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                className={`sentence-chip is-available ${
                  isHighlighted ? 'is-skill-highlighted' : ''
                }`}
                onClick={() => onPickChip(chip.id, chip.token)}
                data-testid={`sentence_chip_${chip.id}`}
              >
                <span>{chip.token}</span>
                {isHighlighted && (
                  <span className="state-tag state-tag--selected">Pembuka</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {!isAnswerChecked && slots.length > 0 && (
        <button type="button" className="quiz-reset-btn" onClick={onReset}>
          <ResetIcon size={16} />
          <span>ULANGI SUSUNAN KALIMAT</span>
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
  return (
    <div className="quiz-block quiz-block--centered">
      <button
        type="button"
        className="listen-big-btn"
        aria-label="Putar audio pelafalan kata"
        onClick={() => onSpeak(question.audioPromptWord ?? question.targetWord)}
        data-testid="listen_audio_replay_button"
      >
        <SoundIcon size={36} enabled />
      </button>
      <p className="quiz-instruction" style={{ textAlign: 'center' }}>
        Dengarkan pelafalan penjelajah dan ketik kata yang terdengar:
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
          placeholder="Ketik kata yang kamu dengar..."
          aria-label="Ketik kata yang kamu dengar"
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
              <span className="state-tag state-tag--wrong">Dieliminasi</span>
            )}
            {isAnswerChecked && isRight && (
              <m.span
                className="state-tag state-tag--correct"
                initial={{ scale: 0.65, opacity: 0 }}
                animate={{ scale: [0.65, 1.16, 1], opacity: 1 }}
                transition={{ duration: 0.24 }}
              >
                <CheckmarkIcon size={12} /> Benar
              </m.span>
            )}
            {isAnswerChecked && isSelected && !isAnswerCorrect && (
              <span className="state-tag state-tag--wrong">
                <CrossIcon size={12} /> Salah
              </span>
            )}
            {!isAnswerChecked && !isEliminated && isSelected && (
              <span className="state-tag state-tag--selected">
                <CheckmarkIcon size={12} /> Dipilih
              </span>
            )}
          </m.button>
        );
      })}
    </div>
  );
}

/* =========================================================
   7. CATEGORY SORT (Mouse DnD + Tap/Click)
   ========================================================= */
export function CategorySortRenderer({
  question,
  assignments,
  selectedWord,
  isAnswerChecked,
  skillEffect,
  onSelectWord,
  onAssignWord,
  onUnassignWord,
}: {
  question: Question;
  assignments: Record<string, string>;
  selectedWord: string | null;
  isAnswerChecked: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onSelectWord: (word: string) => void;
  onAssignWord: (word: string, bucket: string) => void;
  onUnassignWord: (word: string) => void;
}) {
  void skillEffect;
  const [hoveredBucket, setHoveredBucket] = useState<string | null>(null);
  const buckets = question.categoryBuckets ?? {};
  const bucketNames = useMemo(() => Object.keys(buckets), [buckets]);
  const allWords = useMemo(
    () => shuffleWithRng(Object.values(buckets).flat(), deterministicRng(`${question.id}_cat`)),
    [buckets, question.id]
  );
  const unassigned = allWords.filter((w) => !assignments[w]);

  return (
    <div className="quiz-block" data-lenis-prevent="">
      <p className="quiz-instruction">
        Seret kata ke kantung survei (mouse) atau ketuk kata lalu ketuk kantung tujuan:
      </p>

      <div className="sort-pool-card">
        <span className="quiz-surface-kicker">KATA YANG BELUM DIPILAH:</span>
        {unassigned.length === 0 ? (
          <p className="quiz-placeholder-text" style={{ margin: '8px 0 0' }}>
            Semua kata telah dimasukkan ke dalam kantung!
          </p>
        ) : (
          <div className="chip-wrap-row" style={{ marginTop: '8px' }}>
            {unassigned.map((w) => {
              const isSelected = selectedWord === w;
              return (
                <button
                  key={w}
                  type="button"
                  draggable={!isAnswerChecked}
                  disabled={isAnswerChecked}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', w);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onClick={() => onSelectWord(w)}
                  className={`sort-word-chip ${isSelected ? 'is-selected' : ''}`}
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
          const isHover = hoveredBucket === bucket;
          return (
            <div
              key={bucket}
              role="button"
              tabIndex={isAnswerChecked ? -1 : 0}
              onDragOver={(e) => {
                if (!isAnswerChecked) {
                  e.preventDefault();
                  setHoveredBucket(bucket);
                }
              }}
              onDragLeave={() => setHoveredBucket((prev) => (prev === bucket ? null : prev))}
              onDrop={(e) => {
                e.preventDefault();
                setHoveredBucket(null);
                if (isAnswerChecked) return;
                const droppedWord = e.dataTransfer.getData('text/plain');
                if (droppedWord && allWords.includes(droppedWord)) {
                  onAssignWord(droppedWord, bucket);
                }
              }}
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
              <span className="sort-bucket-title">{bucket}</span>
              {assignedWords.length === 0 ? (
                <span className="sort-bucket-empty">Taruh kata di sini</span>
              ) : (
                <div className="sort-bucket-items">
                  {assignedWords.map((w) => (
                    <button
                      key={w}
                      type="button"
                      disabled={isAnswerChecked}
                      className="sort-assigned-chip"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isAnswerChecked) onUnassignWord(w);
                      }}
                    >
                      <span>{w}</span>
                      {!isAnswerChecked && <span style={{ color: 'var(--color-error-text)' }}>✕</span>}
                    </button>
                  ))}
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
  skillEffect,
  onFlipCard,
}: {
  question: Question;
  flippedIndices: number[];
  matchedCards: string[];
  isAnswerChecked: boolean;
  skillEffect?: ActiveQuestionSkillEffect | null;
  onFlipCard: (cardIndex: number, cardText: string, pairs: Record<string, string>) => void;
}) {
  void skillEffect;
  const pairs = question.matchingPairs ?? {};
  const allCards = useMemo(
    () =>
      Object.entries(pairs)
        .flatMap(([k, v]) => [k, v])
        .sort(),
    [pairs]
  );

  return (
    <div className="quiz-block">
      <p className="quiz-instruction">Buka kartu dan temukan pasangan kata dengan maknanya:</p>
      <div className="memory-grid">
        {allCards.map((cardText, idx) => {
          const isMatched = matchedCards.includes(cardText);
          const isFlipped = flippedIndices.includes(idx) || isMatched;
          return (
            <button
              key={`${idx}_${cardText}`}
              type="button"
              disabled={isAnswerChecked}
              className={`memory-card ${isMatched ? 'is-matched' : isFlipped ? 'is-flipped' : ''}`}
              onClick={() => onFlipCard(idx, cardText, pairs)}
              data-testid={`memory_card_${idx}`}
              aria-label={isFlipped ? cardText : `Kartu tertutup ${idx + 1}`}
            >
              {isFlipped ? (
                <span className="memory-card-text" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {isMatched && <CheckmarkIcon size={14} />}
                  <span>{cardText}</span>
                </span>
              ) : (
                <CompassIcon size={24} />
              )}
            </button>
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
        <span className="quiz-surface-kicker">PERNYATAAN LOG SURVEI:</span>
        <p className="quiz-sentence-text">{question.subText ?? question.prompt}</p>
      </div>
      <div className="tf-grid">
        {renderChoice(true, 'BENAR (TRUE)', 'true_button')}
        {renderChoice(false, 'SALAH (FALSE)', 'false_button')}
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
          Kata Terpilih:{' '}
          <strong>{currentSpelled || '(Ketuk huruf berurutan lurus pada kisi)'}</strong>
        </span>
        {!isAnswerChecked && selectedCoords.length > 0 && (
          <button type="button" className="word-hunt-reset" onClick={onClearCoords}>
            Reset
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
              <span className="state-tag state-tag--wrong">Dieliminasi</span>
            )}
            {!isAnswerChecked && !isEliminated && isSelected && (
              <span className="state-tag state-tag--selected">
                <CheckmarkIcon size={12} /> Dipilih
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
