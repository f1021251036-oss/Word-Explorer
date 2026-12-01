import { TRACED_ROAD_PATHS } from '../data/mapPath';

export interface RoadPoint {
  x: number;
  y: number;
}

const LUT_SAMPLES = 400;

function parseSvgPolyline(pathD: string): RoadPoint[] {
  const pts: RoadPoint[] = [];
  const regex = /([\d.]+)\s+([\d.]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(pathD)) !== null) {
    const x = Number.parseFloat(match[1]);
    const y = Number.parseFloat(match[2]);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      // Deduplicate consecutive identical points
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(x - prev.x, y - prev.y) > 0.01) {
        pts.push({ x, y });
      }
    }
  }
  return pts;
}

export function buildArcLengthLut(rawPoints: RoadPoint[], sampleCount = LUT_SAMPLES): RoadPoint[] {
  if (rawPoints.length === 0) return [{ x: 0, y: 0 }];
  if (rawPoints.length === 1) return [rawPoints[0]];

  const cumLen = new Float64Array(rawPoints.length);
  for (let i = 1; i < rawPoints.length; i++) {
    cumLen[i] =
      cumLen[i - 1] +
      Math.hypot(rawPoints[i].x - rawPoints[i - 1].x, rawPoints[i].y - rawPoints[i - 1].y);
  }
  const totalLen = cumLen[rawPoints.length - 1];
  if (totalLen <= 0.001) return [rawPoints[0]];

  const lut: RoadPoint[] = new Array(sampleCount);
  let segIdx = 0;
  for (let s = 0; s < sampleCount; s++) {
    const targetDist = (s / (sampleCount - 1)) * totalLen;
    while (segIdx < rawPoints.length - 2 && cumLen[segIdx + 1] < targetDist) {
      segIdx++;
    }
    const segStart = cumLen[segIdx];
    const segEnd = cumLen[segIdx + 1];
    const segLen = segEnd - segStart;
    const localT = segLen > 0.0001 ? (targetDist - segStart) / segLen : 0;
    const a = rawPoints[segIdx];
    const b = rawPoints[segIdx + 1];
    lut[s] = {
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT,
    };
  }
  return lut;
}

export function sampleLut(lut: RoadPoint[], t: number): RoadPoint {
  if (lut.length === 0) return { x: 0, y: 0 };
  if (lut.length === 1) return lut[0];
  const clamped = t <= 0 ? 0 : t >= 1 ? 1 : t;
  const exactIdx = clamped * (lut.length - 1);
  const lo = Math.floor(exactIdx);
  const hi = Math.min(lut.length - 1, lo + 1);
  const frac = exactIdx - lo;
  const a = lut[lo];
  const b = lut[hi];
  return {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
  };
}

export interface RoadSectionLut {
  points: RoadPoint[];
  totalLengthPx: number;
}

/**
 * Precomputed 400-sample uniform arc-length lookup tables for the 5 traced road sections.
 * Built once at module initialization so per-frame animation only interpolates array entries.
 */
export const ROAD_SECTION_LUTS: RoadSectionLut[] = TRACED_ROAD_PATHS.map((pathD) => {
  const raw = parseSvgPolyline(pathD);
  let totalLengthPx = 0;
  for (let i = 1; i < raw.length; i++) {
    totalLengthPx += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
  }
  return {
    points: buildArcLengthLut(raw, LUT_SAMPLES),
    totalLengthPx,
  };
});

export function sampleRoadSection(sectionIndex: number, t: number): RoadPoint {
  const section = ROAD_SECTION_LUTS[sectionIndex] ?? ROAD_SECTION_LUTS[0];
  return sampleLut(section.points, t);
}
