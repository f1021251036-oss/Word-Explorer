import { useState } from 'react';
import { SoundIcon } from './ExpeditionIcons';
import { SkillIcon } from './SkillIcons';
import { ParchmentDossierCard, TactileSignpostButton } from './SignatureWidgets';
import { findVocabForQuestion } from '../skills/skillController';
import { QUESTION_TYPE_NAME_ID, type BeastSkillConfig } from '../skills/skillsConfig';
import type { Question } from '../data/vocabCatalog';
import { FlipCard } from '../ui/FlipCard';
import {
  getLocalizedQuestionTypeName,
  getLocalizedSkillCopy,
  useT,
} from '../i18n/strings';

interface PreLevelSkillSheetProps {
  skill: BeastSkillConfig;
  questions: Question[];
  reducedMotion?: boolean;
  onSpeak: (word: string) => void;
  onFinish: () => void;
}

export function PreLevelSkillSheet({
  skill,
  questions,
  reducedMotion = false,
  onSpeak,
  onFinish,
}: PreLevelSkillSheetProps) {
  const { lang, t } = useT();
  const [revealedWords, setRevealedWords] = useState<string[]>([]);
  const skillCopy = getLocalizedSkillCopy(skill, lang);

  if (skill.mechanic === 'WARM_UP') {
    const uniqueTargets = Array.from(
      new Map(questions.map((q) => [q.targetWord.toLowerCase(), q])).values()
    ).slice(0, 10);

    const handleFlip = (wordLower: string) => {
      if (revealedWords.includes(wordLower)) return;
      if (revealedWords.length >= 3) return;
      setRevealedWords((prev) => [...prev, wordLower]);
    };

    return (
      <div className="quiz-page">
        <div className="quiz-container">
          <ParchmentDossierCard className="prelevel-sheet-card">
            <div className="prelevel-sheet-head">
              <span className="quiz-type-badge">
                <SkillIcon iconKey={skill.iconKey} size={15} />
                <span>{skillCopy.name.toUpperCase()}</span>
              </span>
              <span className="prelevel-flip-counter">
                {t('prelevel.revealedCounter', { count: revealedWords.length })}
              </span>
            </div>

            <h1 className="quiz-prompt-heading">{t('prelevel.warmupTitle')}</h1>
            <p className="quiz-prompt-sub">{t('prelevel.warmupSub')}</p>

            <div className="warmup-words-grid">
              {uniqueTargets.map((q) => {
                const key = q.targetWord.toLowerCase();
                const vocab = findVocabForQuestion(q);
                const isFlipped = revealedWords.includes(key);
                const limitReached = revealedWords.length >= 3 && !isFlipped;

                const headerBlock = (
                  <div className="warmup-word-top">
                    <strong>{q.targetWord}</strong>
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={t('lex.listenAria', { word: q.targetWord })}
                      onClick={() => onSpeak(q.targetWord)}
                    >
                      <SoundIcon size={16} enabled />
                    </button>
                  </div>
                );

                return (
                  <FlipCard
                    key={key}
                    asButton={false}
                    flipped={isFlipped}
                    reducedMotion={reducedMotion}
                    className={`warmup-word-flip ${isFlipped ? 'is-flipped' : ''}`}
                    backClassName="warmup-word-card"
                    frontClassName="warmup-word-card is-flipped"
                    back={
                      <>
                        {headerBlock}
                        <button
                          type="button"
                          disabled={limitReached}
                          className="btn btn--secondary warmup-flip-btn"
                          onClick={() => handleFlip(key)}
                        >
                          {limitReached ? t('prelevel.flipLimitReached') : t('prelevel.showMeaning')}
                        </button>
                      </>
                    }
                    front={
                      <>
                        {headerBlock}
                        <p className="warmup-word-meaning">
                          {vocab?.indonesian ?? t('prelevel.fallbackMeaning')}
                        </p>
                      </>
                    }
                  />
                );
              })}
            </div>

            <div className="prelevel-actions">
              <TactileSignpostButton
                label={t('prelevel.startMissionBtn')}
                onClick={onFinish}
                testTag="prelevel_start_btn"
              />
            </div>
          </ParchmentDossierCard>
        </div>
      </div>
    );
  }

  // ROADMAP (Sol the Mountain Hawk)
  return (
    <div className="quiz-page">
      <div className="quiz-container">
        <ParchmentDossierCard className="prelevel-sheet-card">
          <div className="prelevel-sheet-head">
            <span className="quiz-type-badge">
              <SkillIcon iconKey={skill.iconKey} size={15} />
              <span>{skillCopy.name.toUpperCase()}</span>
            </span>
          </div>

          <h1 className="quiz-prompt-heading">{t('prelevel.roadmapTitle')}</h1>
          <p className="quiz-prompt-sub">{t('prelevel.roadmapSub')}</p>

          <ol className="roadmap-list">
            {questions.map((q, idx) => (
              <li key={q.id} className="roadmap-item">
                <span className="roadmap-index">{idx + 1}</span>
                <span className="roadmap-type-name">
                  {getLocalizedQuestionTypeName(q.type, QUESTION_TYPE_NAME_ID, lang)}
                </span>
              </li>
            ))}
          </ol>

          <div className="prelevel-actions">
            <TactileSignpostButton
              label={t('prelevel.startMissionBtn')}
              onClick={onFinish}
              testTag="prelevel_start_btn"
            />
          </div>
        </ParchmentDossierCard>
      </div>
    </div>
  );
}
