import { useState } from 'react';
import { SoundIcon } from './ExpeditionIcons';
import { SkillIcon } from './SkillIcons';
import { ParchmentDossierCard, TactileSignpostButton } from './SignatureWidgets';
import { findVocabForQuestion } from '../skills/skillController';
import { QUESTION_TYPE_NAME_ID, type BeastSkillConfig } from '../skills/skillsConfig';
import type { Question } from '../data/vocabCatalog';

interface PreLevelSkillSheetProps {
  skill: BeastSkillConfig;
  questions: Question[];
  onSpeak: (word: string) => void;
  onFinish: () => void;
}

export function PreLevelSkillSheet({
  skill,
  questions,
  onSpeak,
  onFinish,
}: PreLevelSkillSheetProps) {
  const [revealedWords, setRevealedWords] = useState<string[]>([]);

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
                <span>{skill.nameId.toUpperCase()}</span>
              </span>
              <span className="prelevel-flip-counter">
                Arti dibuka: {revealedWords.length}/3
              </span>
            </div>

            <h1 className="quiz-prompt-heading">Pemanasan 10 Kata Level</h1>
            <p className="quiz-prompt-sub">
              Dengarkan pelafalan setiap kata sebelum misi dimulai. Kamu dapat membuka maksimal 3 kartu arti.
            </p>

            <div className="warmup-words-grid">
              {uniqueTargets.map((q) => {
                const key = q.targetWord.toLowerCase();
                const vocab = findVocabForQuestion(q);
                const isFlipped = revealedWords.includes(key);
                const limitReached = revealedWords.length >= 3 && !isFlipped;

                return (
                  <div key={key} className={`warmup-word-card ${isFlipped ? 'is-flipped' : ''}`}>
                    <div className="warmup-word-top">
                      <strong>{q.targetWord}</strong>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Dengarkan ${q.targetWord}`}
                        onClick={() => onSpeak(q.targetWord)}
                      >
                        <SoundIcon size={16} enabled />
                      </button>
                    </div>
                    {isFlipped ? (
                      <p className="warmup-word-meaning">
                        {vocab?.indonesian ?? 'Kosakata ekspedisi'}
                      </p>
                    ) : (
                      <button
                        type="button"
                        disabled={limitReached}
                        className="btn btn--secondary warmup-flip-btn"
                        onClick={() => handleFlip(key)}
                      >
                        {limitReached ? 'Batas 3 kartu tercapai' : 'Lihat Arti'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="prelevel-actions">
              <TactileSignpostButton
                label="MULAI MISI LEVEL"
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
              <span>{skill.nameId.toUpperCase()}</span>
            </span>
          </div>

          <h1 className="quiz-prompt-heading">Peta Ekspedisi 10 Soal</h1>
          <p className="quiz-prompt-sub">
            Urutan jenis tantangan yang akan kamu hadapi di level ini (tanpa membocorkan kata soal).
          </p>

          <ol className="roadmap-list">
            {questions.map((q, idx) => (
              <li key={q.id} className="roadmap-item">
                <span className="roadmap-index">{idx + 1}</span>
                <span className="roadmap-type-name">
                  {QUESTION_TYPE_NAME_ID[q.type] ?? q.type}
                </span>
              </li>
            ))}
          </ol>

          <div className="prelevel-actions">
            <TactileSignpostButton
              label="MULAI MISI LEVEL"
              onClick={onFinish}
              testTag="prelevel_start_btn"
            />
          </div>
        </ParchmentDossierCard>
      </div>
    </div>
  );
}
