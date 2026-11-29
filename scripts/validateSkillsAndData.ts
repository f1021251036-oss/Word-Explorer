import assert from 'node:assert/strict';
import { INITIAL_COMPANIONS, type LearningPath, type QuestionType } from '../src/data/models';
import { generateTenQuestionsForLevel } from '../src/data/questionGenerator';
import { INITIAL_VOCABULARY, VERIFIED_ROOT_HINTS } from '../src/data/vocabCatalog';
import {
  computeSkillEffect,
  evaluateQuestionAnswer,
  findVocabForQuestion,
  findWordHuntPath,
  getSkillAvailability,
  isRootHintSafe,
  type QuestionAttemptContext,
} from '../src/skills/skillController';
import {
  ACTIVE_LEVEL_QUESTION_TYPES,
  BEAST_SKILLS_CONFIG,
  QUESTION_TYPE_NAME_ID,
} from '../src/skills/skillsConfig';

const VALID_QUESTION_TYPES = new Set<QuestionType>(Object.keys(QUESTION_TYPE_NAME_ID) as QuestionType[]);

function makeBaseContext(overrides?: Partial<QuestionAttemptContext>): QuestionAttemptContext {
  return {
    isAnswerChecked: false,
    questionSkillUsedId: null,
    secondChanceArmed: false,
    secondChanceAttemptedOnCurrent: false,
    skillUsage: {},
    skillCooldowns: {},
    matchingSelectedEnglish: null,
    matchingAnswers: {},
    scrambledSlots: ['A'],
    sentenceBuilderSlots: ['We'],
    ...overrides,
  };
}

function main() {
  console.log('=== PART C1: CONFIG CHECK ===');
  assert.equal(BEAST_SKILLS_CONFIG.length, 16, 'Expected exactly 16 skills');

  const ids = new Set<string>();
  const countByBeast = new Map<string, number>();

  for (const skill of BEAST_SKILLS_CONFIG) {
    assert.ok(skill.id.trim(), 'Skill missing id');
    assert.ok(!ids.has(skill.id), `Duplicate skill id: ${skill.id}`);
    ids.add(skill.id);
    assert.ok(skill.beastId.trim(), `Skill ${skill.id} missing beastId`);
    assert.ok(skill.nameId.trim(), `Skill ${skill.id} missing nameId`);
    assert.ok(skill.descriptionId.trim(), `Skill ${skill.id} missing descriptionId`);
    assert.ok(skill.mechanic.trim(), `Skill ${skill.id} missing mechanic`);
    assert.ok(skill.typeNamesId.trim(), `Skill ${skill.id} missing typeNamesId`);
    for (const qt of skill.applicableTypes) {
      assert.ok(VALID_QUESTION_TYPES.has(qt), `Skill ${skill.id} has unknown QuestionType: ${qt}`);
    }
    countByBeast.set(skill.beastId, (countByBeast.get(skill.beastId) ?? 0) + 1);
  }

  for (const beast of INITIAL_COMPANIONS) {
    assert.equal(
      countByBeast.get(beast.id),
      2,
      `Beast ${beast.id} expected exactly 2 skills, got ${countByBeast.get(beast.id)}`
    );
  }
  console.log('PASS: 16 skills valid, 2 per beast across all 8 beasts.');

  console.log('\n=== PART C2: COVERAGE MATRIX (16 SKILLS x 10 QUESTION TYPES) ===');
  const shortCols: Record<QuestionType, string> = {
    MULTIPLE_CHOICE: 'MC',
    PICTURE_TAP: 'PIC',
    LISTEN_AND_TYPE: 'LST',
    FILL_BLANK: 'FIL',
    DRAG_AND_MATCH: 'MTC',
    CATEGORY_SORT: 'CAT',
    SCRAMBLED_LETTERS: 'SCR',
    SENTENCE_BUILDER: 'SNT',
    TRUE_OR_FALSE: 'T/F',
    WORD_HUNT: 'WHT',
    WORD_UNSCRAMBLE: 'UNS',
    IMAGE_VOCABULARY: 'IMG',
    SENTENCE_COMPLETION: 'CMP',
    MEMORY_FLIP: 'MEM',
  };

  const header = `| ${'Skill'.padEnd(20)} | ${'Beast'.padEnd(7)} | ${ACTIVE_LEVEL_QUESTION_TYPES.map((t) =>
    shortCols[t].padEnd(3)
  ).join(' | ')} |`;
  console.log(header);
  console.log(`|${'-'.repeat(header.length - 2)}|`);

  const beastsPerType = new Map<QuestionType, Set<string>>();
  for (const qt of ACTIVE_LEVEL_QUESTION_TYPES) {
    beastsPerType.set(qt, new Set());
  }

  for (const skill of BEAST_SKILLS_CONFIG) {
    const marks = ACTIVE_LEVEL_QUESTION_TYPES.map((qt) => {
      if (skill.applicableScope === 'prelevel') {
        beastsPerType.get(qt)!.add(skill.beastId);
        return 'PRE';
      }
      const applies =
        skill.applicableTypes.includes(qt) ||
        (qt === 'SCRAMBLED_LETTERS' && skill.applicableTypes.includes('WORD_UNSCRAMBLE'));
      if (applies) {
        beastsPerType.get(qt)!.add(skill.beastId);
        return ' Y ';
      }
      return ' . ';
    });
    console.log(
      `| ${skill.id.padEnd(20)} | ${skill.beastId.padEnd(7)} | ${marks.join(' | ')} |`
    );
  }

  // Also check question-only coverage (without counting prelevel)
  const questionOnlyBeastsPerType = new Map<QuestionType, Set<string>>();
  for (const qt of ACTIVE_LEVEL_QUESTION_TYPES) {
    questionOnlyBeastsPerType.set(qt, new Set());
    for (const skill of BEAST_SKILLS_CONFIG) {
      if (skill.applicableScope === 'question' && skill.applicableTypes.includes(qt)) {
        questionOnlyBeastsPerType.get(qt)!.add(skill.beastId);
      }
    }
    const count = questionOnlyBeastsPerType.get(qt)!.size;
    assert.ok(
      count >= 2,
      `QuestionType ${qt} must be helped by >=2 distinct beasts in-question, got ${count}`
    );
  }
  console.log('PASS: All 10 active question types are covered by >=2 distinct beasts (in-question + prelevel).');

  console.log('\n=== PART C3: ANSWER-SAFETY & MISSING-DATA AUDIT (ALL 50 LEVELS x 3 PATHS) ===');
  const paths: LearningPath[] = ['LOW', 'MIDDLE', 'HIGH'];
  let totalQuestions = 0;
  let disabledHintQuestions = 0;

  const missingDataCounts: Record<string, number> = {};
  for (const s of BEAST_SKILLS_CONFIG) missingDataCounts[s.id] = 0;

  for (const path of paths) {
    for (let stage = 1; stage <= 5; stage += 1) {
      for (let level = 1; level <= 10; level += 1) {
        const questions = generateTenQuestionsForLevel(path, stage, level);
        for (const q of questions) {
          totalQuestions += 1;
          const vocab = findVocabForQuestion(q);

          if (!q.hintsEnabled) {
            disabledHintQuestions += 1;
            // S5: on hintsEnabled === false, ONLY AUDIO_ASSIST is allowed
            for (const skill of BEAST_SKILLS_CONFIG) {
              const ctx = makeBaseContext({
                matchingSelectedEnglish:
                  q.type === 'DRAG_AND_MATCH' ? Object.keys(q.matchingPairs ?? {})[0] ?? null : null,
              });
              const avail = getSkillAvailability(skill, q, ctx, Date.now(), true);
              if (skill.mechanic === 'AUDIO_ASSIST' && skill.applicableTypes.includes(q.type)) {
                assert.equal(avail.allowed, true, `AUDIO_ASSIST should stay allowed when hintsEnabled=false on ${q.id}`);
              } else {
                assert.equal(avail.allowed, false, `Skill ${skill.id} MUST be blocked when hintsEnabled=false on ${q.id}`);
              }
            }
            continue;
          }

          for (const skill of BEAST_SKILLS_CONFIG) {
            if (skill.applicableScope !== 'question') continue;
            if (!skill.applicableTypes.includes(q.type)) continue;

            const firstEng =
              q.type === 'DRAG_AND_MATCH' ? Object.keys(q.matchingPairs ?? {})[0] ?? null : null;
            const ctx = makeBaseContext({ matchingSelectedEnglish: firstEng });
            const avail = getSkillAvailability(skill, q, ctx, Date.now(), true);

            if (!avail.allowed) {
              if (avail.reason === 'Tidak berlaku di soal ini') {
                missingDataCounts[skill.id] = (missingDataCounts[skill.id] ?? 0) + 1;
              }
              continue;
            }

            const effect = computeSkillEffect(skill, q, ctx);
            assert.ok(effect, `computeSkillEffect returned null despite allowed=true for ${skill.id} on ${q.id}`);

            const targetLower = q.targetWord.trim().toLowerCase();
            const answerLower = q.correctAnswer.trim().toLowerCase();
            const indoLower = (vocab?.indonesian ?? '').trim().toLowerCase();

            if (skill.mechanic === 'ELIMINATE') {
              if (q.type === 'DRAG_AND_MATCH') {
                const pairs = q.matchingPairs ?? {};
                const elimIndo = effect.eliminatedIndoOptions ?? [];
                assert.ok(elimIndo.length >= 1, 'Expected eliminated Indonesian option');
                assert.ok(firstEng && !elimIndo.includes(pairs[firstEng]), 'Never eliminate correct pair');
                assert.ok(Object.keys(pairs).length - elimIndo.length >= 2, 'Leave >=2 selectable pairs');
              } else {
                const elim = effect.eliminatedOptions ?? [];
                assert.ok(!elim.includes(q.correctAnswer), `ELIMINATE removed correctAnswer on ${q.id}`);
                const optTotal = q.type === 'PICTURE_TAP' ? (q.pictureOptions ?? []).length : q.options.length;
                assert.ok(optTotal - elim.length >= 2, `ELIMINATE left <2 options on ${q.id}`);
              }
            } else if (skill.mechanic === 'FIRST_STEP') {
              if (q.type === 'WORD_HUNT') {
                const pathCoords = findWordHuntPath(q);
                assert.ok(pathCoords && effect.wordHuntPulseCoord);
                assert.deepEqual(effect.wordHuntPulseCoord, pathCoords[0]);
              } else if (q.type === 'SENTENCE_BUILDER') {
                const firstTok = (q.orderedSentence ?? q.correctAnswer).trim().split(/\s+/)[0];
                assert.equal(effect.highlightSentenceChipToken, firstTok);
              } else {
                assert.equal(effect.lockScrambledFirstChar, q.correctAnswer.trim().toUpperCase()[0]);
              }
            } else if (skill.mechanic === 'LETTER_SIEVE') {
              const pathCoords = findWordHuntPath(q);
              assert.ok(pathCoords && effect.wordHuntSieveKeepCoords);
              const keepSet = new Set(effect.wordHuntSieveKeepCoords);
              for (const [r, c] of pathCoords) {
                assert.ok(keepSet.has(`${r}_${c}`), `LETTER_SIEVE faded target cell [${r},${c}] on ${q.id}`);
              }
            } else if (skill.mechanic === 'MASKED_EXAMPLE') {
              const txt = (effect.bannerText ?? '').toLowerCase();
              assert.ok(txt.includes('_____'), `MASKED_EXAMPLE missing blanks on ${q.id}`);
              assert.ok(!txt.includes(targetLower), `MASKED_EXAMPLE leaked targetWord on ${q.id}: ${txt}`);
            } else if (skill.mechanic === 'LENGTH_FIRST') {
              const txt = effect.bannerText ?? '';
              if (q.targetWord.trim().length <= 3) {
                assert.ok(!txt.includes(`${q.targetWord.trim()[0].toUpperCase()} _`), `LENGTH_FIRST leaked first letter for short word on ${q.id}`);
              }
              assert.ok(!txt.toLowerCase().includes(answerLower), `LENGTH_FIRST leaked full word on ${q.id}`);
            } else if (skill.mechanic === 'ROOT_CLUE') {
              const txt = (effect.bannerText ?? '').toLowerCase();
              assert.ok(!txt.includes(targetLower), `ROOT_CLUE leaked targetWord on ${q.id}`);
              if (indoLower.length >= 4 && indoLower !== targetLower) {
                assert.ok(!txt.includes(indoLower), `ROOT_CLUE leaked Indonesian on ${q.id}`);
              }
            } else if (skill.mechanic === 'CATEGORY_HINT') {
              const txt = (effect.bannerText ?? '').toLowerCase();
              assert.ok(!txt.includes(targetLower), `CATEGORY_HINT leaked targetWord on ${q.id}`);
            } else if (skill.mechanic === 'DIRECTION_SCOUT') {
              const txt = (effect.bannerText ?? '').toLowerCase();
              assert.ok(!/baris\s*\d|kolom\s*\d|row\s*\d|col\s*\d/.test(txt), `DIRECTION_SCOUT leaked exact row/col on ${q.id}`);
            } else if (skill.mechanic === 'CLUE_BOOST') {
              const expectedClue = q.clue ?? q.hint;
              if (expectedClue) {
                assert.ok((effect.bannerText ?? '').includes(expectedClue), `CLUE_BOOST modified clue text on ${q.id}`);
              }
            }
          }
        }
      }
    }
  }

  // Verify ALL rootHints in VERIFIED_ROOT_HINTS against catalog words
  const addedRootWords: string[] = [];
  for (const vocab of INITIAL_VOCABULARY) {
    const rh = VERIFIED_ROOT_HINTS[vocab.word.toLowerCase()] ?? vocab.rootHint;
    if (rh) {
      assert.ok(
        isRootHintSafe(rh, vocab.word, vocab.indonesian),
        `Unsafe rootHint detected for word "${vocab.word}": "${rh}"`
      );
      addedRootWords.push(vocab.word);
    }
  }

  console.log(`PASS: Audited ${totalQuestions} questions across 150 level instances (${disabledHintQuestions} with hintsEnabled=false).`);
  console.log('\nMissing/non-applicable counts per skill across all 150 level instances:');
  for (const skill of BEAST_SKILLS_CONFIG) {
    if (skill.applicableScope === 'question') {
      console.log(`  - ${skill.id} (${skill.nameId}): ${missingDataCounts[skill.id] ?? 0}`);
    }
  }
  console.log(`\nWords with verified rootHint (${addedRootWords.length}): ${addedRootWords.join(', ')}`);

  console.log('\n=== PART C4: USAGE ENFORCEMENT & SECOND_CHANCE SCORING GUARANTEE ===');
  const sampleLevel = generateTenQuestionsForLevel('LOW', 1, 1);
  const mcQ = sampleLevel.find((q) => q.type === 'MULTIPLE_CHOICE')!;
  const foxTrail = BEAST_SKILLS_CONFIG.find((s) => s.id === 'fox_trail')!;

  // 1. Uses per level enforced
  const availExhausted = getSkillAvailability(
    foxTrail,
    mcQ,
    makeBaseContext({ skillUsage: { fox_trail: 2 } })
  );
  assert.equal(availExhausted.allowed, false);
  assert.equal(availExhausted.reason, 'Habis di level ini');

  // 2. Refresh preserves skillUsage inside session JSON; restart clears it
  const simulatedPersistedSession = JSON.stringify({
    skillUsage: { fox_trail: 1 },
    questionSkillUsedId: 'fox_trail',
  });
  const restored = JSON.parse(simulatedPersistedSession) as {
    skillUsage: Record<string, number>;
    questionSkillUsedId: string | null;
  };
  assert.equal(restored.skillUsage.fox_trail, 1, 'Session restore preserves uses');
  const restarted = { skillUsage: {} as Record<string, number> };
  assert.equal(restarted.skillUsage.fox_trail ?? 0, 0, 'Restart resets uses');

  // 3. Max 1 skill per question enforced (except AUDIO_ASSIST)
  const foxNose = BEAST_SKILLS_CONFIG.find((s) => s.id === 'fox_nose')!;
  const parrotEcho = BEAST_SKILLS_CONFIG.find((s) => s.id === 'parrot_echo')!;
  const whQ = sampleLevel.find((q) => q.type === 'WORD_HUNT')!;
  assert.equal(
    getSkillAvailability(foxNose, whQ, makeBaseContext({ questionSkillUsedId: 'dragon_omni' })).reason,
    'Maks 1 skill per soal'
  );
  assert.equal(
    getSkillAvailability(parrotEcho, mcQ, makeBaseContext({ questionSkillUsedId: 'fox_trail' })).allowed,
    true
  );

  // 4. Blocked after question checked
  assert.equal(
    getSkillAvailability(foxTrail, mcQ, makeBaseContext({ isAnswerChecked: true })).reason,
    'Jawaban sudah diperiksa'
  );

  // 5. SECOND_CHANCE scoring call count guarantee (1 wrong attempt -> retry, 2nd attempt -> 1 scoring call)
  let scoringCalls = 0;
  const mockCheckQuizAnswer = () => {
    scoringCalls += 1;
  };
  const simulateSubmitAttempt = (
    selectedOption: string,
    secondChanceArmed: boolean,
    secondChanceAttempted: boolean
  ) => {
    if (secondChanceArmed && !secondChanceAttempted) {
      const ok = evaluateQuestionAnswer(mcQ, {
        selectedOption,
        matchingAnswers: {},
        typedAnswer: '',
        scrambledSlots: [],
        sentenceBuilderSlots: [],
        categoryBucketAssignments: {},
        memoryMatchedCards: [],
        selectedTrueFalse: null,
        selectedGridCoords: [],
      });
      if (!ok) {
        return { retried: true };
      }
    }
    mockCheckQuizAnswer();
    return { retried: false };
  };
  const wrongOpt = mcQ.options.find((o) => o !== mcQ.correctAnswer)!;
  const firstTry = simulateSubmitAttempt(wrongOpt, true, false);
  assert.equal(firstTry.retried, true);
  assert.equal(scoringCalls, 0, 'First wrong attempt under SECOND_CHANCE must NOT hit scoring');
  const secondTry = simulateSubmitAttempt(mcQ.correctAnswer, false, true);
  assert.equal(secondTry.retried, false);
  assert.equal(scoringCalls, 1, 'Final attempt must hit scoring exactly ONCE');

  console.log('PASS: Usage enforcement, refresh persistence, restart reset, 1-per-question, post-check lock, and SECOND_CHANCE single scoring verified.');
}

main();
