export type FlagEmblemType =
  | 'none'
  | 'chakra'
  | 'crescent_star'
  | 'sun'
  | 'usa_canton'
  | 'brazil_globe'
  | 'uk_cross'
  | 'nordic_cross'
  | 'maple_leaf'
  | 'circle_center'
  | 'turkey_crescent'
  | 'star_center'
  | 'stars_five'
  | 'swiss_cross';

export interface FlagSpec {
  bands: string[];
  weights?: number[];
  orientation?: 'horizontal' | 'vertical';
  emblem?: FlagEmblemType;
  emblemColor?: string;
  pourPalette?: string[];
  whiteBandDotColor?: string;
}

export interface CountryRecord {
  id: string;
  name: string;
  atlasName: string;
  iso2: string;
  continent: string;
  totalAreaKm2: number;
  fact: string;
  flag: FlagSpec;
  filterOverseas?: boolean;
  isWellKnownComparison?: boolean;
}

export interface VideoThemeStyle {
  id: string;
  name: string;
  description: string;
  bgColor: string;
  gridColor: string;
  titleColor: string;
  accentColor: string;
  targetGlowColor: string;
  sourceGlowColor: string;
  subLabelColor: string;
  verdictBorderColor: string;
  leftoverGlowColor: string;
}

export const VIDEO_THEMES: VideoThemeStyle[] = [
  {
    id: 'classic-gold-cyan',
    name: 'Classic Gold & Cyan',
    description: 'Reference viral look: deep navy grid, cyan target glow, gold counter',
    bgColor: '#060A15',
    gridColor: 'rgba(148, 163, 184, 0.065)',
    titleColor: '#F8FAFC',
    accentColor: '#F5C518',
    targetGlowColor: '#00E5FF',
    sourceGlowColor: '#E2E8F0',
    subLabelColor: '#CBD5E1',
    verdictBorderColor: '#F5C518',
    leftoverGlowColor: '#22C55E',
  },
  {
    id: 'emerald-amber',
    name: 'Emerald & Amber',
    description: 'Forest charcoal canvas with emerald outline and warm amber digits',
    bgColor: '#070D0B',
    gridColor: 'rgba(52, 211, 153, 0.055)',
    titleColor: '#F1F5F9',
    accentColor: '#FBBF24',
    targetGlowColor: '#10B981',
    sourceGlowColor: '#E2E8F0',
    subLabelColor: '#94A3B8',
    verdictBorderColor: '#FBBF24',
    leftoverGlowColor: '#34D399',
  },
  {
    id: 'crimson-ice',
    name: 'Crimson & Ice',
    description: 'High-contrast obsidian stage with ice-blue outline and coral verdict',
    bgColor: '#08090F',
    gridColor: 'rgba(56, 189, 248, 0.055)',
    titleColor: '#FFFFFF',
    accentColor: '#FB7185',
    targetGlowColor: '#38BDF8',
    sourceGlowColor: '#F1F5F9',
    subLabelColor: '#CBD5E1',
    verdictBorderColor: '#FB7185',
    leftoverGlowColor: '#38BDF8',
  },
  {
    id: 'violet-lime',
    name: 'Midnight & Electric Lime',
    description: 'Deep indigo canvas with sharp lime border and bright gold typography',
    bgColor: '#090714',
    gridColor: 'rgba(167, 139, 250, 0.06)',
    titleColor: '#F8FAFC',
    accentColor: '#A3E635',
    targetGlowColor: '#C084FC',
    sourceGlowColor: '#E2E8F0',
    subLabelColor: '#DDD6FE',
    verdictBorderColor: '#A3E635',
    leftoverGlowColor: '#FACC15',
  },
  {
    id: 'copper-teal',
    name: 'Slate & Copper Teal',
    description: 'Editorial slate backdrop with bright teal target and warm copper accent',
    bgColor: '#0B1016',
    gridColor: 'rgba(45, 212, 191, 0.055)',
    titleColor: '#F8FAFC',
    accentColor: '#FB923C',
    targetGlowColor: '#2DD4BF',
    sourceGlowColor: '#E2E8F0',
    subLabelColor: '#CBD5E1',
    verdictBorderColor: '#FB923C',
    leftoverGlowColor: '#4ADE80',
  },
];

export type MapVisualId =
  | 'dark-grid'
  | 'satellite'
  | 'minimalist'
  | 'political'
  | 'topographic';

export interface MapVisualTheme {
  id: MapVisualId;
  name: string;
  description: string;
  isLight: boolean;
  swatchTop: string;
  swatchBottom: string;
  swatchLine: string;
  targetInteriorColor: string;
  targetDotColor: string;
  sourceEmptyColor: string;
}

export const MAP_VISUAL_THEMES: MapVisualTheme[] = [
  {
    id: 'dark-grid',
    name: 'Studio Grid',
    description: 'Deep obsidian coordinate grid & glowing neon outlines',
    isLight: false,
    swatchTop: '#060A15',
    swatchBottom: '#0B1224',
    swatchLine: '#38BDF8',
    targetInteriorColor: '#090E1A',
    targetDotColor: 'rgba(148, 163, 184, 0.22)',
    sourceEmptyColor: '#080C17',
  },
  {
    id: 'satellite',
    name: 'Satellite',
    description: 'Orbital deep-ocean night imagery, starfield & lat/lon arcs',
    isLight: false,
    swatchTop: '#030916',
    swatchBottom: '#0B2340',
    swatchLine: '#38BDF8',
    targetInteriorColor: '#071526',
    targetDotColor: 'rgba(56, 189, 248, 0.20)',
    sourceEmptyColor: '#061120',
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    description: 'Clean warm-alabaster editorial paper with crisp dark ink',
    isLight: true,
    swatchTop: '#F5F3EE',
    swatchBottom: '#E7E2D8',
    swatchLine: '#0F172A',
    targetInteriorColor: '#E5E0D6',
    targetDotColor: 'rgba(15, 23, 42, 0.16)',
    sourceEmptyColor: '#DDD7CB',
  },
  {
    id: 'political',
    name: 'Political',
    description: 'Cartographic atlas ocean graticule, neatline & compass rose',
    isLight: false,
    swatchTop: '#0A1C34',
    swatchBottom: '#112E4F',
    swatchLine: '#F5C518',
    targetInteriorColor: '#122B4A',
    targetDotColor: 'rgba(226, 232, 240, 0.20)',
    sourceEmptyColor: '#0D213B',
  },
  {
    id: 'topographic',
    name: 'Topographic',
    description: 'Alpine terrain contours & elevation isolines across relief',
    isLight: false,
    swatchTop: '#091510',
    swatchBottom: '#10261E',
    swatchLine: '#34D399',
    targetInteriorColor: '#0C1D17',
    targetDotColor: 'rgba(52, 211, 153, 0.22)',
    sourceEmptyColor: '#0A1813',
  },
];

export type PourTransitionId =
  | 'ribbon-stream'
  | 'liquid-wave'
  | 'geometric-grid'
  | 'pixel-dissolve';

export interface PourTransitionOption {
  id: PourTransitionId;
  name: string;
  description: string;
}

export const POUR_TRANSITIONS: PourTransitionOption[] = [
  {
    id: 'ribbon-stream',
    name: 'Ribbon Stream',
    description: 'Classic horizontal slice ribbons arcing smoothly across',
  },
  {
    id: 'liquid-wave',
    name: 'Liquid Wave',
    description: 'Undulating fluid droplets & cresting wave fill meniscus',
  },
  {
    id: 'geometric-grid',
    name: 'Geometric Grid',
    description: 'Stepped orthogonal trajectory with rotating crystal shards',
  },
  {
    id: 'pixel-dissolve',
    name: 'Pixel Dissolve',
    description: 'Scattered digital micro-pixels coalescing inside target',
  },
];

export type MapOverlayId =
  | 'none'
  | 'geo-graticule'
  | 'compass-cartography'
  | 'topo-shading'
  | 'hud-crosshair'
  | 'orbital-radar';

export interface MapOverlayTemplate {
  id: MapOverlayId;
  name: string;
  description: string;
  badge: string;
}

export const MAP_OVERLAY_TEMPLATES: MapOverlayTemplate[] = [
  {
    id: 'none',
    name: 'Theme Default',
    description: 'Clean background with no extra overlay layer',
    badge: 'Clean',
  },
  {
    id: 'geo-graticule',
    name: 'Geographic Grid',
    description: 'Curved lat/lon meridians, equator & degree labels',
    badge: 'Grid',
  },
  {
    id: 'compass-cartography',
    name: 'Compass Rose & Atlas',
    description: 'Ornate 8-point compass rose, neatline frame & scale bar',
    badge: 'Compass',
  },
  {
    id: 'topo-shading',
    name: 'Topographical Shading',
    description: 'Layered elevation hillshading & contour isolines',
    badge: 'Relief',
  },
  {
    id: 'hud-crosshair',
    name: 'Telemetry Crosshair',
    description: 'Corner frame brackets, rulers & center reticle',
    badge: 'HUD',
  },
  {
    id: 'orbital-radar',
    name: 'Orbital Range Rings',
    description: 'Concentric geodesic circles & azimuth spokes',
    badge: 'Radar',
  },
];

export type SceneTransitionId =
  | 'cut'
  | 'slide-in'
  | 'zoom-pulse'
  | 'fade-blur'
  | 'wipe-reveal';

export interface SceneTransitionOption {
  id: SceneTransitionId;
  name: string;
  description: string;
}

export const SCENE_TRANSITIONS: SceneTransitionOption[] = [
  {
    id: 'cut',
    name: 'Crisp Cut',
    description: 'Instant clean cuts between intro, verdict & cards',
  },
  {
    id: 'slide-in',
    name: 'Slide-In',
    description: 'Maps & end cards glide smoothly in from stage edges',
  },
  {
    id: 'zoom-pulse',
    name: 'Zoom-Pulse',
    description: 'Dynamic scale entrance & rhythmic verdict zoom pulse',
  },
  {
    id: 'fade-blur',
    name: 'Fade-Blur',
    description: 'Soft cinematic blur dissolve across scene transitions',
  },
  {
    id: 'wipe-reveal',
    name: 'Split Wipe',
    description: 'Clean directional curtain sweep revealing new scenes',
  },
];

// Core detailed country entries with custom flag emblems and verified total areas (CIA World Factbook / Wikipedia)
const DETAILED_COUNTRIES: CountryRecord[] = [
  {
    id: 'RUS',
    name: 'Russia',
    atlasName: 'Russia',
    iso2: 'RU',
    continent: 'Europe / Asia',
    totalAreaKm2: 17098246,
    fact: 'Largest country on Earth, spanning 11 time zones across Eurasia.',
    isWellKnownComparison: true,
    flag: { bands: ['#FFFFFF', '#0039A6', '#D52B1E'], pourPalette: ['#FFFFFF', '#0039A6', '#D52B1E'] },
  },
  {
    id: 'CAN',
    name: 'Canada',
    atlasName: 'Canada',
    iso2: 'CA',
    continent: 'North America',
    totalAreaKm2: 9984670,
    fact: 'Second-largest country globally with the longest coastline in the world.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FF0000', '#FFFFFF', '#FF0000'],
      weights: [0.25, 0.5, 0.25],
      orientation: 'vertical',
      emblem: 'maple_leaf',
      emblemColor: '#FF0000',
      pourPalette: ['#FF0000', '#FFFFFF', '#D80621'],
    },
  },
  {
    id: 'USA',
    name: 'United States',
    atlasName: 'United States of America',
    iso2: 'US',
    continent: 'North America',
    totalAreaKm2: 9833517,
    fact: 'Third-largest country by total area including Alaska and Hawaii.',
    filterOverseas: true,
    isWellKnownComparison: true,
    flag: {
      bands: ['#B22234', '#FFFFFF', '#B22234', '#FFFFFF', '#B22234', '#FFFFFF', '#B22234'],
      emblem: 'usa_canton',
      emblemColor: '#3C3B6E',
      pourPalette: ['#B22234', '#FFFFFF', '#3C3B6E'],
      whiteBandDotColor: '#3C3B6E',
    },
  },
  {
    id: 'CHN',
    name: 'China',
    atlasName: 'China',
    iso2: 'CN',
    continent: 'Asia',
    totalAreaKm2: 9596961,
    fact: 'Fourth-largest country by total area, bordering 14 nations.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#DE2910', '#DE2910', '#DE2910'],
      emblem: 'stars_five',
      emblemColor: '#FFDE00',
      pourPalette: ['#DE2910', '#FFDE00', '#C81D0A'],
    },
  },
  {
    id: 'BRA',
    name: 'Brazil',
    atlasName: 'Brazil',
    iso2: 'BR',
    continent: 'South America',
    totalAreaKm2: 8515767,
    fact: 'Covers nearly half of South America and contains most of the Amazon Basin.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#009C3B', '#FFDF00', '#009C3B'],
      weights: [0.3, 0.4, 0.3],
      emblem: 'brazil_globe',
      emblemColor: '#002776',
      pourPalette: ['#009C3B', '#FFDF00', '#002776'],
    },
  },
  {
    id: 'AUS',
    name: 'Australia',
    atlasName: 'Australia',
    iso2: 'AU',
    continent: 'Oceania',
    totalAreaKm2: 7692024,
    fact: 'Sixth-largest country and the only nation spanning an entire continent.',
    filterOverseas: true,
    isWellKnownComparison: true,
    flag: {
      bands: ['#00008B', '#00008B', '#00008B'],
      emblem: 'uk_cross',
      emblemColor: '#FFFFFF',
      pourPalette: ['#00008B', '#FFFFFF', '#FF0000'],
    },
  },
  {
    id: 'IND',
    name: 'India',
    atlasName: 'India',
    iso2: 'IN',
    continent: 'Asia',
    totalAreaKm2: 3287263,
    fact: 'Seventh-largest country globally, stretching 3,214 km north to south.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FF9933', '#FFFFFF', '#138808'],
      weights: [0.33, 0.34, 0.33],
      emblem: 'chakra',
      emblemColor: '#000080',
      pourPalette: ['#FF9933', '#FFFFFF', '#138808'],
      whiteBandDotColor: '#0038A8',
    },
  },
  {
    id: 'ARG',
    name: 'Argentina',
    atlasName: 'Argentina',
    iso2: 'AR',
    continent: 'South America',
    totalAreaKm2: 2780400,
    fact: 'Eighth-largest country in the world and second-largest in South America.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#74ACDF', '#FFFFFF', '#74ACDF'],
      weights: [0.33, 0.34, 0.33],
      emblem: 'sun',
      emblemColor: '#F6B40E',
      pourPalette: ['#74ACDF', '#FFFFFF', '#F6B40E'],
      whiteBandDotColor: '#F6B40E',
    },
  },
  {
    id: 'KAZ',
    name: 'Kazakhstan',
    atlasName: 'Kazakhstan',
    iso2: 'KZ',
    continent: 'Asia',
    totalAreaKm2: 2724900,
    fact: 'World’s largest landlocked country, nearly the size of Western Europe.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#00AFCA', '#00AFCA', '#00AFCA'],
      emblem: 'sun',
      emblemColor: '#FEC50C',
      pourPalette: ['#00AFCA', '#FEC50C', '#008BA3'],
    },
  },
  {
    id: 'DZA',
    name: 'Algeria',
    atlasName: 'Algeria',
    iso2: 'DZ',
    continent: 'Africa',
    totalAreaKm2: 2381741,
    fact: 'Largest country in Africa and the Arab world, dominated by the Sahara.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#006233', '#FFFFFF'],
      orientation: 'vertical',
      emblem: 'crescent_star',
      emblemColor: '#D21034',
      pourPalette: ['#006233', '#FFFFFF', '#D21034'],
    },
  },
  {
    id: 'COD',
    name: 'DR Congo',
    atlasName: 'Dem. Rep. Congo',
    iso2: 'CD',
    continent: 'Africa',
    totalAreaKm2: 2344858,
    fact: 'Second-largest country in Africa, home to the Congo Rainforest.',
    isWellKnownComparison: true,
    flag: { bands: ['#007FFF', '#F7D618', '#CE1021'], pourPalette: ['#007FFF', '#F7D618', '#CE1021'] },
  },
  {
    id: 'GRL',
    name: 'Greenland',
    atlasName: 'Greenland',
    iso2: 'GL',
    continent: 'North America',
    totalAreaKm2: 2166086,
    fact: 'World’s largest island, ~80% covered by an ice sheet.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FFFFFF', '#D00C33'],
      emblem: 'circle_center',
      emblemColor: '#D00C33',
      pourPalette: ['#FFFFFF', '#D00C33'],
    },
  },
  {
    id: 'SAU',
    name: 'Saudi Arabia',
    atlasName: 'Saudi Arabia',
    iso2: 'SA',
    continent: 'Asia',
    totalAreaKm2: 2149690,
    fact: 'Largest country in the Middle East, occupying most of the Arabian Peninsula.',
    isWellKnownComparison: true,
    flag: { bands: ['#006C35', '#006C35', '#006C35'], pourPalette: ['#006C35', '#FFFFFF', '#0A8A47'] },
  },
  {
    id: 'MEX',
    name: 'Mexico',
    atlasName: 'Mexico',
    iso2: 'MX',
    continent: 'North America',
    totalAreaKm2: 1964375,
    fact: 'Spans deserts, Sierra Madre mountain ranges, and tropical lowlands.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#006847', '#FFFFFF', '#CE1126'],
      orientation: 'vertical',
      emblem: 'circle_center',
      emblemColor: '#8B5A2B',
      pourPalette: ['#006847', '#FFFFFF', '#CE1126'],
    },
  },
  {
    id: 'IDN',
    name: 'Indonesia',
    atlasName: 'Indonesia',
    iso2: 'ID',
    continent: 'Asia',
    totalAreaKm2: 1904569,
    fact: 'World’s largest archipelagic state with over 17,000 islands.',
    isWellKnownComparison: true,
    flag: { bands: ['#FF0000', '#FFFFFF'], pourPalette: ['#FF0000', '#FFFFFF'] },
  },
  {
    id: 'SDN',
    name: 'Sudan',
    atlasName: 'Sudan',
    iso2: 'SD',
    continent: 'Africa',
    totalAreaKm2: 1861484,
    fact: 'Third-largest country in Africa, where the Blue and White Nile meet.',
    flag: { bands: ['#D21034', '#FFFFFF', '#000000'], pourPalette: ['#D21034', '#FFFFFF', '#007229'] },
  },
  {
    id: 'LBY',
    name: 'Libya',
    atlasName: 'Libya',
    iso2: 'LY',
    continent: 'Africa',
    totalAreaKm2: 1759540,
    fact: 'Fourth-largest country in Africa with 1,770 km of Mediterranean coast.',
    flag: {
      bands: ['#E70013', '#000000', '#239E46'],
      weights: [0.25, 0.5, 0.25],
      emblem: 'crescent_star',
      emblemColor: '#FFFFFF',
      pourPalette: ['#E70013', '#239E46', '#FFFFFF'],
    },
  },
  {
    id: 'IRN',
    name: 'Iran',
    atlasName: 'Iran',
    iso2: 'IR',
    continent: 'Asia',
    totalAreaKm2: 1648195,
    fact: 'Second-largest country in the Middle East, framed by Zagros and Alborz peaks.',
    isWellKnownComparison: true,
    flag: { bands: ['#239F40', '#FFFFFF', '#DA0000'], pourPalette: ['#239F40', '#FFFFFF', '#DA0000'] },
  },
  {
    id: 'MNG',
    name: 'Mongolia',
    atlasName: 'Mongolia',
    iso2: 'MN',
    continent: 'Asia',
    totalAreaKm2: 1564110,
    fact: 'Most sparsely populated sovereign nation, stretching across the steppe.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#DA2032', '#0066B3', '#DA2032'],
      orientation: 'vertical',
      emblem: 'sun',
      emblemColor: '#FFD900',
      pourPalette: ['#DA2032', '#0066B3', '#FFD900'],
    },
  },
  {
    id: 'PER',
    name: 'Peru',
    atlasName: 'Peru',
    iso2: 'PE',
    continent: 'South America',
    totalAreaKm2: 1285216,
    fact: 'Third-largest South American country across Pacific coast, Andes, and Amazon.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#D91023', '#FFFFFF', '#D91023'],
      orientation: 'vertical',
      pourPalette: ['#D91023', '#FFFFFF'],
    },
  },
  {
    id: 'ZAF',
    name: 'South Africa',
    atlasName: 'South Africa',
    iso2: 'ZA',
    continent: 'Africa',
    totalAreaKm2: 1221037,
    fact: 'Spans the southern tip of Africa bordering both the Atlantic and Indian Oceans.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#E03C31', '#FFFFFF', '#007749', '#FFFFFF', '#001489'],
      weights: [0.3, 0.08, 0.24, 0.08, 0.3],
      pourPalette: ['#E03C31', '#007749', '#FFB81C', '#001489'],
    },
  },
  {
    id: 'COL',
    name: 'Colombia',
    atlasName: 'Colombia',
    iso2: 'CO',
    continent: 'South America',
    totalAreaKm2: 1141748,
    fact: 'Only South American nation with coastlines on both the Pacific and Caribbean.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FCD116', '#003893', '#CE1126'],
      weights: [0.5, 0.25, 0.25],
      pourPalette: ['#FCD116', '#003893', '#CE1126'],
    },
  },
  {
    id: 'ETH',
    name: 'Ethiopia',
    atlasName: 'Ethiopia',
    iso2: 'ET',
    continent: 'Africa',
    totalAreaKm2: 1104300,
    fact: 'World’s most populous landlocked country, centered on the Ethiopian Highlands.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#078930', '#FCDD09', '#DA121A'],
      emblem: 'star_center',
      emblemColor: '#0F47AF',
      pourPalette: ['#078930', '#FCDD09', '#DA121A'],
    },
  },
  {
    id: 'EGY',
    name: 'Egypt',
    atlasName: 'Egypt',
    iso2: 'EG',
    continent: 'Africa / Asia',
    totalAreaKm2: 1002450,
    fact: 'Transcontinental nation spanning northeast Africa and the Sinai Peninsula.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#CE1126', '#FFFFFF', '#000000'],
      emblem: 'sun',
      emblemColor: '#C09300',
      pourPalette: ['#CE1126', '#FFFFFF', '#C09300'],
    },
  },
  {
    id: 'NGA',
    name: 'Nigeria',
    atlasName: 'Nigeria',
    iso2: 'NG',
    continent: 'Africa',
    totalAreaKm2: 923768,
    fact: 'Africa’s most populous nation, covering the Niger River delta and savanna.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#008751', '#FFFFFF', '#008751'],
      orientation: 'vertical',
      pourPalette: ['#008751', '#FFFFFF'],
    },
  },
  {
    id: 'PAK',
    name: 'Pakistan',
    atlasName: 'Pakistan',
    iso2: 'PK',
    continent: 'Asia',
    totalAreaKm2: 881913,
    fact: 'Spans from the Arabian Sea coast up to K2 in the Karakoram mountains.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FFFFFF', '#01411C'],
      weights: [0.25, 0.75],
      orientation: 'vertical',
      emblem: 'crescent_star',
      emblemColor: '#FFFFFF',
      pourPalette: ['#01411C', '#FFFFFF', '#117A37'],
      whiteBandDotColor: '#01411C',
    },
  },
  {
    id: 'TUR',
    name: 'Turkey',
    atlasName: 'Turkey',
    iso2: 'TR',
    continent: 'Asia / Europe',
    totalAreaKm2: 783562,
    fact: 'Bridges Southeastern Europe and Western Asia across the Bosphorus Strait.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#E30A17', '#E30A17', '#E30A17'],
      emblem: 'turkey_crescent',
      emblemColor: '#FFFFFF',
      pourPalette: ['#E30A17', '#FFFFFF', '#B80812'],
    },
  },
  {
    id: 'CHL',
    name: 'Chile',
    atlasName: 'Chile',
    iso2: 'CL',
    continent: 'South America',
    totalAreaKm2: 756102,
    fact: 'Stretches over 4,270 km north to south along the western Andes.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FFFFFF', '#D52B1E'],
      emblem: 'usa_canton',
      emblemColor: '#0039A6',
      pourPalette: ['#0039A6', '#FFFFFF', '#D52B1E'],
    },
  },
  {
    id: 'MMR',
    name: 'Myanmar',
    atlasName: 'Myanmar',
    iso2: 'MM',
    continent: 'Asia',
    totalAreaKm2: 676578,
    fact: 'Largest country in mainland Southeast Asia.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FECB00', '#34B233', '#EA2839'],
      emblem: 'star_center',
      emblemColor: '#FFFFFF',
      pourPalette: ['#FECB00', '#34B233', '#EA2839'],
    },
  },
  {
    id: 'AFG',
    name: 'Afghanistan',
    atlasName: 'Afghanistan',
    iso2: 'AF',
    continent: 'Asia',
    totalAreaKm2: 652867,
    fact: 'Mountainous crossroads of Central and South Asia along the Hindu Kush.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#000000', '#BF0000', '#009900'],
      orientation: 'vertical',
      pourPalette: ['#009900', '#BF0000', '#FFFFFF'],
    },
  },
  {
    id: 'FRA',
    name: 'France',
    atlasName: 'France',
    iso2: 'FR',
    continent: 'Europe',
    totalAreaKm2: 643801,
    fact: 'Largest country in the European Union by total area.',
    filterOverseas: true,
    isWellKnownComparison: true,
    flag: {
      bands: ['#002395', '#FFFFFF', '#ED2939'],
      orientation: 'vertical',
      pourPalette: ['#002395', '#FFFFFF', '#ED2939'],
    },
  },
  {
    id: 'UKR',
    name: 'Ukraine',
    atlasName: 'Ukraine',
    iso2: 'UA',
    continent: 'Europe',
    totalAreaKm2: 603550,
    fact: 'Largest country wholly within the European continent.',
    isWellKnownComparison: true,
    flag: { bands: ['#005BBB', '#FFD500'], pourPalette: ['#005BBB', '#FFD500'] },
  },
  {
    id: 'MDG',
    name: 'Madagascar',
    atlasName: 'Madagascar',
    iso2: 'MG',
    continent: 'Africa',
    totalAreaKm2: 587041,
    fact: 'Fourth-largest island in the world, separated from Africa 88M years ago.',
    isWellKnownComparison: true,
    flag: { bands: ['#FC3D32', '#007E3A'], pourPalette: ['#FFFFFF', '#FC3D32', '#007E3A'] },
  },
  {
    id: 'KEN',
    name: 'Kenya',
    atlasName: 'Kenya',
    iso2: 'KE',
    continent: 'Africa',
    totalAreaKm2: 580367,
    fact: 'Bisected by the Equator and the East African Rift Valley.',
    isWellKnownComparison: true,
    flag: { bands: ['#000000', '#BB0000', '#006600'], pourPalette: ['#BB0000', '#FFFFFF', '#006600'] },
  },
  {
    id: 'THA',
    name: 'Thailand',
    atlasName: 'Thailand',
    iso2: 'TH',
    continent: 'Asia',
    totalAreaKm2: 513120,
    fact: 'Spans from northern mountain ranges down to the Malay Peninsula.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#A51931', '#F4F5F8', '#2D2A4A', '#F4F5F8', '#A51931'],
      weights: [0.16, 0.17, 0.34, 0.17, 0.16],
      pourPalette: ['#A51931', '#FFFFFF', '#2D2A4A'],
    },
  },
  {
    id: 'ESP',
    name: 'Spain',
    atlasName: 'Spain',
    iso2: 'ES',
    continent: 'Europe',
    totalAreaKm2: 505992,
    fact: 'Covers most of the Iberian Peninsula plus the Balearic and Canary Islands.',
    isWellKnownComparison: true,
    flag: { bands: ['#AA151B', '#F1BF00', '#AA151B'], weights: [0.25, 0.5, 0.25], pourPalette: ['#AA151B', '#F1BF00'] },
  },
  {
    id: 'SWE',
    name: 'Sweden',
    atlasName: 'Sweden',
    iso2: 'SE',
    continent: 'Europe',
    totalAreaKm2: 450295,
    fact: 'Largest Nordic country, containing nearly 100,000 lakes.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#006AA7', '#006AA7', '#006AA7'],
      emblem: 'nordic_cross',
      emblemColor: '#FECC02',
      pourPalette: ['#006AA7', '#FECC02'],
    },
  },
  {
    id: 'MAR',
    name: 'Morocco',
    atlasName: 'Morocco',
    iso2: 'MA',
    continent: 'Africa',
    totalAreaKm2: 446550,
    fact: 'Northwestern African nation spanning the Atlas Mountains and Atlantic coast.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#C1272D', '#C1272D', '#C1272D'],
      emblem: 'star_center',
      emblemColor: '#006233',
      pourPalette: ['#C1272D', '#006233'],
    },
  },
  {
    id: 'IRQ',
    name: 'Iraq',
    atlasName: 'Iraq',
    iso2: 'IQ',
    continent: 'Asia',
    totalAreaKm2: 438317,
    fact: 'Centered on the Tigris–Euphrates river valley of historic Mesopotamia.',
    isWellKnownComparison: true,
    flag: { bands: ['#CE1126', '#FFFFFF', '#000000'], pourPalette: ['#CE1126', '#FFFFFF', '#007A3D'] },
  },
  {
    id: 'NOR',
    name: 'Norway',
    atlasName: 'Norway',
    iso2: 'NO',
    continent: 'Europe',
    totalAreaKm2: 385207,
    fact: 'Famous for deep coastal fjords stretching well north of the Arctic Circle.',
    filterOverseas: true,
    isWellKnownComparison: true,
    flag: {
      bands: ['#BA0C2F', '#BA0C2F', '#BA0C2F'],
      emblem: 'nordic_cross',
      emblemColor: '#00205B',
      pourPalette: ['#BA0C2F', '#FFFFFF', '#00205B'],
    },
  },
  {
    id: 'JPN',
    name: 'Japan',
    atlasName: 'Japan',
    iso2: 'JP',
    continent: 'Asia',
    totalAreaKm2: 377975,
    fact: 'Pacific island arc of 14,125 islands led by Honshu, Hokkaido, Kyushu, Shikoku.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FFFFFF', '#FFFFFF', '#FFFFFF'],
      emblem: 'circle_center',
      emblemColor: '#BC002D',
      pourPalette: ['#FFFFFF', '#BC002D'],
    },
  },
  {
    id: 'DEU',
    name: 'Germany',
    atlasName: 'Germany',
    iso2: 'DE',
    continent: 'Europe',
    totalAreaKm2: 357592,
    fact: 'Central European nation bordering nine neighboring countries.',
    isWellKnownComparison: true,
    flag: { bands: ['#111111', '#DD0000', '#FFCE00'], pourPalette: ['#1E293B', '#DD0000', '#FFCE00'] },
  },
  {
    id: 'FIN',
    name: 'Finland',
    atlasName: 'Finland',
    iso2: 'FI',
    continent: 'Europe',
    totalAreaKm2: 338455,
    fact: 'Land of a thousand lakes, roughly 10% covered by inland water.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FFFFFF', '#FFFFFF', '#FFFFFF'],
      emblem: 'nordic_cross',
      emblemColor: '#003580',
      pourPalette: ['#FFFFFF', '#003580'],
    },
  },
  {
    id: 'VNM',
    name: 'Vietnam',
    atlasName: 'Vietnam',
    iso2: 'VN',
    continent: 'Asia',
    totalAreaKm2: 331212,
    fact: 'S-shaped coastal country running 1,650 km along the South China Sea.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#DA251D', '#DA251D', '#DA251D'],
      emblem: 'star_center',
      emblemColor: '#FFFF00',
      pourPalette: ['#DA251D', '#FFFF00'],
    },
  },
  {
    id: 'MYS',
    name: 'Malaysia',
    atlasName: 'Malaysia',
    iso2: 'MY',
    continent: 'Asia',
    totalAreaKm2: 330803,
    fact: 'Split across Peninsular Malaysia and Malaysian Borneo.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#CC0001', '#FFFFFF', '#CC0001', '#FFFFFF', '#CC0001'],
      emblem: 'usa_canton',
      emblemColor: '#010066',
      pourPalette: ['#CC0001', '#FFFFFF', '#010066', '#FFCC00'],
    },
  },
  {
    id: 'POL',
    name: 'Poland',
    atlasName: 'Poland',
    iso2: 'PL',
    continent: 'Europe',
    totalAreaKm2: 312696,
    fact: 'Extends from the Baltic Sea coast to the Carpathian Mountains.',
    isWellKnownComparison: true,
    flag: { bands: ['#FFFFFF', '#DC143C'], pourPalette: ['#FFFFFF', '#DC143C'] },
  },
  {
    id: 'ITA',
    name: 'Italy',
    atlasName: 'Italy',
    iso2: 'IT',
    continent: 'Europe',
    totalAreaKm2: 301340,
    fact: 'Iconic Mediterranean peninsula including Sicily and Sardinia.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#009246', '#FFFFFF', '#CE2B37'],
      orientation: 'vertical',
      pourPalette: ['#009246', '#FFFFFF', '#CE2B37'],
    },
  },
  {
    id: 'PHL',
    name: 'Philippines',
    atlasName: 'Philippines',
    iso2: 'PH',
    continent: 'Asia',
    totalAreaKm2: 300000,
    fact: 'Archipelago of 7,641 islands in the western Pacific Ocean.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#0038A8', '#CE1126'],
      emblem: 'sun',
      emblemColor: '#FCD116',
      pourPalette: ['#0038A8', '#FFFFFF', '#CE1126'],
    },
  },
  {
    id: 'NZL',
    name: 'New Zealand',
    atlasName: 'New Zealand',
    iso2: 'NZ',
    continent: 'Oceania',
    totalAreaKm2: 268838,
    fact: 'Two main islands shaped by volcanic peaks and Southern Alps glaciers.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#012169', '#012169', '#012169'],
      emblem: 'uk_cross',
      emblemColor: '#C8102E',
      pourPalette: ['#012169', '#FFFFFF', '#C8102E'],
    },
  },
  {
    id: 'GBR',
    name: 'United Kingdom',
    atlasName: 'United Kingdom',
    iso2: 'GB',
    continent: 'Europe',
    totalAreaKm2: 243610,
    fact: 'Comprises Great Britain and Northern Ireland off northwest Europe.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#012169', '#FFFFFF', '#C8102E'],
      emblem: 'uk_cross',
      emblemColor: '#C8102E',
      pourPalette: ['#012169', '#FFFFFF', '#C8102E'],
    },
  },
  {
    id: 'ROU',
    name: 'Romania',
    atlasName: 'Romania',
    iso2: 'RO',
    continent: 'Europe',
    totalAreaKm2: 238397,
    fact: 'Home to the Carpathian arc and the Danube River Delta.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#002B7F', '#FCD116', '#CE1126'],
      orientation: 'vertical',
      pourPalette: ['#002B7F', '#FCD116', '#CE1126'],
    },
  },
  {
    id: 'BGD',
    name: 'Bangladesh',
    atlasName: 'Bangladesh',
    iso2: 'BD',
    continent: 'Asia',
    totalAreaKm2: 148460,
    fact: 'Sits on the world’s largest river delta formed by the Ganges and Brahmaputra.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#006A4E', '#006A4E', '#006A4E'],
      emblem: 'circle_center',
      emblemColor: '#F42A41',
      pourPalette: ['#006A4E', '#F42A41'],
    },
  },
  {
    id: 'NPL',
    name: 'Nepal',
    atlasName: 'Nepal',
    iso2: 'NP',
    continent: 'Asia',
    totalAreaKm2: 147516,
    fact: 'Contains eight of the world’s ten tallest mountain peaks including Everest.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#DC143C', '#003893', '#DC143C'],
      emblem: 'sun',
      emblemColor: '#FFFFFF',
      pourPalette: ['#DC143C', '#003893', '#FFFFFF'],
    },
  },
  {
    id: 'GRC',
    name: 'Greece',
    atlasName: 'Greece',
    iso2: 'GR',
    continent: 'Europe',
    totalAreaKm2: 131957,
    fact: 'Features one of the longest coastlines in the Mediterranean with 6,000 islands.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#0D5EAF', '#FFFFFF', '#0D5EAF', '#FFFFFF', '#0D5EAF'],
      emblem: 'usa_canton',
      emblemColor: '#0D5EAF',
      pourPalette: ['#0D5EAF', '#FFFFFF'],
    },
  },
  {
    id: 'CUB',
    name: 'Cuba',
    atlasName: 'Cuba',
    iso2: 'CU',
    continent: 'North America',
    totalAreaKm2: 109884,
    fact: 'Largest island nation in the Caribbean Sea.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#002A8F', '#FFFFFF', '#002A8F', '#FFFFFF', '#002A8F'],
      emblem: 'star_center',
      emblemColor: '#CF142B',
      pourPalette: ['#002A8F', '#FFFFFF', '#CF142B'],
    },
  },
  {
    id: 'ISL',
    name: 'Iceland',
    atlasName: 'Iceland',
    iso2: 'IS',
    continent: 'Europe',
    totalAreaKm2: 103000,
    fact: 'Volcanic North Atlantic island located just below the Arctic Circle.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#02529C', '#02529C', '#02529C'],
      emblem: 'nordic_cross',
      emblemColor: '#DC1E35',
      pourPalette: ['#02529C', '#FFFFFF', '#DC1E35'],
    },
  },
  {
    id: 'KOR',
    name: 'South Korea',
    atlasName: 'South Korea',
    iso2: 'KR',
    continent: 'Asia',
    totalAreaKm2: 100210,
    fact: 'Occupies the southern half of the mountainous Korean Peninsula.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FFFFFF', '#FFFFFF', '#FFFFFF'],
      emblem: 'circle_center',
      emblemColor: '#CD2E3A',
      pourPalette: ['#FFFFFF', '#CD2E3A', '#0047A0'],
    },
  },
  {
    id: 'PRT',
    name: 'Portugal',
    atlasName: 'Portugal',
    iso2: 'PT',
    continent: 'Europe',
    totalAreaKm2: 92212,
    fact: 'Westernmost country of mainland Europe along the Atlantic Ocean.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#006600', '#FF0000'],
      weights: [0.4, 0.6],
      orientation: 'vertical',
      emblem: 'circle_center',
      emblemColor: '#FFFF00',
      pourPalette: ['#006600', '#FF0000', '#FFFF00'],
    },
  },
  {
    id: 'AUT',
    name: 'Austria',
    atlasName: 'Austria',
    iso2: 'AT',
    continent: 'Europe',
    totalAreaKm2: 83871,
    fact: 'Landlocked Alpine country in Central Europe.',
    isWellKnownComparison: true,
    flag: { bands: ['#ED2939', '#FFFFFF', '#ED2939'], pourPalette: ['#ED2939', '#FFFFFF'] },
  },
  {
    id: 'ARE',
    name: 'UAE',
    atlasName: 'United Arab Emirates',
    iso2: 'AE',
    continent: 'Asia',
    totalAreaKm2: 83600,
    fact: 'Federation of seven emirates along the Persian Gulf coast.',
    isWellKnownComparison: true,
    flag: { bands: ['#00732F', '#FFFFFF', '#000000'], pourPalette: ['#FF0000', '#00732F', '#FFFFFF'] },
  },
  {
    id: 'IRL',
    name: 'Ireland',
    atlasName: 'Ireland',
    iso2: 'IE',
    continent: 'Europe',
    totalAreaKm2: 70273,
    fact: 'Covers roughly five-sixths of the Emerald Isle in the North Atlantic.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#169B62', '#FFFFFF', '#FF883E'],
      orientation: 'vertical',
      pourPalette: ['#169B62', '#FFFFFF', '#FF883E'],
    },
  },
  {
    id: 'LKA',
    name: 'Sri Lanka',
    atlasName: 'Sri Lanka',
    iso2: 'LK',
    continent: 'Asia',
    totalAreaKm2: 65610,
    fact: 'Teardrop-shaped island nation in the Indian Ocean.',
    isWellKnownComparison: true,
    flag: { bands: ['#8D153A', '#EB7400', '#00534E'], pourPalette: ['#8D153A', '#FFBE29', '#00534E'] },
  },
  {
    id: 'NLD',
    name: 'Netherlands',
    atlasName: 'Netherlands',
    iso2: 'NL',
    continent: 'Europe',
    totalAreaKm2: 41850,
    fact: 'Low-lying North Sea nation famous for reclaimed polder lands.',
    filterOverseas: true,
    isWellKnownComparison: true,
    flag: { bands: ['#AE1C28', '#FFFFFF', '#21468B'], pourPalette: ['#AE1C28', '#FFFFFF', '#21468B'] },
  },
  {
    id: 'CHE',
    name: 'Switzerland',
    atlasName: 'Switzerland',
    iso2: 'CH',
    continent: 'Europe',
    totalAreaKm2: 41284,
    fact: 'Central European Alpine republic sharing borders with five nations.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FF0000', '#FF0000', '#FF0000'],
      emblem: 'swiss_cross',
      emblemColor: '#FFFFFF',
      pourPalette: ['#FF0000', '#FFFFFF'],
    },
  },
  {
    id: 'TWN',
    name: 'Taiwan',
    atlasName: 'Taiwan',
    iso2: 'TW',
    continent: 'Asia',
    totalAreaKm2: 36193,
    fact: 'Mountainous East Asian island divided by the Central Mountain Range.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FE0000', '#FE0000', '#FE0000'],
      emblem: 'usa_canton',
      emblemColor: '#000095',
      pourPalette: ['#FE0000', '#000095', '#FFFFFF'],
    },
  },
  {
    id: 'BEL',
    name: 'Belgium',
    atlasName: 'Belgium',
    iso2: 'BE',
    continent: 'Europe',
    totalAreaKm2: 30528,
    fact: 'Western European nation between France, Germany, and the Netherlands.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#000000', '#FAE042', '#ED2939'],
      orientation: 'vertical',
      pourPalette: ['#1E293B', '#FAE042', '#ED2939'],
    },
  },
  {
    id: 'ISR',
    name: 'Israel',
    atlasName: 'Israel',
    iso2: 'IL',
    continent: 'Asia',
    totalAreaKm2: 20770,
    fact: 'Eastern Mediterranean country extending south to the Negev Desert.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#FFFFFF', '#0038B8', '#FFFFFF'],
      emblem: 'star_center',
      emblemColor: '#0038B8',
      pourPalette: ['#FFFFFF', '#0038B8'],
    },
  },
  {
    id: 'SGP',
    name: 'Singapore',
    atlasName: 'Singapore',
    iso2: 'SG',
    continent: 'Asia',
    totalAreaKm2: 734,
    fact: 'Island city-state at the southern tip of the Malay Peninsula.',
    isWellKnownComparison: true,
    flag: {
      bands: ['#EF3340', '#FFFFFF'],
      emblem: 'crescent_star',
      emblemColor: '#FFFFFF',
      pourPalette: ['#EF3340', '#FFFFFF'],
    },
  },
];

// Compact verified dataset for all remaining sovereign countries & major territories in world-atlas
// Format: [id, name, atlasName, iso2, continent, totalAreaKm2, bands, orientation?]
type CompactTuple = [
  string,
  string,
  string,
  string,
  string,
  number,
  string[],
  ('horizontal' | 'vertical')?
];

const COMPACT_COUNTRIES: CompactTuple[] = [
  ['TCD', 'Chad', 'Chad', 'TD', 'Africa', 1284000, ['#002664', '#FECB00', '#C60C30'], 'vertical'],
  ['NER', 'Niger', 'Niger', 'NE', 'Africa', 1267000, ['#E05206', '#FFFFFF', '#0DB02B']],
  ['AGO', 'Angola', 'Angola', 'AO', 'Africa', 1246700, ['#CC092F', '#111111']],
  ['MLI', 'Mali', 'Mali', 'ML', 'Africa', 1240192, ['#14B53A', '#FCD116', '#CE1126'], 'vertical'],
  ['BOL', 'Bolivia', 'Bolivia', 'BO', 'South America', 1098581, ['#D52B1E', '#F9E300', '#007934']],
  ['MRT', 'Mauritania', 'Mauritania', 'MR', 'Africa', 1030700, ['#D01C1F', '#00A95C', '#D01C1F']],
  ['TZA', 'Tanzania', 'Tanzania', 'TZ', 'Africa', 945087, ['#1EB53A', '#FCD116', '#00A3DD']],
  ['VEN', 'Venezuela', 'Venezuela', 'VE', 'South America', 916445, ['#FCE300', '#0033A0', '#EF3340']],
  ['NAM', 'Namibia', 'Namibia', 'NA', 'Africa', 825615, ['#003580', '#D21034', '#009543']],
  ['MOZ', 'Mozambique', 'Mozambique', 'MZ', 'Africa', 801590, ['#007168', '#111111', '#FCE100']],
  ['ZMB', 'Zambia', 'Zambia', 'ZM', 'Africa', 752612, ['#198A00', '#DE2010', '#EF7D00']],
  ['SSD', 'South Sudan', 'S. Sudan', 'SS', 'Africa', 644329, ['#111111', '#DA121A', '#078930']],
  ['SOM', 'Somalia', 'Somalia', 'SO', 'Africa', 637657, ['#4189DD', '#FFFFFF', '#4189DD']],
  ['CAF', 'Central African Rep.', 'Central African Rep.', 'CF', 'Africa', 622984, ['#003082', '#FFFFFF', '#289728', '#FFCE00']],
  ['BWA', 'Botswana', 'Botswana', 'BW', 'Africa', 581730, ['#75AADB', '#111111', '#75AADB']],
  ['YEM', 'Yemen', 'Yemen', 'YE', 'Asia', 527968, ['#CE1126', '#FFFFFF', '#111111']],
  ['TKM', 'Turkmenistan', 'Turkmenistan', 'TM', 'Asia', 488100, ['#00843D', '#C8102E', '#FFFFFF']],
  ['CMR', 'Cameroon', 'Cameroon', 'CM', 'Africa', 475442, ['#007A5E', '#CE1126', '#FCD116'], 'vertical'],
  ['PNG', 'Papua New Guinea', 'Papua New Guinea', 'PG', 'Oceania', 462840, ['#CE1126', '#111111', '#FCD116']],
  ['UZB', 'Uzbekistan', 'Uzbekistan', 'UZ', 'Asia', 447400, ['#0099B5', '#FFFFFF', '#1EB53A']],
  ['PRY', 'Paraguay', 'Paraguay', 'PY', 'South America', 406752, ['#D52B1E', '#FFFFFF', '#0038A8']],
  ['ZWE', 'Zimbabwe', 'Zimbabwe', 'ZW', 'Africa', 390757, ['#006400', '#FFD200', '#D40000']],
  ['COG', 'Republic of the Congo', 'Congo', 'CG', 'Africa', 342000, ['#009543', '#FBDE4A', '#DC241F']],
  ['CIV', "Côte d'Ivoire", "Côte d'Ivoire", 'CI', 'Africa', 322463, ['#F77F00', '#FFFFFF', '#009E60'], 'vertical'],
  ['OMN', 'Oman', 'Oman', 'OM', 'Asia', 309500, ['#FFFFFF', '#DB161B', '#008000']],
  ['BFA', 'Burkina Faso', 'Burkina Faso', 'BF', 'Africa', 274200, ['#EF2B2D', '#009E49']],
  ['GAB', 'Gabon', 'Gabon', 'GA', 'Africa', 267668, ['#009E60', '#FCD116', '#3A75C4']],
  ['ECU', 'Ecuador', 'Ecuador', 'EC', 'South America', 276841, ['#FFD100', '#034EA2', '#ED1C24']],
  ['GIN', 'Guinea', 'Guinea', 'GN', 'Africa', 245857, ['#CE1126', '#FCD116', '#009460'], 'vertical'],
  ['UGA', 'Uganda', 'Uganda', 'UG', 'Africa', 241550, ['#111111', '#FCDC04', '#D90000']],
  ['GHA', 'Ghana', 'Ghana', 'GH', 'Africa', 238533, ['#CE1126', '#FCD116', '#006B3F']],
  ['LAO', 'Laos', 'Laos', 'LA', 'Asia', 236800, ['#CE1126', '#002868', '#CE1126']],
  ['GUY', 'Guyana', 'Guyana', 'GY', 'South America', 214969, ['#009E49', '#FCD116', '#CE1126']],
  ['BLR', 'Belarus', 'Belarus', 'BY', 'Europe', 207600, ['#D22730', '#009739']],
  ['KGZ', 'Kyrgyzstan', 'Kyrgyzstan', 'KG', 'Asia', 199951, ['#FF0000', '#FFFF00']],
  ['SEN', 'Senegal', 'Senegal', 'SN', 'Africa', 196722, ['#00853F', '#FDEF42', '#E31B23'], 'vertical'],
  ['SYR', 'Syria', 'Syria', 'SY', 'Asia', 185180, ['#CE1126', '#FFFFFF', '#111111']],
  ['KHM', 'Cambodia', 'Cambodia', 'KH', 'Asia', 181035, ['#032EA1', '#E00025', '#032EA1']],
  ['URY', 'Uruguay', 'Uruguay', 'UY', 'South America', 176215, ['#FFFFFF', '#0038A8', '#FFFFFF']],
  ['SUR', 'Suriname', 'Suriname', 'SR', 'South America', 163820, ['#377E3F', '#FFFFFF', '#B40A2D']],
  ['TUN', 'Tunisia', 'Tunisia', 'TN', 'Africa', 163610, ['#E70013', '#FFFFFF', '#E70013']],
  ['TJK', 'Tajikistan', 'Tajikistan', 'TJ', 'Asia', 143100, ['#CC0000', '#FFFFFF', '#006600']],
  ['NIC', 'Nicaragua', 'Nicaragua', 'NI', 'North America', 130373, ['#0067C6', '#FFFFFF', '#0067C6']],
  ['PRK', 'North Korea', 'North Korea', 'KP', 'Asia', 120538, ['#024FA2', '#ED1C27', '#024FA2']],
  ['MWI', 'Malawi', 'Malawi', 'MW', 'Africa', 118484, ['#111111', '#CE1126', '#339E35']],
  ['ERI', 'Eritrea', 'Eritrea', 'ER', 'Africa', 117600, ['#12AD2B', '#EA0437', '#4189DD']],
  ['BEN', 'Benin', 'Benin', 'BJ', 'Africa', 114763, ['#008751', '#FCD116', '#E8112D']],
  ['HND', 'Honduras', 'Honduras', 'HN', 'North America', 112492, ['#00BCE4', '#FFFFFF', '#00BCE4']],
  ['LBR', 'Liberia', 'Liberia', 'LR', 'Africa', 111369, ['#BF0A30', '#FFFFFF', '#002868']],
  ['BGR', 'Bulgaria', 'Bulgaria', 'BG', 'Europe', 110879, ['#FFFFFF', '#00966E', '#D62612']],
  ['GTM', 'Guatemala', 'Guatemala', 'GT', 'North America', 108889, ['#4997D0', '#FFFFFF', '#4997D0'], 'vertical'],
  ['HUN', 'Hungary', 'Hungary', 'HU', 'Europe', 93028, ['#CE2939', '#FFFFFF', '#477050']],
  ['JOR', 'Jordan', 'Jordan', 'JO', 'Asia', 89342, ['#111111', '#FFFFFF', '#007A3D']],
  ['SRB', 'Serbia', 'Serbia', 'RS', 'Europe', 88361, ['#C6363C', '#0C4076', '#FFFFFF']],
  ['AZE', 'Azerbaijan', 'Azerbaijan', 'AZ', 'Asia', 86600, ['#00B5E2', '#EF3340', '#509E2F']],
  ['CZE', 'Czechia', 'Czechia', 'CZ', 'Europe', 78865, ['#FFFFFF', '#D7141A', '#11457E']],
  ['PAN', 'Panama', 'Panama', 'PA', 'North America', 75417, ['#FFFFFF', '#005293', '#D21034']],
  ['SLE', 'Sierra Leone', 'Sierra Leone', 'SL', 'Africa', 71740, ['#1EB53A', '#FFFFFF', '#0072C6']],
  ['GEO', 'Georgia', 'Georgia', 'GE', 'Asia / Europe', 69700, ['#FFFFFF', '#FF0000', '#FFFFFF']],
  ['LTU', 'Lithuania', 'Lithuania', 'LT', 'Europe', 65300, ['#FDB913', '#006A44', '#C1272D']],
  ['LVA', 'Latvia', 'Latvia', 'LV', 'Europe', 64559, ['#9E3039', '#FFFFFF', '#9E3039']],
  ['TGO', 'Togo', 'Togo', 'TG', 'Africa', 56785, ['#006A4E', '#FFCE00', '#D21034']],
  ['HRV', 'Croatia', 'Croatia', 'HR', 'Europe', 56594, ['#FF0000', '#FFFFFF', '#171796']],
  ['BIH', 'Bosnia and Herz.', 'Bosnia and Herz.', 'BA', 'Europe', 51209, ['#002395', '#FECB00', '#FFFFFF']],
  ['CRI', 'Costa Rica', 'Costa Rica', 'CR', 'North America', 51100, ['#002B7F', '#FFFFFF', '#CE1126']],
  ['SVK', 'Slovakia', 'Slovakia', 'SK', 'Europe', 49035, ['#FFFFFF', '#0B4EA2', '#EE1C25']],
  ['DOM', 'Dominican Rep.', 'Dominican Rep.', 'DO', 'North America', 48671, ['#002D62', '#FFFFFF', '#CE1126']],
  ['EST', 'Estonia', 'Estonia', 'EE', 'Europe', 45227, ['#0072CE', '#111111', '#FFFFFF']],
  ['DNK', 'Denmark', 'Denmark', 'DK', 'Europe', 42951, ['#C8102E', '#FFFFFF', '#C8102E']],
  ['BTN', 'Bhutan', 'Bhutan', 'BT', 'Asia', 38394, ['#FFD520', '#FF4E12']],
  ['GNB', 'Guinea-Bissau', 'Guinea-Bissau', 'GW', 'Africa', 36125, ['#CE1126', '#FCD116', '#009E49']],
  ['MDA', 'Moldova', 'Moldova', 'MD', 'Europe', 33846, ['#003DA5', '#FFD200', '#CC092F'], 'vertical'],
  ['LSO', 'Lesotho', 'Lesotho', 'LS', 'Africa', 30355, ['#00209F', '#FFFFFF', '#009543']],
  ['ARM', 'Armenia', 'Armenia', 'AM', 'Asia', 29743, ['#D90012', '#0033A0', '#F2A800']],
  ['SLB', 'Solomon Is.', 'Solomon Is.', 'SB', 'Oceania', 28896, ['#0051BA', '#FCD116', '#215B33']],
  ['ALB', 'Albania', 'Albania', 'AL', 'Europe', 28748, ['#E41E20', '#111111']],
  ['GNQ', 'Eq. Guinea', 'Eq. Guinea', 'GQ', 'Africa', 28051, ['#3E9A00', '#FFFFFF', '#E32118']],
  ['BDI', 'Burundi', 'Burundi', 'BI', 'Africa', 27834, ['#CE1126', '#FFFFFF', '#1EB53A']],
  ['HTI', 'Haiti', 'Haiti', 'HT', 'North America', 27750, ['#00209F', '#D21034']],
  ['RWA', 'Rwanda', 'Rwanda', 'RW', 'Africa', 26338, ['#00A1DE', '#FAD201', '#20603D']],
  ['MKD', 'North Macedonia', 'Macedonia', 'MK', 'Europe', 25713, ['#D20000', '#FFE600']],
  ['DJI', 'Djibouti', 'Djibouti', 'DJ', 'Africa', 23200, ['#6AB2E7', '#12AD2B', '#FFFFFF']],
  ['BLZ', 'Belize', 'Belize', 'BZ', 'North America', 22966, ['#171696', '#D90F19', '#FFFFFF']],
  ['SLV', 'El Salvador', 'El Salvador', 'SV', 'North America', 21041, ['#0F47AF', '#FFFFFF', '#0F47AF']],
  ['SVN', 'Slovenia', 'Slovenia', 'SI', 'Europe', 20273, ['#FFFFFF', '#005DA4', '#ED1C24']],
  ['FJI', 'Fiji', 'Fiji', 'FJ', 'Oceania', 18272, ['#68BFE5', '#FFFFFF', '#CE1126']],
  ['KWT', 'Kuwait', 'Kuwait', 'KW', 'Asia', 17818, ['#007A3D', '#FFFFFF', '#CE1126']],
  ['SWZ', 'Eswatini', 'eSwatini', 'SZ', 'Africa', 17364, ['#3E5EB9', '#FFD900', '#B10C0C']],
  ['TLS', 'Timor-Leste', 'Timor-Leste', 'TL', 'Asia', 14874, ['#DC241F', '#FFC726', '#111111']],
  ['BHS', 'Bahamas', 'Bahamas', 'BS', 'North America', 13943, ['#00778B', '#FFC72C', '#00778B']],
  ['MNE', 'Montenegro', 'Montenegro', 'ME', 'Europe', 13812, ['#C40308', '#D4AF37']],
  ['VUT', 'Vanuatu', 'Vanuatu', 'VU', 'Oceania', 12189, ['#D21034', '#009543', '#FDCE12']],
  ['QAT', 'Qatar', 'Qatar', 'QA', 'Asia', 11586, ['#FFFFFF', '#8D1B3D'], 'vertical'],
  ['GMB', 'Gambia', 'Gambia', 'GM', 'Africa', 11295, ['#CE1126', '#0C1C8C', '#3A7728']],
  ['JAM', 'Jamaica', 'Jamaica', 'JM', 'North America', 10991, ['#009B3A', '#FED100', '#111111']],
  ['XKX', 'Kosovo', 'Kosovo', 'XK', 'Europe', 10887, ['#244AA5', '#D0A650', '#FFFFFF']],
  ['LBN', 'Lebanon', 'Lebanon', 'LB', 'Asia', 10452, ['#ED1C24', '#FFFFFF', '#00A651']],
  ['CYP', 'Cyprus', 'Cyprus', 'CY', 'Europe / Asia', 9251, ['#FFFFFF', '#D57800', '#4E5B31']],
  ['PRI', 'Puerto Rico', 'Puerto Rico', 'PR', 'North America', 9104, ['#ED0000', '#FFFFFF', '#0050F0']],
  ['PSE', 'Palestine', 'Palestine', 'PS', 'Asia', 6020, ['#111111', '#FFFFFF', '#007A3D']],
  ['BRN', 'Brunei', 'Brunei', 'BN', 'Asia', 5765, ['#F7E017', '#FFFFFF', '#111111']],
  ['TTO', 'Trinidad and Tobago', 'Trinidad and Tobago', 'TT', 'North America', 5130, ['#CE1126', '#FFFFFF', '#111111']],
  ['CPV', 'Cabo Verde', 'Cabo Verde', 'CV', 'Africa', 4033, ['#003893', '#FFFFFF', '#CF2027']],
  ['WSM', 'Samoa', 'Samoa', 'WS', 'Oceania', 2842, ['#CE1126', '#002B7F', '#FFFFFF']],
  ['LUX', 'Luxembourg', 'Luxembourg', 'LU', 'Europe', 2586, ['#EA141D', '#FFFFFF', '#51ADDA']],
  ['MUS', 'Mauritius', 'Mauritius', 'MU', 'Africa', 2040, ['#EA2839', '#1A206D', '#FFD500', '#00A551']],
  ['COM', 'Comoros', 'Comoros', 'KM', 'Africa', 1862, ['#FFC61E', '#FFFFFF', '#CE1126', '#3A75C4']],
  ['STP', 'São Tomé and Principe', 'São Tomé and Principe', 'ST', 'Africa', 964, ['#12AD2B', '#FFCE00', '#D21034']],
  ['KIR', 'Kiribati', 'Kiribati', 'KI', 'Oceania', 811, ['#CE1126', '#FCD116', '#003F87']],
  ['BHR', 'Bahrain', 'Bahrain', 'BH', 'Asia', 786, ['#FFFFFF', '#DA291C'], 'vertical'],
  ['DMA', 'Dominica', 'Dominica', 'DM', 'North America', 751, ['#006B3F', '#FCD116', '#D41C30']],
  ['TON', 'Tonga', 'Tonga', 'TO', 'Oceania', 747, ['#C10000', '#FFFFFF']],
  ['FSM', 'Micronesia', 'Micronesia', 'FM', 'Oceania', 702, ['#75B2DD', '#FFFFFF']],
  ['LCA', 'Saint Lucia', 'Saint Lucia', 'LC', 'North America', 616, ['#66CCFF', '#FCD116', '#111111']],
  ['AND', 'Andorra', 'Andorra', 'AD', 'Europe', 468, ['#0018A8', '#FEDF00', '#D52B1E'], 'vertical'],
  ['PLW', 'Palau', 'Palau', 'PW', 'Oceania', 459, ['#0085CA', '#FFD100']],
  ['SYC', 'Seychelles', 'Seychelles', 'SC', 'Africa', 452, ['#003F87', '#FCD856', '#D62828', '#007A3D']],
  ['ATG', 'Antigua and Barb.', 'Antigua and Barb.', 'AG', 'North America', 442, ['#CE1126', '#FCD116', '#0072C6']],
  ['BRB', 'Barbados', 'Barbados', 'BB', 'North America', 430, ['#00267F', '#FFC726', '#00267F'], 'vertical'],
  ['VCT', 'St. Vin. and Gren.', 'St. Vin. and Gren.', 'VC', 'North America', 389, ['#0072C6', '#FCD116', '#009E60'], 'vertical'],
  ['GRD', 'Grenada', 'Grenada', 'GD', 'North America', 344, ['#CE1126', '#FCD116', '#007A5E']],
  ['MLT', 'Malta', 'Malta', 'MT', 'Europe', 316, ['#FFFFFF', '#CF142B'], 'vertical'],
  ['MDV', 'Maldives', 'Maldives', 'MV', 'Asia', 300, ['#D21034', '#007E3A', '#FFFFFF']],
  ['KNA', 'St. Kitts and Nevis', 'St. Kitts and Nevis', 'KN', 'North America', 261, ['#009E49', '#FCD116', '#CE1126']],
  ['MHL', 'Marshall Is.', 'Marshall Is.', 'MH', 'Oceania', 181, ['#003893', '#DD7500', '#FFFFFF']],
  ['LIE', 'Liechtenstein', 'Liechtenstein', 'LI', 'Europe', 160, ['#002B7F', '#CE1126']],
  ['SMR', 'San Marino', 'San Marino', 'SM', 'Europe', 61, ['#FFFFFF', '#5EB6E4']],
  ['NRU', 'Nauru', 'Nauru', 'NR', 'Oceania', 21, ['#002B7F', '#FFC61E']],
  ['MCO', 'Monaco', 'Monaco', 'MC', 'Europe', 2, ['#CE1126', '#FFFFFF']],
  ['VAT', 'Vatican City', 'Vatican', 'VA', 'Europe', 1, ['#FFE000', '#FFFFFF'], 'vertical'],
  ['HKG', 'Hong Kong', 'Hong Kong', 'HK', 'Asia', 1114, ['#DE2910', '#FFFFFF']],
];

const BUILT_COMPACT: CountryRecord[] = COMPACT_COUNTRIES.map(
  ([id, name, atlasName, iso2, continent, totalAreaKm2, bands, orientation]) => ({
    id,
    name,
    atlasName,
    iso2,
    continent,
    totalAreaKm2,
    fact: `${continent} nation with a verified total area of ${totalAreaKm2.toLocaleString('en-US')} km².`,
    filterOverseas: atlasName === 'Denmark',
    isWellKnownComparison: totalAreaKm2 >= 20000,
    flag: {
      bands,
      orientation: orientation ?? 'horizontal',
      pourPalette: bands.length >= 2 ? bands : ['#38BDF8', '#FFFFFF'],
    },
  })
);

export const COUNTRIES: CountryRecord[] = [...DETAILED_COUNTRIES, ...BUILT_COMPACT].sort((a, b) =>
  a.name.localeCompare(b.name)
);

export const PRESET_PAIRS: Array<{
  label: string;
  sourceId: string;
  targetId: string;
  tag: string;
}> = [
  { label: 'India inside Argentina', sourceId: 'IND', targetId: 'ARG', tag: 'Reference' },
  { label: 'India inside Pakistan', sourceId: 'IND', targetId: 'PAK', tag: 'South Asia' },
  { label: 'Pakistan inside UK', sourceId: 'PAK', targetId: 'GBR', tag: 'Europe' },
  { label: 'Brazil inside India', sourceId: 'BRA', targetId: 'IND', tag: 'Mega Scale' },
  { label: 'USA inside Australia', sourceId: 'USA', targetId: 'AUS', tag: 'Close Match' },
  { label: 'Pakistan inside India', sourceId: 'PAK', targetId: 'IND', tag: 'Fits Inside' },
];

export function getCountryById(id: string): CountryRecord | undefined {
  return COUNTRIES.find((c) => c.id === id);
}

export interface ComparisonMatch {
  country: CountryRecord;
  diffPercent: number;
}

export function findComparisonCountry(
  targetAreaKm2: number,
  excludeIds: string[]
): ComparisonMatch {
  const candidates = COUNTRIES.filter(
    (c) => !excludeIds.includes(c.id) && (c.isWellKnownComparison ?? true)
  );

  let best = candidates[0];
  let bestScore = Infinity;

  for (const candidate of candidates) {
    const ratioDiff = Math.abs(candidate.totalAreaKm2 - targetAreaKm2) / Math.max(targetAreaKm2, 1);
    const wellKnownBonus = candidate.isWellKnownComparison ? 0 : 0.15;
    const score = ratioDiff + wellKnownBonus;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  return {
    country: best,
    diffPercent: Math.round(
      (Math.abs(best.totalAreaKm2 - targetAreaKm2) / Math.max(targetAreaKm2, 1)) * 100
    ),
  };
}
