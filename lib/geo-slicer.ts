import { geoAzimuthalEqualArea, geoArea, geoCentroid, geoDistance, geoPath, type GeoProjection } from 'd3-geo';
import * as topojson from 'topojson-client';
import countriesAtlas from 'world-atlas/countries-50m.json';
import { CountryRecord, ComparisonMatch, findComparisonCountry } from './countries-data';
import { CAPITALS_BY_COUNTRY } from './capitals-data';
import provincesDataRaw from './provinces-data.json';

interface ProvincePoint {
  name: string;
  lng: number;
  lat: number;
}

const PROVINCES_BY_COUNTRY = provincesDataRaw as Record<string, ProvincePoint[]>;

export interface MapTile {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Normalized coordinates [0, 1] inside country bounding box */
  nx: number;
  ny: number;
  regionIndex: number;
  /** Tile pour time in seconds (set only for tiles that pour) */
  pourStartSec: number;
  pourEndSec: number;
  /** Exact interior destination tile index inside Target country */
  targetTileIdx: number;
}

export interface TargetTile {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Rank from bottom (0 = bottom-most, 1 = top-most) */
  fillRank: number;
  /** Vertical pixel coordinate relative to target bottom */
  relYFromBottom: number;
}

export interface RegionSegment {
  index: number;
  label: string;
  tileCount: number;
  startSec: number;
  endSec: number;
  startPct: number;
  endPct: number;
  isOneLeftPause?: boolean;
}

export interface ProjectedCountry {
  record: CountryRecord;
  pathStr: string;
  bounds: { x: number; y: number; w: number; h: number };
  center: { x: number; y: number };
  capital?: { name: string; x: number; y: number } | null;
}

export interface TimelineKeyframeFractions {
  pourStart: number;
  pourEnd: number;
  verdictStart: number;
  punchlineStart: number;
  endCardStart: number;
  tickerStart: number;
  tickerEnd: number;
}

export function getDefaultKeyframeFractions(
  baseDuration: number,
  includeEndCard: boolean
): TimelineKeyframeFractions {
  const safeBase = Math.max(5, baseDuration);
  const defaultTickerStartSec = safeBase <= 10 ? safeBase * 0.3 : 5.0;
  const endCardFrac = includeEndCard ? 22.0 / 24 : 1.0;
  const defaultTickerEndSec = Math.max(
    defaultTickerStartSec + 1.0,
    (includeEndCard ? endCardFrac * safeBase : safeBase) - 0.35
  );

  return {
    pourStart: 1.2 / 24,
    pourEnd: (includeEndCard ? 16.2 : 17.5) / 24,
    verdictStart: (includeEndCard ? 17.4 : 18.8) / 24,
    punchlineStart: (includeEndCard ? 19.3 : 20.8) / 24,
    endCardStart: 22.0 / 24,
    tickerStart: Math.min(0.85, defaultTickerStartSec / safeBase),
    tickerEnd: Math.min(0.98, defaultTickerEndSec / safeBase),
  };
}

export function resolveTimelineSeconds(
  baseDuration: number,
  includeEndCard: boolean,
  custom?: Partial<TimelineKeyframeFractions> | null
) {
  const safeBase = Math.max(5, baseDuration);
  const defaults = getDefaultKeyframeFractions(safeBase, includeEndCard);
  const f: TimelineKeyframeFractions = {
    pourStart: custom?.pourStart ?? defaults.pourStart,
    pourEnd: custom?.pourEnd ?? defaults.pourEnd,
    verdictStart: custom?.verdictStart ?? defaults.verdictStart,
    punchlineStart: custom?.punchlineStart ?? defaults.punchlineStart,
    endCardStart: custom?.endCardStart ?? defaults.endCardStart,
    tickerStart: custom?.tickerStart ?? defaults.tickerStart,
    tickerEnd: custom?.tickerEnd ?? defaults.tickerEnd,
  };

  const minHook = Math.min(0.4, safeBase * 0.05);
  const minPourSpan = Math.max(0.9, safeBase * 0.16);
  const minVerdictGap = Math.max(0.25, safeBase * 0.025);
  const minPunchGap = Math.max(0.35, safeBase * 0.04);
  const minEndGap = includeEndCard ? Math.max(0.4, safeBase * 0.04) : 0;
  const tailMargin = Math.min(0.5, safeBase * 0.05);

  const maxEndCard = includeEndCard ? safeBase - tailMargin : safeBase;
  const maxPunchline = maxEndCard - (includeEndCard ? minEndGap : Math.min(0.4, safeBase * 0.04));
  const maxVerdict = maxPunchline - minPunchGap;
  const maxPourEnd = maxVerdict - minVerdictGap;
  const maxPourStart = maxPourEnd - minPourSpan;

  const pourStart = Math.max(minHook, Math.min(maxPourStart, f.pourStart * safeBase));
  const pourEnd = Math.max(pourStart + minPourSpan, Math.min(maxPourEnd, f.pourEnd * safeBase));
  const verdictStart = Math.max(
    pourEnd + minVerdictGap,
    Math.min(maxVerdict, f.verdictStart * safeBase)
  );
  const punchlineStart = Math.max(
    verdictStart + minPunchGap,
    Math.min(maxPunchline, f.punchlineStart * safeBase)
  );
  const endCardStart = includeEndCard
    ? Math.max(punchlineStart + minEndGap, Math.min(maxEndCard, f.endCardStart * safeBase))
    : safeBase + 1;

  const minTickerStart = Math.min(0.5, safeBase * 0.06);
  const minTickerSpan = Math.max(0.8, safeBase * 0.1);
  const tickerUpper = includeEndCard
    ? Math.max(minTickerStart + minTickerSpan + 0.1, endCardStart - 0.15)
    : safeBase - 0.15;

  const tickerStart = Math.max(
    minTickerStart,
    Math.min(tickerUpper - minTickerSpan, f.tickerStart * safeBase)
  );
  const tickerEnd = Math.max(
    tickerStart + minTickerSpan,
    Math.min(tickerUpper, f.tickerEnd * safeBase)
  );

  return {
    pourStart: Number(pourStart.toFixed(2)),
    pourEnd: Number(pourEnd.toFixed(2)),
    verdictStart: Number(verdictStart.toFixed(2)),
    punchlineStart: Number(punchlineStart.toFixed(2)),
    endCardStart: Number(endCardStart.toFixed(2)),
    tickerStart: Number(tickerStart.toFixed(2)),
    tickerEnd: Number(tickerEnd.toFixed(2)),
  };
}

export interface ComparisonScene {
  source: ProjectedCountry;
  target: ProjectedCountry;
  sourceTiles: MapTile[];
  targetTiles: TargetTile[];
  regions: RegionSegment[];
  cutoffTileCount: number;
  doesFit: boolean;
  maxFillPct: number;
  leftoverKm2: number;
  comparison: ComparisonMatch;
  /** Bounding circle around the actual leftover geography (or target empty space) */
  highlightCircle: { cx: number; cy: number; r: number };
  /** Key timeline timestamps in seconds */
  timeline: {
    hookEnd: number;
    pourStart: number;
    oneLeftPauseStart: number | null;
    oneLeftPauseEnd: number | null;
    oneLeftLabel: string | null;
    pourEnd: number;
    verdictStart: number;
    punchlineStart: number;
    endCardStart: number;
    tickerStart: number;
    tickerEnd: number;
    baseDuration: number;
    ctaStart: number | null;
    ctaEnd: number | null;
    totalDuration: number;
  };
}

// Cache parsed GeoJSON features from world-atlas
let cachedFeatures: GeoJSON.Feature<GeoJSON.Geometry, { name: string }>[] | null = null;

function getAtlasFeatures() {
  if (!cachedFeatures) {
    const topo = countriesAtlas as unknown as Parameters<typeof topojson.feature>[0];
    const obj = (countriesAtlas as unknown as { objects: { countries: Parameters<typeof topojson.feature>[1] } }).objects.countries;
    const fc = topojson.feature(topo, obj) as unknown as GeoJSON.FeatureCollection<
      GeoJSON.Geometry,
      { name: string }
    >;
    cachedFeatures = fc.features;
  }
  return cachedFeatures;
}

function getMainLandmassFeature(
  record: CountryRecord
): GeoJSON.Feature<GeoJSON.Geometry, { name: string }> {
  const features = getAtlasFeatures();
  const match =
    features.find((f) => f.properties?.name === record.atlasName) ||
    features.find((f) => f.properties?.name?.toLowerCase() === record.name.toLowerCase());

  if (!match) {
    throw new Error(`Geometry not found for ${record.name} (${record.atlasName})`);
  }

  if (!record.filterOverseas || match.geometry.type !== 'MultiPolygon') {
    return match;
  }

  // Keep polygons within 48 degrees of the largest polygon so tiny distant overseas
  // islands (e.g. French Guiana) don't distort the projection bounding box.
  const coords = match.geometry.coordinates;
  let largestIdx = 0;
  let largestArea = -1;

  const singlePolys: GeoJSON.Feature<GeoJSON.Polygon>[] = coords.map((ringSet) => ({
    type: 'Feature',
    properties: {},
    geometry: { type: 'Polygon', coordinates: ringSet },
  }));

  singlePolys.forEach((poly, idx) => {
    const a = geoArea(poly);
    if (a > largestArea) {
      largestArea = a;
      largestIdx = idx;
    }
  });

  const mainCentroid = geoCentroid(singlePolys[largestIdx]);
  const filteredCoords = coords.filter((_, idx) => {
    const c = geoCentroid(singlePolys[idx]);
    const distRad = geoDistance(mainCentroid, c);
    return distRad < (48 * Math.PI) / 180;
  });

  return {
    type: 'Feature',
    properties: match.properties,
    geometry: {
      type: 'MultiPolygon',
      coordinates: filteredCoords.length > 0 ? filteredCoords : [coords[largestIdx]],
    },
  };
}

const COMPASS_ZONES = [
  { name: 'NORTHEAST', sx: 0.84, sy: 0.24 },
  { name: 'EAST', sx: 0.78, sy: 0.58 },
  { name: 'CENTRAL', sx: 0.48, sy: 0.48 },
  { name: 'NORTH', sx: 0.46, sy: 0.14 },
  { name: 'SOUTH', sx: 0.48, sy: 0.84 },
  { name: 'WEST', sx: 0.16, sy: 0.42 },
];

export const CANVAS_W = 1080;
export const CANVAS_H = 1920;

export function buildComparisonScene(
  sourceRecord: CountryRecord,
  targetRecord: CountryRecord,
  options?: {
    durationSec?: number;
    includeEndCard?: boolean;
    includeCta?: boolean;
    ctaDurationSec?: number;
    keyframes?: Partial<TimelineKeyframeFractions> | null;
  }
): ComparisonScene {
  const includeEndCard = options?.includeEndCard ?? true;

  const sourceFeature = getMainLandmassFeature(sourceRecord);
  const targetFeature = getMainLandmassFeature(targetRecord);

  const sourceCentroid = geoCentroid(sourceFeature);
  const targetCentroid = geoCentroid(targetFeature);

  // Unit-scale equal-area projections centered on each country (eliminates Mercator distortion)
  const rawSourceProj = geoAzimuthalEqualArea()
    .rotate([-sourceCentroid[0], -sourceCentroid[1]])
    .scale(1)
    .translate([0, 0]);

  const rawTargetProj = geoAzimuthalEqualArea()
    .rotate([-targetCentroid[0], -targetCentroid[1]])
    .scale(1)
    .translate([0, 0]);

  const rawSBounds = geoPath(rawSourceProj).bounds(sourceFeature);
  const rawTBounds = geoPath(rawTargetProj).bounds(targetFeature);

  const rawSW = Math.max(1e-6, rawSBounds[1][0] - rawSBounds[0][0]);
  const rawSH = Math.max(1e-6, rawSBounds[1][1] - rawSBounds[0][1]);
  const rawTW = Math.max(1e-6, rawTBounds[1][0] - rawTBounds[0][0]);
  const rawTH = Math.max(1e-6, rawTBounds[1][1] - rawTBounds[0][1]);

  // Target slot (left): x [56 .. 508] (w 452), y [550 .. 1550] (h 1000)
  // Source slot (right): x [544 .. 1024] (w 480), y [550 .. 1550] (h 1000)
  const targetSlot = { x: 56, y: 550, w: 452, h: 1000 };
  const sourceSlot = { x: 544, y: 550, w: 480, h: 1000 };

  // Shared equal-area scale so BOTH countries are rendered at exact REAL SIZE relative to each other
  const sharedScale = Math.min(
    targetSlot.w / rawTW,
    targetSlot.h / rawTH,
    sourceSlot.w / rawSW,
    sourceSlot.h / rawSH
  );

  // Compute centered translations for Target (left) & Source (right)
  const tCenterRawX = (rawTBounds[0][0] + rawTBounds[1][0]) / 2;
  const tCenterRawY = (rawTBounds[0][1] + rawTBounds[1][1]) / 2;
  const sCenterRawX = (rawSBounds[0][0] + rawSBounds[1][0]) / 2;
  const sCenterRawY = (rawSBounds[0][1] + rawSBounds[1][1]) / 2;

  const targetProj = geoAzimuthalEqualArea()
    .rotate([-targetCentroid[0], -targetCentroid[1]])
    .scale(sharedScale)
    .translate([
      targetSlot.x + targetSlot.w / 2 - tCenterRawX * sharedScale,
      targetSlot.y + targetSlot.h / 2 - tCenterRawY * sharedScale,
    ]);

  const sourceProj = geoAzimuthalEqualArea()
    .rotate([-sourceCentroid[0], -sourceCentroid[1]])
    .scale(sharedScale)
    .translate([
      sourceSlot.x + sourceSlot.w / 2 - sCenterRawX * sharedScale,
      sourceSlot.y + sourceSlot.h / 2 - sCenterRawY * sharedScale,
    ]);

  const targetPathGen = geoPath(targetProj);
  const sourcePathGen = geoPath(sourceProj);

  const targetPathStr = targetPathGen(targetFeature) || '';
  const sourcePathStr = sourcePathGen(sourceFeature) || '';

  const tBoundsArr = targetPathGen.bounds(targetFeature);
  const sBoundsArr = sourcePathGen.bounds(sourceFeature);

  const tBounds = {
    x: tBoundsArr[0][0],
    y: tBoundsArr[0][1],
    w: Math.max(1, tBoundsArr[1][0] - tBoundsArr[0][0]),
    h: Math.max(1, tBoundsArr[1][1] - tBoundsArr[0][1]),
  };

  const sBounds = {
    x: sBoundsArr[0][0],
    y: sBoundsArr[0][1],
    w: Math.max(1, sBoundsArr[1][0] - sBoundsArr[0][0]),
    h: Math.max(1, sBoundsArr[1][1] - sBoundsArr[0][1]),
  };

  // Pure isomorphic point-in-polygon sampler (identical on SSR and client)
  interface ProjectedRing {
    pts: Array<[number, number]>;
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  }

  const projectPolygons = (
    feature: GeoJSON.Feature<GeoJSON.Geometry>,
    proj: GeoProjection
  ): ProjectedRing[][] => {
    const geom = feature.geometry;
    const rawPolys =
      geom.type === 'Polygon'
        ? [geom.coordinates]
        : geom.type === 'MultiPolygon'
          ? geom.coordinates
          : [];

    return rawPolys.map((poly) =>
      poly.map((ring) => {
        const pts: Array<[number, number]> = [];
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const coord of ring) {
          const p = proj([coord[0], coord[1]]);
          if (!p) continue;
          pts.push([p[0], p[1]]);
          if (p[0] < minX) minX = p[0];
          if (p[1] < minY) minY = p[1];
          if (p[0] > maxX) maxX = p[0];
          if (p[1] > maxY) maxY = p[1];
        }
        return { pts, minX, minY, maxX, maxY };
      })
    );
  };

  const pointInRing = (x: number, y: number, ring: ProjectedRing): boolean => {
    if (x < ring.minX || x > ring.maxX || y < ring.minY || y > ring.maxY) return false;
    const pts = ring.pts;
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0];
      const yi = pts[i][1];
      const xj = pts[j][0];
      const yj = pts[j][1];
      const intersect =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const pointInPolygons = (x: number, y: number, polys: ProjectedRing[][]): boolean => {
    for (const poly of polys) {
      if (poly.length === 0 || !pointInRing(x, y, poly[0])) continue;
      let inHole = false;
      for (let h = 1; h < poly.length; h++) {
        if (pointInRing(x, y, poly[h])) {
          inHole = true;
          break;
        }
      }
      if (!inHole) return true;
    }
    return false;
  };

  const sourceTileW = Math.max(5, Math.min(12, Math.round(sBounds.w / 38)));
  const sourceTileH = Math.max(5, Math.min(10, Math.round(sBounds.h / 46)));
  const targetTileW = Math.max(4, Math.min(11, Math.round(tBounds.w / 36)));
  const targetTileH = Math.max(4, Math.min(9, Math.round(tBounds.h / 46)));

  const rawSourceTiles: Array<{ x: number; y: number; w: number; h: number; nx: number; ny: number }> = [];
  const rawTargetTiles: Array<{ x: number; y: number; w: number; h: number }> = [];

  const sourcePolys = projectPolygons(sourceFeature, sourceProj);
  for (let y = sBounds.y; y < sBounds.y + sBounds.h; y += sourceTileH) {
    for (let x = sBounds.x; x < sBounds.x + sBounds.w; x += sourceTileW) {
      const cx = x + sourceTileW * 0.5;
      const cy = y + sourceTileH * 0.5;
      if (pointInPolygons(cx, cy, sourcePolys)) {
        rawSourceTiles.push({
          x,
          y,
          w: sourceTileW,
          h: sourceTileH,
          nx: (cx - sBounds.x) / sBounds.w,
          ny: (cy - sBounds.y) / sBounds.h,
        });
      }
    }
  }

  const targetPolys = projectPolygons(targetFeature, targetProj);
  for (let y = tBounds.y; y < tBounds.y + tBounds.h; y += targetTileH) {
    for (let x = tBounds.x; x < tBounds.x + tBounds.w; x += targetTileW) {
      const cx = x + targetTileW * 0.5;
      const cy = y + targetTileH * 0.5;
      if (pointInPolygons(cx, cy, targetPolys)) {
        rawTargetTiles.push({
          x,
          y,
          w: targetTileW,
          h: targetTileH,
        });
      }
    }
  }

  if (rawSourceTiles.length === 0) {
    rawSourceTiles.push({
      x: sBounds.x + sBounds.w * 0.25,
      y: sBounds.y + sBounds.h * 0.25,
      w: sBounds.w * 0.5,
      h: sBounds.h * 0.5,
      nx: 0.5,
      ny: 0.5,
    });
  }
  if (rawTargetTiles.length === 0) {
    rawTargetTiles.push({
      x: tBounds.x + tBounds.w * 0.25,
      y: tBounds.y + tBounds.h * 0.25,
      w: tBounds.w * 0.5,
      h: tBounds.h * 0.5,
    });
  }

  // Sort target tiles strictly bottom-to-top so fill represents true area percentage
  rawTargetTiles.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 0.5) return b.y - a.y;
    return a.x - b.x;
  });

  const targetTiles: TargetTile[] = rawTargetTiles.map((t, idx) => ({
    x: t.x,
    y: t.y,
    w: t.w,
    h: t.h,
    fillRank: rawTargetTiles.length > 1 ? idx / (rawTargetTiles.length - 1) : 1,
    relYFromBottom: tBounds.y + tBounds.h - (t.y + t.h * 0.5),
  }));

  // Partition source tiles by real States / Provinces (projected equal-area coordinates)
  const rawProvinces = PROVINCES_BY_COUNTRY[sourceRecord.id] ?? [];
  const projectedProvinces: Array<{ name: string; px: number; py: number; nx: number; ny: number }> = [];

  for (const prov of rawProvinces) {
    const pt = sourceProj([prov.lng, prov.lat]);
    if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) continue;
    // Ignore any province centroid far outside the projected main landmass bounding box
    if (
      pt[0] < sBounds.x - sBounds.w * 0.2 ||
      pt[0] > sBounds.x + sBounds.w * 1.2 ||
      pt[1] < sBounds.y - sBounds.h * 0.2 ||
      pt[1] > sBounds.y + sBounds.h * 1.2
    ) {
      continue;
    }
    projectedProvinces.push({
      name: prov.name.toUpperCase(),
      px: pt[0],
      py: pt[1],
      nx: (pt[0] - sBounds.x) / sBounds.w,
      ny: (pt[1] - sBounds.y) / sBounds.h,
    });
  }

  const zonesToUse =
    projectedProvinces.length >= 2
      ? projectedProvinces.sort((a, b) => {
          // Sweep cleanly from Northeast / East across to West so any leftover stays contiguous
          const scoreA = a.nx * 0.75 + (1 - a.ny) * 0.25;
          const scoreB = b.nx * 0.75 + (1 - b.ny) * 0.25;
          return scoreB - scoreA;
        })
      : COMPASS_ZONES.map((z) => ({
          name: z.name,
          px: sBounds.x + z.sx * sBounds.w,
          py: sBounds.y + z.sy * sBounds.h,
          nx: z.sx,
          ny: z.sy,
        }));

  const regionBuckets: Array<typeof rawSourceTiles> = zonesToUse.map(() => []);
  for (const tile of rawSourceTiles) {
    const tcx = tile.x + tile.w * 0.5;
    const tcy = tile.y + tile.h * 0.5;
    let bestZone = 0;
    let bestDist = Infinity;
    for (let z = 0; z < zonesToUse.length; z++) {
      const dx = tcx - zonesToUse[z].px;
      const dy = tcy - zonesToUse[z].py;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestZone = z;
      }
    }
    regionBuckets[bestZone].push(tile);
  }

  // Order tiles within each state/province right-to-left so partial final leftover stays contiguous
  const orderedSourceTiles: Array<(typeof rawSourceTiles)[number] & { regionIndex: number }> = [];
  const activeRegions: Array<{ index: number; label: string; tiles: typeof rawSourceTiles }> = [];

  regionBuckets.forEach((bucket, idx) => {
    if (bucket.length === 0) return;
    bucket.sort((a, b) => b.nx - a.nx || a.ny - b.ny);

    const regionIdx = activeRegions.length;
    activeRegions.push({
      index: regionIdx,
      label: zonesToUse[idx].name,
      tiles: bucket,
    });
    for (const tile of bucket) {
      orderedSourceTiles.push({ ...tile, regionIndex: regionIdx });
    }
  });

  // Math verification using real CIA Factbook / Wikipedia total areas
  const sourceArea = sourceRecord.totalAreaKm2;
  const targetArea = targetRecord.totalAreaKm2;
  const doesFit = sourceArea <= targetArea;
  const maxFillPct = doesFit ? Math.max(1, Math.round((sourceArea / targetArea) * 100)) : 100;
  const leftoverKm2 = Math.abs(sourceArea - targetArea);

  const comparison = findComparisonCountry(leftoverKm2, [sourceRecord.id, targetRecord.id]);

  // Exact number of source tiles that fit into target before hitting 100%
  const totalSourceTiles = orderedSourceTiles.length;
  const cutoffTileCount = doesFit
    ? totalSourceTiles
    : Math.max(1, Math.min(totalSourceTiles - 1, Math.round((targetArea / sourceArea) * totalSourceTiles)));

  // Timeline beat structure scaled cleanly to baseDuration (CTA duration is added on top)
  const baseDuration = options?.durationSec ?? 24;
  const includeCta = options?.includeCta ?? true;
  const extraCtaDuration = includeCta ? Math.max(3, options?.ctaDurationSec ?? 6.0) : 0;
  const totalDuration = Number((baseDuration + extraCtaDuration).toFixed(2));

  const timeScale = baseDuration / 24;
  const resolved = resolveTimelineSeconds(baseDuration, includeEndCard, options?.keyframes);
  const hookEnd = resolved.pourStart;
  const pourStart = resolved.pourStart;
  const pourEnd = resolved.pourEnd;
  const verdictStart = resolved.verdictStart;
  const punchlineStart = resolved.punchlineStart;
  const endCardStart = resolved.endCardStart;
  const tickerStart = resolved.tickerStart;
  const tickerEnd = resolved.tickerEnd;
  const ctaStart = includeCta ? baseDuration : null;
  const ctaEnd = includeCta ? totalDuration : null;

  // Identify active pouring regions (those that contain tiles < cutoffTileCount)
  const pouringRegionsMeta: Array<{
    regionIndex: number;
    label: string;
    startTile: number;
    endTile: number;
  }> = [];

  let cursor = 0;
  for (const reg of activeRegions) {
    const regStart = cursor;
    const regEnd = cursor + reg.tiles.length;
    cursor = regEnd;
    if (regStart < cutoffTileCount) {
      pouringRegionsMeta.push({
        regionIndex: reg.index,
        label: reg.label,
        startTile: regStart,
        endTile: Math.min(regEnd, cutoffTileCount),
      });
    }
  }

  // Dramatic "ONE LEFT" pause beat right before the final pouring state/province (when majority pours)
  let oneLeftPauseStart: number | null = null;
  let oneLeftPauseEnd: number | null = null;
  let oneLeftLabel: string | null = null;
  const canShowOneLeft =
    !doesFit &&
    pouringRegionsMeta.length >= 3 &&
    cutoffTileCount / Math.max(1, totalSourceTiles) >= 0.55;
  const pauseDuration = canShowOneLeft ? 1.15 * timeScale : 0;
  const activePourDuration = Math.max(2, pourEnd - pourStart - pauseDuration);

  const lastPourRegion = pouringRegionsMeta[pouringRegionsMeta.length - 1];
  const pauseBeforeTile = pauseDuration > 0 && lastPourRegion ? lastPourRegion.startTile : -1;

  const regions: RegionSegment[] = [];
  const sourceTiles: MapTile[] = orderedSourceTiles.map((t) => ({
    ...t,
    pourStartSec: Infinity,
    pourEndSec: Infinity,
    targetTileIdx: 0,
  }));

  const targetFillMaxCount = Math.max(
    1,
    Math.min(targetTiles.length, Math.round((maxFillPct / 100) * targetTiles.length))
  );

  pouringRegionsMeta.forEach((meta) => {
    const startFrac = meta.startTile / cutoffTileCount;
    const endFrac = meta.endTile / cutoffTileCount;

    const isAfterPause = pauseBeforeTile >= 0 && meta.startTile >= pauseBeforeTile;
    const isPauseRegion = pauseBeforeTile >= 0 && meta.startTile === pauseBeforeTile;

    const regStartSec =
      pourStart + startFrac * activePourDuration + (isAfterPause ? pauseDuration : 0);
    const regEndSec =
      pourStart + endFrac * activePourDuration + (isAfterPause ? pauseDuration : 0);

    if (isPauseRegion) {
      oneLeftPauseStart = pourStart + startFrac * activePourDuration;
      oneLeftPauseEnd = oneLeftPauseStart + pauseDuration;
      oneLeftLabel = meta.label;
    }

    // Re-order ONLY the pouring tiles within this region into horizontal slice ribbons
    // so cohesive strips lift off together and land cleanly onto Target's horizontal rows.
    const regionSlice = sourceTiles.slice(meta.startTile, meta.endTile);
    const bandPx = Math.max(12, sourceTileH * 2.2);
    regionSlice.sort((a, b) => {
      const bandA = Math.floor((a.y - sBounds.y) / bandPx);
      const bandB = Math.floor((b.y - sBounds.y) / bandPx);
      if (bandA !== bandB) return bandA - bandB;
      return a.x - b.x;
    });
    for (let k = 0; k < regionSlice.length; k++) {
      sourceTiles[meta.startTile + k] = regionSlice[k];
    }

    const tileSpan = Math.max(1, meta.endTile - meta.startTile);
    const regDur = Math.max(0.15, regEndSec - regStartSec);
    const flightDur = Math.min(0.68 * timeScale, Math.max(0.38 * timeScale, regDur * 0.45));

    // Group into ~6-10 horizontal ribbon waves per region
    const numWaves = Math.max(3, Math.min(10, Math.ceil(tileSpan / 22)));

    for (let i = meta.startTile; i < meta.endTile; i++) {
      const localIdx = i - meta.startTile;
      const waveIdx = Math.floor((localIdx / tileSpan) * numWaves);
      const waveFrac = waveIdx / numWaves;
      const microStagger = ((localIdx % Math.ceil(tileSpan / numWaves)) / Math.max(1, tileSpan / numWaves)) * 0.04;

      const tileStart = regStartSec + waveFrac * Math.max(0.05, regDur - flightDur * 0.55) + microStagger;
      sourceTiles[i].pourStartSec = tileStart;
      sourceTiles[i].pourEndSec = Math.min(regEndSec + 0.15 * timeScale, tileStart + flightDur);
      sourceTiles[i].targetTileIdx = Math.min(
        targetTiles.length - 1,
        Math.max(0, Math.floor((i / Math.max(1, cutoffTileCount)) * targetFillMaxCount))
      );
    }

    regions.push({
      index: meta.regionIndex,
      label: meta.label,
      tileCount: tileSpan,
      startSec: regStartSec,
      endSec: regEndSec,
      startPct: Math.round((meta.startTile / cutoffTileCount) * maxFillPct),
      endPct: Math.round((meta.endTile / cutoffTileCount) * maxFillPct),
      isOneLeftPause: isPauseRegion,
    });
  });

  // Compute exact highlight circle around the actual leftover geography
  let highlightCircle = { cx: sBounds.x + sBounds.w / 2, cy: sBounds.y + sBounds.h / 2, r: 90 };

  if (!doesFit) {
    const leftoverTiles = sourceTiles.slice(cutoffTileCount);
    if (leftoverTiles.length > 0) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let sumX = 0;
      let sumY = 0;
      for (const lt of leftoverTiles) {
        const cx = lt.x + lt.w * 0.5;
        const cy = lt.y + lt.h * 0.5;
        sumX += cx;
        sumY += cy;
        if (lt.x < minX) minX = lt.x;
        if (lt.x + lt.w > maxX) maxX = lt.x + lt.w;
        if (lt.y < minY) minY = lt.y;
        if (lt.y + lt.h > maxY) maxY = lt.y + lt.h;
      }
      const cx = sumX / leftoverTiles.length;
      const cy = sumY / leftoverTiles.length;
      const rx = Math.max(Math.abs(maxX - cx), Math.abs(cx - minX));
      const ry = Math.max(Math.abs(maxY - cy), Math.abs(cy - minY));
      highlightCircle = {
        cx,
        cy,
        r: Math.max(48, Math.min(260, Math.hypot(rx, ry) * 0.82 + 18)),
      };
    }
  } else {
    // Highlight the empty upper room inside Target
    const emptyTiles = targetTiles.slice(Math.floor((maxFillPct / 100) * targetTiles.length));
    if (emptyTiles.length > 0) {
      let sumX = 0;
      let sumY = 0;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const et of emptyTiles) {
        const cx = et.x + et.w * 0.5;
        const cy = et.y + et.h * 0.5;
        sumX += cx;
        sumY += cy;
        if (et.x < minX) minX = et.x;
        if (et.x + et.w > maxX) maxX = et.x + et.w;
        if (et.y < minY) minY = et.y;
        if (et.y + et.h > maxY) maxY = et.y + et.h;
      }
      const cx = sumX / emptyTiles.length;
      const cy = sumY / emptyTiles.length;
      const rx = Math.max(Math.abs(maxX - cx), Math.abs(cx - minX));
      const ry = Math.max(Math.abs(maxY - cy), Math.abs(cy - minY));
      highlightCircle = {
        cx,
        cy,
        r: Math.max(48, Math.min(260, Math.hypot(rx, ry) * 0.82 + 18)),
      };
    }
  }

  const projectCapitalPin = (
    countryId: string,
    proj: GeoProjection,
    bounds: { x: number; y: number; w: number; h: number }
  ) => {
    const cap = CAPITALS_BY_COUNTRY[countryId];
    if (!cap) return null;
    const pt = proj([cap.lng, cap.lat]);
    if (!pt || !Number.isFinite(pt[0]) || !Number.isFinite(pt[1])) return null;
    if (
      pt[0] < bounds.x - 24 ||
      pt[0] > bounds.x + bounds.w + 24 ||
      pt[1] < bounds.y - 24 ||
      pt[1] > bounds.y + bounds.h + 24
    ) {
      return null;
    }
    return { name: cap.name, x: pt[0], y: pt[1] };
  };

  const sourceCapital = projectCapitalPin(sourceRecord.id, sourceProj, sBounds);
  const targetCapital = projectCapitalPin(targetRecord.id, targetProj, tBounds);

  return {
    source: {
      record: sourceRecord,
      pathStr: sourcePathStr,
      bounds: sBounds,
      center: { x: sBounds.x + sBounds.w / 2, y: sBounds.y + sBounds.h / 2 },
      capital: sourceCapital,
    },
    target: {
      record: targetRecord,
      pathStr: targetPathStr,
      bounds: tBounds,
      center: { x: tBounds.x + tBounds.w / 2, y: tBounds.y + tBounds.h / 2 },
      capital: targetCapital,
    },
    sourceTiles,
    targetTiles,
    regions,
    cutoffTileCount,
    doesFit,
    maxFillPct,
    leftoverKm2,
    comparison,
    highlightCircle,
    timeline: {
      hookEnd,
      pourStart,
      oneLeftPauseStart,
      oneLeftPauseEnd,
      oneLeftLabel,
      pourEnd,
      verdictStart,
      punchlineStart,
      endCardStart,
      tickerStart,
      tickerEnd,
      baseDuration,
      ctaStart,
      ctaEnd,
      totalDuration,
    },
  };
}
