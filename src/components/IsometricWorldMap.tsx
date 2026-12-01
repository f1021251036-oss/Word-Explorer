import {
  useCallback,
  useEffect,
  useLayoutEffect,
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
  getLevelNodeCoordPct,
  ISLAND_FOCUS_POINTS,
  MAP_ASPECT_RATIO,
  MAP_DATA_VERSION,
  NATIVE_MAP_HEIGHT,
  NATIVE_MAP_WIDTH,
  pctToNativeX,
  pctToNativeY,
  REGION_BANNER_POSITIONS,
  ROAD_CENTERLINE_POINTS,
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
import {
  CAVE_CRYSTAL_GLOW,
  CIRCLING_GULLS,
  COURTYARD_VISITORS,
  CROSSING_GULLS,
  FISH_JUMPS,
  FISHERMAN_SCENE,
  FOLIAGE_PATCHES,
  ISLAND_SAND_POLYLINE,
  LAGOON_RIPPLES,
  MAP_CLEAN_ARTWORK_SRC,
  MAP_FLAGS,
  MAP_GRID_COLS,
  MAP_GRID_ROWS,
  ROAD_WALKERS,
  SHIP_LANES,
  SHORE_FOAMS,
  SNOW_CLIMBER,
  SNOW_TWINKLES,
  WATER_RIPPLES,
  WATER_SPARKLES,
  WATERFALLS,
} from '../data/mapFx';
import {
  DEFAULT_MAP_FX_GROUP_TOGGLES,
  useMapFxEnabled,
  type MapFxGroupKey,
  type MapFxGroupToggles,
} from '../hooks/useMapFxEnabled';
import {
  ALL_REGION_BOUNDS,
  MapFxLayer,
  MapFxOverRoadLayer,
  computeActiveRegionBounds,
  countActiveAnimatedElements,
  isRegionCellActive,
  regionBoundsEqual,
  type RegionBounds,
} from './MapFxLayer';
import { sampleRoadSection } from '../utils/roadPathLookup';
import { getLocalizedSeasonConfig, useT } from '../i18n/strings';
import { SEASON_THEME_CONFIGS, type SeasonThemeConfig } from '../utils/seasonTheme';

const mapArtworkSrc = MAP_CLEAN_ARTWORK_SRC;
const HEAD_ICON_STORAGE_KEY = 'beastHeadIcon_v1';
let hasLoggedMapBuildStamp = false;
let hasLoggedMissingNodeError = false;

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
  const mapImgRef = useRef<HTMLImageElement>(null);
  const ribbonToggleBtnRef = useRef<HTMLButtonElement>(null);

  // Stage viewport measured synchronously before first paint (never window.innerWidth)
  const [viewport, setViewport] = useState<{ width: number; height: number } | null>(null);
  const [camera, setCamera] = useState<{ scale: number; x: number; y: number }>({
    scale: 1.0,
    x: 0,
    y: 0,
  });
  const cameraRef = useRef(camera);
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
  const [debugForceFx, setDebugForceFx] = useState<boolean | null>(null);
  const [debugGroupToggles, setDebugGroupToggles] = useState<MapFxGroupToggles>(
    DEFAULT_MAP_FX_GROUP_TOGGLES
  );

  // 6 x 4 viewport culling grid bounds (+10% margin), throttled <= 5 Hz during motion
  const [activeRegions, setActiveRegions] = useState<RegionBounds>(ALL_REGION_BOUNDS);
  const activeRegionsRef = useRef<RegionBounds>(ALL_REGION_BOUNDS);
  const viewportRef = useRef<{ width: number; height: number } | null>(viewport);
  viewportRef.current = viewport;
  const regionThrottleLastRef = useRef<number>(0);
  const regionTrailingTimerRef = useRef<number | null>(null);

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
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const hasUserMovedCameraRef = useRef(false);
  const centeredLevelIdRef = useRef<string | null>(null);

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

  // Validate every level has a static coordinate in mapPath.ts (never silent fallback)
  const missingNodeIds = useMemo(
    () => levels.filter((lvl) => !getLevelNodeCoordPct(lvl.id)).map((lvl) => lvl.id),
    [levels]
  );

  useEffect(() => {
    if (!hasLoggedMapBuildStamp) {
      hasLoggedMapBuildStamp = true;
      console.info(
        `[WordExplorer Map] build=${__APP_BUILD_SHA__} (${__APP_BUILD_TIME__}) | data=v${MAP_DATA_VERSION}`
      );
    }
  }, []);

  useEffect(() => {
    if (missingNodeIds.length > 0 && !hasLoggedMissingNodeError) {
      hasLoggedMissingNodeError = true;
      console.error(
        `[WordExplorer Map] Missing static coordinates in src/data/mapPath.ts for levels: ${missingNodeIds.join(', ')}`
      );
    }
  }, [missingNodeIds]);

  const activeLevelNativeCoord = useMemo(() => {
    if (activeLevelId) {
      const coord = getLevelNodeCoordPct(activeLevelId);
      if (coord) {
        return { x: pctToNativeX(coord.x), y: pctToNativeY(coord.y) };
      }
    }
    return { x: NATIVE_MAP_WIDTH / 2, y: NATIVE_MAP_HEIGHT / 2 };
  }, [activeLevelId]);

  const nodeRoadDistances = useMemo(() => {
    const map = new Map<string, number>();
    for (const node of CALIBRATED_LEVEL_COORDINATES) {
      let minD = 999;
      const px = pctToNativeX(node.x);
      const py = pctToNativeY(node.y);
      for (const pt of ROAD_CENTERLINE_POINTS) {
        const cx = pctToNativeX(pt.x);
        const cy = pctToNativeY(pt.y);
        const d = (Math.hypot(px - cx, py - cy) / NATIVE_MAP_WIDTH) * 100;
        if (d < minD) minD = d;
      }
      map.set(node.id, minD);
    }
    return map;
  }, []);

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
  const fxState = useMapFxEnabled({
    reducedMotion: effectiveReducedMotion,
    isMapShown: true,
    isInteracting: isDragging || isZooming,
    debugForceEnabled: debugForceFx,
    groupToggles: isDebugMode ? debugGroupToggles : undefined,
  });

  const activeAnimatedCount = useMemo(
    () => (isDebugMode ? countActiveAnimatedElements(fxState, activeRegions) : 0),
    [activeRegions, fxState, isDebugMode]
  );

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
      if (regionTrailingTimerRef.current !== null) window.clearTimeout(regionTrailingTimerRef.current);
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

  // Check image element status synchronously on mount/retry (visual skeleton only; never affects layout or camera)
  useLayoutEffect(() => {
    const imgEl = mapImgRef.current;
    if (imgEl && imgEl.complete) {
      setImageStatus(imgEl.naturalWidth > 0 ? 'loaded' : 'error');
    } else {
      setImageStatus('loading');
    }
  }, [retryNonce]);

  const handleRetryImage = useCallback(() => {
    setImageStatus('loading');
    setRetryNonce((prev) => prev + 1);
  }, []);

  // Measure map stage synchronously before first paint + observe resize
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewport((prev) => {
          if (prev && Math.abs(prev.width - rect.width) < 0.5 && Math.abs(prev.height - rect.height) < 0.5) {
            return prev;
          }
          return { width: rect.width, height: rect.height };
        });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  const effectiveViewport = viewport ?? { width: NATIVE_MAP_WIDTH, height: NATIVE_MAP_HEIGHT };

  // Compute baseScale = cover scale so the world layer always fully covers the stage viewport
  const baseScale = useMemo(() => {
    const scaleW = effectiveViewport.width / NATIVE_MAP_WIDTH;
    const scaleH = effectiveViewport.height / NATIVE_MAP_HEIGHT;
    return Math.max(scaleW, scaleH);
  }, [effectiveViewport.height, effectiveViewport.width]);

  // Clamp scale between baseScale * 1.0 (no empty space) and baseScale * 3.0
  const minScale = useMemo(() => baseScale * 1.0, [baseScale]);
  const maxScale = useMemo(() => baseScale * 3.0, [baseScale]);

  // Clamp camera so map edges never reveal background
  const clampCameraForViewport = useCallback(
    (rawX: number, rawY: number, targetScale: number, vpWidth: number, vpHeight: number) => {
      const renderedW = NATIVE_MAP_WIDTH * targetScale;
      const renderedH = NATIVE_MAP_HEIGHT * targetScale;
      const minX = vpWidth - renderedW;
      const maxX = 0;
      const minY = vpHeight - renderedH;
      const maxY = 0;
      return {
        x: Math.min(maxX, Math.max(minX, rawX)),
        y: Math.min(maxY, Math.max(minY, rawY)),
      };
    },
    []
  );

  const clampCamera = useCallback(
    (rawX: number, rawY: number, targetScale: number) =>
      clampCameraForViewport(rawX, rawY, targetScale, effectiveViewport.width, effectiveViewport.height),
    [clampCameraForViewport, effectiveViewport.height, effectiveViewport.width]
  );

  const commitActiveRegionBounds = useCallback(
    (camScale: number, camX: number, camY: number) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const next = computeActiveRegionBounds(camScale, camX, camY, vp.width, vp.height);
      if (!regionBoundsEqual(activeRegionsRef.current, next)) {
        activeRegionsRef.current = next;
        setActiveRegions(next);
      }
    },
    []
  );

  const scheduleActiveRegionUpdate = useCallback(
    (camScale: number, camX: number, camY: number, immediate = false) => {
      if (immediate) {
        if (regionTrailingTimerRef.current !== null) {
          window.clearTimeout(regionTrailingTimerRef.current);
          regionTrailingTimerRef.current = null;
        }
        regionThrottleLastRef.current = performance.now();
        commitActiveRegionBounds(camScale, camX, camY);
        return;
      }

      const now = performance.now();
      const elapsed = now - regionThrottleLastRef.current;
      if (elapsed >= 200) {
        if (regionTrailingTimerRef.current !== null) {
          window.clearTimeout(regionTrailingTimerRef.current);
          regionTrailingTimerRef.current = null;
        }
        regionThrottleLastRef.current = now;
        commitActiveRegionBounds(camScale, camX, camY);
      } else if (regionTrailingTimerRef.current === null) {
        regionTrailingTimerRef.current = window.setTimeout(() => {
          regionTrailingTimerRef.current = null;
          regionThrottleLastRef.current = performance.now();
          const c = cameraRef.current;
          commitActiveRegionBounds(c.scale, c.x, c.y);
        }, 200 - elapsed);
      }
    },
    [commitActiveRegionBounds]
  );

  // Immediately sync culling grid whenever resting camera/viewport state settles
  useEffect(() => {
    if (!viewport) return;
    scheduleActiveRegionUpdate(camera.scale, camera.x, camera.y, true);
  }, [camera.scale, camera.x, camera.y, scheduleActiveRegionUpdate, viewport]);

  const MAP_ZOOM_CONSTANTS = useMemo(
    () => ({
      nodeExp: 0.8,
      nodeMin: 0.5,
      nodeMax: 1.35,
      nodeSizeIncrease: 1.2,
      labelExp: 0.45,
      labelMin: 0.8,
      labelMax: 1.25,
      labelSizeIncrease: 1.25,
    }),
    []
  );

  const computeTransformCssVars = useCallback(
    (targetScale: number, currentBaseScale: number, vpWidth: number) => {
      const zoomFactor = targetScale / (currentBaseScale || 1.0);
      const defaultZoom = getDefaultZoomForWidth(vpWidth);
      const zoomRatio = zoomFactor / defaultZoom;
      const nodeScale =
        Math.min(
          Math.max(Math.pow(zoomRatio, MAP_ZOOM_CONSTANTS.nodeExp), MAP_ZOOM_CONSTANTS.nodeMin),
          MAP_ZOOM_CONSTANTS.nodeMax
        ) * MAP_ZOOM_CONSTANTS.nodeSizeIncrease;
      const labelScale =
        Math.min(
          Math.max(Math.pow(zoomRatio, MAP_ZOOM_CONSTANTS.labelExp), MAP_ZOOM_CONSTANTS.labelMin),
          MAP_ZOOM_CONSTANTS.labelMax
        ) * MAP_ZOOM_CONSTANTS.labelSizeIncrease;
      return {
        mapScale: Math.max(0.5, zoomFactor),
        nodeScale,
        labelScale,
      };
    },
    [MAP_ZOOM_CONSTANTS]
  );

  // Directly apply camera transform to DOM (rAF optimized)
  const applyTransform = useCallback(
    (
      nextScale: number,
      nextX: number,
      nextY: number,
      currentBaseScale = baseScale,
      vpWidth = effectiveViewport.width
    ) => {
      cameraRef.current = { scale: nextScale, x: nextX, y: nextY };
      if (!worldTransformRef.current) return;
      const { mapScale, nodeScale, labelScale } = computeTransformCssVars(
        nextScale,
        currentBaseScale,
        vpWidth
      );

      worldTransformRef.current.style.transform = `translate3d(${nextX}px, ${nextY}px, 0) scale(${nextScale})`;
      worldTransformRef.current.style.setProperty('--map-scale', String(mapScale));
      worldTransformRef.current.style.setProperty('--node-scale', String(nodeScale));
      worldTransformRef.current.style.setProperty('--label-scale', String(labelScale));
      scheduleActiveRegionUpdate(nextScale, nextX, nextY, false);
    },
    [baseScale, computeTransformCssVars, effectiveViewport.width, scheduleActiveRegionUpdate]
  );

  const commitCamera = useCallback(
    (nextScale: number, nextX: number, nextY: number) => {
      const nextCam = { scale: nextScale, x: nextX, y: nextY };
      cameraRef.current = nextCam;
      setCamera(nextCam);
      applyTransform(nextScale, nextX, nextY);
    },
    [applyTransform]
  );

  // Smooth camera animation (500ms easeOutCubic)
  const animateCamera = useCallback(
    (
      targetScale: number,
      targetX: number,
      targetY: number,
      duration = 500,
      easing: (t: number) => number = (t) => {
        const t1 = t - 1;
        return t1 * t1 * t1 + 1;
      }
    ) => {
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
        commitCamera(clampedScale, clamped.x, clamped.y);
        return;
      }

      const startScale = cameraRef.current.scale;
      const startX = cameraRef.current.x;
      const startY = cameraRef.current.y;
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const ease = easing(progress);

        const curScale = startScale + (clampedScale - startScale) * ease;
        const curX = startX + (clamped.x - startX) * ease;
        const curY = startY + (clamped.y - startY) * ease;

        applyTransform(curScale, curX, curY);

        if (progress < 1) {
          cameraAnimRafRef.current = window.requestAnimationFrame(step);
        } else {
          cameraAnimRafRef.current = null;
          commitCamera(clampedScale, clamped.x, clamped.y);
        }
      };

      cameraAnimRafRef.current = window.requestAnimationFrame(step);
    },
    [applyTransform, clampCamera, commitCamera, effectiveReducedMotion, maxScale, minScale]
  );

  // Cinematic Fly-To with zoom dip if distance > 60% viewport
  const animateFlyTo = useCallback(
    (mapX: number, mapY: number, customZoomMultiplier?: number, isLocate = false) => {
      const zoom = customZoomMultiplier ?? getDefaultZoomForWidth(effectiveViewport.width);
      const targetScale = Math.min(Math.max(baseScale * zoom, minScale), maxScale);
      const targetX = effectiveViewport.width / 2 - mapX * targetScale;
      const targetY = effectiveViewport.height / 2 - mapY * targetScale;
      const clampedTarget = clampCamera(targetX, targetY, targetScale);

      const curCam = cameraRef.current;
      const dist = Math.hypot(clampedTarget.x - curCam.x, clampedTarget.y - curCam.y);
      const minDim = Math.min(effectiveViewport.width, effectiveViewport.height);

      if (isLocate && !effectiveReducedMotion && dist > 0.6 * minDim) {
        if (cameraAnimRafRef.current !== null) {
          window.cancelAnimationFrame(cameraAnimRafRef.current);
          cameraAnimRafRef.current = null;
        }
        if (inertiaRafRef.current !== null) {
          window.cancelAnimationFrame(inertiaRafRef.current);
          inertiaRafRef.current = null;
        }

        const startScale = curCam.scale;
        const startX = curCam.x;
        const startY = curCam.y;
        const midScale = Math.max(minScale, Math.min(startScale, targetScale) * 0.85);
        const midMapX = startScale > 0 ? (effectiveViewport.width / 2 - startX) / startScale : mapX;
        const midMapY = startScale > 0 ? (effectiveViewport.height / 2 - startY) / startScale : mapY;
        const midX = effectiveViewport.width / 2 - midMapX * midScale;
        const midY = effectiveViewport.height / 2 - midMapY * midScale;
        const clampedMid = clampCamera(midX, midY, midScale);

        const startTime = performance.now();
        const duration = 700;

        const easeOutCubic = (tVal: number) => {
          const t1 = tVal - 1;
          return t1 * t1 * t1 + 1;
        };

        const stepFlyOver = (now: number) => {
          const elapsed = now - startTime;
          const progress = Math.min(1, elapsed / duration);

          let curScale: number;
          let curX: number;
          let curY: number;

          if (progress < 0.5) {
            const p2 = progress * 2;
            const e2 = easeOutCubic(p2);
            curScale = startScale + (midScale - startScale) * e2;
            curX = startX + (clampedMid.x - startX) * e2;
            curY = startY + (clampedMid.y - startY) * e2;
          } else {
            const p2 = (progress - 0.5) * 2;
            const e2 = easeOutCubic(p2);
            curScale = midScale + (targetScale - midScale) * e2;
            curX = clampedMid.x + (clampedTarget.x - clampedMid.x) * e2;
            curY = clampedMid.y + (clampedTarget.y - clampedMid.y) * e2;
          }

          applyTransform(curScale, curX, curY);

          if (progress < 1) {
            cameraAnimRafRef.current = window.requestAnimationFrame(stepFlyOver);
          } else {
            cameraAnimRafRef.current = null;
            commitCamera(targetScale, clampedTarget.x, clampedTarget.y);
          }
        };

        cameraAnimRafRef.current = window.requestAnimationFrame(stepFlyOver);
      } else {
        animateCamera(targetScale, clampedTarget.x, clampedTarget.y, isLocate ? 700 : 500);
      }
    },
    [
      animateCamera,
      applyTransform,
      baseScale,
      clampCamera,
      commitCamera,
      effectiveReducedMotion,
      effectiveViewport.height,
      effectiveViewport.width,
      maxScale,
      minScale,
    ]
  );

  // Center on map native coordinate
  const focusMapCoord = useCallback(
    (mapX: number, mapY: number, customZoomMultiplier?: number, animate = true) => {
      if (animate && !effectiveReducedMotion) {
        animateFlyTo(mapX, mapY, customZoomMultiplier, false);
      } else {
        const zoom = customZoomMultiplier ?? getDefaultZoomForWidth(effectiveViewport.width);
        const targetScale = Math.min(Math.max(baseScale * zoom, minScale), maxScale);
        const targetX = effectiveViewport.width / 2 - mapX * targetScale;
        const targetY = effectiveViewport.height / 2 - mapY * targetScale;
        const clamped = clampCamera(targetX, targetY, targetScale);
        commitCamera(targetScale, clamped.x, clamped.y);
      }
    },
    [
      animateFlyTo,
      baseScale,
      clampCamera,
      commitCamera,
      effectiveReducedMotion,
      effectiveViewport.height,
      effectiveViewport.width,
      maxScale,
      minScale,
    ]
  );

  // Center active level on initial mount, active level change, or viewport resize (uniform across all layouts/sizes)
  useLayoutEffect(() => {
    if (!viewport || !activeLevelId) return;

    if (centeredLevelIdRef.current !== activeLevelId) {
      centeredLevelIdRef.current = activeLevelId;
      hasUserMovedCameraRef.current = false;
    }

    if (!hasUserMovedCameraRef.current) {
      const targetScale = Math.min(
        Math.max(baseScale * getDefaultZoomForWidth(viewport.width), minScale),
        maxScale
      );
      const targetX = viewport.width / 2 - activeLevelNativeCoord.x * targetScale;
      const targetY = viewport.height / 2 - activeLevelNativeCoord.y * targetScale;
      const clamped = clampCameraForViewport(
        targetX,
        targetY,
        targetScale,
        viewport.width,
        viewport.height
      );
      commitCamera(targetScale, clamped.x, clamped.y);
    } else {
      const curCam = cameraRef.current;
      const clampedScale = Math.min(Math.max(curCam.scale, minScale), maxScale);
      const clamped = clampCameraForViewport(
        curCam.x,
        curCam.y,
        clampedScale,
        viewport.width,
        viewport.height
      );
      commitCamera(clampedScale, clamped.x, clamped.y);
    }
  }, [
    activeLevelId,
    activeLevelNativeCoord.x,
    activeLevelNativeCoord.y,
    baseScale,
    clampCameraForViewport,
    commitCamera,
    maxScale,
    minScale,
    viewport,
  ]);

  useEffect(() => {
    if (!lockedAlert) return;
    const timer = window.setTimeout(() => setLockedAlert(null), 2800);
    return () => window.clearTimeout(timer);
  }, [lockedAlert]);

  // Zoom with anchor using smooth animateCamera
  const applyZoom = useCallback(
    (
      factor: number,
      anchorX = effectiveViewport.width / 2,
      anchorY = effectiveViewport.height / 2
    ) => {
      hasUserMovedCameraRef.current = true;
      if (inertiaRafRef.current !== null) {
        window.cancelAnimationFrame(inertiaRafRef.current);
        inertiaRafRef.current = null;
      }
      setIsZooming(true);
      if (zoomTimerRef.current !== null) window.clearTimeout(zoomTimerRef.current);
      zoomTimerRef.current = window.setTimeout(() => {
        setIsZooming(false);
        zoomTimerRef.current = null;
      }, 280);

      const curCam = cameraRef.current;
      const nextScale = Math.min(Math.max(curCam.scale * factor, minScale), maxScale);
      const ratio = nextScale / (curCam.scale || 1);
      const nextX = anchorX - (anchorX - curCam.x) * ratio;
      const nextY = anchorY - (anchorY - curCam.y) * ratio;
      animateCamera(nextScale, nextX, nextY, 280);
    },
    [animateCamera, effectiveViewport.height, effectiveViewport.width, maxScale, minScale]
  );

  // Wheel zoom
  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const rect = containerRef.current?.getBoundingClientRect();
    const anchorX = rect ? event.clientX - rect.left : effectiveViewport.width / 2;
    const anchorY = rect ? event.clientY - rect.top : effectiveViewport.height / 2;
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
        applyZoom(
          factor,
          rect ? midX - rect.left : effectiveViewport.width / 2,
          rect ? midY - rect.top : effectiveViewport.height / 2
        );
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
          hasUserMovedCameraRef.current = true;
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

      const curCam = cameraRef.current;
      const next = clampCamera(curCam.x + dx, curCam.y + dy, curCam.scale);
      applyTransform(curCam.scale, next.x, next.y);
    }
  };

  // Pointer up (Light inertia decay)
  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    activePointers.current.delete(event.pointerId);

    if (activePointers.current.size < 2) {
      lastPinchDist.current = null;
    }

    if (activePointers.current.size === 0) {
      lastDragPoint.current = null;
      setIsDragging(false);

      const curCam = cameraRef.current;
      setCamera(curCam);

      if (pointerStartInfo.current && !pointerStartInfo.current.moved) {
        const elapsed = performance.now() - pointerStartInfo.current.time;
        if (elapsed < 300) {
          const target = event.target as HTMLElement;
          const isInteractive =
            target.closest('button') ||
            target.closest('.map-node-hitbox') ||
            target.closest('.map-region-pill') ||
            target.closest('.map-ribbon-panel') ||
            target.closest('.map-legend-card');

          const rect = containerRef.current?.getBoundingClientRect();
          if (rect && !isInteractive) {
            const tapX = event.clientX - rect.left;
            const tapY = event.clientY - rect.top;

            // Nearest-node hit testing <= 24 screen pixels
            let nearestNode: LevelInfo | null = null;
            let minPixelDist = 24;
            for (const lvl of levels) {
              const coord = getLevelNodeCoordPct(lvl.id);
              if (!coord) continue;
              const screenX = curCam.x + pctToNativeX(coord.x) * curCam.scale;
              const screenY = curCam.y + pctToNativeY(coord.y) * curCam.scale;
              const d = Math.hypot(screenX - tapX, screenY - tapY);
              if (d <= minPixelDist) {
                minPixelDist = d;
                nearestNode = lvl;
              }
            }

            if (nearestNode) {
              if (nearestNode.status === 'LOCKED') {
                setLockedAlert(t('map.lockedLevelToast', { id: nearestNode.id }));
              } else {
                onLevelClick(nearestNode);
              }
            } else {
              // Double tap zoom (1.8x or reset)
              const now = performance.now();
              const lastTap = lastTapRef.current;
              const defaultScale = baseScale * getDefaultZoomForWidth(effectiveViewport.width);
              if (lastTap && now - lastTap.time < 300 && Math.hypot(tapX - lastTap.x, tapY - lastTap.y) < 30) {
                lastTapRef.current = null;
                if (curCam.scale < defaultScale * 1.05) {
                  hasUserMovedCameraRef.current = true;
                  const targetScale = Math.min(maxScale, defaultScale * 1.8);
                  const ratio = targetScale / curCam.scale;
                  const nextX = tapX - (tapX - curCam.x) * ratio;
                  const nextY = tapY - (tapY - curCam.y) * ratio;
                  animateCamera(targetScale, nextX, nextY, 320);
                } else {
                  hasUserMovedCameraRef.current = false;
                  focusMapCoord(
                    activeLevelNativeCoord.x,
                    activeLevelNativeCoord.y,
                    getDefaultZoomForWidth(effectiveViewport.width),
                    true
                  );
                }
              } else {
                lastTapRef.current = { time: now, x: tapX, y: tapY };
              }
            }
          }
        }
      }
      pointerStartInfo.current = null;

      // Trigger inertia if moved and not reduced motion
      const { vx, vy, lastTime } = velocityTracker.current;
      const elapsedSinceMove = performance.now() - lastTime;
      const initialSpeed = Math.hypot(vx, vy);

      if (!effectiveReducedMotion && elapsedSinceMove < 80 && initialSpeed > 0.18) {
        let curVx = vx * 16; // px per frame at 60fps
        let curVy = vy * 16;
        let curX = curCam.x;
        let curY = curCam.y;
        const steadyScale = curCam.scale;

        const decayStep = () => {
          curVx *= 0.92;
          curVy *= 0.92;
          curX += curVx;
          curY += curVy;

          const clamped = clampCamera(curX, curY, steadyScale);
          curX = clamped.x;
          curY = clamped.y;

          applyTransform(steadyScale, curX, curY);

          if (Math.hypot(curVx, curVy) > 0.05) {
            inertiaRafRef.current = window.requestAnimationFrame(decayStep);
          } else {
            inertiaRafRef.current = null;
            commitCamera(steadyScale, clamped.x, clamped.y);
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
    const curCam = cameraRef.current;
    switch (event.key) {
      case 'ArrowUp': {
        event.preventDefault();
        hasUserMovedCameraRef.current = true;
        const next = clampCamera(curCam.x, curCam.y + step, curCam.scale);
        commitCamera(curCam.scale, next.x, next.y);
        break;
      }
      case 'ArrowDown': {
        event.preventDefault();
        hasUserMovedCameraRef.current = true;
        const next = clampCamera(curCam.x, curCam.y - step, curCam.scale);
        commitCamera(curCam.scale, next.x, next.y);
        break;
      }
      case 'ArrowLeft': {
        event.preventDefault();
        hasUserMovedCameraRef.current = true;
        const next = clampCamera(curCam.x + step, curCam.y, curCam.scale);
        commitCamera(curCam.scale, next.x, next.y);
        break;
      }
      case 'ArrowRight': {
        event.preventDefault();
        hasUserMovedCameraRef.current = true;
        const next = clampCamera(curCam.x - step, curCam.y, curCam.scale);
        commitCamera(curCam.scale, next.x, next.y);
        break;
      }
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
        hasUserMovedCameraRef.current = false;
        focusMapCoord(activeLevelNativeCoord.x, activeLevelNativeCoord.y, 1.0, true);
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
        hasUserMovedCameraRef.current = true;
        focusMapCoord(pctToNativeX(focus.x), pctToNativeY(focus.y), undefined, true);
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
      {(() => {
        const { mapScale, nodeScale, labelScale } = computeTransformCssVars(
          camera.scale,
          baseScale,
          effectiveViewport.width
        );
        return (
          <div
            ref={worldTransformRef}
            className={`map-transform-layer ${isDragging || isZooming ? 'is-interacting' : ''}`}
            style={{
              width: `${NATIVE_MAP_WIDTH}px`,
              height: `${NATIVE_MAP_HEIGHT}px`,
              aspectRatio: String(MAP_ASPECT_RATIO),
              transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.scale})`,
              ['--map-scale' as string]: String(mapScale),
              ['--node-scale' as string]: String(nodeScale),
              ['--label-scale' as string]: String(labelScale),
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
          ref={mapImgRef}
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

        {/* Living Map FX Layers 2-5 (under road overlay) */}
        <MapFxLayer fxState={fxState} activeRegions={activeRegions} />

        {/* SVG Trail connecting unlocked levels along the golden road */}
        <svg
          className="map-trail-svg"
          viewBox={`0 0 ${NATIVE_MAP_WIDTH} ${NATIVE_MAP_HEIGHT}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {levels.slice(0, -1).map((curr, i) => {
            const next = levels[i + 1];
            const currCoord = getLevelNodeCoordPct(curr.id);
            const nextCoord = getLevelNodeCoordPct(next.id);
            if (!currCoord || !nextCoord) return null;
            const x1 = pctToNativeX(currCoord.x);
            const y1 = pctToNativeY(currCoord.y);
            const x2 = pctToNativeX(nextCoord.x);
            const y2 = pctToNativeY(nextCoord.y);
            const isOpen = curr.status === 'COMPLETED' || next.status !== 'LOCKED';
            return isOpen ? (
              <g key={`seg-${curr.id}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="var(--color-outline)"
                  strokeOpacity="0.45"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="var(--color-reward-strong)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              <line
                key={`seg-${curr.id}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--color-paper)"
                strokeOpacity="0.75"
                strokeWidth="2.5"
                strokeDasharray="8 6"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        {/* Living Map FX Layers 8-9: Tiny people (8) & birds/leaves (9), strictly under nodes (10) */}
        <MapFxOverRoadLayer
          fxState={fxState}
          seasonId={seasonTheme.id}
          activeRegions={activeRegions}
        />

        {/* Region Banner Pills placed on empty land/water */}
        {EXPLORATION_REGIONS.map((region) => {
          const unlocked = isRegionUnlocked(region.stageNumber);
          const bannerPos = REGION_BANNER_POSITIONS[region.stageNumber];
          if (!bannerPos) return null;

          return (
            <button
              key={`region-${region.stageNumber}`}
              type="button"
              className={`map-region-pill ${!unlocked ? 'is-locked' : ''}`}
              style={{
                left: `${bannerPos.x}%`,
                top: `${bannerPos.y}%`,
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
          const coord = getLevelNodeCoordPct(level.id);
          if (!coord) return null;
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
                left: `${coord.x}%`,
                top: `${coord.y}%`,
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
        {activeLevel &&
          (() => {
            const activeCoord = getLevelNodeCoordPct(activeLevel.id);
            if (!activeCoord) return null;
            return (
              <div
                className="explorer-pin"
                style={{
                  left: `${activeCoord.x}%`,
                  top: `${activeCoord.y}%`,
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
          );
          })()}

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
              {Object.values(ISLAND_FOCUS_POINTS).map((focus) => {
                const fx = pctToNativeX(focus.x);
                const fy = pctToNativeY(focus.y);
                return (
                  <g key={`debug-focus-${focus.stageNumber}`}>
                    <circle cx={fx} cy={fy} r="10" fill="#00FFFF" opacity="0.8" />
                    <text
                      x={fx + 14}
                      y={fy + 4}
                      fill="#FFFFFF"
                      fontSize="14"
                      fontWeight="bold"
                      filter="drop-shadow(0 1px 2px rgba(0,0,0,0.8))"
                    >
                      FOCUS: {focus.name}
                    </text>
                  </g>
                );
              })}
              {Object.values(REGION_BANNER_POSITIONS).map((banner) => {
                const bx = pctToNativeX(banner.x);
                const by = pctToNativeY(banner.y);
                return (
                  <g key={`debug-banner-${banner.stageNumber}`}>
                    <polygon points={`${bx},${by-8} ${bx+8},${by} ${bx},${by+8} ${bx-8},${by}`} fill="#FFD700" stroke="#000" strokeWidth="1" />
                    <text
                      x={bx + 12}
                      y={by + 4}
                      fill="#FFD700"
                      fontSize="12"
                      fontWeight="bold"
                      filter="drop-shadow(0 1px 2px rgba(0,0,0,0.9))"
                    >
                      BANNER: Stage {banner.stageNumber}
                    </text>
                  </g>
                );
              })}
              {CALIBRATED_LEVEL_COORDINATES.map((node) => {
                const nx = pctToNativeX(node.x);
                const ny = pctToNativeY(node.y);
                const dist = nodeRoadDistances.get(node.id) ?? 0;
                return (
                  <g key={`debug-node-${node.id}`}>
                    <circle cx={nx} cy={ny} r="4" fill="#FF4500" />
                    <text
                      x={nx + 8}
                      y={ny - 6}
                      fill="#FFFF00"
                      fontSize="10"
                      fontWeight="bold"
                      filter="drop-shadow(0 1px 2px rgba(0,0,0,0.9))"
                    >
                      {node.id} ({dist.toFixed(2)}%)
                    </text>
                  </g>
                );
              })}
              {/* Step 1 Debug Overlays: Ship lanes, sparkles, ripples, foams */}
              {SHIP_LANES.map((lane) => {
                const x1 = (lane.startXPct / 100) * NATIVE_MAP_WIDTH;
                const y1 = (lane.startYPct / 100) * NATIVE_MAP_HEIGHT;
                const x2 = (lane.endXPct / 100) * NATIVE_MAP_WIDTH;
                const y2 = (lane.endYPct / 100) * NATIVE_MAP_HEIGHT;
                return (
                  <g key={`debug-lane-${lane.id}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#00FFAA"
                      strokeWidth="3"
                      strokeDasharray="8 5"
                    />
                    <circle cx={x1} cy={y1} r="5" fill="#00FFAA" />
                    <circle cx={x2} cy={y2} r="5" fill="#00FFAA" />
                    <text
                      x={(x1 + x2) / 2}
                      y={(y1 + y2) / 2 - 10}
                      fill="#00FFAA"
                      fontSize="12"
                      fontWeight="bold"
                    >
                      {lane.id}
                    </text>
                  </g>
                );
              })}
              {WATER_SPARKLES.map((sp, idx) => (
                <circle
                  key={`debug-sp-${idx}`}
                  cx={(sp.xPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(sp.yPct / 100) * NATIVE_MAP_HEIGHT}
                  r="3"
                  fill="#FFFFFF"
                  stroke="#00AAFF"
                  strokeWidth="1"
                />
              ))}
              {WATER_RIPPLES.map((rp, idx) => (
                <ellipse
                  key={`debug-rp-${idx}`}
                  cx={(rp.xPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(rp.yPct / 100) * NATIVE_MAP_HEIGHT}
                  rx="14"
                  ry="7"
                  fill="none"
                  stroke="#66FFFF"
                  strokeWidth="2"
                />
              ))}
              {SHORE_FOAMS.map((fm, idx) => (
                <circle
                  key={`debug-fm-${idx}`}
                  cx={(fm.xPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(fm.yPct / 100) * NATIVE_MAP_HEIGHT}
                  r="6"
                  fill="none"
                  stroke="#FF66CC"
                  strokeWidth="2"
                />
              ))}

              {/* Step 2 Debug Overlays: 6 x 4 culling grid, sway patches, bird lanes/orbits, walkers, idles, waterfalls */}
              {Array.from({ length: MAP_GRID_ROWS }).map((_, r) =>
                Array.from({ length: MAP_GRID_COLS }).map((__, c) => {
                  const active = isRegionCellActive(activeRegions, c, r);
                  const cw = NATIVE_MAP_WIDTH / MAP_GRID_COLS;
                  const ch = NATIVE_MAP_HEIGHT / MAP_GRID_ROWS;
                  return (
                    <g key={`debug-cell-${c}-${r}`}>
                      <rect
                        x={c * cw}
                        y={r * ch}
                        width={cw}
                        height={ch}
                        fill={active ? 'rgba(0, 255, 170, 0.05)' : 'rgba(255, 60, 60, 0.14)'}
                        stroke={active ? '#00FFAA' : '#FF5555'}
                        strokeWidth="1.5"
                        strokeDasharray="6 4"
                      />
                      <text
                        x={c * cw + 8}
                        y={r * ch + 18}
                        fill={active ? '#00FFAA' : '#FF8888'}
                        fontSize="12"
                        fontWeight="bold"
                      >
                        R({c},{r}) {active ? 'ON' : 'CULLED'}
                      </text>
                    </g>
                  );
                })
              )}

              {FOLIAGE_PATCHES.map((p) => (
                <ellipse
                  key={`debug-fol-${p.id}`}
                  cx={(p.xPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(p.yPct / 100) * NATIVE_MAP_HEIGHT}
                  rx={((p.widthPct / 100) * NATIVE_MAP_WIDTH) / 2}
                  ry={((p.heightPct / 100) * NATIVE_MAP_HEIGHT) / 2}
                  fill="rgba(102, 255, 102, 0.12)"
                  stroke="#66FF66"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
              ))}

              {CROSSING_GULLS.map((g) => (
                <line
                  key={`debug-cg-${g.id}`}
                  x1="0"
                  y1={(g.yPct / 100) * NATIVE_MAP_HEIGHT}
                  x2={NATIVE_MAP_WIDTH}
                  y2={((g.yPct + g.yDriftPct) / 100) * NATIVE_MAP_HEIGHT}
                  stroke="#FFE066"
                  strokeWidth="1.5"
                  strokeDasharray="10 6"
                />
              ))}

              {CIRCLING_GULLS.map((g) => (
                <circle
                  key={`debug-og-${g.id}`}
                  cx={(g.centerXPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(g.centerYPct / 100) * NATIVE_MAP_HEIGHT}
                  r={(g.radiusPct / 100) * NATIVE_MAP_WIDTH}
                  fill="none"
                  stroke="#FFE066"
                  strokeWidth="1.8"
                  strokeDasharray="4 4"
                />
              ))}

              {ROAD_WALKERS.map((w) => {
                const pts: string[] = [];
                for (let s = 0; s <= 12; s++) {
                  const pt = sampleRoadSection(w.sectionIndex, w.minT + ((w.maxT - w.minT) * s) / 12);
                  pts.push(`${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
                }
                return (
                  <polyline
                    key={`debug-walk-${w.id}`}
                    points={pts.join(' ')}
                    fill="none"
                    stroke="#FF77FF"
                    strokeWidth="4"
                    strokeOpacity="0.8"
                  />
                );
              })}

              <polyline
                points={ISLAND_SAND_POLYLINE.map(
                  (p) =>
                    `${((p.xPct / 100) * NATIVE_MAP_WIDTH).toFixed(1)},${((p.yPct / 100) * NATIVE_MAP_HEIGHT).toFixed(1)}`
                ).join(' ')}
                fill="none"
                stroke="#FFAAFF"
                strokeWidth="3"
              />

              <circle
                cx={(FISHERMAN_SCENE.xPct / 100) * NATIVE_MAP_WIDTH}
                cy={(FISHERMAN_SCENE.yPct / 100) * NATIVE_MAP_HEIGHT}
                r="8"
                fill="none"
                stroke="#FF77FF"
                strokeWidth="2"
              />
              {COURTYARD_VISITORS.map((cv) => (
                <ellipse
                  key={`debug-cv-${cv.id}`}
                  cx={(cv.centerXPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(cv.centerYPct / 100) * NATIVE_MAP_HEIGHT}
                  rx={(cv.rxPct / 100) * NATIVE_MAP_WIDTH}
                  ry={(cv.ryPct / 100) * NATIVE_MAP_HEIGHT}
                  fill="none"
                  stroke="#FF77FF"
                  strokeWidth="1.5"
                />
              ))}
              <line
                x1={(SNOW_CLIMBER.startXPct / 100) * NATIVE_MAP_WIDTH}
                y1={(SNOW_CLIMBER.startYPct / 100) * NATIVE_MAP_HEIGHT}
                x2={(SNOW_CLIMBER.endXPct / 100) * NATIVE_MAP_WIDTH}
                y2={(SNOW_CLIMBER.endYPct / 100) * NATIVE_MAP_HEIGHT}
                stroke="#FF77FF"
                strokeWidth="3"
              />

              {WATERFALLS.map((wf) => (
                <rect
                  key={`debug-wf-${wf.id}`}
                  x={((wf.xPct - wf.widthPct / 2) / 100) * NATIVE_MAP_WIDTH}
                  y={(wf.yPct / 100) * NATIVE_MAP_HEIGHT}
                  width={(wf.widthPct / 100) * NATIVE_MAP_WIDTH}
                  height={(wf.heightPct / 100) * NATIVE_MAP_HEIGHT}
                  fill="rgba(68, 221, 255, 0.16)"
                  stroke="#44DDFF"
                  strokeWidth="1.8"
                />
              ))}

              {MAP_FLAGS.map((fl) => (
                <circle
                  key={`debug-flag-${fl.id}`}
                  cx={(fl.xPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(fl.yPct / 100) * NATIVE_MAP_HEIGHT}
                  r="10"
                  fill="none"
                  stroke="#FF9933"
                  strokeWidth="2"
                />
              ))}

              <circle
                cx={(CAVE_CRYSTAL_GLOW.xPct / 100) * NATIVE_MAP_WIDTH}
                cy={(CAVE_CRYSTAL_GLOW.yPct / 100) * NATIVE_MAP_HEIGHT}
                r="14"
                fill="none"
                stroke="#77FFFF"
                strokeWidth="2"
              />

              {SNOW_TWINKLES.map((sn, idx) => (
                <circle
                  key={`debug-sn-${idx}`}
                  cx={(sn.xPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(sn.yPct / 100) * NATIVE_MAP_HEIGHT}
                  r="4"
                  fill="#FFFFFF"
                  stroke="#77DDFF"
                  strokeWidth="1"
                />
              ))}

              {LAGOON_RIPPLES.map((lr, idx) => (
                <ellipse
                  key={`debug-lr-${idx}`}
                  cx={(lr.xPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(lr.yPct / 100) * NATIVE_MAP_HEIGHT}
                  rx="16"
                  ry="8"
                  fill="none"
                  stroke="#44FFEE"
                  strokeWidth="1.5"
                />
              ))}

              {FISH_JUMPS.map((fj) => (
                <circle
                  key={`debug-fj-${fj.id}`}
                  cx={(fj.xPct / 100) * NATIVE_MAP_WIDTH}
                  cy={(fj.yPct / 100) * NATIVE_MAP_HEIGHT}
                  r="12"
                  fill="none"
                  stroke="#FF8844"
                  strokeWidth="2"
                />
              ))}
            </svg>
          </div>
        )}
          </div>
        );
      })()}

      {/* DEV-only FX On/Off, Build Stamp & Per-Group Debug Toolbar (?mapDebug=1) */}
      {isDebugMode && (
        <div
          className="map-debug-toolbar"
          data-testid="map_debug_toolbar"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="map-debug-build-stamp" data-testid="map_debug_build_stamp">
            Build: {__APP_BUILD_SHA__} ({__APP_BUILD_TIME__}) · Data v{MAP_DATA_VERSION}
          </div>
          {missingNodeIds.length > 0 && (
            <div className="map-debug-error" data-testid="map_debug_missing_nodes">
              Missing node coords: {missingNodeIds.join(', ')}
            </div>
          )}
          <div className="map-debug-header">
            <span>
              FX: {fxState.tier.toUpperCase()}
              {fxState.liteReason ? ` (${fxState.liteReason})` : ''}
              {' · '}
              {fxState.animationsRunning ? 'RUN' : 'PAUSED'}
              {' · '}
              Active: {activeAnimatedCount}
            </span>
            <button
              type="button"
              className={`map-debug-toggle-btn ${fxState.tier === 'off' ? 'is-off' : ''}`}
              onClick={() =>
                setDebugForceFx((prev) => (prev === false ? null : false))
              }
            >
              {fxState.tier === 'off' ? 'FX On' : 'FX Off'}
            </button>
          </div>
          <div className="map-debug-group-row">
            {(
              [
                'water',
                'ships',
                'clouds',
                'wind',
                'birds',
                'people',
                'waterfalls',
                'glows',
              ] as MapFxGroupKey[]
            ).map((key) => {
              const on = debugGroupToggles[key];
              return (
                <button
                  key={key}
                  type="button"
                  className={`map-debug-pill ${on ? '' : 'is-off'}`}
                  onClick={() =>
                    setDebugGroupToggles((prev) => ({
                      ...prev,
                      [key]: !prev[key],
                    }))
                  }
                >
                  {key}
                </button>
              );
            })}
          </div>
        </div>
      )}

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
          onClick={() => {
            hasUserMovedCameraRef.current = false;
            focusMapCoord(activeLevelNativeCoord.x, activeLevelNativeCoord.y, undefined, true);
          }}
        >
          <CenterTargetIcon size={18} />
        </button>
        <button
          type="button"
          className="map-dock-btn"
          aria-label={t('map.resetAria')}
          data-testid="reset_map_button"
          onClick={() => {
            hasUserMovedCameraRef.current = false;
            const defZoom = getDefaultZoomForWidth(effectiveViewport.width);
            focusMapCoord(
              activeLevelNativeCoord.x,
              activeLevelNativeCoord.y,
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
          onClick={() => applyZoom(1.35)}
        >
          <ZoomInIcon size={18} />
        </button>
        <button
          type="button"
          className="map-dock-btn"
          aria-label={t('map.zoomOutAria')}
          data-testid="zoom_out_button"
          onClick={() => applyZoom(1 / 1.35)}
        >
          <ZoomOutIcon size={18} />
        </button>
      </div>
    </div>
  );
}
