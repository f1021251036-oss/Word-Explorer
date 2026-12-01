import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import {
  AMBIENT_CLOUDS,
  CAVE_CRYSTAL_GLOW,
  CIRCLING_GULLS,
  COURTYARD_VISITORS,
  CROSSING_GULLS,
  FISH_JUMPS,
  FISHERMAN_SCENE,
  FLOCK_GULLS,
  FOLIAGE_PATCHES,
  ISLAND_SAND_POLYLINE,
  LAGOON_RIPPLES,
  MAP_CLEAN_ARTWORK_SRC,
  MAP_FLAGS,
  MAP_GRID_COLS,
  MAP_GRID_ROWS,
  ROAD_WALKERS,
  SAND_STROLLERS,
  SHIP_LANES,
  SHORE_FOAMS,
  SNOW_CLIMBER,
  SNOW_TWINKLES,
  WATER_RIPPLES,
  WATER_SPARKLES,
  WATERFALLS,
  WIND_LEAVES,
  WIND_STREAKS,
  getRegionCell,
  regionKey,
  type GridTagged,
  type WalkerRole,
} from '../data/mapFx';
import { NATIVE_MAP_HEIGHT, NATIVE_MAP_WIDTH } from '../data/mapPath';
import type { MapFxState } from '../hooks/useMapFxEnabled';
import {
  ROAD_SECTION_LUTS,
  buildArcLengthLut,
  sampleLut,
  sampleRoadSection,
} from '../utils/roadPathLookup';
import type { SeasonId } from '../utils/seasonTheme';

export interface RegionBounds {
  colMin: number;
  colMax: number;
  rowMin: number;
  rowMax: number;
}

export const ALL_REGION_BOUNDS: RegionBounds = {
  colMin: 0,
  colMax: MAP_GRID_COLS - 1,
  rowMin: 0,
  rowMax: MAP_GRID_ROWS - 1,
};

export function isRegionCellActive(bounds: RegionBounds, col: number, row: number): boolean {
  return (
    col >= bounds.colMin &&
    col <= bounds.colMax &&
    row >= bounds.rowMin &&
    row <= bounds.rowMax
  );
}

/**
 * Computes which cells of the 6 x 4 culling grid touch the current viewport
 * plus a 10% margin on each edge, clamped to valid grid indices.
 */
export function computeActiveRegionBounds(
  scale: number,
  offsetX: number,
  offsetY: number,
  viewportWidth: number,
  viewportHeight: number
): RegionBounds {
  const safeScale = scale > 0.0001 ? scale : 1;
  const visW = viewportWidth / safeScale;
  const visH = viewportHeight / safeScale;
  const minX = -offsetX / safeScale - visW * 0.1;
  const maxX = -offsetX / safeScale + visW * 1.1;
  const minY = -offsetY / safeScale - visH * 0.1;
  const maxY = -offsetY / safeScale + visH * 1.1;

  const colMin = Math.max(
    0,
    Math.min(MAP_GRID_COLS - 1, Math.floor((minX / NATIVE_MAP_WIDTH) * MAP_GRID_COLS))
  );
  const colMax = Math.max(
    colMin,
    Math.min(MAP_GRID_COLS - 1, Math.floor((maxX / NATIVE_MAP_WIDTH) * MAP_GRID_COLS))
  );
  const rowMin = Math.max(
    0,
    Math.min(MAP_GRID_ROWS - 1, Math.floor((minY / NATIVE_MAP_HEIGHT) * MAP_GRID_ROWS))
  );
  const rowMax = Math.max(
    rowMin,
    Math.min(MAP_GRID_ROWS - 1, Math.floor((maxY / NATIVE_MAP_HEIGHT) * MAP_GRID_ROWS))
  );

  return { colMin, colMax, rowMin, rowMax };
}

export function regionBoundsEqual(a: RegionBounds, b: RegionBounds): boolean {
  return (
    a.colMin === b.colMin &&
    a.colMax === b.colMax &&
    a.rowMin === b.rowMin &&
    a.rowMax === b.rowMax
  );
}

interface GridCellCoord {
  col: number;
  row: number;
  key: string;
}

const GRID_CELLS: GridCellCoord[] = [];
for (let row = 0; row < MAP_GRID_ROWS; row++) {
  for (let col = 0; col < MAP_GRID_COLS; col++) {
    GRID_CELLS.push({ col, row, key: regionKey(col, row) });
  }
}

function groupByRegion<T extends GridTagged>(items: readonly T[]): Record<string, T[]> {
  const grouped: Record<string, T[]> = {};
  for (const cell of GRID_CELLS) {
    grouped[cell.key] = [];
  }
  for (const item of items) {
    const key = regionKey(item.gridCol, item.gridRow);
    if (grouped[key]) grouped[key].push(item);
  }
  return grouped;
}

const FOLIAGE_BY_REGION = groupByRegion(FOLIAGE_PATCHES);
const SPARKLES_BY_REGION = groupByRegion(WATER_SPARKLES);
const RIPPLES_BY_REGION = groupByRegion(WATER_RIPPLES);
const FOAMS_BY_REGION = groupByRegion(SHORE_FOAMS);
const LAGOON_BY_REGION = groupByRegion(LAGOON_RIPPLES);
const WATERFALLS_BY_REGION = groupByRegion(WATERFALLS);
const FLAGS_BY_REGION = groupByRegion(MAP_FLAGS);
const SNOW_BY_REGION = groupByRegion(SNOW_TWINKLES);
const FISH_BY_REGION = groupByRegion(FISH_JUMPS);
const CIRCLING_GULLS_BY_REGION = groupByRegion(CIRCLING_GULLS);

const CRYSTAL_REGION_KEY = regionKey(CAVE_CRYSTAL_GLOW.gridCol, CAVE_CRYSTAL_GLOW.gridRow);

// Precompute Island sand shoreline LUT in native pixels
const SAND_LUT_PX = buildArcLengthLut(
  ISLAND_SAND_POLYLINE.map((p) => ({
    x: (p.xPct / 100) * NATIVE_MAP_WIDTH,
    y: (p.yPct / 100) * NATIVE_MAP_HEIGHT,
  })),
  120
);

const SAND_TOTAL_LEN_PX = (() => {
  let len = 0;
  for (let i = 1; i < ISLAND_SAND_POLYLINE.length; i++) {
    const a = ISLAND_SAND_POLYLINE[i - 1];
    const b = ISLAND_SAND_POLYLINE[i];
    len += Math.hypot(
      ((b.xPct - a.xPct) / 100) * NATIVE_MAP_WIDTH,
      ((b.yPct - a.yPct) / 100) * NATIVE_MAP_HEIGHT
    );
  }
  return Math.max(1, len);
})();

// Precompute grid cell bounding spans for each road walker so we know whether a walker may touch activeRegions
const WALKER_REGION_BOXES = ROAD_WALKERS.map((w) => {
  let colMin = MAP_GRID_COLS - 1;
  let colMax = 0;
  let rowMin = MAP_GRID_ROWS - 1;
  let rowMax = 0;
  const steps = 12;
  for (let i = 0; i <= steps; i++) {
    const t = w.minT + ((w.maxT - w.minT) * i) / steps;
    const pt = sampleRoadSection(w.sectionIndex, t);
    const cell = getRegionCell((pt.x / NATIVE_MAP_WIDTH) * 100, (pt.y / NATIVE_MAP_HEIGHT) * 100);
    if (cell.col < colMin) colMin = cell.col;
    if (cell.col > colMax) colMax = cell.col;
    if (cell.row < rowMin) rowMin = cell.row;
    if (cell.row > rowMax) rowMax = cell.row;
  }
  return { colMin, colMax, rowMin, rowMax };
});

function boxesOverlap(a: RegionBounds, b: RegionBounds): boolean {
  return (
    a.colMin <= b.colMax &&
    a.colMax >= b.colMin &&
    a.rowMin <= b.rowMax &&
    a.rowMax >= b.rowMin
  );
}

function getRowBandActive(bounds: RegionBounds, yPct: number, marginPct = 6): boolean {
  const minCell = getRegionCell(50, Math.max(0, yPct - marginPct));
  const maxCell = getRegionCell(50, Math.min(99.9, yPct + marginPct));
  return bounds.rowMin <= maxCell.row && bounds.rowMax >= minCell.row;
}

function getShipLaneActive(
  bounds: RegionBounds,
  startXPct: number,
  startYPct: number,
  endXPct: number,
  endYPct: number
): boolean {
  const c1 = getRegionCell(startXPct, startYPct);
  const c2 = getRegionCell(endXPct, endYPct);
  return boxesOverlap(bounds, {
    colMin: Math.min(c1.col, c2.col),
    colMax: Math.max(c1.col, c2.col),
    rowMin: Math.min(c1.row, c2.row),
    rowMax: Math.max(c1.row, c2.row),
  });
}

/**
 * Counts how many animated elements are currently active in view (respecting tier & 6x4 region culling).
 */
export function countActiveAnimatedElements(fxState: MapFxState, bounds: RegionBounds): number {
  if (fxState.tier === 'off') return 0;
  let count = 0;
  const isFull = fxState.tier === 'full';

  for (const cell of GRID_CELLS) {
    if (!isRegionCellActive(bounds, cell.col, cell.row)) continue;
    const key = cell.key;

    if (fxState.showFoliage) count += FOLIAGE_BY_REGION[key].length;
    if (fxState.showSparkles) count += SPARKLES_BY_REGION[key].length;
    if (fxState.showRipples) {
      count += RIPPLES_BY_REGION[key].length;
      count += LAGOON_BY_REGION[key].length;
    }
    if (fxState.showFoam) count += FOAMS_BY_REGION[key].length;
    if (fxState.showWaterfalls) {
      for (const wf of WATERFALLS_BY_REGION[key]) {
        count += wf.streakCount + 1 + (wf.rippleYPct !== null ? 1 : 0);
      }
    }
    if (fxState.showFlagAnimation) {
      count += FLAGS_BY_REGION[key].length;
    }
    if (fxState.showGlows) {
      if (key === CRYSTAL_REGION_KEY) count += 1 + CAVE_CRYSTAL_GLOW.sparkles.length;
      count += SNOW_BY_REGION[key].length;
    }
    if (fxState.showFish) {
      count += FISH_BY_REGION[key].length * 3;
    }
    if (fxState.showBirds && isFull) {
      count += CIRCLING_GULLS_BY_REGION[key].length * 3;
    }
    if (fxState.showPeople && isFull) {
      if (key === regionKey(FISHERMAN_SCENE.gridCol, FISHERMAN_SCENE.gridRow)) count += 1;
      for (const st of SAND_STROLLERS) {
        if (regionKey(st.gridCol, st.gridRow) === key) count += 1;
      }
      for (const cv of COURTYARD_VISITORS) {
        if (regionKey(cv.gridCol, cv.gridRow) === key) count += 1;
      }
      if (key === regionKey(SNOW_CLIMBER.gridCol, SNOW_CLIMBER.gridRow)) count += 1;
    }
  }

  if (fxState.showShips) {
    for (const lane of SHIP_LANES) {
      if (
        getShipLaneActive(bounds, lane.startXPct, lane.startYPct, lane.endXPct, lane.endYPct)
      ) {
        count += 5; // mover + flipper + 2 wakes + bobber
      }
    }
  }

  if (fxState.showAmbientClouds) {
    for (const cloud of AMBIENT_CLOUDS) {
      if (getRowBandActive(bounds, cloud.yPct, 8)) count += 2; // cloud + shadow
    }
  }

  if (fxState.showWindFx) {
    for (const leaf of WIND_LEAVES) {
      if (getRowBandActive(bounds, leaf.yPct, 4)) count += 2; // drift + spin
    }
    for (const streak of WIND_STREAKS) {
      if (getRowBandActive(bounds, streak.yPct, 3)) count += 1;
    }
  }

  if (fxState.showBirds) {
    const crossList = isFull ? CROSSING_GULLS : CROSSING_GULLS.slice(0, 4);
    for (const g of crossList) {
      if (getRowBandActive(bounds, g.yPct, 4)) count += 2;
    }
    if (isFull && getRowBandActive(bounds, FLOCK_GULLS.yPct, 4)) {
      count += 1 + FLOCK_GULLS.members.length;
    }
  }

  if (fxState.showPeople) {
    const maxWalkers = isFull ? ROAD_WALKERS.length : 6;
    for (let i = 0; i < maxWalkers; i++) {
      if (boxesOverlap(bounds, WALKER_REGION_BOXES[i])) count += 1;
    }
  }

  return count;
}

interface MapFxLayerProps {
  fxState: MapFxState;
  activeRegions: RegionBounds;
}

/**
 * Layers 2–5 inside .map-transform-layer (under .map-trail-svg at z-index 7).
 */
export function MapFxLayer({ fxState, activeRegions }: MapFxLayerProps) {
  const isPaused = !fxState.animationsRunning;
  const isOff = fxState.tier === 'off';

  return (
    <div
      className={`map-fx-layer ${isOff ? 'is-off' : ''}`}
      data-fx-paused={isPaused ? 'true' : 'false'}
      data-fx-tier={fxState.tier}
      aria-hidden="true"
    >
      {/* Shared inline SVG defs (zero CSS filter, never display:none) */}
      <svg
        className="map-fx-svg-defs"
        width="0"
        height="0"
        focusable="false"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="map-fx-cloud-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--cloud-light)" />
            <stop offset="62%" stopColor="var(--cloud-light)" />
            <stop offset="100%" stopColor="var(--cloud-shade)" />
          </linearGradient>

          <symbol id="map-fx-cloud-0" viewBox="0 0 220 92">
            <ellipse cx="110" cy="64" rx="88" ry="20" fill="url(#map-fx-cloud-grad)" />
            <circle cx="56" cy="54" r="24" fill="url(#map-fx-cloud-grad)" />
            <circle cx="94" cy="40" r="32" fill="url(#map-fx-cloud-grad)" />
            <circle cx="136" cy="44" r="28" fill="url(#map-fx-cloud-grad)" />
            <circle cx="170" cy="56" r="21" fill="url(#map-fx-cloud-grad)" />
          </symbol>

          <symbol id="map-fx-cloud-1" viewBox="0 0 200 84">
            <ellipse cx="100" cy="58" rx="76" ry="18" fill="url(#map-fx-cloud-grad)" />
            <circle cx="56" cy="50" r="22" fill="url(#map-fx-cloud-grad)" />
            <circle cx="92" cy="36" r="29" fill="url(#map-fx-cloud-grad)" />
            <circle cx="134" cy="44" r="25" fill="url(#map-fx-cloud-grad)" />
            <circle cx="158" cy="54" r="16" fill="url(#map-fx-cloud-grad)" />
          </symbol>

          <symbol id="map-fx-cloud-2" viewBox="0 0 240 86">
            <ellipse cx="120" cy="60" rx="98" ry="17" fill="url(#map-fx-cloud-grad)" />
            <circle cx="50" cy="54" r="20" fill="url(#map-fx-cloud-grad)" />
            <circle cx="86" cy="42" r="27" fill="url(#map-fx-cloud-grad)" />
            <circle cx="126" cy="36" r="30" fill="url(#map-fx-cloud-grad)" />
            <circle cx="166" cy="46" r="23" fill="url(#map-fx-cloud-grad)" />
            <circle cx="196" cy="55" r="17" fill="url(#map-fx-cloud-grad)" />
          </symbol>

          <symbol id="map-fx-cloud-shadow" viewBox="0 0 200 64">
            <ellipse cx="100" cy="32" rx="90" ry="22" fill="var(--cloud-shadow)" />
          </symbol>
        </defs>
      </svg>

      {/* Layer 2: Forests & palms swaying in gentle wind (6 x 4 region culled) */}
      {fxState.showFoliage && (
        <div className="map-fx-sublayer map-fx-sublayer--foliage">
          {GRID_CELLS.map((cell) => {
            const patches = FOLIAGE_BY_REGION[cell.key];
            if (patches.length === 0) return null;
            const active = isRegionCellActive(activeRegions, cell.col, cell.row);
            return (
              <div
                key={`fol-reg-${cell.key}`}
                className="map-fx-region"
                data-region-culled={active ? 'false' : 'true'}
              >
                {patches.map((patch) => {
                  const wPx = (patch.widthPct / 100) * NATIVE_MAP_WIDTH;
                  const hPx = (patch.heightPct / 100) * NATIVE_MAP_HEIGHT;
                  const bgPosX = -((patch.xPct / 100) * NATIVE_MAP_WIDTH - wPx / 2);
                  const bgPosY = -((patch.yPct / 100) * NATIVE_MAP_HEIGHT - hPx / 2);
                  return (
                    <div
                      key={patch.id}
                      className="map-foliage-anchor"
                      style={{
                        left: `${patch.xPct}%`,
                        top: `${patch.yPct}%`,
                        width: `${patch.widthPct}%`,
                        height: `${patch.heightPct}%`,
                      }}
                    >
                      <div
                        className="map-foliage-swayer"
                        style={{
                          backgroundImage: `url(${MAP_CLEAN_ARTWORK_SRC})`,
                          backgroundSize: `${NATIVE_MAP_WIDTH}px ${NATIVE_MAP_HEIGHT}px`,
                          backgroundPosition: `${bgPosX.toFixed(2)}px ${bgPosY.toFixed(2)}px`,
                          animationDuration: `${patch.durationSec}s`,
                          animationDelay: `${patch.delaySec}s`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Layer 3: Sea FX, waterfalls, flags, cave crystal, snow twinkles, lagoon ripples & fish jumps (6 x 4 culled) */}
      <div className="map-fx-sublayer map-fx-sublayer--sea">
        {GRID_CELLS.map((cell) => {
          const active = isRegionCellActive(activeRegions, cell.col, cell.row);
          const foams = fxState.showFoam ? FOAMS_BY_REGION[cell.key] : [];
          const ripples = fxState.showRipples ? RIPPLES_BY_REGION[cell.key] : [];
          const lagoons = fxState.showRipples ? LAGOON_BY_REGION[cell.key] : [];
          const sparkles = fxState.showSparkles ? SPARKLES_BY_REGION[cell.key] : [];
          const waterfalls = fxState.showWaterfalls ? WATERFALLS_BY_REGION[cell.key] : [];
          const flags = FLAGS_BY_REGION[cell.key];
          const hasCrystal = fxState.showGlows && cell.key === CRYSTAL_REGION_KEY;
          const snows = fxState.showGlows ? SNOW_BY_REGION[cell.key] : [];
          const fishes = fxState.showFish ? FISH_BY_REGION[cell.key] : [];

          if (
            foams.length === 0 &&
            ripples.length === 0 &&
            lagoons.length === 0 &&
            sparkles.length === 0 &&
            waterfalls.length === 0 &&
            flags.length === 0 &&
            !hasCrystal &&
            snows.length === 0 &&
            fishes.length === 0
          ) {
            return null;
          }

          return (
            <div
              key={`sea-reg-${cell.key}`}
              className="map-fx-region"
              data-region-culled={active ? 'false' : 'true'}
            >
              {foams.map((foam, idx) => (
                <div
                  key={`foam-${cell.key}-${idx}`}
                  className="map-foam-anchor"
                  style={{
                    left: `${foam.xPct}%`,
                    top: `${foam.yPct}%`,
                    width: `${foam.widthPct}%`,
                    transform: `translate(-50%, -50%) rotate(${foam.angleDeg}deg)`,
                  }}
                >
                  <svg
                    className="map-foam-stroke"
                    viewBox="0 0 40 12"
                    fill="none"
                    style={{
                      animationDuration: `${foam.durationSec}s`,
                      animationDelay: `${foam.delaySec}s`,
                    }}
                  >
                    <path
                      d="M3 8 Q 20 2 37 8"
                      stroke="var(--water-glint)"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              ))}

              {ripples.map((ripple, idx) => (
                <span
                  key={`ripple-${cell.key}-${idx}`}
                  className="map-water-ripple"
                  style={{
                    left: `${ripple.xPct}%`,
                    top: `${ripple.yPct}%`,
                    width: `${ripple.sizePct}%`,
                    animationDuration: `${ripple.durationSec}s`,
                    animationDelay: `${ripple.delaySec}s`,
                  }}
                />
              ))}

              {lagoons.map((ripple, idx) => (
                <span
                  key={`lagoon-${cell.key}-${idx}`}
                  className="map-water-ripple map-water-ripple--lagoon"
                  style={{
                    left: `${ripple.xPct}%`,
                    top: `${ripple.yPct}%`,
                    width: `${ripple.sizePct}%`,
                    animationDuration: `${ripple.durationSec}s`,
                    animationDelay: `${ripple.delaySec}s`,
                  }}
                />
              ))}

              {sparkles.map((sparkle, idx) => (
                <span
                  key={`sparkle-${cell.key}-${idx}`}
                  className={`map-water-sparkle ${
                    sparkle.kind === 'streak'
                      ? 'map-water-sparkle--streak'
                      : 'map-water-sparkle--diamond'
                  }`}
                  style={{
                    left: `${sparkle.xPct}%`,
                    top: `${sparkle.yPct}%`,
                    width: `${sparkle.sizePct}%`,
                    animationDuration: `${sparkle.durationSec}s`,
                    animationDelay: `${sparkle.delaySec}s`,
                  }}
                />
              ))}

              {/* Waterfalls: clipped streak box + mist puff at foot + ripple below */}
              {waterfalls.map((wf) => (
                <div key={wf.id}>
                  <div
                    className="map-waterfall-box"
                    style={{
                      left: `${wf.xPct}%`,
                      top: `${wf.yPct}%`,
                      width: `${wf.widthPct}%`,
                      height: `${wf.heightPct}%`,
                    }}
                  >
                    {Array.from({ length: wf.streakCount }).map((_, sIdx) => {
                      const leftOffsetPct =
                        wf.streakCount === 3 ? 20 + sIdx * 28 : 14 + sIdx * 23;
                      const stagger = -((sIdx / wf.streakCount) * wf.durationSec).toFixed(2);
                      return (
                        <span
                          key={`${wf.id}-s-${sIdx}`}
                          className="map-waterfall-streak"
                          style={{
                            left: `${leftOffsetPct}%`,
                            animationDuration: `${wf.durationSec}s`,
                            animationDelay: `${stagger}s`,
                          }}
                        />
                      );
                    })}
                  </div>
                  <span
                    className="map-waterfall-mist"
                    style={{
                      left: `${wf.xPct}%`,
                      top: `${wf.mistYPct}%`,
                      width: `${(wf.widthPct * 1.45).toFixed(2)}%`,
                    }}
                  />
                  {wf.rippleYPct !== null && (
                    <span
                      className="map-water-ripple map-waterfall-ripple"
                      style={{
                        left: `${wf.xPct}%`,
                        top: `${wf.rippleYPct}%`,
                        width: `${(wf.widthPct * 1.75).toFixed(2)}%`,
                        animationDuration: `${(wf.durationSec * 2.2).toFixed(2)}s`,
                      }}
                    />
                  )}
                </div>
              ))}

              {/* Rome flag sprite: static in LITE/OFF, fluttering toward WIND_DIR in FULL */}
              {flags.map((flag) => (
                <div
                  key={flag.id}
                  className="map-flag-anchor"
                  style={{
                    left: `${flag.xPct}%`,
                    top: `${flag.yPct}%`,
                    width: `${flag.widthPct}%`,
                    aspectRatio: `${flag.aspectRatio}`,
                  }}
                >
                  <img
                    src={flag.sprite}
                    alt=""
                    className={`map-flag-sprite ${
                      fxState.showFlagAnimation ? 'map-flag-sprite--animated' : ''
                    }`}
                    style={
                      fxState.showFlagAnimation
                        ? {
                            animationDuration: `${flag.durationSec}s`,
                            animationDelay: `${flag.delaySec}s`,
                          }
                        : undefined
                    }
                    draggable={false}
                    decoding="async"
                  />
                </div>
              ))}

              {/* Cave crystal pulse + rising sparkles */}
              {hasCrystal && (
                <div
                  className="map-crystal-anchor"
                  style={{
                    left: `${CAVE_CRYSTAL_GLOW.xPct}%`,
                    top: `${CAVE_CRYSTAL_GLOW.yPct}%`,
                    width: `${CAVE_CRYSTAL_GLOW.sizePct}%`,
                  }}
                >
                  <span
                    className="map-crystal-halo"
                    style={{
                      animationDuration: `${CAVE_CRYSTAL_GLOW.durationSec}s`,
                    }}
                  />
                  {CAVE_CRYSTAL_GLOW.sparkles.map((sp) => (
                    <span
                      key={sp.id}
                      className="map-crystal-sparkle"
                      style={{
                        left: `${50 + sp.dxPct * 16}%`,
                        top: `${50 + sp.dyPct * 12}%`,
                        animationDuration: `${sp.durationSec}s`,
                        animationDelay: `${sp.delaySec}s`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Mountain peak & snow road twinkles */}
              {snows.map((sn, idx) => (
                <span
                  key={`snow-${cell.key}-${idx}`}
                  className="map-snow-twinkle"
                  style={{
                    left: `${sn.xPct}%`,
                    top: `${sn.yPct}%`,
                    width: `${sn.sizePct}%`,
                    animationDuration: `${sn.durationSec}s`,
                    animationDelay: `${sn.delaySec}s`,
                  }}
                />
              ))}

              {/* Open-water jumping fish with entry & exit splash rings */}
              {fishes.map((fish) => (
                <div
                  key={fish.id}
                  className="map-fish-anchor"
                  style={{
                    left: `${fish.xPct}%`,
                    top: `${fish.yPct}%`,
                    width: `${fish.widthPct}%`,
                  }}
                >
                  <span
                    className="map-fish-splash map-fish-splash--exit"
                    style={{
                      animationDuration: `${fish.cycleSec}s`,
                      animationDelay: `${fish.delaySec}s`,
                    }}
                  />
                  <span
                    className="map-fish-splash map-fish-splash--entry"
                    style={{
                      left: fish.dir > 0 ? '135%' : '-35%',
                      animationDuration: `${fish.cycleSec}s`,
                      animationDelay: `${fish.delaySec}s`,
                    }}
                  />
                  <div
                    className="map-fish-arc"
                    style={
                      {
                        '--fish-dir': String(fish.dir),
                        animationDuration: `${fish.cycleSec}s`,
                        animationDelay: `${fish.delaySec}s`,
                      } as CSSProperties
                    }
                  >
                    <svg viewBox="0 0 28 16" className="map-fish-svg">
                      <path
                        d="M5 9 C 10 3, 19 3, 25 8 C 21 12, 11 12, 5 9 Z"
                        fill="var(--mist-light)"
                        stroke="var(--base-700)"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M5 9 L 1 5 L 2 9 L 1 13 Z"
                        fill="var(--mist)"
                        stroke="var(--base-700)"
                        strokeWidth="1"
                      />
                      <path
                        d="M14 5 L 12 2 L 16 4.5 Z"
                        fill="var(--mist)"
                      />
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>

      {/* Layer 4: Ship wakes, then ships (rendered statically when tier is off) */}
      <div className="map-fx-sublayer map-fx-sublayer--ships">
        {fxState.showShips &&
          SHIP_LANES.map((lane) => {
            const laneActive = getShipLaneActive(
              activeRegions,
              lane.startXPct,
              lane.startYPct,
              lane.endXPct,
              lane.endYPct
            );
            const dxPx = ((lane.endXPct - lane.startXPct) / 100) * NATIVE_MAP_WIDTH;
            const dyPx = ((lane.endYPct - lane.startYPct) / 100) * NATIVE_MAP_HEIGHT;
            const dirFwd = dxPx >= 0 ? 1 : -1;
            const dirBack = -dirFwd;
            const roundTripSec = lane.tripSeconds * 2;
            const anchorStyle = {
              left: `${lane.startXPct}%`,
              top: `${lane.startYPct}%`,
              width: `${lane.widthPct}%`,
            } as CSSProperties;
            const moverStyle = {
              animationDuration: `${roundTripSec}s`,
              animationDelay: `${lane.delaySeconds}s`,
              '--ship-dx': `${dxPx.toFixed(1)}px`,
              '--ship-dy': `${dyPx.toFixed(1)}px`,
              '--ship-dir-fwd': String(dirFwd),
              '--ship-dir-back': String(dirBack),
            } as CSSProperties;

            return (
              <div
                key={lane.id}
                className="map-fx-region map-ship-anchor"
                data-region-culled={laneActive ? 'false' : 'true'}
                style={anchorStyle}
              >
                <div className="map-ship-mover" style={moverStyle}>
                  <div
                    className="map-ship-flipper"
                    style={{
                      animationDuration: `${roundTripSec}s`,
                      animationDelay: `${lane.delaySeconds}s`,
                    }}
                  >
                    {!isOff && (
                      <div className="map-ship-wake-group">
                        <span className="map-ship-wake map-ship-wake--a" />
                        <span className="map-ship-wake map-ship-wake--b" />
                      </div>
                    )}
                    <div
                      className="map-ship-bobber"
                      style={{
                        animationDuration: `${lane.bobSeconds}s`,
                        animationDelay: `${lane.delaySeconds * 0.5}s`,
                      }}
                    >
                      <img
                        src={lane.sprite}
                        alt=""
                        className="map-ship-sprite"
                        draggable={false}
                        decoding="async"
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      {/* Layer 5a: Cloud shadows on the water */}
      {fxState.showAmbientClouds && (
        <div className="map-fx-sublayer map-fx-sublayer--cloud-shadows">
          {AMBIENT_CLOUDS.map((cloud) => {
            const bandActive = getRowBandActive(activeRegions, cloud.yPct + cloud.shadowOffsetYPct, 7);
            return (
              <div
                key={`${cloud.id}-shadow`}
                className="map-fx-region"
                data-region-culled={bandActive ? 'false' : 'true'}
              >
                <div
                  className="map-cloud-track"
                  style={{
                    top: `${cloud.yPct + cloud.shadowOffsetYPct}%`,
                    animationDuration: `${cloud.durationSec}s`,
                    animationDelay: `${cloud.delaySec}s`,
                  }}
                >
                  <svg
                    className="map-cloud-shadow-svg"
                    viewBox="0 0 200 64"
                    style={{
                      width: `${(cloud.widthPct * 0.92).toFixed(2)}%`,
                      transform: `translate3d(${cloud.shadowOffsetXPct * 6}%, 0, 0)`,
                      opacity: cloud.shadowOpacity,
                    }}
                  >
                    <use href="#map-fx-cloud-shadow" />
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Layer 5b: Ambient drifting clouds */}
      {fxState.showAmbientClouds && (
        <div className="map-fx-sublayer map-fx-sublayer--clouds">
          {AMBIENT_CLOUDS.map((cloud) => {
            const bandActive = getRowBandActive(activeRegions, cloud.yPct, 7);
            return (
              <div
                key={cloud.id}
                className="map-fx-region"
                data-region-culled={bandActive ? 'false' : 'true'}
              >
                <div
                  className="map-cloud-track"
                  style={{
                    top: `${cloud.yPct}%`,
                    animationDuration: `${cloud.durationSec}s`,
                    animationDelay: `${cloud.delaySec}s`,
                  }}
                >
                  <svg
                    className="map-cloud-body-svg"
                    viewBox={
                      cloud.shape === 0
                        ? '0 0 220 92'
                        : cloud.shape === 1
                          ? '0 0 200 84'
                          : '0 0 240 86'
                    }
                    style={{
                      width: `${cloud.widthPct}%`,
                      opacity: cloud.opacity,
                    }}
                  >
                    <use href={`#map-fx-cloud-${cloud.shape}`} />
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Layer 5c: Translucent wind streaks sweeping L->R */}
      {fxState.showWindFx && (
        <div className="map-fx-sublayer map-fx-sublayer--wind-streaks">
          {WIND_STREAKS.map((streak, idx) => {
            const bandActive = getRowBandActive(activeRegions, streak.yPct, 4);
            const baseLeftPct = 6 + ((idx * 17) % 62);
            return (
              <div
                key={streak.id}
                className="map-fx-region"
                data-region-culled={bandActive ? 'false' : 'true'}
              >
                <svg
                  className="map-wind-streak"
                  viewBox="0 0 180 20"
                  fill="none"
                  style={
                    {
                      left: `${baseLeftPct}%`,
                      top: `${streak.yPct}%`,
                      width: `${streak.widthPct}%`,
                      '--streak-opacity': String(streak.opacity),
                      animationDuration: `${streak.cycleSec}s`,
                      animationDelay: `${streak.delaySec}s`,
                    } as CSSProperties
                  }
                >
                  <path
                    d="M4 11 Q 48 4 92 10 T 174 8"
                    stroke="var(--water-glint)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * Layers 8 & 9: Tiny People + Living Birds + Blowing Leaves/Petals
 * Mounted strictly AFTER .map-trail-svg (z-index 7) and BEFORE .map-node-hitbox (10).
 * ========================================================================== */

function PersonFigureSvg({ role, heightPx }: { role: WalkerRole; heightPx: number }) {
  const widthPx = heightPx * 0.72;
  return (
    <svg
      width={widthPx.toFixed(1)}
      height={heightPx.toFixed(1)}
      viewBox="0 0 14 20"
      className="map-person-svg"
    >
      {/* Soft tiny ground shadow */}
      <ellipse cx="7" cy="18.6" rx="4.2" ry="1.3" fill="var(--ink)" opacity="0.28" />

      {/* Legs */}
      <line x1="5.6" y1="13.5" x2="5.2" y2="18.2" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="8.4" y1="13.5" x2="9.0" y2="18.2" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" />

      {role === 'explorer' && (
        <>
          <rect x="2.6" y="7.6" width="2.4" height="4.8" rx="0.8" fill="var(--bark)" stroke="var(--ink)" strokeWidth="0.7" />
          <rect x="4.6" y="7.2" width="4.8" height="6.8" rx="1.6" fill="var(--terracotta)" stroke="var(--ink)" strokeWidth="0.7" />
          <circle cx="7" cy="4.8" r="2.1" fill="var(--sand)" stroke="var(--ink)" strokeWidth="0.7" />
          <ellipse cx="7" cy="3.5" rx="3.7" ry="0.9" fill="var(--bark-light)" stroke="var(--ink)" strokeWidth="0.6" />
          <path d="M5 3.4 Q 7 1.2 9 3.4 Z" fill="var(--bark)" stroke="var(--ink)" strokeWidth="0.6" />
        </>
      )}

      {role === 'villager' && (
        <>
          <path d="M4.3 7.2 L 9.7 7.2 L 10.3 14.2 L 3.7 14.2 Z" fill="var(--lagoon)" stroke="var(--ink)" strokeWidth="0.7" />
          <circle cx="7" cy="4.7" r="2.2" fill="var(--sand)" stroke="var(--ink)" strokeWidth="0.7" />
          <path d="M4.8 4.1 Q 7 1.8 9.2 4.1 Z" fill="var(--bark)" />
        </>
      )}

      {role === 'traveller' && (
        <>
          <path d="M3.8 6.8 L 10.2 6.8 L 10.8 14.6 L 3.2 14.6 Z" fill="var(--plum)" stroke="var(--ink)" strokeWidth="0.7" />
          <circle cx="7" cy="4.6" r="2.1" fill="var(--sand)" stroke="var(--ink)" strokeWidth="0.7" />
          <path d="M4.5 5.2 Q 7 1.2 9.5 5.2" fill="var(--plum-dark)" stroke="var(--ink)" strokeWidth="0.6" />
          <line x1="11.2" y1="4.5" x2="11.6" y2="18.2" stroke="var(--bark)" strokeWidth="1.1" strokeLinecap="round" />
        </>
      )}

      {role === 'guard' && (
        <>
          <rect x="4.5" y="7.2" width="5" height="6.8" rx="1.2" fill="var(--honey)" stroke="var(--ink)" strokeWidth="0.7" />
          <circle cx="7" cy="4.9" r="2.0" fill="var(--sand)" stroke="var(--ink)" strokeWidth="0.7" />
          <path d="M4.8 4.0 Q 7 1.6 9.2 4.0 Z" fill="var(--mist-light)" stroke="var(--ink)" strokeWidth="0.6" />
          <path d="M6.4 1.8 Q 8.5 0.5 9.8 2.2" stroke="var(--brick)" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <line x1="11.1" y1="2.2" x2="11.1" y2="18.0" stroke="var(--bark)" strokeWidth="1.0" />
        </>
      )}
    </svg>
  );
}

function GullSvg({ className = 'map-gull-svg' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 16" className={className}>
      {/* M-shaped wing silhouette: white body/wings with muted dark-gray wingtips */}
      <path
        d="M1 7.5 Q 8 2.2 16 8.2 Q 24 2.2 31 7.5"
        fill="none"
        stroke="var(--cloud-light)"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M1.2 7.4 L 5.2 5.4 M 26.8 5.4 L 30.8 7.4"
        fill="none"
        stroke="var(--mist-dark)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <ellipse cx="16" cy="8.5" rx="2.8" ry="1.4" fill="var(--cloud-light)" stroke="var(--mist-dark)" strokeWidth="0.6" />
    </svg>
  );
}

function LeafOrPetalSvg({
  isSpring,
  variant,
}: {
  isSpring: boolean;
  variant: 0 | 1 | 2;
}) {
  const fill = isSpring
    ? variant === 1
      ? 'var(--plum-light)'
      : 'var(--terracotta-light)'
    : variant === 1
      ? 'var(--honey)'
      : 'var(--leaf)';

  return (
    <svg viewBox="0 0 14 10" className="map-wind-leaf-svg">
      {isSpring ? (
        <path
          d="M2 5 C 4 1, 10 1, 12 5 C 10 9, 4 9, 2 5 Z"
          fill={fill}
          stroke="var(--plum)"
          strokeOpacity="0.45"
          strokeWidth="0.7"
        />
      ) : (
        <path
          d="M1 5 Q 7 0.5 13 5 Q 7 9.5 1 5 Z"
          fill={fill}
          stroke="var(--ink)"
          strokeOpacity="0.35"
          strokeWidth="0.6"
        />
      )}
    </svg>
  );
}

interface WalkerSimState {
  t: number;
  dir: 1 | -1;
  pauseRemaining: number;
  lastWalking: boolean | null;
}

interface MapFxOverRoadLayerProps {
  fxState: MapFxState;
  seasonId: SeasonId;
  activeRegions: RegionBounds;
}

export function MapFxOverRoadLayer({
  fxState,
  seasonId,
  activeRegions,
}: MapFxOverRoadLayerProps) {
  const isPaused = !fxState.animationsRunning;
  const isOff = fxState.tier === 'off';
  const isFull = fxState.tier === 'full';
  const isSpring = seasonId === 'spring';

  const visibleRoadWalkers = useMemo(
    () => (isFull ? ROAD_WALKERS : ROAD_WALKERS.slice(0, 6)),
    [isFull]
  );

  // Refs & persistent simulation state for the ONE shared people ticker
  const roadElRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sandElRefs = useRef<(HTMLDivElement | null)[]>([]);
  const courtyardElRefs = useRef<(HTMLDivElement | null)[]>([]);
  const climberElRef = useRef<HTMLDivElement | null>(null);

  const simRef = useRef<{
    road: WalkerSimState[];
    sand: WalkerSimState[];
    courtyardPhases: number[];
    climber: WalkerSimState;
  } | null>(null);

  if (simRef.current === null) {
    simRef.current = {
      road: ROAD_WALKERS.map((w) => ({
        t: w.initialT,
        dir: w.initialDir,
        pauseRemaining: 0,
        lastWalking: null,
      })),
      sand: SAND_STROLLERS.map((s) => ({
        t: s.initialT,
        dir: s.initialDir,
        pauseRemaining: 0,
        lastWalking: null,
      })),
      courtyardPhases: COURTYARD_VISITORS.map((c) => c.phaseRad),
      climber: {
        t: 0.25,
        dir: 1,
        pauseRemaining: 0,
        lastWalking: null,
      },
    };
  }

  // Determine whether at least one active visible character overlaps activeRegions
  const hasVisibleWalkerInView = useMemo(() => {
    if (!fxState.showPeople) return false;
    for (let i = 0; i < visibleRoadWalkers.length; i++) {
      if (boxesOverlap(activeRegions, WALKER_REGION_BOXES[i])) return true;
    }
    if (isFull) {
      for (const st of SAND_STROLLERS) {
        if (isRegionCellActive(activeRegions, st.gridCol, st.gridRow)) return true;
      }
      for (const cv of COURTYARD_VISITORS) {
        if (isRegionCellActive(activeRegions, cv.gridCol, cv.gridRow)) return true;
      }
      if (isRegionCellActive(activeRegions, SNOW_CLIMBER.gridCol, SNOW_CLIMBER.gridRow)) {
        return true;
      }
    }
    return false;
  }, [activeRegions, fxState.showPeople, isFull, visibleRoadWalkers]);

  // Helper to apply transform & walking hop in ONE DOM write
  const writePersonTransform = (
    el: HTMLDivElement | null,
    xPx: number,
    yPx: number,
    facing: 1 | -1,
    isWalking: boolean,
    phaseTimeSec: number,
    idxSeed: number,
    prevState?: WalkerSimState
  ) => {
    if (!el) return;
    const hopPx = isWalking ? Math.abs(Math.sin(phaseTimeSec * 12.6 + idxSeed * 1.7)) * -1.15 : 0;
    const tiltDeg = isWalking ? Math.sin(phaseTimeSec * 12.6 + idxSeed * 1.7) * 2.4 : 0;
    el.style.transform = `translate3d(${xPx.toFixed(2)}px, ${(yPx + hopPx).toFixed(2)}px, 0) scaleX(${facing}) rotate(${tiltDeg.toFixed(2)}deg) translate(-50%, -88%)`;
    if (prevState && prevState.lastWalking !== isWalking) {
      prevState.lastWalking = isWalking;
      el.dataset.walking = isWalking ? 'true' : 'false';
    }
  };

  // Sync initial transforms cleanly on mount / tier toggle so paused people stand accurately on path
  useEffect(() => {
    const sim = simRef.current;
    if (!sim || !fxState.showPeople) return;

    visibleRoadWalkers.forEach((spec, idx) => {
      const st = sim.road[idx];
      const pt = sampleRoadSection(spec.sectionIndex, st.t);
      const nextPt = sampleRoadSection(
        spec.sectionIndex,
        Math.min(1, Math.max(0, st.t + st.dir * 0.008))
      );
      const facing: 1 | -1 = nextPt.x >= pt.x ? 1 : -1;
      writePersonTransform(
        roadElRefs.current[idx],
        pt.x,
        pt.y,
        facing,
        st.pauseRemaining <= 0,
        0,
        idx,
        st
      );
    });

    if (isFull) {
      SAND_STROLLERS.forEach((_spec, idx) => {
        const st = sim.sand[idx];
        const pt = sampleLut(SAND_LUT_PX, st.t);
        const nextPt = sampleLut(SAND_LUT_PX, Math.min(1, Math.max(0, st.t + st.dir * 0.02)));
        const facing: 1 | -1 = nextPt.x >= pt.x ? 1 : -1;
        writePersonTransform(
          sandElRefs.current[idx],
          pt.x,
          pt.y,
          facing,
          st.pauseRemaining <= 0,
          0,
          idx + 20,
          st
        );
      });

      COURTYARD_VISITORS.forEach((spec, idx) => {
        const phase = sim.courtyardPhases[idx];
        const xPx = ((spec.centerXPct + Math.cos(phase) * spec.rxPct) / 100) * NATIVE_MAP_WIDTH;
        const yPx = ((spec.centerYPct + Math.sin(phase) * spec.ryPct) / 100) * NATIVE_MAP_HEIGHT;
        const facing: 1 | -1 = -Math.sin(phase) >= 0 ? 1 : -1;
        writePersonTransform(
          courtyardElRefs.current[idx],
          xPx,
          yPx,
          facing,
          true,
          0,
          idx + 30
        );
      });

      const climber = sim.climber;
      const cxPct =
        SNOW_CLIMBER.startXPct + (SNOW_CLIMBER.endXPct - SNOW_CLIMBER.startXPct) * climber.t;
      const cyPct =
        SNOW_CLIMBER.startYPct + (SNOW_CLIMBER.endYPct - SNOW_CLIMBER.startYPct) * climber.t;
      const facing: 1 | -1 =
        (SNOW_CLIMBER.endXPct - SNOW_CLIMBER.startXPct) * climber.dir >= 0 ? 1 : -1;
      writePersonTransform(
        climberElRef.current,
        (cxPct / 100) * NATIVE_MAP_WIDTH,
        (cyPct / 100) * NATIVE_MAP_HEIGHT,
        facing,
        climber.pauseRemaining <= 0,
        0,
        40,
        climber
      );
    }
  }, [fxState.showPeople, isFull, visibleRoadWalkers]);

  // ONE shared requestAnimationFrame ticker for all walking people (G9, G10, G11, G12)
  useEffect(() => {
    if (!fxState.animationsRunning || !fxState.showPeople || !hasVisibleWalkerInView) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsedSec = 0;
    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;
      elapsedSec += dt;

      const sim = simRef.current;
      if (sim) {
        // 1. Road walkers
        for (let i = 0; i < visibleRoadWalkers.length; i++) {
          if (!boxesOverlap(activeRegions, WALKER_REGION_BOXES[i])) continue;
          const spec = visibleRoadWalkers[i];
          const st = sim.road[i];
          if (st.pauseRemaining > 0) {
            st.pauseRemaining = Math.max(0, st.pauseRemaining - dt);
            if (st.pauseRemaining === 0) {
              st.dir = st.dir === 1 ? -1 : 1;
            }
          } else {
            const speedPx = (spec.speedPctPerSec / 100) * NATIVE_MAP_WIDTH;
            const totalLenPx = ROAD_SECTION_LUTS[spec.sectionIndex]?.totalLengthPx || 1;
            const nextDelta = (speedPx / Math.max(1, totalLenPx)) * dt * st.dir;
            st.t += nextDelta;
            if (st.t >= spec.maxT) {
              st.t = spec.maxT;
              st.pauseRemaining = spec.pauseSec;
            } else if (st.t <= spec.minT) {
              st.t = spec.minT;
              st.pauseRemaining = spec.pauseSec;
            }
          }

          const pt = sampleRoadSection(spec.sectionIndex, st.t);
          const lookT = Math.min(
            spec.maxT,
            Math.max(spec.minT, st.t + st.dir * 0.008)
          );
          const lookPt = sampleRoadSection(spec.sectionIndex, lookT);
          const facing: 1 | -1 = lookPt.x - pt.x >= -0.01 ? (lookPt.x >= pt.x ? 1 : -1) : -1;
          writePersonTransform(
            roadElRefs.current[i],
            pt.x,
            pt.y,
            facing,
            st.pauseRemaining <= 0,
            elapsedSec,
            i,
            st
          );
        }

        // 2. Idle scenes (FULL tier only)
        if (isFull) {
          for (let i = 0; i < SAND_STROLLERS.length; i++) {
            const spec = SAND_STROLLERS[i];
            if (!isRegionCellActive(activeRegions, spec.gridCol, spec.gridRow)) continue;
            const st = sim.sand[i];
            if (st.pauseRemaining > 0) {
              st.pauseRemaining = Math.max(0, st.pauseRemaining - dt);
              if (st.pauseRemaining === 0) {
                st.dir = st.dir === 1 ? -1 : 1;
              }
            } else {
              const speedPx = (spec.speedPctPerSec / 100) * NATIVE_MAP_WIDTH;
              st.t += (speedPx / SAND_TOTAL_LEN_PX) * dt * st.dir;
              if (st.t >= 0.96) {
                st.t = 0.96;
                st.pauseRemaining = spec.pauseSec;
              } else if (st.t <= 0.04) {
                st.t = 0.04;
                st.pauseRemaining = spec.pauseSec;
              }
            }
            const pt = sampleLut(SAND_LUT_PX, st.t);
            const lookPt = sampleLut(SAND_LUT_PX, Math.min(1, Math.max(0, st.t + st.dir * 0.02)));
            const facing: 1 | -1 = lookPt.x >= pt.x ? 1 : -1;
            writePersonTransform(
              sandElRefs.current[i],
              pt.x,
              pt.y,
              facing,
              st.pauseRemaining <= 0,
              elapsedSec,
              i + 20,
              st
            );
          }

          for (let i = 0; i < COURTYARD_VISITORS.length; i++) {
            const spec = COURTYARD_VISITORS[i];
            if (!isRegionCellActive(activeRegions, spec.gridCol, spec.gridRow)) continue;
            sim.courtyardPhases[i] =
              (sim.courtyardPhases[i] + ((Math.PI * 2) / spec.periodSec) * dt) %
              (Math.PI * 2);
            const phase = sim.courtyardPhases[i];
            const xPx =
              ((spec.centerXPct + Math.cos(phase) * spec.rxPct) / 100) * NATIVE_MAP_WIDTH;
            const yPx =
              ((spec.centerYPct + Math.sin(phase) * spec.ryPct) / 100) * NATIVE_MAP_HEIGHT;
            const facing: 1 | -1 = -Math.sin(phase) >= 0 ? 1 : -1;
            writePersonTransform(
              courtyardElRefs.current[i],
              xPx,
              yPx,
              facing,
              true,
              elapsedSec,
              i + 30
            );
          }

          if (isRegionCellActive(activeRegions, SNOW_CLIMBER.gridCol, SNOW_CLIMBER.gridRow)) {
            const st = sim.climber;
            if (st.pauseRemaining > 0) {
              st.pauseRemaining = Math.max(0, st.pauseRemaining - dt);
              if (st.pauseRemaining === 0) {
                st.dir = st.dir === 1 ? -1 : 1;
              }
            } else {
              const spanPx = Math.hypot(
                ((SNOW_CLIMBER.endXPct - SNOW_CLIMBER.startXPct) / 100) * NATIVE_MAP_WIDTH,
                ((SNOW_CLIMBER.endYPct - SNOW_CLIMBER.startYPct) / 100) * NATIVE_MAP_HEIGHT
              );
              const speedPx = (SNOW_CLIMBER.speedPctPerSec / 100) * NATIVE_MAP_WIDTH;
              st.t += (speedPx / Math.max(1, spanPx)) * dt * st.dir;
              if (st.t >= 1) {
                st.t = 1;
                st.pauseRemaining = SNOW_CLIMBER.pauseSec;
              } else if (st.t <= 0) {
                st.t = 0;
                st.pauseRemaining = SNOW_CLIMBER.pauseSec;
              }
            }
            const cxPct =
              SNOW_CLIMBER.startXPct +
              (SNOW_CLIMBER.endXPct - SNOW_CLIMBER.startXPct) * st.t;
            const cyPct =
              SNOW_CLIMBER.startYPct +
              (SNOW_CLIMBER.endYPct - SNOW_CLIMBER.startYPct) * st.t;
            const facing: 1 | -1 =
              (SNOW_CLIMBER.endXPct - SNOW_CLIMBER.startXPct) * st.dir >= 0 ? 1 : -1;
            writePersonTransform(
              climberElRef.current,
              (cxPct / 100) * NATIVE_MAP_WIDTH,
              (cyPct / 100) * NATIVE_MAP_HEIGHT,
              facing,
              st.pauseRemaining <= 0,
              elapsedSec,
              40,
              st
            );
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [
    activeRegions,
    fxState.animationsRunning,
    fxState.showPeople,
    hasVisibleWalkerInView,
    isFull,
    visibleRoadWalkers,
  ]);

  const crossingGullsList = isFull ? CROSSING_GULLS : CROSSING_GULLS.slice(0, 4);

  return (
    <div
      className={`map-fx-over-layer ${isOff ? 'is-off' : ''}`}
      data-fx-paused={isPaused ? 'true' : 'false'}
      data-fx-tier={fxState.tier}
      aria-hidden="true"
    >
      {/* Layer 8: Tiny people on roads & idle island scenes */}
      {fxState.showPeople && (
        <div className="map-fx-sublayer map-fx-sublayer--people">
          {visibleRoadWalkers.map((spec, idx) => {
            const walkerActive = boxesOverlap(activeRegions, WALKER_REGION_BOXES[idx]);
            return (
              <div
                key={spec.id}
                ref={(el) => {
                  roadElRefs.current[idx] = el;
                }}
                className="map-person"
                data-region-culled={walkerActive ? 'false' : 'true'}
              >
                <PersonFigureSvg
                  role={spec.role}
                  heightPx={(spec.heightPct / 100) * NATIVE_MAP_HEIGHT}
                />
              </div>
            );
          })}

          {isFull && (
            <>
              {/* Idle Scene 1: Fisherman on Forest pier with bobbing rod */}
              <div
                className="map-fx-region"
                data-region-culled={
                  isRegionCellActive(
                    activeRegions,
                    FISHERMAN_SCENE.gridCol,
                    FISHERMAN_SCENE.gridRow
                  )
                    ? 'false'
                    : 'true'
                }
              >
                <div
                  className="map-fisherman-anchor"
                  style={{
                    left: `${FISHERMAN_SCENE.xPct}%`,
                    top: `${FISHERMAN_SCENE.yPct}%`,
                  }}
                >
                  <PersonFigureSvg
                    role="villager"
                    heightPx={(FISHERMAN_SCENE.heightPct / 100) * NATIVE_MAP_HEIGHT}
                  />
                  <svg
                    viewBox="0 0 18 16"
                    className="map-fisherman-rod"
                  >
                    <path
                      d="M1 10 L 13 3"
                      stroke="var(--bark)"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                    <line
                      x1="13"
                      y1="3"
                      x2="14"
                      y2="14"
                      stroke="var(--mist-light)"
                      strokeWidth="0.7"
                    />
                    <circle cx="14" cy="14" r="1.2" fill="var(--terracotta)" />
                  </svg>
                </div>
              </div>

              {/* Idle Scene 2: Two sand strollers along Island beach */}
              {SAND_STROLLERS.map((spec, idx) => (
                <div
                  key={spec.id}
                  ref={(el) => {
                    sandElRefs.current[idx] = el;
                  }}
                  className="map-person"
                  data-region-culled={
                    isRegionCellActive(activeRegions, spec.gridCol, spec.gridRow)
                      ? 'false'
                      : 'true'
                  }
                >
                  <PersonFigureSvg
                    role={spec.role}
                    heightPx={(spec.heightPct / 100) * NATIVE_MAP_HEIGHT}
                  />
                </div>
              ))}

              {/* Idle Scene 3: Colosseum courtyard visitors */}
              {COURTYARD_VISITORS.map((spec, idx) => (
                <div
                  key={spec.id}
                  ref={(el) => {
                    courtyardElRefs.current[idx] = el;
                  }}
                  className="map-person"
                  data-region-culled={
                    isRegionCellActive(activeRegions, spec.gridCol, spec.gridRow)
                      ? 'false'
                      : 'true'
                  }
                >
                  <PersonFigureSvg
                    role={spec.role}
                    heightPx={(spec.heightPct / 100) * NATIVE_MAP_HEIGHT}
                  />
                </div>
              ))}

              {/* Idle Scene 4: Slow snow mountain climber */}
              <div
                ref={climberElRef}
                className="map-person"
                data-region-culled={
                  isRegionCellActive(
                    activeRegions,
                    SNOW_CLIMBER.gridCol,
                    SNOW_CLIMBER.gridRow
                  )
                    ? 'false'
                    : 'true'
                }
              >
                <PersonFigureSvg
                  role="traveller"
                  heightPx={(SNOW_CLIMBER.heightPct / 100) * NATIVE_MAP_HEIGHT}
                />
              </div>
            </>
          )}
        </div>
      )}

      {/* Layer 9: Gulls (crossing, circling, flock) & blowing leaves/petals */}
      <div className="map-fx-sublayer map-fx-sublayer--birds-leaves">
        {fxState.showBirds && (
          <>
            {crossingGullsList.map((gull) => {
              const bandActive = getRowBandActive(activeRegions, gull.yPct, 5);
              const dyPx = (gull.yDriftPct / 100) * NATIVE_MAP_HEIGHT;
              return (
                <div
                  key={gull.id}
                  className="map-fx-region"
                  data-region-culled={bandActive ? 'false' : 'true'}
                >
                  <div
                    className={`map-gull-cross ${
                      gull.dir === 1 ? 'map-gull-cross--ltr' : 'map-gull-cross--rtl'
                    }`}
                    style={
                      {
                        top: `${gull.yPct}%`,
                        width: `${gull.widthPct}%`,
                        '--gull-dy': `${dyPx.toFixed(1)}px`,
                        animationDuration: `${gull.cycleSec}s`,
                        animationDelay: `${gull.delaySec}s`,
                      } as CSSProperties
                    }
                  >
                    <div
                      className="map-gull-flapper"
                      style={{
                        animationDelay: `${gull.flapDelaySec}s`,
                      }}
                    >
                      <GullSvg />
                    </div>
                  </div>
                </div>
              );
            })}

            {isFull &&
              CIRCLING_GULLS.map((gull) => {
                const active = isRegionCellActive(activeRegions, gull.gridCol, gull.gridRow);
                const radiusPx = (gull.radiusPct / 100) * NATIVE_MAP_WIDTH;
                return (
                  <div
                    key={gull.id}
                    className="map-fx-region"
                    data-region-culled={active ? 'false' : 'true'}
                  >
                    <div
                      className="map-gull-orbit"
                      style={{
                        left: `${gull.centerXPct}%`,
                        top: `${gull.centerYPct}%`,
                        animationDuration: `${gull.orbitSec}s`,
                        animationDelay: `${gull.delaySec}s`,
                      }}
                    >
                      <div
                        className="map-gull-radius"
                        style={{
                          width: `${((gull.widthPct / 100) * NATIVE_MAP_WIDTH).toFixed(1)}px`,
                          transform: `translate3d(${radiusPx.toFixed(1)}px, 0, 0)`,
                        }}
                      >
                        <div
                          className="map-gull-upright"
                          style={{
                            animationDuration: `${gull.orbitSec}s`,
                            animationDelay: `${gull.delaySec}s`,
                          }}
                        >
                          <div
                            className="map-gull-flapper"
                            style={{
                              animationDelay: `${gull.flapDelaySec}s`,
                            }}
                          >
                            <GullSvg />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

            {isFull && (
              <div
                className="map-fx-region"
                data-region-culled={
                  getRowBandActive(activeRegions, FLOCK_GULLS.yPct, 5) ? 'false' : 'true'
                }
              >
                <div
                  className="map-gull-flock"
                  style={{
                    top: `${FLOCK_GULLS.yPct}%`,
                    animationDuration: `${FLOCK_GULLS.cycleSec}s`,
                    animationDelay: `${FLOCK_GULLS.delaySec}s`,
                  }}
                >
                  {FLOCK_GULLS.members.map((m) => (
                    <div
                      key={m.id}
                      className="map-gull-flock-member"
                      style={{
                        width: `${((m.widthPct / 100) * NATIVE_MAP_WIDTH).toFixed(1)}px`,
                        transform: `translate3d(${((m.dxPct / 100) * NATIVE_MAP_WIDTH).toFixed(1)}px, ${((m.dyPct / 100) * NATIVE_MAP_HEIGHT).toFixed(1)}px, 0)`,
                      }}
                    >
                      <div
                        className="map-gull-flapper"
                        style={{
                          animationDelay: `${m.flapDelaySec}s`,
                        }}
                      >
                        <GullSvg />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Blowing leaves or spring petals (FULL tier, wind enabled) */}
        {fxState.showWindFx &&
          WIND_LEAVES.map((leaf) => {
            const bandActive = getRowBandActive(activeRegions, leaf.yPct, 5);
            return (
              <div
                key={leaf.id}
                className="map-fx-region"
                data-region-culled={bandActive ? 'false' : 'true'}
              >
                <div
                  className="map-wind-leaf-drift"
                  style={
                    {
                      top: `${leaf.yPct}%`,
                      width: `${leaf.sizePct}%`,
                      '--leaf-opacity': String(leaf.opacity),
                      animationDuration: `${leaf.driftSec}s`,
                      animationDelay: `${leaf.delaySec}s`,
                    } as CSSProperties
                  }
                >
                  <div
                    className="map-wind-leaf-spin"
                    style={{
                      animationDuration: `${leaf.spinSec}s`,
                      animationDelay: `${leaf.delaySec * 0.4}s`,
                    }}
                  >
                    <LeafOrPetalSvg isSpring={isSpring} variant={leaf.variant} />
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

