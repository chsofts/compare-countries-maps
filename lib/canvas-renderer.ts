import {
  FlagSpec,
  MAP_VISUAL_THEMES,
  MapVisualTheme,
  PourTransitionId,
  VideoThemeStyle,
} from './countries-data';
import { CtaLanguageId, getCtaLanguage } from './cta-config';
import { CustomFrameColors, getHexLuminance } from './flag-color-extractor';
import { CANVAS_H, CANVAS_W, ComparisonScene, MapTile } from './geo-slicer';
import { drawMapAnnotations, MapAnnotation } from './map-annotations';

export interface RenderConfig {
  customTitle: string;
  creatorHandle: string;
  theme: VideoThemeStyle;
  mapVisual?: MapVisualTheme;
  pourTransition?: PourTransitionId;
  fillStyle: 'bands' | 'solid';
  glowIntensity: number; // 0.4 to 1.6
  includeEndCard: boolean;
  includeCta?: boolean;
  ctaLanguage?: CtaLanguageId;
  showAreaTicker: boolean;
  showFactTicker: boolean;
  customFrameColors?: CustomFrameColors | null;
  annotations?: MapAnnotation[];
}

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function getFlagColorAtNormalized(flag: FlagSpec, nx: number, ny: number): string {
  const { bands, weights, orientation = 'horizontal', emblem, emblemColor } = flag;
  const pos = orientation === 'vertical' ? nx : ny;

  let color = bands[0] || '#FFFFFF';
  if (weights && weights.length === bands.length) {
    let acc = 0;
    for (let i = 0; i < bands.length; i++) {
      acc += weights[i];
      if (pos <= acc || i === bands.length - 1) {
        color = bands[i];
        break;
      }
    }
  } else {
    const idx = Math.min(bands.length - 1, Math.floor(pos * bands.length));
    color = bands[Math.max(0, idx)];
  }

  // Subtle emblem tinting at center or canton for tiles
  const dx = nx - 0.5;
  const dy = ny - 0.5;
  const dist = Math.hypot(dx, dy);

  if (emblem === 'chakra' && dist < 0.13 && dist > 0.03) {
    return emblemColor || '#000080';
  }
  if (emblem === 'sun' && dist < 0.1) {
    return emblemColor || '#F6B40E';
  }
  if (emblem === 'circle_center' && dist < 0.16) {
    return emblemColor || '#BC002D';
  }
  if (emblem === 'brazil_globe' && dist < 0.18) {
    return emblemColor || '#002776';
  }
  if (emblem === 'usa_canton' && nx < 0.44 && ny < 0.52) {
    return emblemColor || '#3C3B6E';
  }
  if (emblem === 'crescent_star' && Math.hypot(nx - 0.62, ny - 0.5) < 0.14) {
    return emblemColor || '#FFFFFF';
  }

  return color;
}

function drawFullFlagInBounds(
  ctx: CanvasRenderingContext2D,
  flag: FlagSpec,
  bounds: { x: number; y: number; w: number; h: number }
) {
  const { bands, weights, orientation = 'horizontal', emblem, emblemColor = '#FFFFFF' } = flag;
  const { x, y, w, h } = bounds;

  // Draw bands
  let offset = 0;
  for (let i = 0; i < bands.length; i++) {
    const weight = weights && weights.length === bands.length ? weights[i] : 1 / bands.length;
    ctx.fillStyle = bands[i];
    if (orientation === 'vertical') {
      const bw = w * weight;
      ctx.fillRect(x + offset, y, bw + 1, h);
      offset += bw;
    } else {
      const bh = h * weight;
      ctx.fillRect(x, y + offset, w, bh + 1);
      offset += bh;
    }
  }

  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const minDim = Math.min(w, h);

  if (emblem === 'chakra') {
    const r = minDim * 0.11;
    ctx.save();
    ctx.strokeStyle = emblemColor;
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let s = 0; s < 16; s++) {
      const a = (s * Math.PI * 2) / 16;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();
  } else if (emblem === 'crescent_star') {
    const r = minDim * 0.13;
    const ecx = orientation === 'vertical' ? x + w * 0.62 : cx;
    ctx.save();
    ctx.fillStyle = emblemColor;
    ctx.beginPath();
    ctx.arc(ecx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bands[bands.length - 1] || '#01411C';
    ctx.beginPath();
    ctx.arc(ecx + r * 0.3, cy - r * 0.14, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = emblemColor;
    ctx.beginPath();
    ctx.arc(ecx + r * 0.55, cy - r * 0.25, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (emblem === 'turkey_crescent') {
    const r = minDim * 0.14;
    ctx.save();
    ctx.fillStyle = emblemColor;
    ctx.beginPath();
    ctx.arc(cx - r * 0.25, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bands[0];
    ctx.beginPath();
    ctx.arc(cx - r * 0.02, cy, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = emblemColor;
    ctx.beginPath();
    ctx.arc(cx + r * 0.85, cy, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (emblem === 'sun') {
    const r = minDim * 0.1;
    ctx.save();
    ctx.fillStyle = emblemColor;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (emblem === 'circle_center') {
    const r = minDim * 0.16;
    ctx.save();
    ctx.fillStyle = emblemColor;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (emblem === 'brazil_globe') {
    const r = minDim * 0.18;
    ctx.save();
    ctx.fillStyle = '#FFDF00';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 1.3);
    ctx.lineTo(cx + r * 1.7, cy);
    ctx.lineTo(cx, cy + r * 1.3);
    ctx.lineTo(cx - r * 1.7, cy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = emblemColor;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (emblem === 'usa_canton') {
    ctx.save();
    ctx.fillStyle = emblemColor;
    ctx.fillRect(x, y, w * 0.46, h * 0.52);
    ctx.fillStyle = '#FFFFFF';
    for (let ry = 0; ry < 4; ry++) {
      for (let rx = 0; rx < 5; rx++) {
        ctx.beginPath();
        ctx.arc(
          x + w * 0.06 + rx * w * 0.085,
          y + h * 0.08 + ry * h * 0.11,
          Math.max(2, minDim * 0.015),
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();
  } else if (emblem === 'nordic_cross') {
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x + w * 0.3, y, w * 0.16, h);
    ctx.fillRect(x, y + h * 0.42, w, h * 0.16);
    ctx.fillStyle = emblemColor;
    ctx.fillRect(x + w * 0.33, y, w * 0.1, h);
    ctx.fillRect(x, y + h * 0.45, w, h * 0.1);
    ctx.restore();
  } else if (emblem === 'swiss_cross') {
    ctx.save();
    ctx.fillStyle = emblemColor;
    ctx.fillRect(cx - minDim * 0.06, cy - minDim * 0.18, minDim * 0.12, minDim * 0.36);
    ctx.fillRect(cx - minDim * 0.18, cy - minDim * 0.06, minDim * 0.36, minDim * 0.12);
    ctx.restore();
  } else if (emblem === 'uk_cross') {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = minDim * 0.11;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + h);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x, y + h);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - minDim * 0.09, y, minDim * 0.18, h);
    ctx.fillRect(x, cy - minDim * 0.09, w, minDim * 0.18);
    ctx.fillStyle = '#C8102E';
    ctx.fillRect(cx - minDim * 0.05, y, minDim * 0.1, h);
    ctx.fillRect(x, cy - minDim * 0.05, w, minDim * 0.1);
    ctx.restore();
  }
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const explicitLines = text.split('\n');
  const result: string[] = [];

  for (const rawLine of explicitLines) {
    const words = rawLine.trim().split(/\s+/);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        result.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) result.push(current);
  }
  return result.slice(0, 3);
}

function drawOutlinedBox(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  borderColor: string,
  textColor: string,
  bgColor: string,
  scale = 1,
  fontSize = 36
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.font = `800 ${fontSize}px Outfit, system-ui, sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 36;
  const boxW = Math.min(CANVAS_W - 80, metrics.width + padX * 2);
  const boxH = fontSize + 34;

  // Glow
  ctx.shadowColor = borderColor;
  ctx.shadowBlur = 16;
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3.5;

  ctx.beginPath();
  ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 12);
  ctx.fill();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 2, boxW - 28);
  ctx.restore();
}

const LIGHT_BG_COLOR_MAP: Record<string, string> = {
  '#F5C518': '#B45309',
  '#FBBF24': '#B45309',
  '#FB7185': '#BE123C',
  '#A3E635': '#3F6212',
  '#FB923C': '#C2410C',
  '#00E5FF': '#0284C7',
  '#10B981': '#047857',
  '#38BDF8': '#0369A1',
  '#C084FC': '#7E22CE',
  '#2DD4BF': '#0F766E',
  '#22C55E': '#15803D',
  '#34D399': '#047857',
  '#FACC15': '#A16207',
  '#4ADE80': '#15803D',
};

function adaptColorForSurface(hex: string, isLight: boolean): string {
  if (!isLight) return hex;
  return LIGHT_BG_COLOR_MAP[hex.toUpperCase()] ?? hex;
}

function drawMapBackground(
  ctx: CanvasRenderingContext2D,
  mapVisual: MapVisualTheme,
  theme: VideoThemeStyle,
  customFrameColors?: CustomFrameColors | null
) {
  if (customFrameColors?.enabled) {
    const isLight =
      customFrameColors.isLightBg ?? getHexLuminance(customFrameColors.bgColor) > 0.45;
    ctx.fillStyle = customFrameColors.bgColor;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle radial spotlight tinted with target border / accent hue
    const spot = ctx.createRadialGradient(
      CANVAS_W * 0.5,
      CANVAS_H * 0.52,
      80,
      CANVAS_W * 0.5,
      CANVAS_H * 0.52,
      880
    );
    spot.addColorStop(0, isLight ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 255, 255, 0.05)');
    spot.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle studio grid lines adapted to background luminance
    ctx.save();
    ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.065)' : 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    const gridStep = 60;
    ctx.beginPath();
    for (let gx = 0; gx <= CANVAS_W; gx += gridStep) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, CANVAS_H);
    }
    for (let gy = 0; gy <= CANVAS_H; gy += gridStep) {
      ctx.moveTo(0, gy);
      ctx.lineTo(CANVAS_W, gy);
    }
    ctx.stroke();

    // Custom frame corner accent border
    ctx.strokeStyle = customFrameColors.targetBorderColor;
    ctx.globalAlpha = isLight ? 0.24 : 0.28;
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, CANVAS_W - 56, CANVAS_H - 56);
    ctx.restore();

    if (!isLight) {
      const vig = ctx.createRadialGradient(
        CANVAS_W * 0.5,
        CANVAS_H * 0.52,
        240,
        CANVAS_W * 0.5,
        CANVAS_H * 0.52,
        1100
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
    return;
  }

  if (mapVisual.id === 'satellite') {
    const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    sky.addColorStop(0, '#020814');
    sky.addColorStop(0.45, '#071B33');
    sky.addColorStop(1, '#030B18');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle atmospheric orbital glow around comparison stage
    const glow = ctx.createRadialGradient(
      CANVAS_W * 0.5,
      CANVAS_H * 0.54,
      100,
      CANVAS_W * 0.5,
      CANVAS_H * 0.54,
      860
    );
    glow.addColorStop(0, 'rgba(14, 116, 144, 0.22)');
    glow.addColorStop(0.6, 'rgba(30, 58, 138, 0.1)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Deterministic orbital stars
    ctx.save();
    for (let i = 0; i < 90; i++) {
      const sx = ((i * 7919 + 104729) % 1040) + 20;
      const sy = ((i * 6271 + 48611) % 1860) + 30;
      const r = (i % 4 === 0 ? 2.0 : 1.1);
      ctx.fillStyle = `rgba(224, 242, 254, ${0.14 + (i % 5) * 0.08})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Curved orbital latitude & longitude graticules
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.085)';
    ctx.lineWidth = 1.2;
    for (let lat = 260; lat <= 1680; lat += 220) {
      ctx.beginPath();
      ctx.moveTo(0, lat);
      ctx.quadraticCurveTo(CANVAS_W / 2, lat + (lat < 960 ? -38 : 38), CANVAS_W, lat);
      ctx.stroke();
    }
    for (let lon = 140; lon <= 940; lon += 200) {
      ctx.beginPath();
      ctx.moveTo(lon, 0);
      ctx.quadraticCurveTo(lon + (lon < 540 ? -42 : 42), CANVAS_H / 2, lon, CANVAS_H);
      ctx.stroke();
    }
    ctx.restore();
  } else if (mapVisual.id === 'minimalist') {
    const paper = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    paper.addColorStop(0, '#F7F5F0');
    paper.addColorStop(1, '#EAE5DB');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Clean editorial center lift
    const lift = ctx.createRadialGradient(
      CANVAS_W * 0.5,
      CANVAS_H * 0.52,
      120,
      CANVAS_W * 0.5,
      CANVAS_H * 0.52,
      900
    );
    lift.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
    lift.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = lift;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Minimalist hairline frame & corner ticks
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.11)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, 32, CANVAS_W - 64, CANVAS_H - 64);

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 2;
    const tLen = 18;
    const corners: Array<[number, number, number, number]> = [
      [32, 32, 1, 1],
      [CANVAS_W - 32, 32, -1, 1],
      [32, CANVAS_H - 32, 1, -1],
      [CANVAS_W - 32, CANVAS_H - 32, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * tLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * tLen, cy);
      ctx.stroke();
    }
    ctx.restore();
    return;
  } else if (mapVisual.id === 'political') {
    const atlas = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    atlas.addColorStop(0, '#091A30');
    atlas.addColorStop(0.5, '#0F2948');
    atlas.addColorStop(1, '#081629');
    ctx.fillStyle = atlas;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Atlas latitude/longitude graticule
    ctx.save();
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = 120; gx < CANVAS_W; gx += 168) {
      ctx.moveTo(gx, 44);
      ctx.lineTo(gx, CANVAS_H - 44);
    }
    for (let gy = 140; gy < CANVAS_H; gy += 190) {
      ctx.moveTo(44, gy);
      ctx.lineTo(CANVAS_W - 44, gy);
    }
    ctx.stroke();

    // Subtle latitude annotations along right margin
    const latLabels = ['60°N', '40°N', '20°N', '0° EQ', '20°S', '40°S', '60°S'];
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < latLabels.length; i++) {
      const gy = 330 + i * 190;
      if (gy < CANVAS_H - 120) {
        ctx.fillText(latLabels[i], CANVAS_W - 56, gy);
      }
    }

    // Classic double cartographic neatline border
    ctx.strokeStyle = 'rgba(245, 197, 24, 0.24)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, CANVAS_W - 56, CANVAS_H - 56);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(38, 38, CANVAS_W - 76, CANVAS_H - 76);

    // Minimalist compass rose in bottom-right corner
    const rx = CANVAS_W - 96;
    const ry = CANVAS_H - 96;
    ctx.translate(rx, ry);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, 34);
    ctx.moveTo(-34, 0);
    ctx.lineTo(34, 0);
    ctx.stroke();
    ctx.fillStyle = 'rgba(245, 197, 24, 0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(6, -8);
    ctx.lineTo(-6, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (mapVisual.id === 'topographic') {
    const topo = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    topo.addColorStop(0, '#07130E');
    topo.addColorStop(0.55, '#0D211A');
    topo.addColorStop(1, '#06100C');
    ctx.fillStyle = topo;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Deterministic multi-peak elevation isolines
    const peaks = [
      { cx: 210, cy: 480, maxR: 460, phase: 0.4 },
      { cx: 880, cy: 620, maxR: 520, phase: 1.9 },
      { cx: 520, cy: 1020, maxR: 580, phase: 3.1 },
      { cx: 190, cy: 1460, maxR: 440, phase: 4.5 },
      { cx: 890, cy: 1480, maxR: 490, phase: 2.3 },
    ];

    ctx.save();
    for (const peak of peaks) {
      const rings = 9;
      for (let rIdx = 1; rIdx <= rings; rIdx++) {
        const baseR = (peak.maxR / rings) * rIdx;
        const isIndexContour = rIdx % 3 === 0;
        ctx.strokeStyle = isIndexContour
          ? 'rgba(52, 211, 153, 0.145)'
          : 'rgba(52, 211, 153, 0.065)';
        ctx.lineWidth = isIndexContour ? 1.8 : 1.0;

        ctx.beginPath();
        const steps = 64;
        for (let s = 0; s <= steps; s++) {
          const theta = (s / steps) * Math.PI * 2;
          const wobble =
            1 +
            0.16 * Math.sin(theta * 2 + peak.phase + rIdx * 0.18) +
            0.09 * Math.cos(theta * 3 - peak.phase) +
            0.05 * Math.sin(theta * 5 + rIdx * 0.25);
          const rad = baseR * wobble;
          const px = peak.cx + Math.cos(theta) * rad;
          const py = peak.cy + Math.sin(theta) * rad * 1.15;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();
  } else {
    // Classic Studio Grid
    ctx.fillStyle = theme.bgColor;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.strokeStyle = theme.gridColor;
    ctx.lineWidth = 1;
    const gridStep = 54;
    ctx.beginPath();
    for (let gx = 0; gx <= CANVAS_W; gx += gridStep) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, CANVAS_H);
    }
    for (let gy = 0; gy <= CANVAS_H; gy += gridStep) {
      ctx.moveTo(0, gy);
      ctx.lineTo(CANVAS_W, gy);
    }
    ctx.stroke();
  }

  // Subtle corner vignette for dark visual themes
  const vig = ctx.createRadialGradient(
    CANVAS_W * 0.5,
    CANVAS_H * 0.52,
    240,
    CANVAS_W * 0.5,
    CANVAS_H * 0.52,
    1100
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  scene: ComparisonScene,
  timeSec: number,
  config: RenderConfig
) {
  const t = Math.max(0, Math.min(timeSec, scene.timeline.totalDuration));
  const { theme, glowIntensity } = config;
  const mapVisual = config.mapVisual ?? MAP_VISUAL_THEMES[0];
  const pourTransition: PourTransitionId = config.pourTransition ?? 'ribbon-stream';
  const customColors = config.customFrameColors?.enabled ? config.customFrameColors : null;
  const isLight = customColors
    ? (customColors.isLightBg ?? getHexLuminance(customColors.bgColor) > 0.45)
    : mapVisual.isLight;
  const titleColor = isLight ? '#0F172A' : theme.titleColor;
  const subLabelColor = isLight ? '#334155' : theme.subLabelColor;
  const accentColor = customColors
    ? customColors.accentColor
    : adaptColorForSurface(theme.accentColor, isLight);
  const targetOutlineColor = customColors
    ? customColors.targetBorderColor
    : adaptColorForSurface(theme.targetGlowColor, isLight);
  const sourceOutlineColor = customColors
    ? customColors.sourceBorderColor
    : (isLight ? '#1E293B' : theme.sourceGlowColor);
  const leftoverColor = adaptColorForSurface(theme.leftoverGlowColor, isLight);
  const verdictBorderColor = customColors ? customColors.accentColor : theme.verdictBorderColor;
  const hudBoxBg = isLight ? 'rgba(248, 250, 252, 0.96)' : 'rgba(6, 10, 21, 0.95)';
  const targetInteriorFill = customColors
    ? (isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(4, 8, 18, 0.55)')
    : mapVisual.targetInteriorColor;
  const targetDotFill = customColors
    ? (isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.08)')
    : mapVisual.targetDotColor;
  const sourceEmptyFill = customColors
    ? (isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(4, 8, 18, 0.65)')
    : mapVisual.sourceEmptyColor;
  const glowScale = isLight ? 0.25 : 1;
  const { timeline } = scene;

  // 1. Selected Map Visual Background (or custom flag-extracted canvas style)
  drawMapBackground(ctx, mapVisual, theme, customColors);

  // Check if we are in the extra-duration Comment CTA segment
  if (
    (config.includeCta ?? true) &&
    timeline.ctaStart !== null &&
    t >= timeline.ctaStart
  ) {
    const ctaSpec = getCtaLanguage(config.ctaLanguage);
    const ctaT = t - timeline.ctaStart;
    const enterAlpha = Math.min(1, ctaT / 0.35);
    const popScale = 0.92 + 0.08 * easeOutBack(Math.min(1, ctaT / 0.42));

    ctx.save();
    ctx.fillStyle = `rgba(4, 7, 15, ${0.95 * enterAlpha})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle radial spotlight behind CTA card
    const spot = ctx.createRadialGradient(
      CANVAS_W / 2,
      CANVAS_H * 0.46,
      60,
      CANVAS_W / 2,
      CANVAS_H * 0.46,
      640
    );
    spot.addColorStop(0, `${theme.targetGlowColor}28`);
    spot.addColorStop(0.55, `${theme.accentColor}12`);
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.globalAlpha = enterAlpha;
    ctx.translate(CANVAS_W / 2, CANVAS_H * 0.47);
    ctx.scale(popScale, popScale);
    ctx.translate(-CANVAS_W / 2, -CANVAS_H * 0.47);

    const cardX = 82;
    const cardW = CANVAS_W - 164;
    const cardY = 560;
    const cardH = 740;

    // Main frosted CTA card container
    ctx.shadowColor = theme.targetGlowColor;
    ctx.shadowBlur = 28 * glowIntensity;
    ctx.fillStyle = 'rgba(11, 17, 30, 0.96)';
    ctx.strokeStyle = theme.targetGlowColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 28);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Top badge frame
    drawOutlinedBox(
      ctx,
      ctaSpec.badgeText,
      CANVAS_W / 2,
      cardY + 74,
      theme.accentColor,
      theme.accentColor,
      'rgba(15, 23, 42, 0.96)',
      1,
      24
    );

    // Vector Comment / Speech Bubble Icon
    const iconCx = CANVAS_W / 2;
    const iconCy = cardY + 190;
    ctx.save();
    ctx.strokeStyle = theme.targetGlowColor;
    ctx.fillStyle = `${theme.targetGlowColor}1F`;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(iconCx - 54, iconCy - 38, 108, 72, 18);
    ctx.fill();
    ctx.stroke();
    // Speech tail
    ctx.beginPath();
    ctx.moveTo(iconCx - 20, iconCy + 34);
    ctx.lineTo(iconCx - 34, iconCy + 54);
    ctx.lineTo(iconCx + 2, iconCy + 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Two country slots inside speech bubble
    ctx.fillStyle = theme.accentColor;
    ctx.beginPath();
    ctx.arc(iconCx - 24, iconCy - 2, 7, 0, Math.PI * 2);
    ctx.arc(iconCx, iconCy - 2, 7, 0, Math.PI * 2);
    ctx.arc(iconCx + 24, iconCy - 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Localized Headline & Instruction
    ctx.save();
    if (ctaSpec.rtl && 'direction' in ctx) {
      (ctx as CanvasRenderingContext2D & { direction: string }).direction = 'rtl';
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '800 46px Outfit, "Plus Jakarta Sans", system-ui, sans-serif';
    const headLines = wrapTextLines(ctx, ctaSpec.headline, cardW - 96);
    headLines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_W / 2, cardY + 266 + idx * 58, cardW - 88);
    });

    const subY = cardY + 266 + Math.max(1, headLines.length) * 58 + 22;
    ctx.fillStyle = theme.accentColor;
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    const subLines = wrapTextLines(ctx, ctaSpec.subline, cardW - 96);
    subLines.forEach((line, idx) => {
      ctx.fillText(line, CANVAS_W / 2, subY + idx * 44, cardW - 88);
    });
    ctx.restore();

    // Animated Comment-Box Prompt ("Country 1 vs Country 2")
    const inputX = cardX + 64;
    const inputW = cardW - 128;
    const inputY = cardY + 528;
    const inputH = 86;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(inputX, inputY, inputW, inputH, 16);
    ctx.fill();

    const samplePrompt = 'Country 1  vs  Country 2';
    const typeProgress = Math.min(1, Math.max(0, (ctaT - 0.35) / 1.4));
    const charCount = Math.max(1, Math.floor(samplePrompt.length * typeProgress));
    const cursorVisible = Math.floor(ctaT * 2.5) % 2 === 0;
    const typedText =
      samplePrompt.slice(0, charCount) + (typeProgress < 1 || cursorVisible ? '|' : '');

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 32px Outfit, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedText, CANVAS_W / 2, inputY + inputH / 2 + 1, inputW - 44);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(ctaSpec.commentHint, CANVAS_W / 2, inputY + inputH + 22, cardW - 96);

    // Bouncing downward pointer arrow toward comments
    const bounceY = Math.sin(ctaT * 5.2) * 10;
    const arrowY = cardY + cardH + 66 + bounceY;
    ctx.strokeStyle = theme.accentColor;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(CANVAS_W / 2, arrowY - 26);
    ctx.lineTo(CANVAS_W / 2, arrowY + 18);
    ctx.moveTo(CANVAS_W / 2 - 20, arrowY - 2);
    ctx.lineTo(CANVAS_W / 2, arrowY + 18);
    ctx.lineTo(CANVAS_W / 2 + 20, arrowY - 2);
    ctx.stroke();

    const handleText = config.creatorHandle.trim() || '@geopourstudio';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(handleText, CANVAS_W / 2, CANVAS_H - 92);

    ctx.restore();
    return;
  }

  // Check if we are in the creator end card
  if (config.includeEndCard && t >= timeline.endCardStart) {
    const endAlpha = Math.min(1, (t - timeline.endCardStart) / 0.45);
    ctx.save();
    ctx.fillStyle = `rgba(4, 6, 12, ${0.96 * endAlpha})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.globalAlpha = endAlpha;
    const handleText = config.creatorHandle.trim() || '@geopourstudio';

    // Centered search-bar end card matching reference video
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(CANVAS_W / 2 - 280, CANVAS_H / 2 - 44, 560, 88, 44);
    ctx.fill();

    // Magnifying glass icon
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(CANVAS_W / 2 - 220, CANVAS_H / 2 - 3, 14, 0, Math.PI * 2);
    ctx.moveTo(CANVAS_W / 2 - 210, CANVAS_H / 2 + 8);
    ctx.lineTo(CANVAS_W / 2 - 198, CANVAS_H / 2 + 20);
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 34px Outfit, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(handleText, CANVAS_W / 2 + 12, CANVAS_H / 2 + 2, 420);

    ctx.fillStyle = theme.accentColor;
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${scene.source.record.name} (${scene.source.record.totalAreaKm2.toLocaleString()} km²) vs ${scene.target.record.name} (${scene.target.record.totalAreaKm2.toLocaleString()} km²)`,
      CANVAS_W / 2,
      CANVAS_H / 2 + 96
    );
    ctx.restore();
    return;
  }

  // Compute pour progress & active state/province at time t
  let landedCount = 0;
  let activeRegionLabel = '';
  let activeRegionIndex = -1;
  const activeFlyingTiles: Array<{ tile: MapTile; progress: number }> = [];

  for (let i = 0; i < scene.cutoffTileCount; i++) {
    const tile = scene.sourceTiles[i];
    if (t >= tile.pourStartSec) {
      if (t < tile.pourEndSec) {
        const prog = (t - tile.pourStartSec) / Math.max(0.01, tile.pourEndSec - tile.pourStartSec);
        activeFlyingTiles.push({ tile, progress: prog });
        // Count toward fill as the slice arrives on top of Target (last 18% of flight)
        if (prog >= 0.82) {
          landedCount += (prog - 0.82) / 0.18;
        }
      } else {
        landedCount += 1;
      }
    }
  }

  for (const reg of scene.regions) {
    if (t >= reg.startSec && t <= reg.endSec) {
      activeRegionLabel = reg.label;
      activeRegionIndex = reg.index;
      break;
    }
  }

  const pourRatio = scene.cutoffTileCount > 0 ? Math.min(1, landedCount / scene.cutoffTileCount) : 1;
  const currentPct =
    t < timeline.pourStart
      ? 0
      : t >= timeline.pourEnd
        ? scene.maxFillPct
        : Math.min(scene.maxFillPct, Math.round(pourRatio * scene.maxFillPct));

  // 2. Top Typography & HUD
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '700 56px Outfit, system-ui, sans-serif';
  ctx.fillStyle = titleColor;

  const defaultQuestion = `Does ${scene.source.record.name} fit inside ${scene.target.record.name}?`;
  const titleText = config.customTitle.trim() || defaultQuestion;
  const titleLines = wrapTextLines(ctx, titleText, CANVAS_W - 140);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, CANVAS_W / 2, 130 + idx * 68);
  });

  const hudStartY = 130 + titleLines.length * 68 + 32;

  if (t < timeline.hookEnd) {
    ctx.font = '700 34px Outfit, system-ui, sans-serif';
    ctx.fillStyle = accentColor;
    ctx.fillText('REAL SIZE', CANVAS_W / 2, hudStartY + 12);
  } else {
    // Target Name
    ctx.font = '700 30px Outfit, system-ui, sans-serif';
    ctx.fillStyle = accentColor;
    ctx.fillText(scene.target.record.name.toUpperCase(), CANVAS_W / 2, hudStartY);

    // Huge Percentage Counter
    ctx.font = '800 84px Outfit, system-ui, sans-serif';
    ctx.fillStyle = accentColor;
    ctx.shadowColor = isLight ? 'rgba(15, 23, 42, 0.14)' : `${accentColor}55`;
    ctx.shadowBlur = 18 * glowIntensity * glowScale;
    ctx.fillText(`${currentPct}% FULL`, CANVAS_W / 2, hudStartY + 38);
    ctx.shadowBlur = 0;

    // Sub-label / One Left / Verdict / Punchline
    const boxY = hudStartY + 162;

    if (
      timeline.oneLeftPauseStart !== null &&
      timeline.oneLeftPauseEnd !== null &&
      t >= timeline.oneLeftPauseStart &&
      t < timeline.oneLeftPauseEnd
    ) {
      const pop = Math.min(1, (t - timeline.oneLeftPauseStart) / 0.18);
      drawOutlinedBox(
        ctx,
        `ONE LEFT: ${timeline.oneLeftLabel}`,
        CANVAS_W / 2,
        boxY,
        verdictBorderColor,
        titleColor,
        hudBoxBg,
        easeOutBack(pop),
        32
      );
    } else if (t >= timeline.pourStart && t < timeline.pourEnd && activeRegionLabel) {
      ctx.font = '700 32px Outfit, system-ui, sans-serif';
      ctx.fillStyle = subLabelColor;
      ctx.fillText(`+ ${activeRegionLabel}`, CANVAS_W / 2, boxY - 16, CANVAS_W - 120);
    } else if (t >= timeline.verdictStart && t < timeline.punchlineStart) {
      const pop = Math.min(1, (t - timeline.verdictStart) / 0.22);
      const verdictText = scene.doesFit
        ? `FITS! ${scene.source.record.name.toUpperCase()} FITS INSIDE.`
        : `FULL. ${scene.source.record.name.toUpperCase()} DOESN'T FIT.`;
      drawOutlinedBox(
        ctx,
        verdictText,
        CANVAS_W / 2,
        boxY,
        verdictBorderColor,
        accentColor,
        hudBoxBg,
        easeOutBack(pop),
        33
      );
    } else if (t >= timeline.punchlineStart) {
      const pop = Math.min(1, (t - timeline.punchlineStart) / 0.22);
      const punchText = scene.doesFit
        ? `ROOM FOR: ABOUT ONE ${scene.comparison.country.name.toUpperCase()}`
        : `LEFT OUT: ABOUT ONE ${scene.comparison.country.name.toUpperCase()}`;
      drawOutlinedBox(
        ctx,
        punchText,
        CANVAS_W / 2,
        boxY,
        verdictBorderColor,
        accentColor,
        hudBoxBg,
        easeOutBack(pop),
        33
      );
    }
  }
  ctx.restore();

  // 3. Draw Target Country (Left)
  const targetPath = new Path2D(scene.target.pathStr);
  ctx.save();
  ctx.clip(targetPath);

  // Interior fill + fine dot matrix adapted to map visual theme
  ctx.fillStyle = targetInteriorFill;
  ctx.fillRect(scene.target.bounds.x - 4, scene.target.bounds.y - 4, scene.target.bounds.w + 8, scene.target.bounds.h + 8);

  ctx.fillStyle = targetDotFill;
  const dotStep = 13;
  for (let dy = scene.target.bounds.y; dy < scene.target.bounds.y + scene.target.bounds.h; dy += dotStep) {
    for (let dx = scene.target.bounds.x; dx < scene.target.bounds.x + scene.target.bounds.w; dx += dotStep) {
      ctx.fillRect(dx, dy, 2, 2);
    }
  }

  // Show Target's own flag for the first 0.50s, then fade smoothly into empty outline before pour
  const ownFlagHoldEnd = Math.min(0.5, timeline.hookEnd * 0.55);
  const ownFlagFadeEnd = Math.min(timeline.hookEnd * 0.92, ownFlagHoldEnd + 0.42);
  if (t < ownFlagFadeEnd) {
    const flagAlpha =
      t <= ownFlagHoldEnd
        ? 1
        : Math.max(0, 1 - (t - ownFlagHoldEnd) / Math.max(0.05, ownFlagFadeEnd - ownFlagHoldEnd));
    ctx.save();
    ctx.globalAlpha = flagAlpha;
    drawFullFlagInBounds(ctx, scene.target.record.flag, scene.target.bounds);
    ctx.restore();
  }

  // Bottom-up Flag Fill inside Target
  const targetFillFraction = (currentPct / 100);
  const filledCount = Math.floor(
    Math.min(1, pourRatio * (scene.maxFillPct / 100)) * scene.targetTiles.length
  );

  const palette = scene.source.record.flag.pourPalette || scene.source.record.flag.bands;
  const bandHeightPx = 44;

  if (config.fillStyle === 'solid') {
    const fillTopY =
      filledCount > 0 && filledCount <= scene.targetTiles.length
        ? scene.targetTiles[Math.min(scene.targetTiles.length - 1, filledCount - 1)].y
        : scene.target.bounds.y + scene.target.bounds.h;

    if (filledCount > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        scene.target.bounds.x - 2,
        fillTopY,
        scene.target.bounds.w + 4,
        scene.target.bounds.y + scene.target.bounds.h - fillTopY + 4
      );
      ctx.clip();
      drawFullFlagInBounds(ctx, scene.source.record.flag, scene.target.bounds);
      ctx.restore();
    }
  } else {
    // Segmented repeating horizontal flag bands (Reference video style)
    const dotColor = scene.source.record.flag.whiteBandDotColor;
    const isActivelyPouring = t >= timeline.pourStart && t < timeline.pourEnd;
    for (let i = 0; i < filledCount; i++) {
      const tile = scene.targetTiles[i];
      const bandIdx = Math.floor(tile.relYFromBottom / bandHeightPx) % palette.length;
      const bandColor = palette[bandIdx];

      // Subtle blue dots inside white stripe (like India reference)
      if (
        dotColor &&
        bandColor.toUpperCase() === '#FFFFFF' &&
        (Math.floor(tile.x / 22) + Math.floor(tile.y / 14)) % 5 === 0
      ) {
        ctx.fillStyle = dotColor;
      } else {
        ctx.fillStyle = bandColor;
      }

      if (pourTransition === 'pixel-dissolve' && isActivelyPouring && i >= filledCount - 34) {
        const edgeRatio = (filledCount - i) / 34;
        const microW = Math.max(2, tile.w * (0.45 + 0.55 * edgeRatio));
        ctx.fillRect(tile.x + (tile.w - microW) * 0.5, tile.y, microW, Math.max(2, tile.h - 1.2));
      } else {
        ctx.fillRect(tile.x, tile.y, tile.w + 0.5, Math.max(2, tile.h - 1.2));
      }

      if (pourTransition === 'geometric-grid' && isActivelyPouring && i >= filledCount - 30) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.lineWidth = 1;
        ctx.strokeRect(tile.x, tile.y, tile.w, Math.max(2, tile.h - 1.2));
      }
    }
  }

  // Animated liquid meniscus crest along active Target fill edge when Liquid Wave is active
  if (
    pourTransition === 'liquid-wave' &&
    filledCount > 0 &&
    t >= timeline.pourStart &&
    t < timeline.pourEnd + 0.25
  ) {
    const topTile = scene.targetTiles[Math.min(scene.targetTiles.length - 1, filledCount - 1)];
    const waveY = topTile.y;
    const crestColor = palette[Math.floor(topTile.relYFromBottom / bandHeightPx) % palette.length];
    ctx.save();
    ctx.fillStyle = crestColor;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.moveTo(scene.target.bounds.x - 4, waveY + 18);
    for (let wx = scene.target.bounds.x - 4; wx <= scene.target.bounds.x + scene.target.bounds.w + 8; wx += 14) {
      const wy = waveY + Math.sin(wx * 0.055 + t * 10) * 7;
      ctx.lineTo(wx, wy);
    }
    ctx.lineTo(scene.target.bounds.x + scene.target.bounds.w + 8, waveY + 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Highlight remaining empty room in target if Source fits inside Target
  if (scene.doesFit && t >= timeline.punchlineStart) {
    const pulse = 0.25 + 0.15 * Math.sin((t - timeline.punchlineStart) * 5);
    ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`;
    for (let i = filledCount; i < scene.targetTiles.length; i++) {
      const tile = scene.targetTiles[i];
      ctx.fillRect(tile.x, tile.y, tile.w + 0.5, tile.h + 0.5);
    }
  }

  ctx.restore();

  // Target glowing outline
  ctx.save();
  const isFullFlash =
    !scene.doesFit && t >= timeline.pourEnd && t < timeline.pourEnd + 0.65
      ? 1 + 0.8 * Math.sin(((t - timeline.pourEnd) / 0.65) * Math.PI)
      : 1;
  ctx.shadowColor = targetOutlineColor;
  ctx.shadowBlur = 20 * glowIntensity * glowScale * isFullFlash;
  ctx.strokeStyle = targetOutlineColor;
  ctx.lineWidth = 3.2 * (isFullFlash > 1 ? 1.25 : 1);
  ctx.stroke(targetPath);
  ctx.restore();

  // 4. Draw Source Country (Right)
  const sourcePath = new Path2D(scene.source.pathStr);
  ctx.save();
  ctx.clip(sourcePath);

  // Emptied interior base adapted to map visual theme
  ctx.fillStyle = sourceEmptyFill;
  ctx.fillRect(scene.source.bounds.x - 4, scene.source.bounds.y - 4, scene.source.bounds.w + 8, scene.source.bounds.h + 8);

  // Draw full flag inside Source
  drawFullFlagInBounds(ctx, scene.source.record.flag, scene.source.bounds);

  // Punchline leftover glow overlay (only on unpoured leftover!)
  const isPunchlineActive = !scene.doesFit && t >= timeline.punchlineStart;
  if (isPunchlineActive) {
    const reveal = Math.min(1, (t - timeline.punchlineStart) / 0.35);
    ctx.fillStyle = leftoverColor;
    ctx.globalAlpha = 0.65 * reveal;
    ctx.fillRect(scene.source.bounds.x - 2, scene.source.bounds.y - 2, scene.source.bounds.w + 4, scene.source.bounds.h + 4);
    ctx.globalAlpha = 1;
  }

  // Highlight active state/province tiles slightly before they lift off, and paint out poured tiles
  for (let i = 0; i < scene.cutoffTileCount; i++) {
    const tile = scene.sourceTiles[i];
    if (t >= tile.pourStartSec) {
      const drainAlpha = Math.min(1, (t - tile.pourStartSec) / 0.12);
      ctx.save();
      ctx.globalAlpha = drainAlpha;
      ctx.fillStyle = sourceEmptyFill;
      ctx.fillRect(tile.x - 0.5, tile.y - 0.5, tile.w + 1.2, tile.h + 1.2);
      ctx.restore();
    } else if (activeRegionIndex >= 0 && tile.regionIndex === activeRegionIndex) {
      ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(tile.x, tile.y, tile.w + 0.5, tile.h + 0.5);
    }
  }

  ctx.restore();

  // Source thin glowing outline
  ctx.save();
  ctx.shadowColor = sourceOutlineColor;
  ctx.shadowBlur = 10 * glowIntensity * glowScale;
  ctx.strokeStyle = sourceOutlineColor;
  ctx.lineWidth = 2.4;
  ctx.stroke(sourcePath);
  ctx.restore();

  // 5. Draw Flying Transition Elements arcing from Source directly onto Target's exact interior tiles
  if (activeFlyingTiles.length > 0 && scene.targetTiles.length > 0) {
    ctx.save();
    for (let i = 0; i < activeFlyingTiles.length; i++) {
      const { tile, progress } = activeFlyingTiles[i];
      const eased = easeInOutCubic(progress);

      // Land squarely inside Target's actual outline at the exact mapped interior tile
      const destTile = scene.targetTiles[tile.targetTileIdx] ?? scene.targetTiles[0];
      const sliceColor = getFlagColorAtNormalized(scene.source.record.flag, tile.nx, tile.ny);
      const baseAlpha = progress > 0.88 ? 1 - (progress - 0.88) * 3 : 0.95;

      if (pourTransition === 'liquid-wave') {
        const curX = tile.x + (destTile.x - tile.x) * eased;
        const waveArc =
          -Math.sin(progress * Math.PI) * 78 +
          Math.sin(progress * Math.PI * 3 + tile.ny * 10) * 28;
        const curY = tile.y + (destTile.y - tile.y) * eased + waveArc;
        const curW = tile.w + (destTile.w - tile.w) * eased;
        const curH = tile.h + (destTile.h - tile.h) * eased;

        // Soft trailing fluid wake + rounded droplet
        const trailX = tile.x + (destTile.x - tile.x) * Math.max(0, eased - 0.08);
        const trailY = tile.y + (destTile.y - tile.y) * Math.max(0, eased - 0.08) + waveArc * 0.9;
        ctx.fillStyle = sliceColor;
        ctx.globalAlpha = baseAlpha * 0.32;
        ctx.beginPath();
        ctx.roundRect(trailX, trailY, curW * 1.15, curH * 0.9, 6);
        ctx.fill();

        ctx.shadowColor = sliceColor;
        ctx.shadowBlur = (progress > 0.78 ? 16 : 10) * glowIntensity * glowScale;
        ctx.globalAlpha = baseAlpha;
        ctx.beginPath();
        ctx.roundRect(curX, curY, curW * 1.35, curH * 1.15, 7);
        ctx.fill();
      } else if (pourTransition === 'geometric-grid') {
        const stepX = Math.pow(eased, 0.72);
        const stepY = Math.pow(eased, 1.35);
        const curX = tile.x + (destTile.x - tile.x) * stepX;
        const curY = tile.y + (destTile.y - tile.y) * stepY - Math.sin(progress * Math.PI) * 44;
        const curW = tile.w + (destTile.w - tile.w) * eased;
        const curH = tile.h + (destTile.h - tile.h) * eased;
        const cx = curX + curW * 0.5;
        const cy = curY + curH * 0.5;
        const angle = (1 - progress) * Math.PI * 0.75 * (i % 2 === 0 ? 1 : -1);

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        ctx.fillStyle = sliceColor;
        ctx.shadowColor = sliceColor;
        ctx.shadowBlur = 8 * glowIntensity * glowScale;
        ctx.globalAlpha = baseAlpha;
        ctx.fillRect(-curW * 0.6, -curH * 0.6, curW * 1.2, curH * 1.2);
        ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.45)' : 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(-curW * 0.6, -curH * 0.6, curW * 1.2, curH * 1.2);
        ctx.restore();
      } else if (pourTransition === 'pixel-dissolve') {
        const spread = Math.sin(progress * Math.PI);
        const baseX = tile.x + (destTile.x - tile.x) * eased;
        const baseY = tile.y + (destTile.y - tile.y) * eased - spread * 54;
        const curW = tile.w + (destTile.w - tile.w) * eased;
        const curH = tile.h + (destTile.h - tile.h) * eased;

        ctx.fillStyle = sliceColor;
        ctx.shadowColor = sliceColor;
        ctx.shadowBlur = 6 * glowIntensity * glowScale;

        for (let pIdx = 0; pIdx < 3; pIdx++) {
          const jx = Math.sin((i + 1) * 12.9898 + pIdx * 41.2 + tile.nx * 78.233) * 26 * spread;
          const jy = Math.cos((i + 1) * 45.164 + pIdx * 19.7 + tile.ny * 93.719) * 26 * spread;
          const pxSize = Math.max(3, (curW * 0.72) * (1 - 0.25 * spread));
          const pySize = Math.max(3, (curH * 0.72) * (1 - 0.25 * spread));
          ctx.globalAlpha = baseAlpha * (pIdx === 0 ? 0.95 : 0.72);
          ctx.fillRect(
            Math.round((baseX + jx) / 2) * 2,
            Math.round((baseY + jy) / 2) * 2,
            pxSize,
            pySize
          );
        }
      } else {
        // Classic Ribbon Stream
        const curX = tile.x + (destTile.x - tile.x) * eased;
        const arcLift = -Math.sin(progress * Math.PI) * 72;
        const curY = tile.y + (destTile.y - tile.y) * eased + arcLift;

        const curW = tile.w + (destTile.w - tile.w) * eased;
        const curH = tile.h + (destTile.h - tile.h) * eased;
        const streakW = curW * (1 + Math.sin(progress * Math.PI) * 0.65);

        ctx.fillStyle = sliceColor;
        ctx.shadowColor = sliceColor;
        ctx.shadowBlur = (progress > 0.78 ? 14 : 8) * glowIntensity * glowScale;
        ctx.globalAlpha = baseAlpha;
        ctx.fillRect(curX, curY, streakW, curH);
      }
    }
    ctx.restore();
  }

  // 6. Leftover Gold Highlight Circle (on Punchline)
  if (t >= timeline.punchlineStart) {
    const ringProgress = Math.min(1, (t - timeline.punchlineStart) / 0.45);
    const { cx, cy, r } = scene.highlightCircle;
    const pulse = 1 + 0.03 * Math.sin((t - timeline.punchlineStart) * 5);

    ctx.save();
    ctx.strokeStyle = verdictBorderColor;
    ctx.shadowColor = verdictBorderColor;
    ctx.shadowBlur = 18 * glowIntensity * glowScale;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, r * pulse, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * easeInOutCubic(ringProgress));
    ctx.stroke();
    ctx.restore();
  }

  // 6b. Custom Drawing, Pin Markers & Text Region Annotations
  if (config.annotations && config.annotations.length > 0) {
    drawMapAnnotations(ctx, config.annotations, t, timeline, isLight);
  }

  // 7. Sequential Motion-Graphics Ticker Cards (Area & Facts) below maps after 5s
  if (config.showAreaTicker || config.showFactTicker) {
    interface TickerCardItem {
      kicker: string;
      headline: string;
      subtext: string;
      accent: string;
      flagBands: string[];
      kind: 'area' | 'fact';
      numericTarget?: number;
    }

    const cards: TickerCardItem[] = [];
    const srcColor =
      scene.source.record.flag.bands.find((c) => c.toUpperCase() !== '#FFFFFF') ||
      theme.accentColor;
    const tgtTickerColor = customColors ? customColors.targetBorderColor : theme.targetGlowColor;

    if (config.showAreaTicker) {
      cards.push({
        kicker: `${scene.source.record.name.toUpperCase()} · TOTAL AREA`,
        headline: `${scene.source.record.totalAreaKm2.toLocaleString('en-US')} km²`,
        subtext: `1st Country · ${scene.source.record.continent}`,
        accent: srcColor,
        flagBands: scene.source.record.flag.bands,
        kind: 'area',
        numericTarget: scene.source.record.totalAreaKm2,
      });
      cards.push({
        kicker: `${scene.target.record.name.toUpperCase()} · TOTAL AREA`,
        headline: `${scene.target.record.totalAreaKm2.toLocaleString('en-US')} km²`,
        subtext: `2nd Country · ${scene.target.record.continent}`,
        accent: tgtTickerColor,
        flagBands: scene.target.record.flag.bands,
        kind: 'area',
        numericTarget: scene.target.record.totalAreaKm2,
      });
    }

    if (config.showFactTicker) {
      cards.push({
        kicker: `${scene.source.record.name.toUpperCase()} · FACT`,
        headline: scene.source.record.fact,
        subtext: `1st Country · ${scene.source.record.continent} · ${scene.source.record.totalAreaKm2.toLocaleString('en-US')} km²`,
        accent: srcColor,
        flagBands: scene.source.record.flag.bands,
        kind: 'fact',
      });
      cards.push({
        kicker: `${scene.target.record.name.toUpperCase()} · FACT`,
        headline: scene.target.record.fact,
        subtext: `2nd Country · ${scene.target.record.continent} · ${scene.target.record.totalAreaKm2.toLocaleString('en-US')} km²`,
        accent: tgtTickerColor,
        flagBands: scene.target.record.flag.bands,
        kind: 'fact',
      });
    }

    const tickerStart = timeline.tickerStart;
    const tickerEnd = Math.max(tickerStart + 0.5, timeline.tickerEnd);

    if (cards.length > 0 && t >= tickerStart && t < tickerEnd) {
      const windowDur = tickerEnd - tickerStart;
      const slotDur = windowDur / cards.length;
      const elapsed = t - tickerStart;
      const cardIdx = Math.min(cards.length - 1, Math.floor(elapsed / slotDur));
      const localT = elapsed - cardIdx * slotDur;
      const card = cards[cardIdx];

      const enterDur = Math.min(0.42, slotDur * 0.22);
      const exitDur = Math.min(0.32, slotDur * 0.16);
      const enterP = Math.min(1, localT / Math.max(0.05, enterDur));
      const exitP =
        localT > slotDur - exitDur
          ? Math.min(1, (localT - (slotDur - exitDur)) / Math.max(0.05, exitDur))
          : 0;

      const enterEase = 1 - Math.pow(1 - enterP, 3);
      const exitEase = exitP * exitP;
      const alpha = enterEase * (1 - exitEase);
      const slideY = (1 - enterEase) * 32 - exitEase * 18;

      const cardX = 64;
      const cardY = 1604 + slideY;
      const cardW = CANVAS_W - 128;
      const cardH = 186;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

      // Frosted dark motion card container
      ctx.shadowColor = card.accent;
      ctx.shadowBlur = 18 * glowIntensity;
      ctx.fillStyle = 'rgba(8, 13, 24, 0.94)';
      ctx.strokeStyle = card.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 16);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Clip inside card for flag stripe & progress bar
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 16);
      ctx.clip();

      // Animated left flag-color accent strip
      const stripeW = 14;
      const bands = card.flagBands.length > 0 ? card.flagBands : [card.accent];
      const revealH = cardH * enterEase;
      bands.forEach((bColor, bIdx) => {
        const bh = revealH / bands.length;
        ctx.fillStyle = bColor;
        ctx.fillRect(cardX, cardY + bIdx * bh, stripeW, bh + 1);
      });

      // Bottom time progress sweep bar
      const slotProg = Math.min(1, Math.max(0, localT / slotDur));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(cardX + stripeW, cardY + cardH - 6, cardW - stripeW, 6);
      ctx.fillStyle = card.accent;
      ctx.fillRect(cardX + stripeW, cardY + cardH - 6, (cardW - stripeW) * slotProg, 6);

      ctx.restore();

      // Card Kicker (no 01/04 index counter)
      const contentX = cardX + 38;
      const contentW = cardW - 68;

      ctx.font = '700 22px Outfit, system-ui, sans-serif';
      ctx.fillStyle = card.accent;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(card.kicker, contentX, cardY + 22, contentW);

      // Headline: animated count-up for Area, wrapped crisp prose for Facts
      ctx.textAlign = 'left';
      if (card.kind === 'area' && card.numericTarget !== undefined) {
        const countDur = Math.min(0.7, slotDur * 0.35);
        const countP = Math.min(1, localT / Math.max(0.08, countDur));
        const countEase = 1 - Math.pow(1 - countP, 3);
        const shownVal = Math.round(card.numericTarget * countEase).toLocaleString('en-US');

        ctx.font = '800 50px Outfit, system-ui, sans-serif';
        ctx.fillStyle = theme.titleColor;
        ctx.fillText(`${shownVal} km²`, contentX, cardY + 58, contentW);

        ctx.font = '500 23px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = theme.subLabelColor;
        ctx.fillText(card.subtext, contentX, cardY + 124, contentW);
      } else {
        ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = theme.titleColor;
        const factLines = wrapTextLines(ctx, card.headline, contentW).slice(0, 2);
        factLines.forEach((line, lIdx) => {
          ctx.fillText(line, contentX, cardY + 58 + lIdx * 34, contentW);
        });

        ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.9)';
        ctx.fillText(card.subtext, contentX, cardY + 134, contentW);
      }

      ctx.restore();
    }
  }

  // 8. Subtle Creator Handle Watermark on canvas
  const handle = config.creatorHandle.trim();
  if (handle) {
    ctx.save();
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = isLight ? 'rgba(15, 23, 42, 0.55)' : 'rgba(241, 245, 249, 0.55)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(handle, 64, CANVAS_H - 42);
    ctx.restore();
  }

  // Suppress unused warning for targetFillFraction
  void targetFillFraction;
}
