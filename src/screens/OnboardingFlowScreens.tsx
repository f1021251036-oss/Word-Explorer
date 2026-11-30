import { useState } from 'react';
import {
  ArrowForwardIcon,
  CheckmarkIcon,
  CompassIcon,
} from '../components/ExpeditionIcons';
import { LEARNING_PATH_META, type LearningPath } from '../data/models';
import { DIAGNOSTIC_QUESTIONS, QUESTIONNAIRE_QUESTIONS } from '../data/vocabCatalog';
import {
  getLocalizedLearningPathMeta,
  getLocalizedQuestionnaireItem,
  useT,
} from '../i18n/strings';

interface OnboardingScreenProps {
  onComplete: () => void;
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const { t } = useT();
  const [step, setStep] = useState(0);
  const slides = [
    {
      icon: '🤠',
      title: t('onb.slide1Title'),
      body: t('onb.slide1Body'),
      cta: t('onb.next'),
    },
    {
      icon: '🗺️',
      title: t('onb.slide2Title'),
      body: t('onb.slide2Body'),
      cta: t('onb.next'),
    },
    {
      icon: '🦊',
      title: t('onb.slide3Title'),
      body: t('onb.slide3Body'),
      cta: t('onb.startQuestionnaire'),
    },
  ];
  const slide = slides[step];

  return (
    <div className="flow-page">
      <main className="flow-container flow-container--centered">
        <div className="onboarding-card">
          <div className="onboarding-emblem" aria-hidden="true">
            <span>{slide.icon}</span>
          </div>
          <h1 className="flow-heading">{slide.title}</h1>
          <p className="flow-subcopy">{slide.body}</p>

          <div className="onboarding-dots" role="tablist" aria-label={t('onb.dotsAria')}>
            {slides.map((_, idx) => (
              <span
                key={idx}
                className={`onboarding-dot ${idx === step ? 'is-active' : ''}`}
              />
            ))}
          </div>

          <button
            type="button"
            className="btn btn--primary flow-cta-btn"
            data-testid="onboarding_continue_button"
            onClick={() => {
              if (step < slides.length - 1) setStep((s) => s + 1);
              else onComplete();
            }}
          >
            <span>{slide.cta}</span>
            <ArrowForwardIcon size={18} />
          </button>
        </div>
      </main>
    </div>
  );
}

interface QuestionnaireScreenProps {
  answers: Record<number, string>;
  onSelectAnswer: (index: number, option: string) => void;
  onComplete: () => void;
}

export function QuestionnaireScreen({
  answers,
  onSelectAnswer,
  onComplete,
}: QuestionnaireScreenProps) {
  const { lang, t } = useT();
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const currentQ = getLocalizedQuestionnaireItem(currentQIndex, lang);
  const selectedAns = answers[currentQIndex] ?? null;
  const pct = Math.round(((currentQIndex + 1) / QUESTIONNAIRE_QUESTIONS.length) * 100);

  return (
    <div className="flow-page">
      <div className="flow-container flow-container--shell">
        <header className="flow-header">
          <div className="flow-header-row">
            <h1 className="flow-title">{t('quest.title')}</h1>
            <span className="flow-badge">
              {currentQIndex + 1} / {QUESTIONNAIRE_QUESTIONS.length}
            </span>
          </div>
          <div className="flow-progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="flow-progress-fill" style={{ transform: `scaleX(${pct / 100})` }} />
          </div>
        </header>

        <main className="flow-scroll-body">
          <div className="flow-question-card">
            <span className="flow-question-kicker">
              {t('quest.kicker', {
                current: currentQIndex + 1,
                total: QUESTIONNAIRE_QUESTIONS.length,
              })}
            </span>
            <h2 className="flow-question-text">{currentQ.question}</h2>
          </div>

          <div className="flow-options-list">
            {currentQ.options.map((optLabel, idx) => {
              const canonicalValue = currentQ.optionValues[idx] ?? optLabel;
              const isSelected = selectedAns === canonicalValue;
              return (
                <button
                  key={canonicalValue}
                  type="button"
                  className={`flow-option-card ${isSelected ? 'is-selected' : ''}`}
                  data-testid={`option_${canonicalValue.slice(0, 8)}`}
                  onClick={() => onSelectAnswer(currentQIndex, canonicalValue)}
                >
                  <span className={`option-letter ${isSelected ? 'is-selected' : ''}`}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="flow-option-label">{optLabel}</span>
                  <span className="flow-option-check">
                    {isSelected ? <CheckmarkIcon size={18} /> : <span className="flow-radio-empty" />}
                  </span>
                </button>
              );
            })}
          </div>
        </main>

        <footer className="flow-footer-bar">
          {!selectedAns && <p className="flow-footer-hint">{t('quest.selectHint')}</p>}
          <div className="flow-footer-actions">
            {currentQIndex > 0 && (
              <button
                type="button"
                className="btn btn--secondary"
                data-testid="questionnaire_back_button"
                onClick={() => setCurrentQIndex((i) => Math.max(0, i - 1))}
              >
                {t('common.back')}
              </button>
            )}
            <button
              type="button"
              className="btn btn--primary flow-next-btn"
              disabled={!selectedAns}
              data-testid="questionnaire_next_button"
              onClick={() => {
                if (currentQIndex < QUESTIONNAIRE_QUESTIONS.length - 1) {
                  setCurrentQIndex((i) => i + 1);
                } else {
                  onComplete();
                }
              }}
            >
              <span>
                {currentQIndex < QUESTIONNAIRE_QUESTIONS.length - 1
                  ? t('quest.nextBtn')
                  : t('quest.finishBtn')}
              </span>
              {selectedAns && <ArrowForwardIcon size={18} />}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

interface DiagnosticScreenProps {
  qIndex: number;
  score: number;
  finished: boolean;
  recommendedPath: LearningPath;
  onAnswer: (optionIndex: number) => void;
  onStartAdventure: () => void;
}

export function DiagnosticScreen({
  qIndex,
  score,
  finished,
  recommendedPath,
  onAnswer,
  onStartAdventure,
}: DiagnosticScreenProps) {
  const { lang, t } = useT();
  const currentQ = DIAGNOSTIC_QUESTIONS[qIndex];
  const pathMeta = getLocalizedLearningPathMeta(LEARNING_PATH_META[recommendedPath], lang);

  if (finished || !currentQ) {
    return (
      <div className="flow-page">
        <main className="flow-container flow-container--centered">
          <div className="diagnostic-result-card">
            <div className="onboarding-emblem" aria-hidden="true">
              <span>🎯</span>
            </div>
            <h1 className="flow-heading">{t('diag.resultTitle')}</h1>
            <p className="diagnostic-score-text">
              {t('diag.scoreText', { score, total: DIAGNOSTIC_QUESTIONS.length })}
            </p>

            <div className="assigned-path-box">
              <span className="assigned-path-kicker">{t('diag.pathKicker')}</span>
              <strong className="assigned-path-title">{pathMeta.title}</strong>
              <span className="assigned-path-cefr">
                {t('diag.targetSummary', {
                  cefr: pathMeta.cefrLabel,
                  words: pathMeta.targetWordsPerDay,
                })}
              </span>
              <p className="assigned-path-desc">{pathMeta.description}</p>
            </div>

            <p className="diagnostic-disclaimer">{t('diag.disclaimer')}</p>

            <button
              type="button"
              className="btn btn--primary flow-cta-btn"
              data-testid="enter_adventure_button"
              onClick={onStartAdventure}
            >
              <CompassIcon size={20} />
              <span>{t('diag.enterAdventure')}</span>
            </button>
          </div>
        </main>
      </div>
    );
  }

  const pct = Math.round(((qIndex + 1) / DIAGNOSTIC_QUESTIONS.length) * 100);

  return (
    <div className="flow-page">
      <div className="flow-container flow-container--shell">
        <header className="flow-header">
          <div className="flow-header-row">
            <div>
              <h1 className="flow-title">{t('diag.title')}</h1>
              <p className="flow-subtitle">{t('diag.subtitle')}</p>
            </div>
            <span className="flow-badge">
              {t('diag.questionCounter', {
                current: qIndex + 1,
                total: DIAGNOSTIC_QUESTIONS.length,
              })}
            </span>
          </div>
          <div className="flow-progress-track" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
            <div className="flow-progress-fill flow-progress-fill--leaf" style={{ transform: `scaleX(${pct / 100})` }} />
          </div>
        </header>

        <main className="flow-scroll-body">
          <div className="flow-question-card">
            <span className="pill-badge pill-badge--available">CEFR {currentQ.cefrLevel}</span>
            <h2 className="flow-question-text" style={{ marginTop: '10px' }}>
              {currentQ.prompt}
            </h2>
          </div>

          <div className="flow-options-list">
            {currentQ.options.map((optionText, optIndex) => (
              <button
                key={optionText}
                type="button"
                className="diag-option-card"
                data-testid={`diag_opt_${optIndex}`}
                onClick={() => onAnswer(optIndex)}
              >
                <span className="option-letter">{String.fromCharCode(65 + optIndex)}</span>
                <span className="diag-option-text">{optionText}</span>
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
