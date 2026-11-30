import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  EXPLORATION_REGIONS,
  INITIAL_COMPANIONS,
  NATIVE_MAP_HEIGHT,
  NATIVE_MAP_WIDTH,
  type ExplorationRegion,
  type LevelInfo,
} from '../data/models';
import {
  CenterTargetIcon,
  CloseIcon,
  CompassIcon,
  FlagIcon,
  HelpIcon,
  LockIcon,
  MapIcon,
  ResetIcon,
  StarIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from './ExpeditionIcons';
import { useT } from '../i18n/strings';

import mapArtworkWebp from '../assets/peta_petualangan_portrait.webp';
import mapArtworkJpg from '../assets/peta_petualangan_portrait.jpg';

const HEAD_ICON_STORAGE_KEY = 'beastHeadIcon_v1';

function readCachedHeadIconFromStorage(beastId: string): string | null {
  if (typeof window === 'undefined' || !beastId) return null;
  try {
    const raw = window.localStorage.getItem(HEAD_ICON_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const candidate = parsed && typeof parsed === 'object' ? parsed[beastId] : null;
    if (
      typeof candidate === 'string' &&
      (candidate.startsWith('data:image/') || candidate.startsWith('blob:'))
    ) {
      return candidate;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

interface IsometricWorldMapProps {
  levels: LevelInfo[];
  activeCompanionId: string;
  reducedMotion?: boolean;
  isRegionUnlocked: (stageNumber: number) => boolean;
  onLevelClick: (level: LevelInfo) => void;
  onRegionClick: (region: ExplorationRegion) => void;
  onReplayGuide: () => void;
  totalStars: number;
  completedCount: number;
}

const MAP_ASPECT_RATIO = NATIVE_MAP_WIDTH / NATIVE_MAP_HEIGHT;

function withRetryQuery(url: string, nonce: number): string {
  if (nonce === 0 || url.startsWith('data:')) return url;
  return `${url}${url.includes('?') ? '&' : '?'}retry=${nonce}`;
}

export function IsometricWorldMap({
  levels,
  activeCompanionId,
  reducedMotion = false,
  isRegionUnlocked,
  onLevelClick,
  onRegionClick,
  onReplayGuide,
  totalStars,
  completedCount,
}: IsometricWorldMapProps) {
  const { t } = useT();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapImgRef = useRef<HTMLImageElement>(null);
  const [viewport, setViewport] = useState({ width: 390, height: 680 });
  const [hasMeasuredViewport, setHasMeasuredViewport] = useState(false);
  const [scale, setScale] = useState(1.0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [retryNonce, setRetryNonce] = useState(0);
  const [showLegend, setShowLegend] = useState(false);
  const [lockedAlert, setLockedAlert] = useState<string | null>(null);

  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastDragPoint = useRef<{ x: number; y: number } | null>(null);
  const lastPinchDist = useRef<number | null>(null);
  const zoomTimerRef = useRef<number | null>(null);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const hasCenteredCameraRef = useRef(false);
  const centeredLevelIdRef = useRef<string | null>(null);
  const centeredDesktopModeRef = useRef<boolean | null>(null);

  const activeLevel = useMemo(() => {
    const available = levels.filter((lvl) => lvl.status === 'AVAILABLE');
    if (available.length > 0) return available[available.length - 1];
    const completed = levels.filter((lvl) => lvl.status === 'COMPLETED');
    if (completed.length > 0) return completed[completed.length - 1];
    return levels[0];
  }, [levels]);

  const activeLevelId = activeLevel?.id ?? null;
  const activeStageNumber = activeLevel?.stageNumber ?? 1;

  const knownCompanion = useMemo(
    () => INITIAL_COMPANIONS.find((c) => c.id === activeCompanionId) ?? null,
    [activeCompanionId]
  );
  const companionName = knownCompanion?.name ?? 'Explorer';
  const companionEmoji = knownCompanion?.emoji ?? '🦊';

  const [osReducedMotion, setOsReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setOsReducedMotion(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const effectiveReducedMotion = Boolean(reducedMotion || osReducedMotion);

  const [headIconState, setHeadIconState] = useState<{
    url: string | null;
    previousUrl: string | null;
    beastId: string;
    crossFading: boolean;
  }>(() => ({
    url: knownCompanion ? readCachedHeadIconFromStorage(activeCompanionId) : null,
    previousUrl: null,
    beastId: activeCompanionId,
    crossFading: false,
  }));
  const [isPopAnimating, setIsPopAnimating] = useState(false);
  const popTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const commitHeadIcon = useCallback(
    (targetBeastId: string, nextUrl: string | null) => {
      setHeadIconState((prev) => {
        if (prev.url === nextUrl && prev.beastId === targetBeastId) return prev;
        if (effectiveReducedMotion || !prev.url || !nextUrl || prev.url === nextUrl) {
          return { url: nextUrl, previousUrl: null, beastId: targetBeastId, crossFading: false };
        }
        return { url: nextUrl, previousUrl: prev.url, beastId: targetBeastId, crossFading: true };
      });
    },
    [effectiveReducedMotion]
  );

  // Trigger pop + cross-fade only when the displayed image actually swaps and reducedMotion is off
  const prevRenderedUrlRef = useRef<string | null>(headIconState.url);
  useEffect(() => {
    const nextUrl = headIconState.url;
    if (prevRenderedUrlRef.current === nextUrl) return;
    prevRenderedUrlRef.current = nextUrl;

    if (popTimerRef.current !== null) {
      window.clearTimeout(popTimerRef.current);
      popTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }

    if (effectiveReducedMotion || !nextUrl) {
      setIsPopAnimating(false);
      return;
    }

    let raf1 = 0;
    let raf2 = 0;
    if (headIconState.previousUrl) {
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setHeadIconState((prev) => (prev.crossFading ? { ...prev, crossFading: false } : prev));
        });
      });
      fadeTimerRef.current = window.setTimeout(() => {
        setHeadIconState((prev) =>
          prev.previousUrl || prev.crossFading ? { ...prev, previousUrl: null, crossFading: false } : prev
        );
        fadeTimerRef.current = null;
      }, 220);
    }

    setIsPopAnimating(true);
    popTimerRef.current = window.setTimeout(() => {
      setIsPopAnimating(false);
      popTimerRef.current = null;
    }, 300);

    return () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [headIconState.url, headIconState.previousUrl, effectiveReducedMotion]);

  useEffect(() => {
    return () => {
      if (popTimerRef.current !== null) window.clearTimeout(popTimerRef.current);
      if (fadeTimerRef.current !== null) window.clearTimeout(fadeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!knownCompanion) {
      commitHeadIcon(activeCompanionId, null);
      return;
    }

    const cached = readCachedHeadIconFromStorage(activeCompanionId);
    if (cached) {
      commitHeadIcon(activeCompanionId, cached);
      return;
    }

    let cancelled = false;
    let delayTimer: number | null = null;

    const loadHeadAfterPaint = async () => {
      try {
        const { beastRendererManager } = await import('../beasts3d/rendererManager');
        const res = await beastRendererManager.getHeadIcon(activeCompanionId);
        if (!cancelled) {
          commitHeadIcon(activeCompanionId, res.url || null);
        }
      } catch {
        try {
          const { getFallbackBeastHeadSvgDataUrl } = await import('../beasts3d/FallbackBeastSvg');
          const fallback = getFallbackBeastHeadSvgDataUrl(activeCompanionId);
          if (!cancelled) {
            commitHeadIcon(activeCompanionId, fallback || null);
          }
        } catch {
          if (!cancelled) {
            commitHeadIcon(activeCompanionId, null);
          }
        }
      }
    };

    const rafId = window.requestAnimationFrame(() => {
      delayTimer = window.setTimeout(() => {
        void loadHeadAfterPaint();
      }, 80);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      if (delayTimer !== null) window.clearTimeout(delayTimer);
    };
  }, [activeCompanionId, commitHeadIcon, knownCompanion]);

  // Measure available map stage via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setHasMeasuredViewport(true);
        setViewport((prev) => {
          if (Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1) {
            return prev;
          }
          return { width: rect.width, height: rect.height };
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Preserve 9:16 portrait artwork without distortion (object-fit: contain math)
  const fittedSize = useMemo(() => {
    const containerAspect = viewport.width / Math.max(viewport.height, 1);
    if (containerAspect > MAP_ASPECT_RATIO) {
      const h = viewport.height;
      const w = h * MAP_ASPECT_RATIO;
      return { width: w, height: h };
    }
    const w = viewport.width;
    const h = w / MAP_ASPECT_RATIO;
    return { width: w, height: h };
  }, [viewport]);

  // Clamp maximum zoom so the rasterized bitmap stays within mobile/tablet GPU texture limits (<= 3840px)
  const maxScale = useMemo(() => {
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 3) : 1;
    const longestSide = Math.max(fittedSize.width, fittedSize.height, 1);
    const maxGpuDimension = 3840;
    const safeScale = maxGpuDimension / (longestSide * dpr);
    return Math.max(1.0, Math.min(2.6, safeScale));
  }, [fittedSize.height, fittedSize.width]);

  const triggerZoomInteracting = useCallback(() => {
    setIsZooming(true);
    if (zoomTimerRef.current !== null) {
      window.clearTimeout(zoomTimerRef.current);
    }
    zoomTimerRef.current = window.setTimeout(() => {
      setIsZooming(false);
      zoomTimerRef.current = null;
    }, 180);
  }, []);

  useEffect(() => {
    return () => {
      if (zoomTimerRef.current !== null) {
        window.clearTimeout(zoomTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const img = mapImgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth > 0) {
      setImageStatus('loaded');
    } else {
      setImageStatus('error');
    }
  }, [retryNonce]);

  const handleRetryImage = useCallback(() => {
    setImageStatus('loading');
    setRetryNonce((prev) => prev + 1);
  }, []);

  const clampPan = useCallback(
    (rawX: number, rawY: number, currentScale: number) => {
      const renderedW = fittedSize.width * currentScale;
      const renderedH = fittedSize.height * currentScale;

      const minX =
        renderedW > viewport.width ? viewport.width - renderedW : (viewport.width - renderedW) / 2;
      const maxX = renderedW > viewport.width ? 0 : (viewport.width - renderedW) / 2;

      const minY =
        renderedH > viewport.height
          ? viewport.height - renderedH
          : (viewport.height - renderedH) / 2;
      const maxY = renderedH > viewport.height ? 0 : (viewport.height - renderedH) / 2;

      return {
        x: Math.min(Math.max(rawX, minX), maxX),
        y: Math.min(Math.max(rawY, minY), maxY),
      };
    },
    [fittedSize, viewport]
  );

  const focusMapCoord = useCallback(
    (mapX: number, mapY: number, targetScale: number) => {
      triggerZoomInteracting();
      const clampedScale = Math.min(Math.max(targetScale, 1), maxScale);
      const normX = (mapX / NATIVE_MAP_WIDTH) * fittedSize.width;
      const normY = (mapY / NATIVE_MAP_HEIGHT) * fittedSize.height;
      const targetX = viewport.width / 2 - normX * clampedScale;
      const targetY = viewport.height * 0.62 - normY * clampedScale;
      setScale(clampedScale);
      setOffset(clampPan(targetX, targetY, clampedScale));
    },
    [clampPan, fittedSize, maxScale, triggerZoomInteracting, viewport]
  );

  // Center active level cleanly on first valid measure, active level change, or desktop breakpoint switch;
  // on minor/height-only resizes (e.g., mobile browser toolbar), keep user zoom/pan and only clamp bounds.
  useEffect(() => {
    if (!hasMeasuredViewport || !activeLevel || !activeLevelId) return;
    const isDesktopMode = viewport.width >= 1024;
    const shouldRecenter =
      !hasCenteredCameraRef.current ||
      centeredLevelIdRef.current !== activeLevelId ||
      centeredDesktopModeRef.current !== isDesktopMode;

    if (shouldRecenter) {
      hasCenteredCameraRef.current = true;
      centeredLevelIdRef.current = activeLevelId;
      centeredDesktopModeRef.current = isDesktopMode;
      const baseScale = Math.min(isDesktopMode ? 1.25 : 1.0, maxScale);
      const normX = (activeLevel.posX / NATIVE_MAP_WIDTH) * fittedSize.width;
      const normY = (activeLevel.posY / NATIVE_MAP_HEIGHT) * fittedSize.height;
      const cx = viewport.width / 2 - normX * baseScale;
      const cy = viewport.height * 0.68 - normY * baseScale;
      setScale(baseScale);
      setOffset(clampPan(cx, cy, baseScale));
    } else {
      const clampedScale = Math.min(Math.max(scaleRef.current, 1), maxScale);
      if (clampedScale !== scaleRef.current) {
        setScale(clampedScale);
      }
      setOffset((prev) => clampPan(prev.x, prev.y, clampedScale));
    }
  }, [
    activeLevel,
    activeLevelId,
    clampPan,
    fittedSize.height,
    fittedSize.width,
    hasMeasuredViewport,
    maxScale,
    viewport.height,
    viewport.width,
  ]);

  useEffect(() => {
    if (!lockedAlert) return;
    const timer = window.setTimeout(() => setLockedAlert(null), 2800);
    return () => window.clearTimeout(timer);
  }, [lockedAlert]);

  const applyZoom = useCallback(
    (factor: number, anchorX = viewport.width / 2, anchorY = viewport.height / 2) => {
      triggerZoomInteracting();
      setScale((prevScale) => {
        const nextScale = Math.min(Math.max(prevScale * factor, 1), maxScale);
        const ratio = nextScale / prevScale;
        setOffset((prevOffset) => {
          const nextX = anchorX - (anchorX - prevOffset.x) * ratio;
          const nextY = anchorY - (anchorY - prevOffset.y) * ratio;
          return clampPan(nextX, nextY, nextScale);
        });
        return nextScale;
      });
    },
    [clampPan, maxScale, triggerZoomInteracting, viewport.height, viewport.width]
  );

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    const anchorX = rect ? event.clientX - rect.left : viewport.width / 2;
    const anchorY = rect ? event.clientY - rect.top : viewport.height / 2;
    const factor = event.deltaY < 0 ? 1.15 : 0.87;
    applyZoom(factor, anchorX, anchorY);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button')) return;
    activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointers.current.size === 1) {
      lastDragPoint.current = { x: event.clientX, y: event.clientY };
      setIsDragging(true);
    } else if (activePointers.current.size === 2) {
      const pts = Array.from(activePointers.current.values());
      lastPinchDist.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!activePointers.current.has(event.pointerId)) return;
    activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointers.current.size === 2 && lastPinchDist.current !== null) {
      const pts = Array.from(activePointers.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (dist > 0) {
        const factor = dist / lastPinchDist.current;
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const rect = containerRef.current?.getBoundingClientRect();
        applyZoom(factor, rect ? midX - rect.left : viewport.width / 2, rect ? midY - rect.top : viewport.height / 2);
        lastPinchDist.current = dist;
      }
      return;
    }

    if (activePointers.current.size === 1 && lastDragPoint.current) {
      const dx = event.clientX - lastDragPoint.current.x;
      const dy = event.clientY - lastDragPoint.current.y;
      lastDragPoint.current = { x: event.clientX, y: event.clientY };
      setOffset((prev) => clampPan(prev.x + dx, prev.y + dy, scale));
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    activePointers.current.delete(event.pointerId);
    if (activePointers.current.size < 2) {
      lastPinchDist.current = null;
    }
    if (activePointers.current.size === 0) {
      lastDragPoint.current = null;
      setIsDragging(false);
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).tagName === 'BUTTON') return;
    const step = 48;
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        setOffset((prev) => clampPan(prev.x, prev.y + step, scale));
        break;
      case 'ArrowDown':
        event.preventDefault();
        setOffset((prev) => clampPan(prev.x, prev.y - step, scale));
        break;
      case 'ArrowLeft':
        event.preventDefault();
        setOffset((prev) => clampPan(prev.x + step, prev.y, scale));
        break;
      case 'ArrowRight':
        event.preventDefault();
        setOffset((prev) => clampPan(prev.x - step, prev.y, scale));
        break;
      case '+':
      case '=':
        event.preventDefault();
        applyZoom(1.2);
        break;
      case '-':
      case '_':
        event.preventDefault();
        applyZoom(0.82);
        break;
      case '0':
        event.preventDefault();
        setScale(1.0);
        setOffset(clampPan(0, 0, 1.0));
        break;
    }
  };

  return (
    <div
      ref={containerRef}
      className={`map-gesture-stage ${isDragging ? 'is-dragging' : ''}`}
      data-lenis-prevent=""
      tabIndex={0}
      role="region"
      aria-label={t('map.canvasAria')}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
    >
      {/* Top HUD: Stage Jump Strip + Stars/Progress Pill */}
      <div className="map-hud-top">
        <div
          className="map-stage-strip"
          role="toolbar"
          aria-label={t('map.jumpStripAria')}
          data-lenis-prevent=""
        >
          {EXPLORATION_REGIONS.map((region) => {
            const unlocked = isRegionUnlocked(region.stageNumber);
            const isCurrent = region.stageNumber === activeStageNumber;
            return (
              <button
                key={region.stageNumber}
                type="button"
                className={`stage-jump-btn ${isCurrent ? 'is-active' : !unlocked ? 'is-locked' : ''}`}
                data-testid={`jump_stage_${region.stageNumber}`}
                onClick={() => focusMapCoord(region.pixelX, region.pixelY, viewport.width >= 1024 ? 1.55 : 1.4)}
              >
                <span className="stage-jump-emoji" aria-hidden="true">{region.iconEmoji}</span>
                <span>{region.shortName}</span>
                {isCurrent && <CompassIcon size={10} />}
                {!unlocked && <LockIcon size={10} />}
              </button>
            );
          })}
        </div>

        <div className="map-stats-pill" aria-label={t('map.statsAria', { stars: totalStars, completed: completedCount })}>
          <span className="map-stats-item">
            <StarIcon size={15} filled className="map-stats-star-icon" />
            <span>{totalStars}</span>
          </span>
          <span className="map-stats-item">🏆 {completedCount}/50</span>
        </div>
      </div>

      {/* Scaled Map Canvas preserving 9:16 illustration geometry */}
      <div
        className={`map-transform-layer ${isDragging || isZooming ? 'is-interacting' : ''}`}
        style={{
          width: `${fittedSize.width}px`,
          height: `${fittedSize.height}px`,
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
        }}
      >
        {imageStatus === 'loading' && (
          <div className="map-artwork-skeleton" aria-hidden="true" />
        )}
        {imageStatus === 'error' && (
          <div className="map-artwork-fallback-bg" aria-hidden="true" />
        )}
        <picture key={retryNonce} className="map-artwork-picture">
          <source srcSet={withRetryQuery(mapArtworkWebp, retryNonce)} type="image/webp" />
          <img
            ref={mapImgRef}
            src={withRetryQuery(mapArtworkJpg, retryNonce)}
            alt={t('map.imgAlt')}
            className={`map-artwork-img ${imageStatus === 'error' ? 'is-error' : ''}`}
            width={NATIVE_MAP_WIDTH}
            height={NATIVE_MAP_HEIGHT}
            loading="eager"
            decoding="async"
            {...({ fetchpriority: 'high' } as Record<string, string>)}
            draggable={false}
            onLoad={() => setImageStatus('loaded')}
            onError={() => setImageStatus('error')}
          />
        </picture>

        {/* SVG Trail connecting all 50 calibrated nodes */}
        <svg
          className="map-trail-svg"
          viewBox={`0 0 ${NATIVE_MAP_WIDTH} ${NATIVE_MAP_HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {levels.slice(0, -1).map((curr, i) => {
            const next = levels[i + 1];
            const isOpen = curr.status === 'COMPLETED' || next.status !== 'LOCKED';
            return isOpen ? (
              <g key={`seg-${curr.id}`}>
                <line
                  x1={curr.posX}
                  y1={curr.posY}
                  x2={next.posX}
                  y2={next.posY}
                  stroke="var(--color-outline)"
                  strokeOpacity="0.65"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <line
                  x1={curr.posX}
                  y1={curr.posY}
                  x2={next.posX}
                  y2={next.posY}
                  stroke="var(--color-primary)"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <line
                key={`seg-${curr.id}`}
                x1={curr.posX}
                y1={curr.posY}
                x2={next.posX}
                y2={next.posY}
                stroke="var(--color-paper)"
                strokeOpacity="0.82"
                strokeWidth="3.5"
                strokeDasharray="10 8"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Region Banner Pills */}
        {EXPLORATION_REGIONS.map((region) => {
          const unlocked = isRegionUnlocked(region.stageNumber);
          return (
            <button
              key={`region-${region.stageNumber}`}
              type="button"
              className={`map-region-pill ${!unlocked ? 'is-locked' : ''}`}
              style={{
                left: `${(region.bannerX / NATIVE_MAP_WIDTH) * 100}%`,
                top: `${(region.bannerY / NATIVE_MAP_HEIGHT) * 100}%`,
              }}
              data-testid={`region_banner_${region.name}`}
              aria-label={t('map.regionPillAria', {
                name: region.name,
                status: unlocked ? t('common.unlocked').toLowerCase() : t('common.locked').toLowerCase(),
              })}
              onClick={() => onRegionClick(region)}
            >
              <span className="map-region-emoji" aria-hidden="true">{region.iconEmoji}</span>
              <span>{region.shortName}</span>
              {!unlocked && <LockIcon size={8} />}
            </button>
          );
        })}

        {/* 50 Level Waypoint Nodes */}
        {levels.map((level) => {
          const isAvailable = level.status === 'AVAILABLE';
          const isCompleted = level.status === 'COMPLETED';
          const isMilestone = level.levelNumber === 10;
          const statusLabel = isCompleted
            ? t('map.levelCompletedStatus', { stars: level.stars })
            : isAvailable
              ? t('map.levelAvailableStatus')
              : t('map.levelLockedStatus');

          return (
            <button
              key={level.id}
              type="button"
              className="map-node-hitbox"
              style={{
                left: `${(level.posX / NATIVE_MAP_WIDTH) * 100}%`,
                top: `${(level.posY / NATIVE_MAP_HEIGHT) * 100}%`,
              }}
              data-testid={`level_node_${level.stageNumber}_${level.levelNumber}`}
              aria-label={t('map.levelNodeAria', {
                id: level.id,
                title: level.title,
                status: statusLabel,
              })}
              onClick={() => {
                if (level.status === 'LOCKED') {
                  setLockedAlert(t('map.lockedLevelToast', { id: level.id }));
                  return;
                }
                onLevelClick(level);
              }}
            >
              <span
                className={`map-node-circle ${
                  isCompleted
                    ? 'map-node-circle--completed'
                    : isAvailable
                      ? 'map-node-circle--available'
                      : 'map-node-circle--locked'
                } ${
                  isAvailable && level.id === activeLevelId && !effectiveReducedMotion
                    ? 'map-node-circle--pulse'
                    : ''
                }`}
              >
                {level.status === 'LOCKED' ? (
                  <LockIcon size={11} />
                ) : isMilestone && !isCompleted ? (
                  <FlagIcon size={12} />
                ) : (
                  level.id
                )}
              </span>

              {isCompleted && (
                <span className="map-node-stars" aria-hidden="true">
                  {[1, 2, 3].map((s) => (
                    <StarIcon
                      key={s}
                      size={8}
                      filled={s <= level.stars}
                      style={{
                        color: s <= level.stars ? 'var(--color-reward-strong)' : 'var(--color-locked)',
                      }}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}

        {/* Animated Explorer Pin */}
        {activeLevel && (
          <div
            className="explorer-pin"
            style={{
              left: `${(activeLevel.posX / NATIVE_MAP_WIDTH) * 100}%`,
              top: `calc(${(activeLevel.posY / NATIVE_MAP_HEIGHT) * 100}% - 19px)`,
              animation: !effectiveReducedMotion && isPopAnimating ? 'explorerPinPop 300ms ease' : undefined,
            }}
            data-testid="adventurer_explorer_pin"
            aria-label={t('map.explorerPosAria', { name: companionName })}
            role="img"
          >
            <div
              className="explorer-pin-badge"
              style={{
                position: 'relative',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                background: 'var(--color-surface)',
              }}
            >
              {headIconState.previousUrl && !effectiveReducedMotion && (
                <img
                  src={headIconState.previousUrl}
                  alt=""
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    userSelect: 'none',
                    imageRendering: 'auto',
                  }}
                  draggable={false}
                />
              )}
              {headIconState.url ? (
                <img
                  src={headIconState.url}
                  alt={t('map.explorerPosAria', { name: companionName })}
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    userSelect: 'none',
                    imageRendering: 'auto',
                    opacity: !effectiveReducedMotion && headIconState.crossFading ? 0 : 1,
                    transition: effectiveReducedMotion ? 'none' : 'opacity 200ms ease',
                  }}
                  draggable={false}
                />
              ) : (
                <span>{companionEmoji}</span>
              )}
            </div>
            <div className="explorer-pin-stem" />
          </div>
        )}
      </div>

      {!effectiveReducedMotion && (
        <style>{`
          @keyframes explorerPinPop {
            0% { transform: scale(0.85); }
            50% { transform: scale(1.05); }
            100% { transform: scale(1); }
          }
        `}</style>
      )}

      {/* Non-blocking Image Load Fallback Banner */}
      {imageStatus === 'error' && (
        <div
          className="map-image-error-banner"
          role="status"
          aria-live="polite"
          data-testid="map_image_error_banner"
        >
          <span className="map-image-error-text">{t('map.imgErrorText')}</span>
          <button
            type="button"
            className="btn btn--primary map-image-retry-btn"
            data-testid="retry_map_image_button"
            onClick={handleRetryImage}
          >
            {t('common.retry')}
          </button>
        </div>
      )}

      {/* Locked Toast Alert */}
      {lockedAlert && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'absolute',
            bottom: '70px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 30,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-surface)',
            color: 'var(--color-on-secondary)',
            border: '2px solid var(--color-secondary-border)',
            fontSize: '0.84rem',
            fontWeight: 700,
            boxShadow: 'var(--shadow-hard)',
          }}
        >
          <LockIcon size={16} />
          <span>{lockedAlert}</span>
        </div>
      )}

      {/* Bottom-Left Map Legend */}
      <div className="map-legend-anchor">
        {showLegend && (
          <div
            className="map-legend-card"
            data-testid="map_legend_card"
            data-lenis-prevent=""
            role="region"
            aria-label={t('map.legendAria')}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '0.8rem' }}>
                {t('map.legendHeading')}
              </strong>
              <button
                type="button"
                aria-label={t('map.legendCloseAria')}
                onClick={() => setShowLegend(false)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '44px',
                  height: '44px',
                  border: 0,
                  borderRadius: '8px',
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'var(--color-text-on-paper)',
                }}
              >
                <CloseIcon size={16} />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="map-node-circle map-node-circle--completed" style={{ width: 20, height: 20, fontSize: 10 }}>✓</span>
              <span>{t('map.legendCompleted')}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="map-node-circle map-node-circle--available" style={{ width: 20, height: 20, fontSize: 10 }}>1</span>
              <span>{t('map.legendAvailable')}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span className="map-node-circle map-node-circle--locked" style={{ width: 20, height: 20 }}><LockIcon size={10} /></span>
              <span style={{ color: 'var(--color-text-muted-on-paper)' }}>{t('map.legendLocked')}</span>
            </div>
            <button
              type="button"
              className="btn btn--secondary"
              style={{ minHeight: '44px', fontSize: '0.8rem', padding: '6px 10px' }}
              data-testid="legend_replay_guide_button"
              onClick={() => {
                setShowLegend(false);
                onReplayGuide();
              }}
            >
              <HelpIcon size={16} />
              <span>{t('map.legendReplayGuide')}</span>
            </button>
          </div>
        )}

        <button
          type="button"
          className="map-legend-btn"
          aria-expanded={showLegend}
          onClick={() => setShowLegend((prev) => !prev)}
        >
          <MapIcon size={16} />
          <span>{t('map.legendBtn')}</span>
        </button>
      </div>

      {/* Bottom-Right Map Control Dock */}
      <div className="map-zoom-dock" role="group" aria-label={t('map.zoomDockAria')}>
        <button
          type="button"
          className="map-dock-btn"
          aria-label={t('map.recenterAria')}
          data-testid="recenter_explorer_button"
          onClick={() =>
            activeLevel && focusMapCoord(activeLevel.posX, activeLevel.posY, Math.max(scale, 1.35))
          }
        >
          <CenterTargetIcon size={18} />
        </button>
        <button
          type="button"
          className="map-dock-btn"
          aria-label={t('map.resetAria')}
          data-testid="reset_map_button"
          onClick={() => {
            setScale(1.0);
            setOffset(clampPan(0, 0, 1.0));
          }}
        >
          <ResetIcon size={18} />
        </button>
        <button
          type="button"
          className="map-dock-btn"
          aria-label={t('map.zoomInAria')}
          data-testid="zoom_in_button"
          onClick={() => applyZoom(1.25)}
        >
          <ZoomInIcon size={18} />
        </button>
        <button
          type="button"
          className="map-dock-btn"
          aria-label={t('map.zoomOutAria')}
          data-testid="zoom_out_button"
          onClick={() => applyZoom(0.8)}
        >
          <ZoomOutIcon size={18} />
        </button>
      </div>
    </div>
  );
}
