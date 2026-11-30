import { useState } from 'react';
import { AccessibleDialog } from './AccessibleDialog';
import { CheckmarkIcon, LockIcon } from './ExpeditionIcons';
import { SkillIcon } from './SkillIcons';
import { BeastStageCanvas } from '../beasts3d/BeastStageCanvas';
import type { CompanionAnimal } from '../data/models';
import { BEAST_PROFILE_DESCRIPTION_ID, getSkillsForBeast } from '../skills/skillsConfig';
import {
  getLocalizedBeastProfileCopy,
  getLocalizedSkillCopy,
  useT,
} from '../i18n/strings';

interface BeastDetailDialogProps {
  companion: (CompanionAnimal & { isUnlocked: boolean }) | null;
  isEquipped: boolean;
  reducedMotion: boolean;
  equipBurstKey: number;
  onClose: () => void;
  onEquipCompanion: (companionId: string) => void;
}

export function BeastDetailDialog({
  companion,
  isEquipped,
  reducedMotion,
  equipBurstKey,
  onClose,
  onEquipCompanion,
}: BeastDetailDialogProps) {
  const { lang, t } = useT();
  const [motionOverride, setMotionOverride] = useState<'system' | 'active' | 'inactive'>(() => {
    try {
      return (window.localStorage.getItem('we_beast_motion_override_v1') as 'system' | 'active' | 'inactive') ?? 'system';
    } catch {
      return 'system';
    }
  });

  if (!companion) return null;

  const effectiveReducedMotion =
    motionOverride === 'active' ? false : motionOverride === 'inactive' ? true : reducedMotion;

  const handleMotionChange = (active: boolean) => {
    const val = active ? 'active' : 'inactive';
    setMotionOverride(val);
    try {
      window.localStorage.setItem('we_beast_motion_override_v1', val);
    } catch {}
  };

  const skills = getSkillsForBeast(companion.id);
  const profileCopy = getLocalizedBeastProfileCopy(
    companion.id,
    BEAST_PROFILE_DESCRIPTION_ID[companion.id],
    lang
  );

  return (
    <AccessibleDialog
      open={Boolean(companion)}
      onClose={onClose}
      title={companion.name}
      maxWidthPx={540}
      solidBackdrop
    >
      <div className="beast-detail-layout">
        <div className="beast-detail-stage-card">
          <div className={`beast-detail-pedestal ${companion.isMythical ? 'is-mythic' : ''}`}>
            <BeastStageCanvas
              beastId={companion.id}
              beastName={companion.name}
              variant="detail"
              live
              interactive
              locked={!companion.isUnlocked}
              mythic={companion.isMythical}
              reducedMotion={effectiveReducedMotion}
              sizePx={220}
              equipBurstKey={equipBurstKey}
              ariaLabel={
                companion.isUnlocked
                  ? t('beasts.detailStageAriaUnlocked', { name: companion.name })
                  : t('beasts.detailStageAriaLocked', {
                      name: companion.name,
                      days: companion.requiredStreak,
                    })
              }
            />
          </div>
          <p className="beast-detail-hint">
            {companion.isUnlocked
              ? t('beasts.detailHintUnlocked')
              : t('beasts.detailHintLocked', { days: companion.requiredStreak })}
          </p>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 12px',
              background: 'rgba(0,0,0,0.03)',
              borderRadius: '8px',
              marginTop: '8px',
              marginBottom: '4px',
            }}
          >
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink)' }}>
              {t('beasts.liveMotionLabel')}
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className={`btn ${motionOverride !== 'inactive' ? 'btn--primary' : 'btn--secondary'}`}
                style={{ padding: '3px 10px', fontSize: '0.7rem', minHeight: '32px' }}
                onClick={() => handleMotionChange(true)}
              >
                {t('common.active')}
              </button>
              <button
                type="button"
                className={`btn ${motionOverride === 'inactive' ? 'btn--primary' : 'btn--secondary'}`}
                style={{ padding: '3px 10px', fontSize: '0.7rem', minHeight: '32px' }}
                onClick={() => handleMotionChange(false)}
              >
                {t('common.inactive')}
              </button>
            </div>
          </div>
        </div>

        <div className="beast-detail-meta">
          <div className="beast-detail-badges">
            <span className="beast-detail-species-chip">
              {companion.species} • {companion.trait}
            </span>
            {companion.isMythical && (
              <span className="beast-mythic-inline-badge">{t('beasts.mythicBadge')}</span>
            )}
          </div>

          <p className="beast-detail-eng-desc">{companion.description}</p>
          {profileCopy && (
            <div className="beast-detail-id-box">
              <p>
                <strong>{t('beasts.characterLabel')}</strong> {profileCopy.bio}
              </p>
              <p>
                <strong>{t('beasts.accessoriesLabel')}</strong> {profileCopy.accessories}
              </p>
            </div>
          )}
        </div>

        <div className={`beast-detail-skills ${!companion.isUnlocked ? 'is-locked' : ''}`}>
          <h3 className="beast-detail-skills-heading">
            {t('beasts.skillsHeading')} {!companion.isUnlocked ? `— ${t('common.locked')}` : ''}
          </h3>
          <div className="beast-skills-list">
            {skills.map((skill) => {
              const skillCopy = getLocalizedSkillCopy(skill, lang);
              return (
                <div key={skill.id} className="beast-skill-item">
                  <div className="beast-skill-icon-box">
                    <SkillIcon iconKey={skill.iconKey} size={20} />
                  </div>
                  <div className="beast-skill-copy">
                    <div className="beast-skill-title-row">
                      <strong>{skillCopy.name}</strong>
                      <span className="beast-skill-uses-tag">
                        {skill.usesPerLevel < 0
                          ? t('beasts.unlimited')
                          : `${skill.usesPerLevel}x ${t('beasts.perLevelSuffix')}`}
                      </span>
                    </div>
                    <p className="beast-skill-desc">{skillCopy.description}</p>
                    <p className="beast-skill-types">
                      <strong>{t('beasts.appliesTo')}</strong> {skillCopy.typeNames}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="beast-detail-footer">
          {companion.isUnlocked ? (
            <button
              type="button"
              className={`btn ${isEquipped ? 'btn--secondary beast-btn-active' : 'btn--primary'}`}
              onClick={() => onEquipCompanion(companion.id)}
              data-testid={`dialog_equip_${companion.id}`}
            >
              {isEquipped ? (
                <>
                  <CheckmarkIcon size={18} />
                  <span>{t('beasts.currentlyActive')}</span>
                </>
              ) : (
                <span>{t('beasts.chooseAndEquip')}</span>
              )}
            </button>
          ) : (
            <div className="beast-locked-pill" style={{ width: '100%' }}>
              <LockIcon size={16} />
              <span>{t('beasts.unlockRequirement', { days: companion.requiredStreak })}</span>
            </div>
          )}
        </div>
      </div>
    </AccessibleDialog>
  );
}
