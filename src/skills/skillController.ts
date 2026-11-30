import { INITIAL_VOCABULARY, type Question, type VocabularyItem } from '../data/vocabCatalog';
import {
  getLocalizedRootHint,
  getLocalizedSkillCopy,
  localizeQuestionForUi,
  tFor,
  type UiLang,
} from '../i18n/strings';
import {
  BEAST_SKILLS_CONFIG,
  getSkillById,
  getSkillsForBeast,
  type BeastSkillConfig,
} from './skillsConfig';

export interface ActiveQuestionSkillEffect {
  skillId: string;
  mechanic: BeastSkillConfig['mechanic'];
  eliminatedOptions?: string[];
  eliminatedIndoOptions?: string[];
  eliminatedForEnglish?: string;
  wordHuntPulseCoord?: [number, number];
  wordHuntSieveKeepCoords?: string[]; // `${r}_${c}` keys allowed; everything else faded
  highlightSentenceChipToken?: string;
  lockScrambledFirstChar?: string;
  partialScrambledCorrectIndices?: number[];
  partialSentenceCorrectIndices?: number[];
  bannerTitle?: string;
  bannerText?: string;
  secondChanceArmed?: boolean;
  clueBoostLines?: string[];
  audioAction?: {
    kind: 'word' | 'sentence_beep' | 'prompt';
    text: string;
    rate: number;
  };
}

export interface QuestionAttemptContext {
  isAnswerChecked: boolean;
  questionSkillUsedId: string | null;
  secondChanceArmed: boolean;
  secondChanceAttemptedOnCurrent: boolean;
  skillUsage: Record<string, number>;
  skillCooldowns: Record<string, number>;
  matchingSelectedEnglish: string | null;
  matchingAnswers: Record<string, string>;
  scrambledSlots: string[];
  sentenceBuilderSlots: string[];
}

export interface SkillAvailability {
  allowed: boolean;
  reason?: string;
  remainingUses: number | null; // null = unlimited
  cooldownRemainingMs: number;
  isArmed: boolean;
}

const VOCAB_BY_WORD_LOWER = new Map<string, VocabularyItem>(
  INITIAL_VOCABULARY.map((v) => [v.word.trim().toLowerCase(), v])
);

export function findVocabForQuestion(question: Question): VocabularyItem | undefined {
  const byTarget = VOCAB_BY_WORD_LOWER.get(question.targetWord.trim().toLowerCase());
  if (byTarget) return byTarget;
  const byAnswer = VOCAB_BY_WORD_LOWER.get(question.correctAnswer.trim().toLowerCase());
  return byAnswer;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractSignificantIndoTokens(indoText: string): string[] {
  return indoText
    .toLowerCase()
    .split(/[^a-zA-Z0-9]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 4);
}

/**
 * Computes a safe masked example sentence or returns null if masking would leak anything.
 */
export function buildSafeMaskedExample(
  sentence: string,
  targetWord: string,
  indonesianMeaning: string
): string | null {
  const cleanWord = targetWord.trim();
  if (!sentence.trim() || !cleanWord) return null;

  const lowerWord = cleanWord.toLowerCase();
  const variants = new Set<string>([cleanWord]);
  // Common inflections
  variants.add(`${cleanWord}s`);
  variants.add(`${cleanWord}es`);
  variants.add(`${cleanWord}ed`);
  variants.add(`${cleanWord}ing`);
  variants.add(`${cleanWord}d`);
  variants.add(`${cleanWord}er`);
  variants.add(`${cleanWord}ers`);
  if (lowerWord.endsWith('e') && cleanWord.length > 2) {
    const stem = cleanWord.slice(0, -1);
    variants.add(`${stem}ing`);
    variants.add(`${stem}ed`);
    variants.add(`${stem}er`);
    variants.add(`${stem}ers`);
  }
  if (lowerWord.endsWith('y') && cleanWord.length > 2) {
    const stem = cleanWord.slice(0, -1);
    variants.add(`${stem}ies`);
    variants.add(`${stem}ied`);
  }
  if (lowerWord.endsWith('f') && cleanWord.length > 2) {
    const stem = cleanWord.slice(0, -1);
    variants.add(`${stem}ves`);
  }
  if (lowerWord.length >= 3) {
    const lastChar = cleanWord[cleanWord.length - 1];
    variants.add(`${cleanWord}${lastChar}ed`);
    variants.add(`${cleanWord}${lastChar}ing`);
  }

  const ordered = Array.from(variants).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`\\b(${ordered.map(escapeRegExp).join('|')})\\b`, 'gi');
  const masked = sentence.replace(pattern, '_____');

  if (!masked.includes('_____')) {
    return null;
  }

  const maskedLower = masked.toLowerCase();
  if (maskedLower.includes(lowerWord)) {
    return null;
  }

  const indoTokens = extractSignificantIndoTokens(indonesianMeaning);
  for (const tok of indoTokens) {
    if (maskedLower.includes(tok)) {
      return null;
    }
  }

  return masked;
}

/**
 * Checks whether a rootHint string is completely safe (never contains targetWord or Indonesian tokens).
 */
export function isRootHintSafe(
  rootHint: string | undefined,
  targetWord: string,
  indonesianMeaning: string
): boolean {
  if (!rootHint || !rootHint.trim()) return false;
  const lowerHint = rootHint.toLowerCase();
  const cleanWord = targetWord.trim().toLowerCase();
  if (!cleanWord || lowerHint.includes(cleanWord)) return false;

  for (const tok of extractSignificantIndoTokens(indonesianMeaning)) {
    if (tok !== cleanWord && lowerHint.includes(tok)) {
      return false;
    }
  }
  return true;
}

/**
 * Finds the exact start + full cell coordinates of the target word inside a WORD_HUNT grid.
 */
export function findWordHuntPath(question: Question): Array<[number, number]> | null {
  const grid = question.gridLetters;
  const target = question.targetWord.trim().toUpperCase();
  if (!grid || grid.length === 0 || !target) return null;

  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  if (question.wordHuntPath) {
    const { r0, c0, dr, dc } = question.wordHuntPath;
    const coords: Array<[number, number]> = [];
    let valid = true;
    for (let i = 0; i < target.length; i += 1) {
      const r = r0 + dr * i;
      const c = c0 + dc * i;
      if (r < 0 || r >= rows || c < 0 || c >= cols || grid[r]?.[c]?.toUpperCase() !== target[i]) {
        valid = false;
        break;
      }
      coords.push([r, c]);
    }
    if (valid && coords.length === target.length) return coords;
  }

  const dirs: Array<[number, number]> = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, -1],
    [-1, 1],
  ];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r]?.[c]?.toUpperCase() !== target[0]) continue;
      for (const [dr, dc] of dirs) {
        const coords: Array<[number, number]> = [];
        let ok = true;
        for (let i = 0; i < target.length; i += 1) {
          const nr = r + dr * i;
          const nc = c + dc * i;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || grid[nr]?.[nc]?.toUpperCase() !== target[i]) {
            ok = false;
            break;
          }
          coords.push([nr, nc]);
        }
        if (ok) return coords;
      }
    }
  }

  return null;
}

export function describeWordHuntZone(
  question: Question,
  lang: UiLang = 'id'
): {
  directionLabel: string;
  zoneLabel: string;
} | null {
  const path = findWordHuntPath(question);
  const grid = question.gridLetters;
  if (!path || !grid || grid.length === 0) return null;

  const first = path[0];
  const last = path[path.length - 1];
  const dr = Math.sign(last[0] - first[0]);
  const dc = Math.sign(last[1] - first[1]);

  let directionLabel = lang === 'en' ? 'horizontal' : 'mendatar';
  if (dr !== 0 && dc !== 0) {
    directionLabel = 'diagonal';
  } else if (dr !== 0) {
    directionLabel = lang === 'en' ? 'vertical' : 'menurun';
  }

  const avgRow = (first[0] + last[0]) / 2;
  const rows = grid.length;
  const ratio = avgRow / Math.max(1, rows - 1);
  const zoneLabel =
    lang === 'en'
      ? ratio < 0.34
        ? 'top section'
        : ratio <= 0.67
        ? 'middle section'
        : 'bottom section'
      : ratio < 0.34
      ? 'bagian atas'
      : ratio <= 0.67
      ? 'bagian tengah'
      : 'bagian bawah';

  return { directionLabel, zoneLabel };
}

/**
 * Pure answer evaluation matching useExplorerStore.checkQuizAnswer exactly (for SECOND_CHANCE).
 */
export function evaluateQuestionAnswer(
  question: Question,
  inputs: {
    selectedOption: string | null;
    matchingAnswers: Record<string, string>;
    typedAnswer: string;
    scrambledSlots: string[];
    sentenceBuilderSlots: string[];
    categoryBucketAssignments: Record<string, string>;
    memoryMatchedCards: string[];
    selectedTrueFalse: boolean | null;
    selectedGridCoords: Array<[number, number]>;
  }
): boolean {
  switch (question.type) {
    case 'DRAG_AND_MATCH': {
      const pairs = question.matchingPairs ?? {};
      const entries = Object.entries(pairs);
      return (
        entries.length > 0 &&
        entries.every(
          ([eng, indo]) =>
            (inputs.matchingAnswers[eng] ?? '').toLowerCase() === indo.toLowerCase()
        )
      );
    }
    case 'FILL_BLANK':
    case 'LISTEN_AND_TYPE':
      return (
        inputs.typedAnswer.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase()
      );
    case 'WORD_UNSCRAMBLE':
    case 'SCRAMBLED_LETTERS':
      return (
        inputs.scrambledSlots.join('').trim().toLowerCase() ===
        question.correctAnswer.trim().toLowerCase()
      );
    case 'SENTENCE_BUILDER': {
      const built = inputs.sentenceBuilderSlots.join(' ').trim().toLowerCase();
      const expected = (question.orderedSentence ?? question.correctAnswer).trim().toLowerCase();
      return built === expected;
    }
    case 'CATEGORY_SORT': {
      const buckets = question.categoryBuckets ?? {};
      const entries = Object.entries(buckets);
      return (
        entries.length > 0 &&
        entries.every(([bucketName, expectedWords]) =>
          expectedWords.every((word) => inputs.categoryBucketAssignments[word] === bucketName)
        )
      );
    }
    case 'MEMORY_FLIP': {
      const pairs = question.matchingPairs ?? {};
      const count = Object.keys(pairs).length;
      return count > 0 && inputs.memoryMatchedCards.length >= count * 2;
    }
    case 'TRUE_OR_FALSE':
      return inputs.selectedTrueFalse === question.isStatementTrue;
    case 'WORD_HUNT': {
      const grid = question.gridLetters ?? [];
      const tappedChars = inputs.selectedGridCoords
        .map(([r, c]) => grid[r]?.[c] ?? '')
        .join('');
      const spellsTarget = tappedChars.toUpperCase() === question.correctAnswer.toUpperCase();
      let isContiguousLine = false;
      if (inputs.selectedGridCoords.length === 1) {
        isContiguousLine = true;
      } else if (inputs.selectedGridCoords.length > 1) {
        const dr = inputs.selectedGridCoords[1][0] - inputs.selectedGridCoords[0][0];
        const dc = inputs.selectedGridCoords[1][1] - inputs.selectedGridCoords[0][1];
        const validStep = Math.abs(dr) <= 1 && Math.abs(dc) <= 1 && (dr !== 0 || dc !== 0);
        isContiguousLine =
          validStep &&
          inputs.selectedGridCoords.every((coord, idx) =>
            idx === 0
              ? true
              : coord[0] - inputs.selectedGridCoords[idx - 1][0] === dr &&
                coord[1] - inputs.selectedGridCoords[idx - 1][1] === dc
          );
      }
      return spellsTarget && isContiguousLine;
    }
    default:
      return inputs.selectedOption === question.correctAnswer;
  }
}

export function getSkillAvailability(
  skill: BeastSkillConfig,
  question: Question,
  ctx: QuestionAttemptContext,
  nowMs = Date.now(),
  hasSpeechVoice = true,
  lang: UiLang = 'id'
): SkillAvailability {
  const usedCount = ctx.skillUsage[skill.id] ?? 0;
  const remainingUses = skill.usesPerLevel < 0 ? null : Math.max(0, skill.usesPerLevel - usedCount);
  const readyAt = ctx.skillCooldowns[skill.id] ?? 0;
  const cooldownRemainingMs = Math.max(0, readyAt - nowMs);
  const isArmed =
    skill.mechanic === 'SECOND_CHANCE' &&
    ctx.secondChanceArmed &&
    ctx.questionSkillUsedId === skill.id;
  const notApplicableReason = tFor(lang, 'skill.notApplicable');

  // S5: Master level (hintsEnabled === false) disables all skills except AUDIO_ASSIST
  if (!question.hintsEnabled && skill.mechanic !== 'AUDIO_ASSIST') {
    return {
      allowed: false,
      reason: tFor(lang, 'skill.noHintsMaster'),
      remainingUses,
      cooldownRemainingMs,
      isArmed,
    };
  }

  if (skill.applicableScope === 'prelevel') {
    return {
      allowed: false,
      reason: tFor(lang, 'skill.prelevelOnly'),
      remainingUses,
      cooldownRemainingMs,
      isArmed,
    };
  }

  if (ctx.isAnswerChecked) {
    return {
      allowed: false,
      reason: tFor(lang, 'skill.alreadyChecked'),
      remainingUses,
      cooldownRemainingMs,
      isArmed,
    };
  }

  if (skill.mechanic !== 'AUDIO_ASSIST' && ctx.questionSkillUsedId !== null) {
    if (ctx.questionSkillUsedId === skill.id && skill.mechanic === 'SECOND_CHANCE') {
      return {
        allowed: false,
        reason: isArmed ? tFor(lang, 'skill.armedHere') : tFor(lang, 'skill.usedHere'),
        remainingUses,
        cooldownRemainingMs,
        isArmed,
      };
    }
    return {
      allowed: false,
      reason: tFor(lang, 'skill.maxOnePerQuestion'),
      remainingUses,
      cooldownRemainingMs,
      isArmed,
    };
  }

  if (remainingUses !== null && remainingUses <= 0) {
    return {
      allowed: false,
      reason: tFor(lang, 'skill.outOfUses'),
      remainingUses: 0,
      cooldownRemainingMs,
      isArmed,
    };
  }

  if (cooldownRemainingMs > 0) {
    return {
      allowed: false,
      reason: tFor(lang, 'skill.waitSeconds', { sec: Math.ceil(cooldownRemainingMs / 1000) }),
      remainingUses,
      cooldownRemainingMs,
      isArmed,
    };
  }

  if (!skill.applicableTypes.includes(question.type)) {
    return {
      allowed: false,
      reason: notApplicableReason,
      remainingUses,
      cooldownRemainingMs,
      isArmed,
    };
  }

  // Mechanic-specific data & option-count checks (S1, S7, S8)
  const vocab = findVocabForQuestion(question);
  switch (skill.mechanic) {
    case 'ELIMINATE': {
      const count = skill.eliminateCount ?? 1;
      if (question.type === 'CATEGORY_SORT') {
        const bucketsCount = Object.keys(question.categoryBuckets ?? {}).length;
        if (bucketsCount < 3) {
          return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
        }
      } else if (question.type === 'DRAG_AND_MATCH') {
        const pairs = question.matchingPairs ?? {};
        const totalPairs = Object.keys(pairs).length;
        if (count >= 2 && totalPairs < 4) {
          return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
        }
        if (totalPairs - count < 2) {
          return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
        }
        if (!ctx.matchingSelectedEnglish) {
          return {
            allowed: false,
            reason: tFor(lang, 'skill.pickEnglishFirst'),
            remainingUses,
            cooldownRemainingMs,
            isArmed,
          };
        }
      } else if (question.type === 'PICTURE_TAP') {
        const opts = question.pictureOptions ?? [];
        const wrongCount = opts.filter((o) => o.label !== question.correctAnswer).length;
        if (opts.length < (count === 2 ? 4 : 3) || wrongCount < count || opts.length - count < 2) {
          return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
        }
      } else {
        const opts = question.options ?? [];
        const wrongCount = opts.filter((o) => o !== question.correctAnswer).length;
        if (opts.length < (count === 2 ? 4 : 3) || wrongCount < count || opts.length - count < 2) {
          return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
        }
      }
      break;
    }

    case 'FIRST_STEP': {
      if (question.type === 'WORD_HUNT') {
        if (!findWordHuntPath(question)) {
          return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
        }
      } else if (question.type === 'SENTENCE_BUILDER') {
        const firstToken = (question.orderedSentence ?? question.correctAnswer).trim().split(/\s+/)[0];
        if (!firstToken) {
          return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
        }
      } else {
        if (!question.correctAnswer.trim()) {
          return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
        }
      }
      break;
    }

    case 'AUDIO_ASSIST': {
      if (!hasSpeechVoice) {
        return {
          allowed: false,
          reason: tFor(lang, 'skill.noEnglishVoice'),
          remainingUses,
          cooldownRemainingMs,
          isArmed,
        };
      }
      break;
    }

    case 'MASKED_EXAMPLE': {
      const sentence = vocab?.exampleSentence ?? '';
      const masked = buildSafeMaskedExample(sentence, question.targetWord, vocab?.indonesian ?? '');
      if (!masked) {
        return {
          allowed: false,
          reason: notApplicableReason,
          remainingUses,
          cooldownRemainingMs,
          isArmed,
        };
      }
      break;
    }

    case 'LETTER_SIEVE': {
      if (!question.gridLetters || !findWordHuntPath(question)) {
        return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
      }
      break;
    }

    case 'PARTIAL_CHECK': {
      const placedCount =
        question.type === 'SENTENCE_BUILDER'
          ? ctx.sentenceBuilderSlots.length
          : ctx.scrambledSlots.filter((ch) => ch.length > 0).length;
      if (placedCount === 0) {
        return {
          allowed: false,
          reason: tFor(lang, 'skill.placeOnePieceFirst'),
          remainingUses,
          cooldownRemainingMs,
          isArmed,
        };
      }
      break;
    }

    case 'DIRECTION_SCOUT': {
      if (!describeWordHuntZone(question, lang)) {
        return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
      }
      break;
    }

    case 'ROOT_CLUE': {
      const rootHint = question.rootHint ?? vocab?.rootHint;
      if (!isRootHintSafe(rootHint, question.targetWord, vocab?.indonesian ?? '')) {
        return {
          allowed: false,
          reason: notApplicableReason,
          remainingUses,
          cooldownRemainingMs,
          isArmed,
        };
      }
      break;
    }

    case 'CLUE_BOOST': {
      if (!question.clue && !question.hint && !question.clue2) {
        return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
      }
      break;
    }

    case 'CATEGORY_HINT': {
      if (!vocab?.partOfSpeech && !vocab?.category) {
        return { allowed: false, reason: notApplicableReason, remainingUses, cooldownRemainingMs, isArmed };
      }
      break;
    }

    case 'SECOND_CHANCE': {
      if (ctx.secondChanceAttemptedOnCurrent) {
        return {
          allowed: false,
          reason: tFor(lang, 'skill.alreadyUsedAttempt'),
          remainingUses,
          cooldownRemainingMs,
          isArmed,
        };
      }
      break;
    }

    default:
      break;
  }

  return {
    allowed: true,
    remainingUses,
    cooldownRemainingMs,
    isArmed,
  };
}

export function computeSkillEffect(
  skill: BeastSkillConfig,
  question: Question,
  ctx: QuestionAttemptContext,
  lang: UiLang = 'id'
): ActiveQuestionSkillEffect | null {
  const vocab = findVocabForQuestion(question);
  const skillTitle = getLocalizedSkillCopy(skill, lang).name;
  const localizedQ = lang === 'en' ? localizeQuestionForUi(question, vocab, 'en') : question;

  switch (skill.mechanic) {
    case 'ELIMINATE': {
      const count = skill.eliminateCount ?? 1;
      if (question.type === 'DRAG_AND_MATCH') {
        const selectedEng = ctx.matchingSelectedEnglish;
        const pairs = question.matchingPairs ?? {};
        if (!selectedEng) return null;
        const correctIndo = pairs[selectedEng];
        const wrongCandidates = Object.values(pairs).filter((indo) => indo !== correctIndo);
        if (wrongCandidates.length === 0) return null;
        return {
          skillId: skill.id,
          mechanic: 'ELIMINATE',
          eliminatedIndoOptions: wrongCandidates.slice(0, Math.min(count, wrongCandidates.length)),
          eliminatedForEnglish: selectedEng,
          bannerTitle: skillTitle,
          bannerText:
            lang === 'en'
              ? `1 wrong match for "${selectedEng}" faded.`
              : `1 pasangan salah untuk "${selectedEng}" dipudarkan.`,
        };
      }

      if (question.type === 'PICTURE_TAP') {
        const opts = question.pictureOptions ?? [];
        const wrongs = opts.filter((o) => o.label !== question.correctAnswer).map((o) => o.label);
        const maxEliminate = Math.min(count, opts.length - 2, wrongs.length);
        if (maxEliminate <= 0) return null;
        return {
          skillId: skill.id,
          mechanic: 'ELIMINATE',
          eliminatedOptions: wrongs.slice(0, maxEliminate),
          bannerTitle: skillTitle,
          bannerText:
            lang === 'en'
              ? `${maxEliminate} wrong option${maxEliminate > 1 ? 's' : ''} removed.`
              : `${maxEliminate} pilihan salah disingkirkan.`,
        };
      }

      const opts = question.options ?? [];
      const wrongs = opts.filter((o) => o !== question.correctAnswer);
      const maxEliminate = Math.min(count, opts.length - 2, wrongs.length);
      if (maxEliminate <= 0) return null;
      return {
        skillId: skill.id,
        mechanic: 'ELIMINATE',
        eliminatedOptions: wrongs.slice(0, maxEliminate),
        bannerTitle: skillTitle,
        bannerText:
          lang === 'en'
            ? `${maxEliminate} wrong option${maxEliminate > 1 ? 's' : ''} removed.`
            : `${maxEliminate} pilihan salah disingkirkan.`,
      };
    }

    case 'FIRST_STEP': {
      if (question.type === 'WORD_HUNT') {
        const path = findWordHuntPath(question);
        if (!path || path.length === 0) return null;
        return {
          skillId: skill.id,
          mechanic: 'FIRST_STEP',
          wordHuntPulseCoord: path[0],
          bannerTitle: skillTitle,
          bannerText:
            lang === 'en'
              ? 'First letter tile of the target word pulsed briefly.'
              : 'Petak huruf pertama kata target ditandai sesaat.',
        };
      }
      if (question.type === 'SENTENCE_BUILDER') {
        const firstToken = (question.orderedSentence ?? question.correctAnswer).trim().split(/\s+/)[0];
        if (!firstToken) return null;
        return {
          skillId: skill.id,
          mechanic: 'FIRST_STEP',
          highlightSentenceChipToken: firstToken,
          bannerTitle: skillTitle,
          bannerText:
            lang === 'en'
              ? `Opening word chip highlighted: "${firstToken}".`
              : `Keping kata pembuka ditandai: "${firstToken}".`,
        };
      }
      const firstChar = question.correctAnswer.trim().toUpperCase()[0];
      if (!firstChar) return null;
      return {
        skillId: skill.id,
        mechanic: 'FIRST_STEP',
        lockScrambledFirstChar: firstChar,
        bannerTitle: skillTitle,
        bannerText:
          lang === 'en'
            ? `First letter "${firstChar}" locked in position 1.`
            : `Huruf pertama "${firstChar}" dikunci di posisi awal.`,
      };
    }

    case 'AUDIO_ASSIST': {
      if (question.type === 'LISTEN_AND_TYPE') {
        return {
          skillId: skill.id,
          mechanic: 'AUDIO_ASSIST',
          audioAction: {
            kind: 'word',
            text: question.audioPromptWord ?? question.targetWord,
            rate: 0.6,
          },
          bannerTitle: skillTitle,
          bannerText:
            lang === 'en'
              ? 'Word audio replayed at slow speed (0.6x).'
              : 'Audio kata diputar ulang dengan tempo lambat (0,6x).',
        };
      }
      if (question.type === 'FILL_BLANK') {
        return {
          skillId: skill.id,
          mechanic: 'AUDIO_ASSIST',
          audioAction: {
            kind: 'sentence_beep',
            text: question.sentenceWithBlank ?? question.prompt,
            rate: 0.88,
          },
          bannerTitle: skillTitle,
          bannerText:
            lang === 'en'
              ? 'Sentence read aloud with a tone at the blank.'
              : 'Kalimat dibacakan dengan bunyi nada pada bagian rumpang.',
        };
      }
      return {
        skillId: skill.id,
        mechanic: 'AUDIO_ASSIST',
        audioAction: {
          kind: 'prompt',
          text: localizedQ.subText ? `${localizedQ.prompt}. ${localizedQ.subText}` : localizedQ.prompt,
          rate: 0.9,
        },
        bannerTitle: skillTitle,
        bannerText:
          lang === 'en'
            ? 'Question prompt read aloud.'
            : 'Pertanyaan dibacakan ulang dengan suara.',
      };
    }

    case 'MASKED_EXAMPLE': {
      const sentence = vocab?.exampleSentence ?? '';
      const masked = buildSafeMaskedExample(sentence, question.targetWord, vocab?.indonesian ?? '');
      if (!masked) return null;
      return {
        skillId: skill.id,
        mechanic: 'MASKED_EXAMPLE',
        bannerTitle: skillTitle,
        bannerText:
          lang === 'en' ? `Example sentence: "${masked}"` : `Contoh penggunaan: "${masked}"`,
      };
    }

    case 'LETTER_SIEVE': {
      const path = findWordHuntPath(question);
      const grid = question.gridLetters;
      if (!path || !grid) return null;
      const targetLetters = new Set(question.targetWord.trim().toUpperCase().split(''));
      const pathSet = new Set(path.map(([r, c]) => `${r}_${c}`));
      const keepKeys: string[] = [];
      for (let r = 0; r < grid.length; r += 1) {
        for (let c = 0; c < (grid[r]?.length ?? 0); c += 1) {
          const ch = (grid[r]?.[c] ?? '').toUpperCase();
          const key = `${r}_${c}`;
          if (pathSet.has(key) || targetLetters.has(ch)) {
            keepKeys.push(key);
          }
        }
      }
      return {
        skillId: skill.id,
        mechanic: 'LETTER_SIEVE',
        wordHuntSieveKeepCoords: keepKeys,
        bannerTitle: skillTitle,
        bannerText:
          lang === 'en'
            ? 'Grid tiles not used by the target word are dimmed.'
            : 'Petak huruf yang tidak termasuk kata target dipudarkan.',
      };
    }

    case 'PARTIAL_CHECK': {
      if (question.type === 'SENTENCE_BUILDER') {
        const expectedTokens = (question.orderedSentence ?? question.correctAnswer)
          .trim()
          .split(/\s+/);
        const correctIndices: number[] = [];
        ctx.sentenceBuilderSlots.forEach((tok, idx) => {
          if (expectedTokens[idx] && tok.toLowerCase() === expectedTokens[idx].toLowerCase()) {
            correctIndices.push(idx);
          }
        });
        return {
          skillId: skill.id,
          mechanic: 'PARTIAL_CHECK',
          partialSentenceCorrectIndices: correctIndices,
          bannerTitle: skillTitle,
          bannerText:
            lang === 'en'
              ? `${correctIndices.length} of ${ctx.sentenceBuilderSlots.length} word chips are in the right spot.`
              : `${correctIndices.length} dari ${ctx.sentenceBuilderSlots.length} keping berada di posisi tepat.`,
        };
      }
      const expectedChars = question.correctAnswer.trim().toUpperCase().split('');
      const correctIndices: number[] = [];
      let placedCount = 0;
      ctx.scrambledSlots.forEach((ch, idx) => {
        if (!ch) return;
        placedCount += 1;
        if (expectedChars[idx] && ch.toUpperCase() === expectedChars[idx]) {
          correctIndices.push(idx);
        }
      });
      return {
        skillId: skill.id,
        mechanic: 'PARTIAL_CHECK',
        partialScrambledCorrectIndices: correctIndices,
        bannerTitle: skillTitle,
        bannerText:
          lang === 'en'
            ? `${correctIndices.length} of ${placedCount} letters are in the right spot.`
            : `${correctIndices.length} dari ${placedCount} huruf sudah berada di posisi tepat.`,
      };
    }

    case 'LENGTH_FIRST': {
      const target = question.targetWord.trim();
      const len = target.length;
      const unitLabel = lang === 'en' ? 'letters' : 'huruf';
      const pattern =
        len <= 3
          ? `${len} ${unitLabel} (${Array.from({ length: len }, () => '_').join(' ')})`
          : `${len} ${unitLabel}: ${target[0].toUpperCase()} ${Array.from({ length: len - 1 }, () => '_').join(' ')}`;

      return {
        skillId: skill.id,
        mechanic: 'LENGTH_FIRST',
        audioAction:
          question.type === 'LISTEN_AND_TYPE'
            ? { kind: 'word', text: question.audioPromptWord ?? question.targetWord, rate: 0.6 }
            : undefined,
        bannerTitle: skillTitle,
        bannerText:
          lang === 'en'
            ? question.type === 'LISTEN_AND_TYPE'
              ? `Word pattern: ${pattern} • Audio played slowly (0.6x).`
              : `Word pattern: ${pattern}`
            : question.type === 'LISTEN_AND_TYPE'
              ? `Pola kata: ${pattern} • Audio diputar lambat (0,6x).`
              : `Pola kata: ${pattern}`,
      };
    }

    case 'DIRECTION_SCOUT': {
      const zone = describeWordHuntZone(question, lang);
      if (!zone) return null;
      return {
        skillId: skill.id,
        mechanic: 'DIRECTION_SCOUT',
        bannerTitle: skillTitle,
        bannerText:
          lang === 'en'
            ? `Direction: ${zone.directionLabel}, in the ${zone.zoneLabel} of the grid.`
            : `Arah ${zone.directionLabel}, berada di ${zone.zoneLabel} kisi.`,
      };
    }

    case 'ROOT_CLUE': {
      const rootHint = question.rootHint ?? vocab?.rootHint;
      if (!isRootHintSafe(rootHint, question.targetWord, vocab?.indonesian ?? '')) return null;
      return {
        skillId: skill.id,
        mechanic: 'ROOT_CLUE',
        bannerTitle: skillTitle,
        bannerText: getLocalizedRootHint(question.targetWord, rootHint!, lang),
      };
    }

    case 'SECOND_CHANCE': {
      return {
        skillId: skill.id,
        mechanic: 'SECOND_CHANCE',
        secondChanceArmed: true,
        bannerTitle: lang === 'en' ? `${skillTitle} Armed` : `${skillTitle} Siaga`,
        bannerText:
          lang === 'en'
            ? 'If your first check is wrong, you get 1 free retry to fix your answer.'
            : 'Jika pemeriksaan pertama keliru, kamu mendapat 1 kesempatan memperbaiki jawaban.',
      };
    }

    case 'CLUE_BOOST': {
      const lines: string[] = [];
      const clue1 = localizedQ.clue ?? localizedQ.hint;
      if (clue1) lines.push(`${tFor(lang, 'ir.clueFuncLabel')} ${clue1}`);
      if (localizedQ.clue2) lines.push(`${tFor(lang, 'ir.clueExtraLabel')} ${localizedQ.clue2}`);
      if (lines.length === 0) return null;
      return {
        skillId: skill.id,
        mechanic: 'CLUE_BOOST',
        clueBoostLines: lines,
        bannerTitle: skillTitle,
        bannerText: lines.join(' — '),
      };
    }

    case 'CATEGORY_HINT': {
      if (!vocab) return null;
      const posMapId: Record<string, string> = {
        Noun: 'Kata Benda (Noun)',
        Verb: 'Kata Kerja (Verb)',
        Adjective: 'Kata Sifat (Adjective)',
      };
      const posLabel = lang === 'en' ? vocab.partOfSpeech : posMapId[vocab.partOfSpeech] ?? vocab.partOfSpeech;
      return {
        skillId: skill.id,
        mechanic: 'CATEGORY_HINT',
        bannerTitle: skillTitle,
        bannerText:
          lang === 'en'
            ? `${posLabel} • Topic: ${vocab.category}`
            : `${posLabel} • Topik: ${vocab.category}`,
      };
    }

    default:
      return null;
  }
}

export function getBeastSkillIdsSummary(beastId: string): string[] {
  return getSkillsForBeast(beastId).map((s) => s.id);
}

export { BEAST_SKILLS_CONFIG, getSkillById, getSkillsForBeast };
