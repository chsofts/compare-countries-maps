import { CountryRecord } from './countries-data';

export interface CustomFrameColors {
  enabled: boolean;
  bgColor: string;
  targetBorderColor: string;
  sourceBorderColor: string;
  accentColor: string;
  isLightBg?: boolean;
}

export interface ExtractedFlagColor {
  hex: string;
  weightPct: number;
  luminance: number;
  saturation: number;
  role: 'Primary' | 'Secondary' | 'Accent';
}

export interface SuggestedFrameStyle {
  id: string;
  name: string;
  description: string;
  colors: CustomFrameColors;
}

function normalizeHex(hex: string): string {
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    return (
      '#' +
      clean
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (clean.length === 6) {
    return `#${clean.toUpperCase()}`;
  }
  return '#38BDF8';
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex).slice(1);
  const num = parseInt(norm, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s, l };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = Math.max(0, Math.min(1, s));
  const ln = Math.max(0, Math.min(1, l));

  if (sn === 0) {
    const val = Math.round(ln * 255);
    return rgbToHex(val, val, val);
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return rgbToHex(
    hue2rgb(p, q, hn + 1 / 3) * 255,
    hue2rgb(p, q, hn) * 255,
    hue2rgb(p, q, hn - 1 / 3) * 255
  );
}

export function getHexLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function ensureReadableOnSurface(hex: string, lightBg: boolean): string {
  const { r, g, b } = hexToRgb(hex);
  const hsl = rgbToHsl(r, g, b);
  const lum = getHexLuminance(hex);

  if (lightBg) {
    if (lum > 0.34) {
      return hslToHex(hsl.h, Math.max(0.42, hsl.s), 0.28);
    }
    return normalizeHex(hex);
  } else {
    // Dark canvas: boost very dark shades (like black or deep navy) so borders glow clearly
    if (lum < 0.16) {
      return hslToHex(hsl.h, hsl.s < 0.12 ? 0.12 : Math.max(0.55, hsl.s), 0.68);
    }
    return normalizeHex(hex);
  }
}

export function extractDominantFlagColors(
  country: CountryRecord,
  secondaryCountry?: CountryRecord
): ExtractedFlagColor[] {
  const weightMap = new Map<string, number>();

  const accumulateCountry = (rec: CountryRecord, multiplier: number) => {
    const { bands, weights, emblemColor, pourPalette } = rec.flag;
    bands.forEach((b, idx) => {
      const hex = normalizeHex(b);
      const w =
        weights && weights.length === bands.length ? weights[idx] : 1 / Math.max(1, bands.length);
      weightMap.set(hex, (weightMap.get(hex) ?? 0) + w * multiplier);
    });
    if (emblemColor) {
      const eHex = normalizeHex(emblemColor);
      weightMap.set(eHex, (weightMap.get(eHex) ?? 0) + 0.14 * multiplier);
    }
    if (pourPalette) {
      pourPalette.forEach((p) => {
        const pHex = normalizeHex(p);
        weightMap.set(pHex, (weightMap.get(pHex) ?? 0) + 0.06 * multiplier);
      });
    }
  };

  accumulateCountry(country, secondaryCountry ? 0.55 : 1);
  if (secondaryCountry) {
    accumulateCountry(secondaryCountry, 0.45);
  }

  const totalWeight = Array.from(weightMap.values()).reduce((a, b) => a + b, 0) || 1;
  const entries = Array.from(weightMap.entries())
    .map(([hex, rawW]) => {
      const { r, g, b } = hexToRgb(hex);
      const hsl = rgbToHsl(r, g, b);
      return {
        hex,
        weightPct: Math.max(1, Math.round((rawW / totalWeight) * 100)),
        luminance: getHexLuminance(hex),
        saturation: hsl.s,
      };
    })
    .sort((a, b) => b.weightPct - a.weightPct || b.saturation - a.saturation);

  return entries.slice(0, 5).map((item, idx) => ({
    ...item,
    role: idx === 0 ? 'Primary' : idx === 1 ? 'Secondary' : 'Accent',
  }));
}

export function suggestFrameStylesFromFlag(
  country: CountryRecord,
  secondaryCountry?: CountryRecord
): SuggestedFrameStyle[] {
  const extracted = extractDominantFlagColors(country, secondaryCountry);
  const vibrantSorted = [...extracted].sort(
    (a, b) => b.saturation * 0.65 + (b.weightPct / 100) * 0.35 - (a.saturation * 0.65 + (a.weightPct / 100) * 0.35)
  );

  const primaryVibrant = vibrantSorted[0]?.hex ?? '#38BDF8';
  const secondaryVibrant = vibrantSorted[1]?.hex ?? extracted[1]?.hex ?? '#F5C518';
  const tertiaryColor = vibrantSorted[2]?.hex ?? extracted[2]?.hex ?? '#E2E8F0';

  const pRgb = hexToRgb(primaryVibrant);
  const pHsl = rgbToHsl(pRgb.r, pRgb.g, pRgb.b);

  const sRgb = hexToRgb(secondaryVibrant);
  const sHsl = rgbToHsl(sRgb.r, sRgb.g, sRgb.b);

  // 1. Deep Flag Midnight: tinted ultra-dark backdrop with vibrant primary border
  const deepBg = hslToHex(pHsl.h, Math.min(0.55, Math.max(0.24, pHsl.s * 0.55)), 0.065);
  // 2. Secondary Contrast Night: uses secondary hue for deep backdrop & swaps borders
  const altBg = hslToHex(sHsl.h, Math.min(0.52, Math.max(0.22, sHsl.s * 0.5)), 0.075);
  // 3. Light Flag Paper: editorial alabaster tinted with primary flag hue
  const lightBg = hslToHex(pHsl.h, Math.min(0.26, Math.max(0.08, pHsl.s * 0.25)), 0.94);

  const labelTarget = secondaryCountry ? `${country.name} + ${secondaryCountry.name}` : country.name;

  return [
    {
      id: 'flag-midnight',
      name: 'Flag Midnight Glow',
      description: `Deep ${labelTarget} tint with glowing primary border`,
      colors: {
        enabled: true,
        bgColor: deepBg,
        targetBorderColor: ensureReadableOnSurface(primaryVibrant, false),
        sourceBorderColor: ensureReadableOnSurface(tertiaryColor, false),
        accentColor: ensureReadableOnSurface(secondaryVibrant, false),
        isLightBg: false,
      },
    },
    {
      id: 'flag-duotone',
      name: 'Dual Accent Frame',
      description: `Secondary flag canvas with bold contrasting borders`,
      colors: {
        enabled: true,
        bgColor: altBg,
        targetBorderColor: ensureReadableOnSurface(secondaryVibrant, false),
        sourceBorderColor: ensureReadableOnSurface(primaryVibrant, false),
        accentColor: ensureReadableOnSurface(primaryVibrant, false),
        isLightBg: false,
      },
    },
    {
      id: 'flag-editorial-light',
      name: 'Editorial Flag Paper',
      description: `Soft tinted paper canvas with deep flag-ink borders`,
      colors: {
        enabled: true,
        bgColor: lightBg,
        targetBorderColor: ensureReadableOnSurface(primaryVibrant, true),
        sourceBorderColor: ensureReadableOnSurface(secondaryVibrant, true),
        accentColor: ensureReadableOnSurface(primaryVibrant, true),
        isLightBg: true,
      },
    },
  ];
}
