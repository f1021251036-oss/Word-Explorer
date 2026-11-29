import { useState } from 'react';
import { AccessibleDialog } from './AccessibleDialog';
import { CheckmarkIcon, LockIcon } from './ExpeditionIcons';
import { SkillIcon } from './SkillIcons';
import { BeastStageCanvas } from '../beasts3d/BeastStageCanvas';
import type { CompanionAnimal } from '../data/models';
import { BEAST_PROFILE_DESCRIPTION_ID, getSkillsForBeast } from '../skills/skillsConfig';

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
  const profileCopy = BEAST_PROFILE_DESCRIPTION_ID[companion.id];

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
                  ? `Model 3D interaktif ${companion.name}. Geser mendatar untuk memutar atau tekan Enter untuk reaksi.`
                  : `Siluet terkunci ${companion.name}. Buka dengan streak ${companion.requiredStreak} hari.`
              }
            />
          </div>
          <p className="beast-detail-hint">
            {companion.isUnlocked
              ? 'Geser kanan/kiri untuk memutar figur, atau ketuk untuk reaksi.'
              : `Terkunci — Capai streak ${companion.requiredStreak} hari untuk membuka figur dan skill.`}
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
              Gerakan hidup:
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className={`btn ${motionOverride !== 'inactive' ? 'btn--primary' : 'btn--secondary'}`}
                style={{ padding: '3px 10px', fontSize: '0.7rem', minHeight: '32px' }}
                onClick={() => handleMotionChange(true)}
              >
                Aktif
              </button>
              <button
                type="button"
                className={`btn ${motionOverride === 'inactive' ? 'btn--primary' : 'btn--secondary'}`}
                style={{ padding: '3px 10px', fontSize: '0.7rem', minHeight: '32px' }}
                onClick={() => handleMotionChange(false)}
              >
                Nonaktif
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
              <span className="beast-mythic-inline-badge">Mitologis</span>
            )}
          </div>

          <p className="beast-detail-eng-desc">{companion.description}</p>
          {profileCopy && (
            <div className="beast-detail-id-box">
              <p>
                <strong>Karakter:</strong> {profileCopy.bioId}
              </p>
              <p>
                <strong>Aksesori Penjelajah:</strong> {profileCopy.accessoriesId}
              </p>
            </div>
          )}
        </div>

        <div className={`beast-detail-skills ${!companion.isUnlocked ? 'is-locked' : ''}`}>
          <h3 className="beast-detail-skills-heading">
            2 Kemampuan (Skill) Kuis {!companion.isUnlocked ? '— Terkunci' : ''}
          </h3>
          <div className="beast-skills-list">
            {skills.map((skill) => (
              <div key={skill.id} className="beast-skill-item">
                <div className="beast-skill-icon-box">
                  <SkillIcon iconKey={skill.iconKey} size={20} />
                </div>
                <div className="beast-skill-copy">
                  <div className="beast-skill-title-row">
                    <strong>{skill.nameId}</strong>
                    <span className="beast-skill-uses-tag">
                      {skill.usesPerLevel < 0 ? 'Tak terbatas' : `${skill.usesPerLevel}x / level`}
                    </span>
                  </div>
                  <p className="beast-skill-desc">{skill.descriptionId}</p>
                  <p className="beast-skill-types">
                    <strong>Berlaku untuk:</strong> {skill.typeNamesId}
                  </p>
                </div>
              </div>
            ))}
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
                  <span>Sedang Aktif</span>
                </>
              ) : (
                <span>Pilih &amp; Aktifkan</span>
              )}
            </button>
          ) : (
            <div className="beast-locked-pill" style={{ width: '100%' }}>
              <LockIcon size={16} />
              <span>Streak {companion.requiredStreak} hari untuk membuka</span>
            </div>
          )}
        </div>
      </div>
    </AccessibleDialog>
  );
}
