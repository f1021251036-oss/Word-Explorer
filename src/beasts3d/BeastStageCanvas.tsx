import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { getBeastCapabilities } from './capabilities';
import { FallbackBeastSvg } from './FallbackBeastSvg';
import { beastRendererManager, type LiveBeastHandle } from './rendererManager';

export interface BeastStageCanvasProps {
  beastId: string;
  beastName: string;
  variant?: 'card' | 'detail' | 'mini';
  live?: boolean;
  locked?: boolean;
  mythic?: boolean;
  interactive?: boolean;
  reducedMotion?: boolean;
  sizePx?: number;
  equipBurstKey?: number;
  ariaLabel?: string;
}

export interface BeastStageCanvasRef {
  rotateLeft: () => void;
  rotateRight: () => void;
  resetRotation: () => void;
}

export const BeastStageCanvas = forwardRef<BeastStageCanvasRef, BeastStageCanvasProps>(function BeastStageCanvas({
  beastId,
  beastName,
  variant = 'card',
  live = false,
  locked = false,
  mythic = false,
  interactive = false,
  reducedMotion = false,
  sizePx,
  equipBurstKey = 0,
  ariaLabel,
}, ref) {
  const defaultSize = variant === 'detail' ? 236 : variant === 'mini' ? 42 : 104;
  const resolvedSize = sizePx ?? defaultSize;

  const caps = useMemo(() => getBeastCapabilities(reducedMotion), [reducedMotion]);
  const [posterUrl, setPosterUrl] = useState<string | null>(() =>
    beastRendererManager.getCachedPoster(beastId, locked)
  );
  const [liveReady, setLiveReady] = useState(false);
  const [forceSvgFallback, setForceSvgFallback] = useState(!caps.hasWebGL);
  const [liveStatusNote, setLiveStatusNote] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<LiveBeastHandle | null>(null);
  const lastEquipBurstRef = useRef(equipBurstKey);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    mode: 'pending' | 'horizontal' | 'vertical';
    lastX: number;
  } | null>(null);

  const useLive3D = Boolean(live && caps.canLive3D && !forceSvgFallback);

  const mode = useLive3D ? 'live' : posterUrl ? 'poster' : forceSvgFallback ? 'svg' : 'old2d';
  const reason = !caps.hasWebGL ? 'WebGL unavailable'
    : caps.fallbackReason ? caps.fallbackReason
    : !live ? 'inactive card showing poster'
    : forceSvgFallback ? 'svg fallback forced'
    : 'active or detail live viewer';

  useEffect(() => {
    console.log('[beasts3d]', beastId, mode, reason);
    beastRendererManager.setBeastStatus(beastId, mode, reason);
  }, [beastId, mode, reason]);

  // Keep poster synced cleanly without flickering
  useEffect(() => {
    const syncPoster = () => {
      setPosterUrl(beastRendererManager.getCachedPoster(beastId, locked));
      const latestCaps = getBeastCapabilities(reducedMotion);
      setForceSvgFallback(!latestCaps.hasWebGL || latestCaps.fallbackReason === 'context-lost');
    };
    syncPoster();
    const unsub = beastRendererManager.subscribePosters(syncPoster);
    if (caps.canRenderPosters) {
      beastRendererManager.requestPosterBatch([{ beastId, locked }], reducedMotion);
    }
    return unsub;
  }, [beastId, caps.canRenderPosters, locked, reducedMotion]);

  // Mount live viewer only when allowed & clean up cleanly on unmount
  useEffect(() => {
    if (!useLive3D || !canvasRef.current) {
      setLiveReady(false);
      return undefined;
    }

    let cancelled = false;
    const canvas = canvasRef.current;

    void beastRendererManager
      .mount(canvas, beastId, {
        variant,
        locked,
        interactive,
        sizePx: resolvedSize,
        reducedMotion,
        onFallback: () => {
          if (!cancelled) setForceSvgFallback(true);
        },
      })
      .then((handle) => {
        if (cancelled) {
          handle.dispose();
          return;
        }
        handleRef.current = handle;
        setLiveReady(true);
      });

    return () => {
      cancelled = true;
      setLiveReady(false);
      if (handleRef.current) {
        handleRef.current.dispose();
        handleRef.current = null;
      }
    };
  }, [beastId, interactive, locked, reducedMotion, resolvedSize, useLive3D, variant]);

  // Trigger equip celebration sparkle when selected
  useEffect(() => {
    if (equipBurstKey !== lastEquipBurstRef.current) {
      lastEquipBurstRef.current = equipBurstKey;
      handleRef.current?.triggerEquipCelebrate();
    }
  }, [equipBurstKey]);

  // IntersectionObserver pauses live animation when card scrolls off-screen
  useEffect(() => {
    const node = containerRef.current;
    if (!node || !useLive3D || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          handleRef.current?.setVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.08 }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [useLive3D]);

  const handleTap = useCallback(() => {
    handleRef.current?.tapReaction();
    setLiveStatusNote(`${beastName} bereaksi.`);
  }, [beastName]);

  const stageAriaLabel =
    ariaLabel ??
    (locked
      ? `Siluet terkunci ${beastName}`
      : `Figur 3D ${beastName}${mythic ? ' (Mitologis)' : ''}`);

  const stageStyle = {
    width: `${resolvedSize}px`,
    height: `${resolvedSize}px`,
  };

  useImperativeHandle(
    ref,
    () => ({
      rotateLeft: () => {
        handleRef.current?.rotateBy(-0.35);
      },
      rotateRight: () => {
        handleRef.current?.rotateBy(0.35);
      },
      resetRotation: () => {
        handleRef.current?.resetRotation();
      },
    }),
    []
  );

  return (
    <div
      ref={containerRef}
      className={`beast-stage beast-stage--${variant} ${locked ? 'is-locked' : ''} ${
        mythic && !locked ? 'is-mythic' : ''
      }`}
      style={stageStyle}
      role={interactive ? undefined : 'img'}
      aria-label={interactive ? undefined : stageAriaLabel}
    >
      {/* Reserve skeleton until either poster or live canvas is ready */}
      {!liveReady && !posterUrl && caps.canRenderPosters && !forceSvgFallback && (
        <div className="beast-skeleton" aria-hidden="true" />
      )}

      {/* Simplified flat SVG fallback when WebGL is unavailable or poster failed */}
      {(!caps.canRenderPosters || forceSvgFallback || (!liveReady && !posterUrl)) && (
        <div className="beast-fallback-wrap">
          <FallbackBeastSvg
            beastId={beastId}
            locked={locked}
            mythic={mythic}
            sizePx={Math.round(resolvedSize * 0.9)}
            ariaLabel={stageAriaLabel}
          />
        </div>
      )}

      {/* Cached poster image (grid cards, mini skill avatar, and low-end / reduced-motion fallback) */}
      {posterUrl && !liveReady && !forceSvgFallback && (
        <img
          src={posterUrl}
          alt={stageAriaLabel}
          width={resolvedSize}
          height={resolvedSize}
          className="beast-poster-img"
          draggable={false}
        />
      )}

      {/* Live interactive 3D canvas (only active card and detail dialog) */}
      {useLive3D && (
        <canvas
          ref={canvasRef}
          width={resolvedSize}
          height={resolvedSize}
          className={`beast-live-canvas ${liveReady ? 'is-ready' : ''}`}
          role="img"
          aria-label={stageAriaLabel}
          tabIndex={interactive ? 0 : -1}
          style={{ touchAction: 'pan-y' }}
          onClick={() => {
            if (interactive) handleTap();
          }}
          onPointerDown={(e) => {
            if (!interactive) return;
            dragStateRef.current = {
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              mode: 'pending',
              lastX: e.clientX,
            };
          }}
          onPointerMove={(e) => {
            const drag = dragStateRef.current;
            if (!drag || drag.pointerId !== e.pointerId) return;
            const totalDx = Math.abs(e.clientX - drag.startX);
            const totalDy = Math.abs(e.clientY - drag.startY);
            if (drag.mode === 'pending') {
              if (totalDx < 6 && totalDy < 6) return;
              drag.mode = totalDx > totalDy ? 'horizontal' : 'vertical';
            }
            if (drag.mode === 'horizontal') {
              const deltaX = e.clientX - drag.lastX;
              handleRef.current?.nudgeUserYaw(deltaX * 0.015);
            }
            drag.lastX = e.clientX;
          }}
          onPointerUp={() => {
            dragStateRef.current = null;
          }}
          onPointerCancel={() => {
            dragStateRef.current = null;
          }}
          onKeyDown={(e) => {
            if (!interactive) return;
            if (e.key === 'ArrowLeft') {
              e.preventDefault();
              handleRef.current?.nudgeUserYaw(-0.35);
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              handleRef.current?.nudgeUserYaw(0.35);
            } else if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleTap();
            }
          }}
        />
      )}

      {interactive && (
        <span className="sr-only" aria-live="polite">
          {liveStatusNote}
        </span>
      )}
    </div>
  );
});
