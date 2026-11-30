import { useEffect, useMemo, useState } from 'react';
import { m } from 'motion/react';
import { MAX_CARD_STAGGER, getCardStaggerTransition } from '../utils/motionPresets';
import { BeastDetailDialog } from '../components/BeastDetailDialog';
import { CheckmarkIcon, FlameIcon, LockIcon } from '../components/ExpeditionIcons';
import { SkillIcon } from '../components/SkillIcons';
import { BeastStageCanvas } from '../beasts3d/BeastStageCanvas';
import { beastRendererManager } from '../beasts3d/rendererManager';
import type { CompanionAnimal } from '../data/models';
import { getSkillsForBeast } from '../skills/skillsConfig';
import { getLocalizedSkillCopy, useT } from '../i18n/strings';

interface CompanionsScreenProps {
  companions: Array<CompanionAnimal & { isUnlocked: boolean }>;
  activeCompanionId: string;
  currentStreak: number;
  reducedMotion?: boolean;
  onEquipCompanion: (companionId: string) => void;
}

export function CompanionsScreen({
  companions,
  activeCompanionId,
  currentStreak,
  reducedMotion = false,
  onEquipCompanion,
}: CompanionsScreenProps) {
  const { lang, t } = useT();
  const [detailBeastId, setDetailBeastId] = useState<string | null>(null);
  const [equipBurstByBeast, setEquipBurstByBeast] = useState<Record<string, number>>({});
  const [motionOverride, setMotionOverride] = useState<'system' | 'active' | 'inactive'>(() => {
    try {
      return (
        (window.localStorage.getItem('we_beast_motion_override_v1') as
          | 'system'
          | 'active'
          | 'inactive') ?? 'system'
      );
    } catch {
      return 'system';
    }
  });

  const effectiveReducedMotion =
    motionOverride === 'active' ? false : motionOverride === 'inactive' ? true : reducedMotion;

  const handleMotionToggle = (active: boolean) => {
    const nextVal = active ? 'active' : 'inactive';
    setMotionOverride(nextVal);
    try {
      window.localStorage.setItem('we_beast_motion_override_v1', nextVal);
    } catch {}
  };

  // Lazily batch-render cached 3D posters once per mount/season without blocking scroll
  useEffect(() => {
    const batch = companions.map((c) => ({
      beastId: c.id,
      locked: !c.isUnlocked,
    }));
    beastRendererManager.requestPosterBatch(batch, effectiveReducedMotion);
  }, [companions, effectiveReducedMotion]);

  const detailCompanion = useMemo(
    () => companions.find((c) => c.id === detailBeastId) ?? null,
    [companions, detailBeastId]
  );

  const handleEquip = (beastId: string) => {
    onEquipCompanion(beastId);
    setEquipBurstByBeast((prev) => ({
      ...prev,
      [beastId]: (prev[beastId] ?? 0) + 1,
    }));
  };

  return (
    <div className="app-content-frame">
      <header className="section-header-row">
        <div>
          <h1 className="section-title">{t('beasts.title')}</h1>
          <p className="section-subtitle">{t('beasts.subtitle')}</p>
        </div>
        <span
          className="streak-badge"
          style={{ minHeight: '40px', padding: '6px 12px', fontSize: '0.85rem' }}
        >
          <FlameIcon size={16} style={{ color: 'var(--accent-beasts)' }} />
          <span>{t('beasts.streakPill', { count: currentStreak })}</span>
        </span>
      </header>

      {/* Live motion toggle switch at top of page */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          background: 'var(--cream-card)',
          borderRadius: '12px',
          marginBottom: '16px',
          border: '1px solid rgba(0,0,0,0.08)',
        }}
      >
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink)' }}>
          {t('beasts.liveMotionLabel')}{' '}
          {!effectiveReducedMotion ? t('beasts.liveMotionOn') : t('beasts.liveMotionOff')}
          {motionOverride === 'system' && (
            <span style={{ fontSize: '0.75rem', fontWeight: 400, opacity: 0.7, marginLeft: '6px' }}>
              {t('beasts.followSystem')}
            </span>
          )}
        </span>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            className={`btn ${!effectiveReducedMotion ? 'btn--forest' : 'btn--secondary'}`}
            style={{ padding: '4px 10px', fontSize: '0.8rem', minHeight: '32px' }}
            onClick={() => handleMotionToggle(true)}
          >
            {t('common.active')}
          </button>
          <button
            type="button"
            className={`btn ${effectiveReducedMotion ? 'btn--brick' : 'btn--secondary'}`}
            style={{ padding: '4px 10px', fontSize: '0.8rem', minHeight: '32px' }}
            onClick={() => handleMotionToggle(false)}
          >
            {t('common.inactive')}
          </button>
        </div>
      </div>

      <div className="beasts-grid">
        {companions.map((companion, idx) => {
          const isEquipped = companion.id === activeCompanionId;
          const isUnlocked = companion.isUnlocked;
          const skills = getSkillsForBeast(companion.id);

          const cardInner = (
            <>
              <button
                type="button"
                className="beast-card-inspect-btn"
                aria-label={t('beasts.inspectAria', { name: companion.name })}
                onClick={() => setDetailBeastId(companion.id)}
                data-testid={`inspect_companion_${companion.id}`}
              >
                <div className="beast-avatar-wrap">
                  <div
                    className={`beast-avatar beast-avatar--3d ${
                      isEquipped ? 'is-equipped' : ''
                    } ${companion.isMythical && isUnlocked ? 'is-mythic' : ''}`}
                  >
                    <BeastStageCanvas
                      beastId={companion.id}
                      beastName={companion.name}
                      variant="card"
                      live={isEquipped && isUnlocked}
                      locked={!isUnlocked}
                      mythic={companion.isMythical}
                      reducedMotion={effectiveReducedMotion}
                      sizePx={104}
                      equipBurstKey={equipBurstByBeast[companion.id] ?? 0}
                    />
                  </div>
                  {!isUnlocked && (
                    <div className="beast-lock-overlay-badge" aria-label={t('common.locked')}>
                      <LockIcon size={16} />
                    </div>
                  )}
                  {companion.isMythical && (
                    <span className="beast-mythic-pill">{t('beasts.mythicBadge')}</span>
                  )}
                </div>
              </button>

              <h2 className="beast-name">{companion.name}</h2>
              <p className="beast-trait">
                {companion.species} • {companion.trait}
              </p>
              <p className="beast-desc">{companion.description}</p>

              {/* 2 Skills Summary */}
              <div className={`beast-card-skills ${!isUnlocked ? 'is-locked' : ''}`}>
                {skills.map((skill) => {
                  const skillCopy = getLocalizedSkillCopy(skill, lang);
                  return (
                    <div key={skill.id} className="beast-card-skill-row">
                      <span className="beast-card-skill-icon">
                        <SkillIcon iconKey={skill.iconKey} size={14} />
                      </span>
                      <div className="beast-card-skill-text">
                        <div className="beast-card-skill-head">
                          <strong>{skillCopy.name}</strong>
                          <span className="beast-card-skill-uses">
                            {skill.usesPerLevel < 0 ? '∞' : `${skill.usesPerLevel}x`}
                          </span>
                        </div>
                        <p className="beast-card-skill-desc">{skillCopy.description}</p>
                        <p className="beast-card-skill-types">
                          {t('beasts.appliesTo')} {skillCopy.typeNames}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="beast-action">
                {isUnlocked ? (
                  <div className="beast-action-row">
                    <button
                      type="button"
                      className={`btn ${
                        isEquipped ? 'btn--secondary beast-btn-active' : 'btn--forest'
                      }`}
                      onClick={() => handleEquip(companion.id)}
                      data-testid={`equip_companion_${companion.id}`}
                    >
                      {isEquipped ? (
                        <>
                          <CheckmarkIcon size={16} />
                          <span>{t('common.active')}</span>
                        </>
                      ) : (
                        <span>{t('beasts.chooseBtn')}</span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary beast-detail-open-btn"
                      onClick={() => setDetailBeastId(companion.id)}
                      aria-label={t('beasts.detailAria', { name: companion.name })}
                    >
                      {t('beasts.detailBtn')}
                    </button>
                  </div>
                ) : (
                  <div className="beast-locked-pill">
                    <LockIcon size={14} />
                    <span>{t('beasts.streakReq', { days: companion.requiredStreak })}</span>
                  </div>
                )}
              </div>
            </>
          );

          if (idx < MAX_CARD_STAGGER) {
            return (
              <m.article
                key={companion.id}
                className={`beast-card ${isEquipped ? 'is-equipped' : ''} ${
                  !isUnlocked ? 'is-locked' : ''
                }`}
                data-testid={`companion_${companion.id}`}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={getCardStaggerTransition(idx)}
                whileTap={{ scale: 0.97 }}
              >
                {cardInner}
              </m.article>
            );
          }

          return (
            <article
              key={companion.id}
              className={`beast-card ${isEquipped ? 'is-equipped' : ''} ${
                !isUnlocked ? 'is-locked' : ''
              }`}
              data-testid={`companion_${companion.id}`}
            >
              {cardInner}
            </article>
          );
        })}
      </div>

      <BeastDetailDialog
        companion={detailCompanion}
        isEquipped={detailCompanion?.id === activeCompanionId}
        reducedMotion={effectiveReducedMotion}
        equipBurstKey={detailCompanion ? equipBurstByBeast[detailCompanion.id] ?? 0 : 0}
        onClose={() => setDetailBeastId(null)}
        onEquipCompanion={handleEquip}
      />
    </div>
  );
}
