import { useState } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { POPOVER_TRANSITION } from '../utils/motionPresets';
import { HelpIcon } from './ExpeditionIcons';
import { SkillIcon } from './SkillIcons';
import { BeastStageCanvas } from '../beasts3d/BeastStageCanvas';
import type { CompanionAnimal } from '../data/models';
import type {
  ActiveQuestionSkillEffect,
  SkillAvailability,
} from '../skills/skillController';
import type { BeastSkillConfig } from '../skills/skillsConfig';
import { getLocalizedSkillCopy, useT } from '../i18n/strings';

interface QuizSkillBarProps {
  activeBeast: CompanionAnimal;
  skills: BeastSkillConfig[];
  availabilities: Record<string, SkillAvailability>;
  activeEffect: ActiveQuestionSkillEffect | null;
  reducedMotion: boolean;
  onActivateSkill: (skillId: string) => void;
  statusMessage: string | null;
}

export function QuizSkillBar({
  activeBeast,
  skills,
  availabilities,
  activeEffect,
  reducedMotion,
  onActivateSkill,
  statusMessage,
}: QuizSkillBarProps) {
  const { lang, t } = useT();
  const [infoSkill, setInfoSkill] = useState<BeastSkillConfig | null>(null);
  const infoSkillCopy = infoSkill ? getLocalizedSkillCopy(infoSkill, lang) : null;

  return (
    <section className="quiz-skill-bar" aria-label={t('skillBar.aria', { name: activeBeast.name })}>
      <div className="quiz-skill-bar-head">
        <div className="quiz-skill-beast-mini">
          <div className="quiz-skill-avatar-ring">
            <BeastStageCanvas
              beastId={activeBeast.id}
              beastName={activeBeast.name}
              variant="mini"
              live={false}
              locked={false}
              mythic={activeBeast.isMythical}
              reducedMotion={reducedMotion}
              sizePx={38}
              ariaLabel={t('skillBar.avatarAria', { name: activeBeast.name })}
            />
          </div>
          <div className="quiz-skill-beast-meta">
            <span className="quiz-skill-beast-kicker">{t('skillBar.activeKicker')}</span>
            <strong className="quiz-skill-beast-name">{activeBeast.name}</strong>
          </div>
        </div>
      </div>

      <div className="quiz-skill-buttons-row">
        {skills.map((skill) => {
          const skillCopy = getLocalizedSkillCopy(skill, lang);
          const avail = availabilities[skill.id] ?? {
            allowed: false,
            reason: t('common.unknown'),
            remainingUses: 0,
            cooldownRemainingMs: 0,
            isArmed: false,
          };
          const remainingLabel =
            avail.remainingUses === null ? '∞' : `${avail.remainingUses}x`;
          const isArmed = avail.isArmed;

          return (
            <div key={skill.id} className="quiz-skill-btn-group">
              <button
                type="button"
                disabled={!avail.allowed && !isArmed}
                aria-pressed={isArmed}
                className={`quiz-skill-btn ${isArmed ? 'is-armed' : ''} ${
                  !avail.allowed && !isArmed ? 'is-disabled' : ''
                }`}
                onClick={() => onActivateSkill(skill.id)}
                data-testid={`skill_btn_${skill.id}`}
              >
                <span className="quiz-skill-btn-icon">
                  <SkillIcon iconKey={skill.iconKey} size={18} />
                </span>
                <span className="quiz-skill-btn-copy">
                  <span className="quiz-skill-btn-name">{skillCopy.name}</span>
                  <span className="quiz-skill-btn-sub">
                    {isArmed
                      ? t('skillBar.armedStatus')
                      : avail.allowed
                      ? t('skillBar.remainingStatus', { count: remainingLabel })
                      : avail.reason ?? t('common.unknown')}
                  </span>
                </span>
              </button>

              <button
                type="button"
                className="quiz-skill-info-btn"
                aria-label={t('skillBar.infoAria', { name: skillCopy.name })}
                aria-expanded={infoSkill?.id === skill.id}
                onClick={() =>
                  setInfoSkill((prev) => (prev?.id === skill.id ? null : skill))
                }
                data-testid={`skill_info_${skill.id}`}
              >
                <HelpIcon size={16} />
              </button>
            </div>
          );
        })}
      </div>

      <AnimatePresence>
        {infoSkill && infoSkillCopy && (
          <m.div
            key={infoSkill.id}
            className="quiz-skill-info-popover"
            role="region"
            aria-label={t('skillBar.detailAria', { name: infoSkillCopy.name })}
            data-lenis-prevent=""
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={POPOVER_TRANSITION}
          >
            <div className="quiz-skill-info-top">
              <strong>{infoSkillCopy.name}</strong>
              <button
                type="button"
                className="quiz-skill-info-close"
                onClick={() => setInfoSkill(null)}
              >
                {t('common.close')}
              </button>
            </div>
            <p className="quiz-skill-info-desc">{infoSkillCopy.description}</p>
            <p className="quiz-skill-info-types">
              <strong>{t('beasts.appliesTo')}</strong> {infoSkillCopy.typeNames}
            </p>
          </m.div>
        )}
      </AnimatePresence>

      {(activeEffect?.bannerText || statusMessage) && (
        <div
          className="quiz-skill-effect-banner"
          role="status"
          aria-live="polite"
          data-testid="skill_effect_banner"
        >
          <strong>{activeEffect?.bannerTitle ?? t('skillBar.infoFallbackTitle')}:</strong>{' '}
          <span>{activeEffect?.bannerText ?? statusMessage}</span>
        </div>
      )}
    </section>
  );
}
