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
  type ExplorationRegion,
  type LevelInfo,
} from '../data/models';
import {
  CALIBRATED_LEVEL_COORDINATES,
  getDefaultZoomForWidth,
  ISLAND_FOCUS_POINTS,
  NATIVE_MAP_HEIGHT,
  NATIVE_MAP_WIDTH,
  REGION_BANNER_POSITIONS,
  TRACED_ROAD_PATHS,
} from '../data/mapPath';
import {
  CenterTargetIcon,
  ChevronDownIcon,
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
import { getLocalizedSeasonConfig, useT } from '../i18n/strings';
import { SEASON_THEME_CONFIGS, type SeasonThemeConfig } from '../utils/seasonTheme';

const mapArtworkSrc = '/assets/world-map.png';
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
  seasonTheme?: SeasonThemeConfig;
  isRegionUnlocked: (stageNumber: number) => boolean;
  onLevelClick: (level: LevelInfo) => void;
  onRegionClick: (region: ExplorationRegion) => void;
  onReplayGuide: () => void;
  totalStars: number;
  completedCount: number;
}

export function IsometricWorldMap({
  levels,
  activeCompanionId,
  reducedMotion = false,
  seasonTheme = SEASON_THEME_CONFIGS.summer,
  isRegionUnlocked,
  onLevelClick,
  onRegionClick,
  onReplayGuide,
  totalStars,
  completedCount,
}: IsometricWorldMapProps) {
  const { t, lang } = useT();
  const localizedSeasonTheme = getLocalizedSeasonConfig(seasonTheme, lang);

  const containerRef = useRef<HTMLDivElement>(null);
  const worldTransformRef = useRef<HTMLDivElement>(null);
  const ribbonToggleBtnRef = useRef<HTMLButtonElement>(null);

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

  // Job 4: Collapsible Top Panel Ribbon
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isPanelClosing, setIsPanelClosing] = useState(false);
  const panelCloseTimerRef = useRef<number | null>(null);

  // DEV-only debug view via URL parameter ?mapDebug=1
  const isDebugMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.location.search.includes('mapDebug=1');
  }, []);

  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pointerStartInfo = useRef<{
    id: number;
    x: number;
    y: number;
    time: number;
    moved: boolean;
  } | null>(null);

  const lastDragPoint = useRef<{ x: number; y: number } | null>(null);
  const velocityTracker = useRef<{ vx: number; vy: number; lastX: number; lastY: number; lastTime: number }>({
    vx: 0,
    vy: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
  });
  const inertiaRafRef = useRef<number | null>(null);
  const cameraAnimRafRef = useRef<number | null>(null);
  const lastPinchDist = useRef<number | null>(null);
  const zoomTimerRef = useRef<number | null>(null);

  const hasCenteredCameraRef = useRef(false);
  const centeredLevelIdRef = useRef<string | null>(null);
  const centeredDesktopModeRef = useRef<boolean | null>(null);

  // Active level calculation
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

  // Beast Head Icon Handling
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

  useEffect(() => {
    const nextUrl = headIconState.url;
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
      if (panelCloseTimerRef.current !== null) window.clearTimeout(panelCloseTimerRef.current);
      if (inertiaRafRef.current !== null) window.cancelAnimationFrame(inertiaRafRef.current);
      if (cameraAnimRafRef.current !== null) window.cancelAnimationFrame(cameraAnimRafRef.current);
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
        if (!cancelled) commitHeadIcon(activeCompanionId, res.url || null);
      } catch {
        try {
          const { getFallbackBeastHeadSvgDataUrl } = await import('../beasts3d/FallbackBeastSvg');
          const fallback = getFallbackBeastHeadSvgDataUrl(activeCompanionId);
          if (!cancelled) commitHeadIcon(activeCompanionId, fallback || null);
        } catch {
          if (!cancelled) commitHeadIcon(activeCompanionId, null);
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

  // Job 3.12: Asynchronous decoding of new map picture before showing
  useEffect(() => {
    let cancelled = false;
    setImageStatus('loading');
    const img = new Image();
    img.src = `${mapArtworkSrc}${retryNonce ? `?retry=${retryNonce}` : ''}`;
    img.decoding = 'async';
    img
      .decode()
      .then(() => {
        if (!cancelled) setImageStatus('loaded');
      })
      .catch(() => {
        if (!cancelled) {
          // Fallback check if complete
          if (img.complete && img.naturalWidth > 0) {
            setImageStatus('loaded');
          } else {
            setImageStatus('error');
          }
        }
      });
    return () => {
      cancelled = true;
    };
  }, [retryNonce]);

  const handleRetryImage = useCallback(() => {
    setImageStatus('loading');
    setRetryNonce((prev) => prev + 1);
  }, []);

  // Measure stage size via ResizeObserver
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

  // Job 3.3: Compute baseScale = cover scale so the world layer always fully covers the viewport
  const baseScale = useMemo(() => {
    const scaleW = viewport.width / NATIVE_MAP_WIDTH;
    const scaleH = viewport.height / NATIVE_MAP_HEIGHT;
    return Math.max(scaleW, scaleH);
  }, [viewport.height, viewport.width]);

  // Job 3.6: Clamp scale between baseScale * 1.0 (no empty space) and baseScale * 3.0
  const minScale = useMemo(() => baseScale * 1.0, [baseScale]);
  const maxScale = useMemo(() => baseScale * 3.0, [baseScale]);

  // Clamp camera so map edges never reveal background
  const clampCamera = useCallback(
    (rawX: number, rawY: number, targetScale: number) => {
      const renderedW = NATIVE_MAP_WIDTH * targetScale;
      const renderedH = NATIVE_MAP_HEIGHT * targetScale;
      const minX = viewport.width - renderedW;
      const maxX = 0;
      const minY = viewport.height - renderedH;
      const maxY = 0;
      return {
        x: Math.min(maxX, Math.max(minX, rawX)),
        y: Math.min(maxY, Math.max(minY, rawY)),
      };
    },
    [viewport.height, viewport.width]
  );

  // Directly apply camera transform to DOM (rAF optimized)
  const applyTransform = useCallback(
    (nextScale: number, nextX: number, nextY: number) => {
      if (!worldTransformRef.current) return;
      const zoomFactor = nextScale / (baseScale || 1.0);
      worldTransformRef.current.style.transform = `translate3d(${nextX}px, ${nextY}px, 0) scale(${nextScale})`;
      worldTransformRef.current.style.setProperty('--map-scale', String(Math.max(0.5, zoomFactor)));
    },
    [baseScale]
  );

  // Smooth camera animation (Job 3.4, 500ms cubic-bezier)
  const animateCameraTo = useCallback(
    (targetScale: number, targetX: number, targetY: number, duration = 500) => {
      if (cameraAnimRafRef.current !== null) {
        window.cancelAnimationFrame(cameraAnimRafRef.current);
        cameraAnimRafRef.current = null;
      }
      if (inertiaRafRef.current !== null) {
        window.cancelAnimationFrame(inertiaRafRef.current);
        inertiaRafRef.current = null;
      }

      const clampedScale = Math.min(Math.max(targetScale, minScale), maxScale);
      const clamped = clampCamera(targetX, targetY, clampedScale);

      if (effectiveReducedMotion || duration <= 0) {
        setScale(clampedScale);
        setOffset(clamped);
        applyTransform(clampedScale, clamped.x, clamped.y);
        return;
      }

      const startScale = scale;
      const startX = offset.x;
      const startY = offset.y;
      const startTime = performance.now();

      const easeOutCubic = (tVal: number) => {
        const t1 = tVal - 1;
        return t1 * t1 * t1 + 1;
      };

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const ease = easeOutCubic(progress);

        const curScale = startScale + (clampedScale - startScale) * ease;
        const curX = startX + (clamped.x - startX) * ease;
        const curY = startY + (clamped.y - startY) * ease;

        applyTransform(curScale, curX, curY);

        if (progress < 1) {
          cameraAnimRafRef.current = window.requestAnimationFrame(step);
        } else {
          cameraAnimRafRef.current = null;
          setScale(clampedScale);
          setOffset(clamped);
        }
      };

      cameraAnimRafRef.current = window.requestAnimationFrame(step);
    },
    [applyTransform, clampCamera, effectiveReducedMotion, maxScale, minScale, offset.x, offset.y, scale]
  );

  // Center on map native coordinate (mapX, mapY)
  const focusMapCoord = useCallback(
    (mapX: number, mapY: number, customZoomMultiplier?: number, animate = true) => {
      const zoom = customZoomMultiplier ?? getDefaultZoomForWidth(viewport.width);
      const targetScale = Math.min(Math.max(baseScale * zoom, minScale), maxScale);
      const targetX = viewport.width / 2 - mapX * targetScale;
      const targetY = viewport.height / 2 - mapY * targetScale;
      if (animate && !effectiveReducedMotion) {
        animateCameraTo(targetScale, targetX, targetY, 500);
      } else {
        const clamped = clampCamera(targetX, targetY, targetScale);
        setScale(targetScale);
        setOffset(clamped);
        applyTransform(targetScale, clamped.x, clamped.y);
      }
    },
    [animateCameraTo, applyTransform, baseScale, clampCamera, effectiveReducedMotion, maxScale, minScale, viewport.height, viewport.width]
  );

  // Center active level on first measure or active level change (Job 3.4)
  useEffect(() => {
    if (!hasMeasuredViewport || !activeLevel || !activeLevelId) return;
    const isDesktop = viewport.width >= 1024;
    const shouldRecenter =
      !hasCenteredCameraRef.current ||
      centeredLevelIdRef.current !== activeLevelId ||
      centeredDesktopModeRef.current !== isDesktop;

    if (shouldRecenter) {
      hasCenteredCameraRef.current = true;
      centeredLevelIdRef.current = activeLevelId;
      centeredDesktopModeRef.current = isDesktop;
      focusMapCoord(activeLevel.posX, activeLevel.posY, undefined, false);
    } else {
      // Keep user position clamped on resize
      const curClamped = clampCamera(offset.x, offset.y, scale);
      setOffset(curClamped);
      applyTransform(scale, curClamped.x, curClamped.y);
    }
  }, [
    activeLevel,
    activeLevelId,
    applyTransform,
    clampCamera,
    focusMapCoord,
    hasMeasuredViewport,
    offset.x,
    offset.y,
    scale,
    viewport.width,
  ]);

  useEffect(() => {
    if (!lockedAlert) return;
    const timer = window.setTimeout(() => setLockedAlert(null), 2800);
    return () => window.clearTimeout(timer);
  }, [lockedAlert]);

  // Zoom with anchor
  const applyZoom = useCallback(
    (factor: number, anchorX = viewport.width / 2, anchorY = viewport.height / 2) => {
      if (inertiaRafRef.current !== null) {
        window.cancelAnimationFrame(inertiaRafRef.current);
        inertiaRafRef.current = null;
      }
      setIsZooming(true);
      if (zoomTimerRef.current !== null) window.clearTimeout(zoomTimerRef.current);
      zoomTimerRef.current = window.setTimeout(() => {
        setIsZooming(false);
        zoomTimerRef.current = null;
      }, 180);

      const nextScale = Math.min(Math.max(scale * factor, minScale), maxScale);
      const ratio = nextScale / scale;
      const nextX = anchorX - (anchorX - offset.x) * ratio;
      const nextY = anchorY - (anchorY - offset.y) * ratio;
      const clamped = clampCamera(nextX, nextY, nextScale);

      setScale(nextScale);
      setOffset(clamped);
      applyTransform(nextScale, clamped.x, clamped.y);
    },
    [applyTransform, clampCamera, maxScale, minScale, offset.x, offset.y, scale, viewport.height, viewport.width]
  );

  // Wheel zoom
  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    const anchorX = rect ? event.clientX - rect.left : viewport.width / 2;
    const anchorY = rect ? event.clientY - rect.top : viewport.height / 2;
    const factor = event.deltaY < 0 ? 1.15 : 0.87;
    applyZoom(factor, anchorX, anchorY);
  };

  // Pointer down (start pan/pinch)
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest('button') || target.closest('.map-ribbon-panel')) return;

    if (inertiaRafRef.current !== null) {
      window.cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
    if (cameraAnimRafRef.current !== null) {
      window.cancelAnimationFrame(cameraAnimRafRef.current);
      cameraAnimRafRef.current = null;
    }

    try {
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture errors on unsupported devices
    }

    activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (activePointers.current.size === 1) {
      lastDragPoint.current = { x: event.clientX, y: event.clientY };
      pointerStartInfo.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: performance.now(),
        moved: false,
      };
      velocityTracker.current = {
        vx: 0,
        vy: 0,
        lastX: event.clientX,
        lastY: event.clientY,
        lastTime: performance.now(),
      };
      setIsDragging(true);
    } else if (activePointers.current.size === 2) {
      const pts = Array.from(activePointers.current.values());
      lastPinchDist.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  // Pointer move (pan / pinch / track velocity)
  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!activePointers.current.has(event.pointerId)) return;
    activePointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    // Pinch zoom with 2 fingers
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

    // Single finger pan
    if (activePointers.current.size === 1 && lastDragPoint.current) {
      const dx = event.clientX - lastDragPoint.current.x;
      const dy = event.clientY - lastDragPoint.current.y;
      lastDragPoint.current = { x: event.clientX, y: event.clientY };

      // Tap vs Drag threshold: 6px
      if (pointerStartInfo.current) {
        const totalDist = Math.hypot(
          event.clientX - pointerStartInfo.current.x,
          event.clientY - pointerStartInfo.current.y
        );
        if (totalDist > 6) {
          pointerStartInfo.current.moved = true;
        }
      }

      // Track velocity for inertia
      const now = performance.now();
      const dt = Math.max(1, now - velocityTracker.current.lastTime);
      velocityTracker.current.vx = (event.clientX - velocityTracker.current.lastX) / dt;
      velocityTracker.current.vy = (event.clientY - velocityTracker.current.lastY) / dt;
      velocityTracker.current.lastX = event.clientX;
      velocityTracker.current.lastY = event.clientY;
      velocityTracker.current.lastTime = now;

      setOffset((prev) => {
        const next = clampCamera(prev.x + dx, prev.y + dy, scale);
        applyTransform(scale, next.x, next.y);
        return next;
      });
    }
  };

  // Pointer up (Job 3.5: Light inertia decay)
  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    activePointers.current.delete(event.pointerId);

    if (activePointers.current.size < 2) {
      lastPinchDist.current = null;
    }

    if (activePointers.current.size === 0) {
      lastDragPoint.current = null;
      setIsDragging(false);

      // Trigger inertia if moved and not reduced motion
      const { vx, vy, lastTime } = velocityTracker.current;
      const elapsedSinceMove = performance.now() - lastTime;
      const initialSpeed = Math.hypot(vx, vy);

      if (!effectiveReducedMotion && elapsedSinceMove < 80 && initialSpeed > 0.18) {
        let curVx = vx * 16; // px per frame at 60fps
        let curVy = vy * 16;
        let curX = offset.x;
        let curY = offset.y;

        const decayStep = () => {
          curVx *= 0.92;
          curVy *= 0.92;
          curX += curVx;
          curY += curVy;

          const clamped = clampCamera(curX, curY, scale);
          curX = clamped.x;
          curY = clamped.y;

          applyTransform(scale, curX, curY);

          if (Math.hypot(curVx, curVy) > 0.05) {
            inertiaRafRef.current = window.requestAnimationFrame(decayStep);
          } else {
            inertiaRafRef.current = null;
            setOffset(clamped);
          }
        };

        inertiaRafRef.current = window.requestAnimationFrame(decayStep);
      }
    }
  };

  // Handle arrow key panning
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).tagName === 'BUTTON') return;
    const step = 48;
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        setOffset((prev) => {
          const next = clampCamera(prev.x, prev.y + step, scale);
          applyTransform(scale, next.x, next.y);
          return next;
        });
        break;
      case 'ArrowDown':
        event.preventDefault();
        setOffset((prev) => {
          const next = clampCamera(prev.x, prev.y - step, scale);
          applyTransform(scale, next.x, next.y);
          return next;
        });
        break;
      case 'ArrowLeft':
        event.preventDefault();
        setOffset((prev) => {
          const next = clampCamera(prev.x + step, prev.y, scale);
          applyTransform(scale, next.x, next.y);
          return next;
        });
        break;
      case 'ArrowRight':
        event.preventDefault();
        setOffset((prev) => {
          const next = clampCamera(prev.x - step, prev.y, scale);
          applyTransform(scale, next.x, next.y);
          return next;
        });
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
        focusMapCoord(activeLevel?.posX ?? NATIVE_MAP_WIDTH / 2, activeLevel?.posY ?? NATIVE_MAP_HEIGHT / 2, 1.0, true);
        break;
      case 'Escape':
        if (isPanelOpen) {
          event.preventDefault();
          closePanel();
          ribbonToggleBtnRef.current?.focus();
        }
        break;
    }
  };

  // Job 4: Ribbon Panel Toggle & Animations
  const togglePanel = useCallback(() => {
    if (isPanelOpen) {
      closePanel();
    } else {
      setIsPanelClosing(false);
      setIsPanelOpen(true);
    }
  }, [isPanelOpen]);

  const closePanel = useCallback(() => {
    if (panelCloseTimerRef.current !== null) {
      window.clearTimeout(panelCloseTimerRef.current);
    }
    if (effectiveReducedMotion) {
      setIsPanelOpen(false);
      setIsPanelClosing(false);
      return;
    }
    setIsPanelClosing(true);
    panelCloseTimerRef.current = window.setTimeout(() => {
      setIsPanelOpen(false);
      setIsPanelClosing(false);
      panelCloseTimerRef.current = null;
    }, 220);
  }, [effectiveReducedMotion]);

  // Job 4.7: Island tab tap centers camera and auto-closes panel after 400ms
  const handleIslandTabClick = useCallback(
    (stageNumber: number) => {
      const focus = ISLAND_FOCUS_POINTS[stageNumber];
      if (focus) {
        focusMapCoord(focus.pixelX, focus.pixelY, undefined, true);
      }
      if (panelCloseTimerRef.current !== null) {
        window.clearTimeout(panelCloseTimerRef.current);
      }
      panelCloseTimerRef.current = window.setTimeout(() => {
        closePanel();
      }, 400);
    },
    [closePanel, focusMapCoord]
  );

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
      {/* Job 4: Collapsible Top Panel Ribbon Toggle Button */}
      <button
        ref={ribbonToggleBtnRef}
        type="button"
        id="map-ribbon-toggle-btn"
        className="map-ribbon-toggle"
        aria-expanded={isPanelOpen && !isPanelClosing}
        aria-controls="map-ribbon-panel"
        aria-label={
          isPanelOpen && !isPanelClosing ? t('map.hideMenuAria') : t('map.showMenuAria')
        }
        data-testid="map_ribbon_toggle_button"
        onClick={togglePanel}
      >
        <ChevronDownIcon
          size={20}
          className={`map-ribbon-toggle-icon ${
            isPanelOpen && !isPanelClosing ? 'is-open' : ''
          }`}
        />
      </button>

      {/* Job 4: Collapsible Top Panel Ribbon (Starts Closed) */}
      <div
        id="map-ribbon-panel"
        className={`map-ribbon-panel ${
          isPanelOpen && !isPanelClosing ? 'is-open' : ''
        } ${isPanelClosing ? 'is-closing' : ''}`}
        role="region"
        aria-label="Map Navigation & Stats Panel"
        aria-hidden={!isPanelOpen || isPanelClosing}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Child 1: Island Tabs Strip */}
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
                className={`stage-jump-btn ${
                  isCurrent ? 'is-active' : !unlocked ? 'is-locked' : ''
                }`}
                data-testid={`jump_stage_${region.stageNumber}`}
                onClick={() => handleIslandTabClick(region.stageNumber)}
              >
                <span className="stage-jump-emoji" aria-hidden="true">
                  {region.iconEmoji}
                </span>
                <span>{region.shortName}</span>
                {isCurrent && <CompassIcon size={11} />}
                {!unlocked && <LockIcon size={11} />}
              </button>
            );
          })}
        </div>

        {/* Child 2 & 3: Season Badge and Stats Pill in flex row */}
        <div className="map-ribbon-row">
          <div
            className={`map-season-pill ${seasonTheme.isFestive ? 'is-festive' : ''}`}
            data-testid="seasonal_map_badge"
            title={localizedSeasonTheme.mapBannerSubtitle}
          >
            <span aria-hidden="true">{seasonTheme.emoji}</span>
            <span>{localizedSeasonTheme.mapBannerTitle}</span>
          </div>

          <div
            className="map-stats-pill"
            aria-label={t('map.statsAria', { stars: totalStars, completed: completedCount })}
          >
            <span className="map-stats-item">
              <StarIcon size={15} filled className="map-stats-star-icon" />
              <span>{totalStars}</span>
            </span>
            <span className="map-stats-item">🏆 {completedCount}/50</span>
          </div>
        </div>
      </div>

      {/* World Layer: 1672 x 941 Native Dimensions scaled by Camera */}
      <div
        ref={worldTransformRef}
        className={`map-transform-layer ${isDragging || isZooming ? 'is-interacting' : ''}`}
        style={{
          width: `${NATIVE_MAP_WIDTH}px`,
          height: `${NATIVE_MAP_HEIGHT}px`,
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
          // Job 3.8: Counter-scaling CSS variable
          ['--map-scale' as string]: String(scale / (baseScale || 1.0)),
          ['--ui-node-scale' as string]: '1.0',
        }}
      >
        {imageStatus === 'loading' && (
          <div className="map-artwork-skeleton" aria-hidden="true" />
        )}
        {imageStatus === 'error' && (
          <div className="map-artwork-fallback-bg" aria-hidden="true" />
        )}

        <img
          src={`${mapArtworkSrc}${retryNonce ? `?retry=${retryNonce}` : ''}`}
          alt={t('map.imgAlt')}
          className={`map-artwork-img ${imageStatus === 'error' ? 'is-error' : ''}`}
          width={NATIVE_MAP_WIDTH}
          height={NATIVE_MAP_HEIGHT}
          loading="eager"
          decoding="async"
          draggable={false}
          onLoad={() => setImageStatus('loaded')}
          onError={() => setImageStatus('error')}
        />

        {/* SVG Trail connecting unlocked levels along the golden road */}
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
                  strokeOpacity="0.45"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <line
                  x1={curr.posX}
                  y1={curr.posY}
                  x2={next.posX}
                  y2={next.posY}
                  stroke="var(--color-reward-strong)"
                  strokeWidth="3.5"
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
                strokeOpacity="0.75"
                strokeWidth="2.5"
                strokeDasharray="8 6"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Region Banner Pills placed on empty land/water */}
        {EXPLORATION_REGIONS.map((region) => {
          const unlocked = isRegionUnlocked(region.stageNumber);
          const bannerPos = REGION_BANNER_POSITIONS[region.stageNumber];
          const bannerX = bannerPos ? bannerPos.bannerPixelX : region.bannerX;
          const bannerY = bannerPos ? bannerPos.bannerPixelY : region.bannerY;

          return (
            <button
              key={`region-${region.stageNumber}`}
              type="button"
              className={`map-region-pill ${!unlocked ? 'is-locked' : ''}`}
              style={{
                left: `${(bannerX / NATIVE_MAP_WIDTH) * 100}%`,
                top: `${(bannerY / NATIVE_MAP_HEIGHT) * 100}%`,
              }}
              data-testid={`region_banner_${region.name}`}
              aria-label={t('map.regionPillAria', {
                name: region.name,
                status: unlocked
                  ? t('common.unlocked').toLowerCase()
                  : t('common.locked').toLowerCase(),
              })}
              onClick={() => {
                if (pointerStartInfo.current?.moved) return;
                onRegionClick(region);
              }}
            >
              <span className="map-region-emoji" aria-hidden="true">
                {region.iconEmoji}
              </span>
              <span>{region.shortName}</span>
              {!unlocked && <LockIcon size={9} />}
            </button>
          );
        })}

        {/* 50 Calibrated Level Nodes with Counter-Scaling */}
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
                if (pointerStartInfo.current?.moved) return;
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
                  <LockIcon size={12} />
                ) : isMilestone && !isCompleted ? (
                  <FlagIcon size={13} />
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

        {/* Player Companion Marker on Current Level Node */}
        {activeLevel && (
          <div
            className="explorer-pin"
            style={{
              left: `${(activeLevel.posX / NATIVE_MAP_WIDTH) * 100}%`,
              top: `${(activeLevel.posY / NATIVE_MAP_HEIGHT) * 100}%`,
              animation:
                !effectiveReducedMotion && isPopAnimating ? 'explorerPinPop 300ms ease' : undefined,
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

        {/* DEV-Only Debug Overlay (?mapDebug=1) */}
        {isDebugMode && (
          <div
            className="map-debug-layer"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 35,
            }}
          >
            <svg
              viewBox={`0 0 ${NATIVE_MAP_WIDTH} ${NATIVE_MAP_HEIGHT}`}
              style={{ width: '100%', height: '100%' }}
            >
              {TRACED_ROAD_PATHS.map((pathD, idx) => (
                <path
                  key={`debug-path-${idx}`}
                  d={pathD}
                  fill="none"
                  stroke="#FFD700"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
              ))}
              {Object.values(ISLAND_FOCUS_POINTS).map((focus) => (
                <g key={`debug-focus-${focus.stageNumber}`}>
                  <circle cx={focus.pixelX} cy={focus.pixelY} r="10" fill="#00FFFF" opacity="0.8" />
                  <text
                    x={focus.pixelX + 14}
                    y={focus.pixelY + 4}
                    fill="#FFFFFF"
                    fontSize="14"
                    fontWeight="bold"
                    filter="drop-shadow(0 1px 2px rgba(0,0,0,0.8))"
                  >
                    FOCUS: {focus.name}
                  </text>
                </g>
              ))}
              {CALIBRATED_LEVEL_COORDINATES.map((node) => (
                <g key={`debug-node-${node.id}`}>
                  <circle cx={node.pixelX} cy={node.pixelY} r="4" fill="#FF4500" />
                  <text
                    x={node.pixelX + 8}
                    y={node.pixelY - 6}
                    fill="#FFFF00"
                    fontSize="11"
                    fontWeight="bold"
                    filter="drop-shadow(0 1px 2px rgba(0,0,0,0.9))"
                  >
                    {node.id}
                  </text>
                </g>
              ))}
            </svg>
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
            activeLevel && focusMapCoord(activeLevel.posX, activeLevel.posY, undefined, true)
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
            const defZoom = getDefaultZoomForWidth(viewport.width);
            focusMapCoord(
              activeLevel?.posX ?? NATIVE_MAP_WIDTH / 2,
              activeLevel?.posY ?? NATIVE_MAP_HEIGHT / 2,
              defZoom,
              true
            );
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
