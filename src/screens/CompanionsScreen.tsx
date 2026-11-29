import { useEffect, useMemo, useState } from 'react';
import { BeastDetailDialog } from '../components/BeastDetailDialog';
import { CheckmarkIcon, FlameIcon, LockIcon } from '../components/ExpeditionIcons';
import { SkillIcon } from '../components/SkillIcons';
import { BeastStageCanvas } from '../beasts3d/BeastStageCanvas';
import { beastRendererManager } from '../beasts3d/rendererManager';
import { getBeastCapabilities } from '../beasts3d/capabilities';
import { soundManager } from '../utils/sound';
import type { CompanionAnimal } from '../data/models';
import { getSkillsForBeast } from '../skills/skillsConfig';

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

  const [statuses, setStatuses] = useState(() => beastRendererManager.getBeastStatuses());
  const [behaviors, setBehaviors] = useState(() => beastRendererManager.getBeastBehaviorStatuses());
  const caps = useMemo(() => getBeastCapabilities(effectiveReducedMotion), [effectiveReducedMotion]);

  // Lazily batch-render cached 3D posters once per mount/season without blocking scroll
  useEffect(() => {
    const batch = companions.map((c) => ({
      beastId: c.id,
      locked: !c.isUnlocked,
    }));
    beastRendererManager.requestPosterBatch(batch, effectiveReducedMotion);
  }, [companions, effectiveReducedMotion]);

  useEffect(() => {
    const update = () => {
      setStatuses(beastRendererManager.getBeastStatuses());
      setBehaviors(beastRendererManager.getBeastBehaviorStatuses());
    };
    const unsub = beastRendererManager.subscribePosters(update);
    const timer = window.setInterval(update, 250);
    update();
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, []);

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
          <h1 className="section-title">Sahabat Hewan</h1>
          <p className="section-subtitle">
            Aktifkan hewan untuk menemanimu di peta petualangan dan membantu di kuis.
          </p>
        </div>
        <span
          className="streak-badge"
          style={{ minHeight: '40px', padding: '6px 12px', fontSize: '0.85rem' }}
        >
          <FlameIcon size={16} style={{ color: 'var(--accent-beasts)' }} />
          <span>{currentStreak} Hari Streak</span>
        </span>
      </header>

      {/* Gerakan hidup toggle switch at top of page */}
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
          Gerakan hidup: {!effectiveReducedMotion ? 'aktif' : 'nonaktif'}
          {motionOverride === 'system' && (
            <span style={{ fontSize: '0.75rem', fontWeight: 400, opacity: 0.7, marginLeft: '6px' }}>
              (mengikuti sistem)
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
            Aktif
          </button>
          <button
            type="button"
            className={`btn ${effectiveReducedMotion ? 'btn--brick' : 'btn--secondary'}`}
            style={{ padding: '4px 10px', fontSize: '0.8rem', minHeight: '32px' }}
            onClick={() => handleMotionToggle(false)}
          >
            Nonaktif
          </button>
        </div>
      </div>

      <div className="beasts-grid">
        {companions.map((companion) => {
          const isEquipped = companion.id === activeCompanionId;
          const isUnlocked = companion.isUnlocked;
          const skills = getSkillsForBeast(companion.id);

          return (
            <article
              key={companion.id}
              className={`beast-card ${isEquipped ? 'is-equipped' : ''} ${
                !isUnlocked ? 'is-locked' : ''
              }`}
              data-testid={`companion_${companion.id}`}
            >
              <button
                type="button"
                className="beast-card-inspect-btn"
                aria-label={`Lihat figur 3D dan detail skill ${companion.name}`}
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
                    <div className="beast-lock-overlay-badge" aria-label="Terkunci">
                      <LockIcon size={16} />
                    </div>
                  )}
                  {companion.isMythical && (
                    <span className="beast-mythic-pill">Mitologis</span>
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
                {skills.map((skill) => (
                  <div key={skill.id} className="beast-card-skill-row">
                    <span className="beast-card-skill-icon">
                      <SkillIcon iconKey={skill.iconKey} size={14} />
                    </span>
                    <div className="beast-card-skill-text">
                      <div className="beast-card-skill-head">
                        <strong>{skill.nameId}</strong>
                        <span className="beast-card-skill-uses">
                          {skill.usesPerLevel < 0 ? '∞' : `${skill.usesPerLevel}x`}
                        </span>
                      </div>
                      <p className="beast-card-skill-desc">{skill.descriptionId}</p>
                      <p className="beast-card-skill-types">
                        Berlaku untuk: {skill.typeNamesId}
                      </p>
                    </div>
                  </div>
                ))}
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
                          <span>Aktif</span>
                        </>
                      ) : (
                        <span>Pilih</span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn btn--secondary beast-detail-open-btn"
                      onClick={() => setDetailBeastId(companion.id)}
                      aria-label={`Detail 3D ${companion.name}`}
                    >
                      3D &amp; Detail
                    </button>
                  </div>
                ) : (
                  <div className="beast-locked-pill">
                    <LockIcon size={14} />
                    <span>Streak {companion.requiredStreak} hari</span>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'var(--ink)',
          color: 'var(--cream)',
          padding: '8px 12px',
          fontSize: '0.68rem',
          zIndex: 999,
          borderTop: '2px solid var(--honey)',
          maxHeight: '190px',
          overflowY: 'auto',
          fontFamily: 'monospace',
          boxShadow: '0 -4px 16px rgba(0,0,0,0.3)',
        }}
        data-testid="beasts3d_debug_panel"
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '6px',
            marginBottom: 6,
            fontWeight: 'bold',
          }}
        >
          <span>
            BEASTS3D DEBUG | WebGL: {caps.hasWebGL ? 'yes' : 'no'} | Gerakan hidup:{' '}
            {!effectiveReducedMotion ? 'aktif' : 'nonaktif'} | Audio:{' '}
            {soundManager.getAudioStatus()}
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              style={{
                background: 'var(--honey)',
                color: 'var(--ink)',
                border: 'none',
                borderRadius: '4px',
                padding: '3px 8px',
                fontSize: '0.68rem',
                cursor: 'pointer',
                fontWeight: 'bold',
              }}
              onClick={() =>
                beastRendererManager.triggerEpisodeNow(
                  detailCompanion?.id ?? activeCompanionId
                )
              }
            >
              Putar idle sekarang ({detailCompanion?.name ?? 'Aktif'})
            </button>
            <button
              type="button"
              style={{
                background: 'rgba(255,255,255,0.2)',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                padding: '3px 8px',
                fontSize: '0.68rem',
                cursor: 'pointer',
              }}
              onClick={() =>
                beastRendererManager.testSound(
                  detailCompanion?.id ?? activeCompanionId,
                  'tap'
                )
              }
            >
              Tes suara tap
            </button>
            <button
              type="button"
              style={{
                background: 'rgba(255,255,255,0.2)',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                padding: '3px 8px',
                fontSize: '0.68rem',
                cursor: 'pointer',
              }}
              onClick={() =>
                beastRendererManager.testSound(
                  detailCompanion?.id ?? activeCompanionId,
                  'idle'
                )
              }
            >
              Tes suara idle
            </button>
          </div>
        </div>
        {caps.fallbackReason && (
          <div style={{ color: 'var(--terracotta)', marginBottom: 4 }}>
            Fallback error/reason: {caps.fallbackReason}
          </div>
        )}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: '4px',
          }}
        >
          {companions.map((c) => {
            const st = statuses[c.id];
            const bh = behaviors[c.id];
            const countdown =
              bh?.state === 'REST'
                ? `${Math.max(0, Math.ceil(15 - (bh.stillnessSec ?? 0)))}s`
                : '0s';
            return (
              <div
                key={c.id}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  padding: '3px 6px',
                  borderRadius: '3px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{c.name}</strong>
                  <span style={{ color: 'var(--honey)' }}>{st?.mode ?? 'unmounted'}</span>
                </div>
                <div style={{ opacity: 0.85, fontSize: '0.64rem' }}>
                  Alasan: {st?.reason ?? 'waiting'}
                </div>
                <div style={{ opacity: 0.85, fontSize: '0.64rem' }}>
                  State:{' '}
                  <span
                    style={{
                      color:
                        bh?.state === 'EPISODE'
                          ? 'var(--honey)'
                          : bh?.state === 'REACTION'
                          ? 'var(--terracotta)'
                          : 'inherit',
                      fontWeight: bh?.state !== 'REST' ? 'bold' : 'normal',
                    }}
                  >
                    {bh?.state ?? 'REST'}
                  </span>{' '}
                  | Ep in: {countdown}
                </div>
                {bh?.lastSoundInfo && (
                  <div style={{ opacity: 0.75, fontSize: '0.62rem' }}>
                    Suara: {bh.lastSoundInfo}
                  </div>
                )}
              </div>
            );
          })}
        </div>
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
