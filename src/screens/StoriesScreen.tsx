import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  MAX_CARD_STAGGER,
  POPOVER_TRANSITION,
  getCardStaggerTransition,
} from '../utils/motionPresets';
import { AccessibleDialog } from '../components/AccessibleDialog';
import {
  CheckmarkIcon,
  CloseIcon,
  LockIcon,
  PlayIcon,
  ScrollIcon,
  VolumeUpIcon,
} from '../components/ExpeditionIcons';
import { EXPLORATION_REGIONS } from '../data/models';
import {
  ADVENTURE_STORIES,
  type AdventureStory,
  type VocabularyItem,
} from '../data/vocabCatalog';
import { buildLexiconWordMap, tokenizeParagraphWithLexicon } from '../utils/loreLexicon';

interface StoriesScreenProps {
  completedStoryIds: Set<string>;
  activeStory: AdventureStory | null;
  allVocabulary: VocabularyItem[];
  isRegionUnlocked: (stageNumber: number) => boolean;
  onOpenStory: (story: AdventureStory) => void;
  onCloseStory: () => void;
  onCompleteStory: (storyId: string) => void;
  onSpeak: (text: string) => void;
}

type TtsStatus = 'idle' | 'loading' | 'speaking' | 'paused' | 'unavailable';

function pickEnglishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-us') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en-gb')) ??
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
    null
  );
}

function loadVoicesWithWait(): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve([]);
      return;
    }

    const synth = window.speechSynthesis;
    const immediate = synth.getVoices();
    if (immediate.length > 0) {
      resolve(immediate);
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener('voiceschanged', handleVoicesChanged);
      window.clearTimeout(timer);
      resolve(synth.getVoices());
    };

    const handleVoicesChanged = () => {
      const updated = synth.getVoices();
      if (updated.length > 0) {
        finish();
      }
    };

    synth.addEventListener('voiceschanged', handleVoicesChanged);
    const timer = window.setTimeout(finish, 750);
  });
}

function getPreviousRegionName(stageNumber: number): string {
  const prev = EXPLORATION_REGIONS.find((r) => r.stageNumber === stageNumber - 1);
  return prev?.name ?? `Stage ${stageNumber - 1}`;
}

export function StoriesScreen({
  completedStoryIds,
  activeStory,
  allVocabulary,
  isRegionUnlocked,
  onOpenStory,
  onCloseStory,
  onCompleteStory,
  onSpeak,
}: StoriesScreenProps) {
  const lexiconMap = useMemo(() => buildLexiconWordMap(allVocabulary), [allVocabulary]);
  const unlockedActiveStory =
    activeStory && isRegionUnlocked(activeStory.stageNumber) ? activeStory : null;

  return (
    <div className="app-content-frame">
      <header className="section-header-row lore-header-row">
        <div>
          <div className="lore-kicker-row">
            <ScrollIcon size={18} />
            <span>KISAH WILAYAH</span>
          </div>
          <h1 className="section-title">Adventure Lore</h1>
          <p className="section-subtitle">
            Baca cerita petualangan dari tiap wilayah peta, ketuk kosakata yang disorot untuk melihat
            arti, lalu latih pemahaman bacaanmu.
          </p>
        </div>
        <span className="lore-progress-badge">
          <CheckmarkIcon size={15} />
          <span>
            {completedStoryIds.size} / {ADVENTURE_STORIES.length} Selesai
          </span>
        </span>
      </header>

      <div className="lore-grid">
        {ADVENTURE_STORIES.map((story, idx) => {
          const isUnlocked = isRegionUnlocked(story.stageNumber);
          const isDone = isUnlocked && completedStoryIds.has(story.id);
          const prevRegion = getPreviousRegionName(story.stageNumber);
          const cardBody = (
            <>
              <div className="lore-card-top">
                <span className="lore-region-tag">{story.region}</span>
                <span className="lore-level-badge">Level {story.level}</span>
              </div>

              <h2 className="lore-card-title">{story.title}</h2>

              {isUnlocked ? (
                <>
                  <p className="lore-card-synopsis">{story.summaryId}</p>
                  <div className="lore-card-footer">
                    {isDone ? (
                      <span className="lore-done-badge">
                        <CheckmarkIcon size={15} />
                        <span>Selesai Dibaca</span>
                      </span>
                    ) : (
                      <span className="lore-open-cta">Ketuk untuk membaca cerita →</span>
                    )}
                  </div>
                </>
              ) : (
                <div className="lore-locked-hint" data-testid={`story_locked_hint_${story.id}`}>
                  <LockIcon size={18} className="lore-locked-icon" />
                  <span>
                    Terkunci — Selesaikan seluruh level di wilayah {prevRegion} untuk membuka cerita
                    ini.
                  </span>
                </div>
              )}
            </>
          );

          if (idx < MAX_CARD_STAGGER) {
            return (
              <m.button
                key={story.id}
                type="button"
                disabled={!isUnlocked}
                aria-disabled={!isUnlocked}
                className={`lore-card ${!isUnlocked ? 'is-locked' : isDone ? 'is-completed' : ''}`}
                data-testid={`story_card_${story.id}`}
                onClick={() => {
                  if (isUnlocked) onOpenStory(story);
                }}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={getCardStaggerTransition(idx)}
                whileTap={isUnlocked ? { scale: 0.97 } : undefined}
              >
                {cardBody}
              </m.button>
            );
          }

          return (
            <button
              key={story.id}
              type="button"
              disabled={!isUnlocked}
              aria-disabled={!isUnlocked}
              className={`lore-card ${!isUnlocked ? 'is-locked' : isDone ? 'is-completed' : ''}`}
              data-testid={`story_card_${story.id}`}
              onClick={() => {
                if (isUnlocked) onOpenStory(story);
              }}
            >
              {cardBody}
            </button>
          );
        })}
      </div>

      {unlockedActiveStory && (
        <StoryReaderModal
          key={unlockedActiveStory.id}
          story={unlockedActiveStory}
          lexiconMap={lexiconMap}
          isAlreadyCompleted={completedStoryIds.has(unlockedActiveStory.id)}
          onClose={onCloseStory}
          onComplete={() => {
            onCompleteStory(unlockedActiveStory.id);
            onCloseStory();
          }}
          onSpeakWord={onSpeak}
        />
      )}
    </div>
  );
}

function StoryReaderModal({
  story,
  lexiconMap,
  isAlreadyCompleted,
  onClose,
  onComplete,
  onSpeakWord,
}: {
  story: AdventureStory;
  lexiconMap: Map<string, VocabularyItem>;
  isAlreadyCompleted: boolean;
  onClose: () => void;
  onComplete: () => void;
  onSpeakWord: (text: string) => void;
}) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, 'A' | 'B' | 'C'>>({});
  const [selectedVocab, setSelectedVocab] = useState<{
    item: VocabularyItem;
    surfaceWord: string;
  } | null>(null);
  const [ttsStatus, setTtsStatus] = useState<TtsStatus>('idle');
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);

  const wordCardRef = useRef<HTMLDivElement>(null);
  const speechSessionRef = useRef(0);

  const stopSpeech = useCallback(() => {
    speechSessionRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore SpeechSynthesis cancel failures
      }
    }
    setTtsStatus((prev) => (prev === 'unavailable' ? 'unavailable' : 'idle'));
  }, []);

  // Stop speech automatically when switching story or leaving the reader screen
  useEffect(() => {
    return () => {
      speechSessionRef.current += 1;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore SpeechSynthesis cleanup failures
        }
      }
    };
  }, [story.id]);

  const closeVocabCard = useCallback(() => {
    setSelectedVocab(null);
  }, []);

  const openVocabCard = useCallback((item: VocabularyItem, surfaceWord: string) => {
    setSelectedVocab({ item, surfaceWord });
  }, []);

  // Close tap-to-define word card via outside tap or Escape (without closing story modal)
  useEffect(() => {
    if (!selectedVocab) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (wordCardRef.current?.contains(target)) return;
      if (target.closest('.story-vocab-token')) return;
      closeVocabCard();
    };

    const handleEscapeCapture = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeVocabCard();
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleEscapeCapture, true);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleEscapeCapture, true);
    };
  }, [closeVocabCard, selectedVocab]);

  const handleCloseModal = useCallback(() => {
    stopSpeech();
    setSelectedVocab(null);
    onClose();
  }, [onClose, stopSpeech]);

  const speakParagraphsSequentially = useCallback(
    async () => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setTtsStatus('unavailable');
        setTtsNotice('Maaf, fitur suara belum didukung oleh peramban atau perangkat ini.');
        return;
      }

      setTtsNotice(null);
      setTtsStatus('loading');
      const sessionId = ++speechSessionRef.current;

      const voices = await loadVoicesWithWait();
      if (sessionId !== speechSessionRef.current) return;

      const englishVoice = pickEnglishVoice(voices);
      if (voices.length === 0) {
        setTtsStatus('unavailable');
        setTtsNotice(
          'Suara bahasa Inggris tidak ditemukan di perangkat ini. Kamu tetap bisa membaca cerita secara mandiri.'
        );
        return;
      }

      const synth = window.speechSynthesis;
      try {
        synth.cancel();
      } catch {
        // Ignore cancel failure before fresh playback
      }

      const speakIndex = (idx: number) => {
        if (sessionId !== speechSessionRef.current) return;
        if (idx >= story.paragraphs.length) {
          setTtsStatus('idle');
          return;
        }

        const utterance = new SpeechSynthesisUtterance(story.paragraphs[idx]);
        utterance.lang = englishVoice?.lang || 'en-US';
        utterance.rate = 0.92;
        if (englishVoice) {
          utterance.voice = englishVoice;
        }

        utterance.onend = () => {
          if (sessionId !== speechSessionRef.current) return;
          speakIndex(idx + 1);
        };

        utterance.onerror = () => {
          if (sessionId !== speechSessionRef.current) return;
          setTtsStatus('unavailable');
          setTtsNotice(
            'Gagal memutar suara bacaan di peramban ini. Pastikan suara teks-ke-ucapan bahasa Inggris aktif di perangkatmu.'
          );
        };

        try {
          synth.speak(utterance);
        } catch {
          setTtsStatus('unavailable');
          setTtsNotice('Maaf, pemutar suara tidak dapat dijalankan di peramban ini.');
        }
      };

      setTtsStatus('speaking');
      speakIndex(0);
    },
    [story.paragraphs]
  );

  const handlePauseSpeech = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.pause();
      setTtsStatus('paused');
    } catch {
      stopSpeech();
    }
  }, [stopSpeech]);

  const handleResumeSpeech = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.resume();
      setTtsStatus('speaking');
    } catch {
      void speakParagraphsSequentially();
    }
  }, [speakParagraphsSequentially]);

  const tokenizedParagraphs = useMemo(
    () => story.paragraphs.map((p) => tokenizeParagraphWithLexicon(p, lexiconMap)),
    [lexiconMap, story.paragraphs]
  );

  return (
    <AccessibleDialog title={story.title} onClose={handleCloseModal} maxWidthPx={700}>
      <div className="story-reader-meta">
        <div className="story-reader-badges">
          <span className="lore-region-tag">{story.region}</span>
          <span className="lore-level-badge">Level {story.level}</span>
        </div>

        <div className="story-tts-controls" role="group" aria-label="Kontrol bacaan suara cerita">
          {(ttsStatus === 'idle' || ttsStatus === 'unavailable' || ttsStatus === 'loading') && (
            <button
              type="button"
              className="btn btn--primary story-tts-btn"
              disabled={ttsStatus === 'loading'}
              data-testid="story_listen_button"
              onClick={() => void speakParagraphsSequentially()}
            >
              <VolumeUpIcon size={18} />
              <span>{ttsStatus === 'loading' ? 'Menyiapkan Suara...' : 'Dengar'}</span>
            </button>
          )}

          {ttsStatus === 'speaking' && (
            <>
              <button
                type="button"
                className="btn btn--secondary story-tts-btn"
                data-testid="story_pause_button"
                onClick={handlePauseSpeech}
              >
                <span>Jeda</span>
              </button>
              <button
                type="button"
                className="btn btn--secondary story-tts-btn"
                data-testid="story_stop_button"
                onClick={stopSpeech}
              >
                <span>Berhenti</span>
              </button>
            </>
          )}

          {ttsStatus === 'paused' && (
            <>
              <button
                type="button"
                className="btn btn--primary story-tts-btn"
                data-testid="story_resume_button"
                onClick={handleResumeSpeech}
              >
                <PlayIcon size={16} />
                <span>Lanjutkan</span>
              </button>
              <button
                type="button"
                className="btn btn--secondary story-tts-btn"
                data-testid="story_stop_button"
                onClick={stopSpeech}
              >
                <span>Berhenti</span>
              </button>
            </>
          )}
        </div>
      </div>

      {ttsNotice && (
        <div className="story-tts-notice" role="status" aria-live="polite">
          {ttsNotice}
        </div>
      )}

      <p className="story-vocab-hint">
        Ketuk kata bergaris bawah untuk melihat arti kosakata Lexicon.
      </p>

      <div className="story-paragraphs" data-testid="story_paragraphs_container" data-lenis-prevent="">
        {tokenizedParagraphs.map((segments, pIdx) => (
          <p key={pIdx} className="story-paragraph">
            {segments.map((seg, sIdx) => {
              if (!seg.vocab) {
                return <span key={sIdx}>{seg.text}</span>;
              }
              const vocabItem = seg.vocab;
              const isSelected = selectedVocab?.item.id === vocabItem.id;
              return (
                <span key={sIdx}>
                  <button
                    type="button"
                    className={`story-vocab-token ${isSelected ? 'is-active' : ''}`}
                    aria-label={`Lihat arti kata ${vocabItem.word}`}
                    onClick={() => openVocabCard(vocabItem, seg.text)}
                  >
                    {seg.text}
                  </button>
                  {seg.trailingPossessive ?? ''}
                </span>
              );
            })}
          </p>
        ))}
      </div>

      <AnimatePresence>
        {selectedVocab && (
          <m.div
            key={selectedVocab.item.id}
            ref={wordCardRef}
            className="story-vocab-popover"
            role="dialog"
            aria-label={`Kartu kosakata ${selectedVocab.item.word}`}
            data-testid="story_vocab_card"
            data-lenis-prevent=""
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 4 }}
            transition={POPOVER_TRANSITION}
          >
            <div className="story-vocab-popover-head">
              <div>
                <strong className="story-vocab-popover-word">{selectedVocab.item.word}</strong>
                {selectedVocab.item.pronunciation && (
                  <span className="story-vocab-popover-phonetic">
                    {' '}
                    {selectedVocab.item.pronunciation}
                  </span>
                )}
                {selectedVocab.item.partOfSpeech && (
                  <span className="story-vocab-popover-pos">
                    {' '}
                    • {selectedVocab.item.partOfSpeech}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="story-vocab-popover-close"
                aria-label="Tutup kartu kata"
                onClick={closeVocabCard}
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <p className="story-vocab-popover-meaning">
              <strong>Arti:</strong> {selectedVocab.item.indonesian}
            </p>

            {selectedVocab.item.exampleSentence && (
              <div className="story-vocab-popover-example">
                <p>&ldquo;{selectedVocab.item.exampleSentence}&rdquo;</p>
                {selectedVocab.item.exampleTranslation && (
                  <p className="story-vocab-popover-example-id">
                    {selectedVocab.item.exampleTranslation}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              className="btn btn--secondary story-vocab-audio-btn"
              onClick={() => onSpeakWord(selectedVocab.item.word)}
            >
              <VolumeUpIcon size={18} />
              <span>Dengar Pelafalan</span>
            </button>
          </m.div>
        )}
      </AnimatePresence>

      {/* Indonesian Summary Below the Story */}
      <section className="story-summary-card" aria-label="Ringkasan cerita bahasa Indonesia">
        <h3 className="story-summary-heading">Ringkasan Cerita (Bahasa Indonesia)</h3>
        <p className="story-summary-text">{story.summaryId}</p>
      </section>

      {/* 2 Comprehension Practice Questions (No XP / No Scoring) */}
      <section className="story-quiz-card" aria-label="Latihan pemahaman bacaan">
        <div className="story-quiz-header-row">
          <h3 className="story-quiz-heading">Latihan Pemahaman Bacaan</h3>
          <span className="story-quiz-practice-tag">Latihan Membaca</span>
        </div>

        <div className="story-questions-list">
          {story.questions.map((question, qIdx) => {
            const chosenKey = selectedAnswers[question.id] ?? null;
            const isAnswered = chosenKey !== null;
            const isCorrect = chosenKey === question.correctKey;

            return (
              <div
                key={question.id}
                className="story-question-block"
                data-testid={`story_question_${qIdx + 1}`}
              >
                <p className="story-quiz-prompt">
                  {qIdx + 1}. {question.prompt}
                </p>
                <div className="story-quiz-options">
                  {question.options.map((opt) => {
                    const isPicked = chosenKey === opt.key;
                    const isRightOpt = opt.key === question.correctKey;
                    let stateClass = '';
                    if (isAnswered) {
                      if (isPicked && isCorrect) stateClass = 'is-correct';
                      else if (isPicked && !isCorrect) stateClass = 'is-wrong';
                      else if (isRightOpt) stateClass = 'is-correct';
                    }

                    return (
                      <button
                        key={opt.key}
                        type="button"
                        className={`story-option-btn ${stateClass}`}
                        aria-pressed={isPicked}
                        data-testid={`story_q${qIdx + 1}_opt_${opt.key}`}
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [question.id]: opt.key,
                          }))
                        }
                      >
                        <span className="story-option-key">{opt.key})</span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div
                    className={`story-feedback-box ${isCorrect ? 'is-correct' : 'is-wrong'}`}
                    role="status"
                  >
                    <div className="story-feedback-title">
                      {isCorrect ? (
                        <>
                          <CheckmarkIcon size={18} />
                          <span>Benar! Jawabanmu tepat.</span>
                        </>
                      ) : (
                        <>
                          <CloseIcon size={18} />
                          <span>Belum tepat. Jawaban benar: {question.correctOption}</span>
                        </>
                      )}
                    </div>
                    {!isCorrect && (
                      <p className="story-feedback-proof">
                        Bukti dari cerita: &ldquo;{question.proofSentence}&rdquo;
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="story-modal-footer">
        <button type="button" className="btn btn--secondary" onClick={handleCloseModal}>
          Tutup
        </button>
        <button
          type="button"
          className="btn btn--primary"
          data-testid="story_mark_read_button"
          onClick={() => {
            stopSpeech();
            onComplete();
          }}
        >
          <CheckmarkIcon size={18} />
          <span>{isAlreadyCompleted ? 'Selesai Dibaca ✓' : 'Tandai Selesai Dibaca'}</span>
        </button>
      </div>
    </AccessibleDialog>
  );
}
