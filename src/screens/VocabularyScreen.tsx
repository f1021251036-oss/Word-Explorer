import { useMemo } from 'react';
import { m } from 'motion/react';
import { MAX_CARD_STAGGER, getCardStaggerTransition } from '../utils/motionPresets';
import {
  CheckmarkIcon,
  SearchIcon,
  VolumeUpIcon,
} from '../components/ExpeditionIcons';
import { MidnightCountdown } from '../components/MidnightCountdown';
import { getDailyWordsOfTheDay } from '../data/questionGenerator';
import type { VocabularyItem } from '../data/vocabCatalog';
import { getTodayIsoDate } from '../utils/sound';
import { useT } from '../i18n/strings';

interface VocabularyScreenProps {
  allVocabulary: VocabularyItem[];
  filteredVocabulary: VocabularyItem[];
  searchQuery: string;
  activeCategory: string;
  timeUntilMidnightReset?: string;
  onSearchChange: (q: string) => void;
  onCategoryChange: (category: string) => void;
  onToggleLearned: (vocabId: string) => void;
  onSpeak: (word: string) => void;
}

const CATEGORIES = [
  'All',
  'Exploration',
  'Nature',
  'Travel',
  'History',
  'Geography',
  'Traits',
  'Science',
];

export function VocabularyScreen({
  allVocabulary,
  filteredVocabulary,
  searchQuery,
  activeCategory,
  timeUntilMidnightReset: _timeUntilMidnightReset,
  onSearchChange,
  onCategoryChange,
  onToggleLearned,
  onSpeak,
}: VocabularyScreenProps) {
  const { t } = useT();
  const todayIso = getTodayIsoDate();
  const dailyWords = useMemo(
    () => getDailyWordsOfTheDay(allVocabulary, todayIso),
    [allVocabulary, todayIso]
  );

  return (
    <div className="app-content-frame">
      <div className="lexicon-page">
        {/* Header Row */}
        <header className="section-header-row">
          <div>
            <h1 className="section-title">Explorer Lexicon</h1>
            <p className="section-subtitle">{t('lex.subtitle')}</p>
          </div>
          <span className="pill-badge pill-badge--available">
            {t('lex.wordCount', { count: filteredVocabulary.length })}
          </span>
        </header>

        {/* Words of the Day Strip */}
        {dailyWords.length > 0 && (
          <section className="daily-words-card" data-testid="words_of_the_day_section">
            <div className="daily-words-head">
              <div className="daily-words-title">
                <span aria-hidden="true">☀️</span>
                <h2>{t('lex.wotdHeading')}</h2>
              </div>
              <span className="daily-words-timer">
                {t('lex.newWordsPrefix')} <MidnightCountdown />
              </span>
            </div>
            <div className="daily-words-grid">
              {dailyWords.map((item) => (
                <article key={`daily_${item.id}`} className="daily-word-tile">
                  <div className="daily-word-tile-top">
                    <strong>{item.word}</strong>
                    <button
                      type="button"
                      className="speak-btn"
                      aria-label={t('lex.pronounceAria', { word: item.word })}
                      onClick={() => onSpeak(item.word)}
                    >
                      <VolumeUpIcon size={18} />
                    </button>
                  </div>
                  <p className="daily-word-meaning">
                    {t('lex.meaningPrefix')} {item.indonesian}
                  </p>
                  {item.exampleSentence && (
                    <p className="daily-word-example">&ldquo;{item.exampleSentence}&rdquo;</p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Search Input & Category Filters */}
        <div className="lexicon-controls">
          <div className="lexicon-search-wrap">
            <SearchIcon size={18} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('lex.searchPlaceholder')}
              aria-label={t('lex.searchAria')}
              className="lexicon-search-input"
              data-testid="vocab_search_field"
            />
          </div>

          <div
            className="chip-scroll-row"
            role="tablist"
            aria-label={t('lex.filterAria')}
            data-lenis-prevent=""
          >
            {CATEGORIES.map((category) => {
              const isSelected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`filter-chip ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => onCategoryChange(category)}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        {/* Responsive Vocab Card Grid */}
        {filteredVocabulary.length === 0 ? (
          <div className="empty-state-card">
            <p style={{ margin: 0, fontWeight: 600 }}>
              {t('lex.emptySearch', { query: searchQuery })}
            </p>
          </div>
        ) : (
          <div className="lexicon-grid">
            {filteredVocabulary.map((vocab, idx) => {
              const cardContent = (
                <>
                  <div className="vocab-card-top">
                    <div className="vocab-word-block">
                      <div className="vocab-word-line">
                        <h3 className="vocab-word">{vocab.word}</h3>
                        <span className="vocab-pron">{vocab.pronunciation}</span>
                      </div>
                      <span className="vocab-category">
                        {vocab.partOfSpeech} • {vocab.category}
                      </span>
                    </div>

                    <div className="vocab-card-actions">
                      <span className="pill-badge pill-badge--cefr">{vocab.cefr}</span>
                      <button
                        type="button"
                        className="speak-btn"
                        aria-label={t('lex.listenAria', { word: vocab.word })}
                        onClick={() => onSpeak(vocab.word)}
                      >
                        <VolumeUpIcon size={18} />
                      </button>
                      <button
                        type="button"
                        className={`learned-toggle-btn ${vocab.isLearned ? 'is-learned' : ''}`}
                        aria-label={
                          vocab.isLearned
                            ? t('lex.markUnlearnedAria', { word: vocab.word })
                            : t('lex.markLearnedAria', { word: vocab.word })
                        }
                        aria-pressed={vocab.isLearned}
                        onClick={() => onToggleLearned(vocab.id)}
                      >
                        {vocab.isLearned ? (
                          <CheckmarkIcon size={16} />
                        ) : (
                          <span className="learned-circle" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="vocab-meaning">
                    <strong>{vocab.indonesian}</strong> — {vocab.englishDef}
                  </p>
                  <div className="vocab-example-box">
                    <p className="vocab-example-en">{vocab.exampleSentence}</p>
                    <p className="vocab-example-id">{vocab.exampleTranslation}</p>
                  </div>
                </>
              );

              if (idx < MAX_CARD_STAGGER) {
                return (
                  <m.article
                    key={vocab.id}
                    className="vocab-card"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.08 }}
                    transition={getCardStaggerTransition(idx)}
                    whileTap={{ scale: 0.97 }}
                  >
                    {cardContent}
                  </m.article>
                );
              }

              return (
                <article key={vocab.id} className="vocab-card">
                  {cardContent}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
