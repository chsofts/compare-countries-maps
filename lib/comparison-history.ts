import { MusicMood, TtsVoiceName } from './audio-synth';
import {
  MapOverlayId,
  MapVisualId,
  PourTransitionId,
  SceneTransitionId,
} from './countries-data';
import { CtaLanguageId } from './cta-config';
import { CustomFrameColors } from './flag-color-extractor';
import { TimelineKeyframeFractions } from './geo-slicer';
import { MapAnnotation } from './map-annotations';
import { ExportResolutionId } from './video-exporter';

export interface ComparisonConfigSnapshot {
  sourceId: string;
  targetId: string;
  customTitle: string;
  creatorHandle: string;
  themeId: string;
  mapVisualId: MapVisualId;
  mapOverlayId?: MapOverlayId;
  pourTransition: PourTransitionId;
  sceneTransition?: SceneTransitionId;
  fillStyle: 'bands' | 'solid';
  durationSec: number;
  glowIntensity: number;
  includeEndCard: boolean;
  includeCta?: boolean;
  ctaLanguage?: CtaLanguageId;
  exportResolution?: ExportResolutionId;
  showAreaTicker: boolean;
  showFactTicker: boolean;
  showCapitalPins?: boolean;
  enableFactVoiceover: boolean;
  ttsVoice: TtsVoiceName;
  voiceoverVolume: number;
  musicMood: MusicMood;
  musicFadeInSec?: number;
  musicFadeOutSec?: number;
  customKeyframes?: TimelineKeyframeFractions | null;
  customFrameColors?: CustomFrameColors | null;
  annotations?: MapAnnotation[];
}

export interface HistoryEntry extends ComparisonConfigSnapshot {
  id: string;
  signature: string;
  updatedAt: string;
}

export const HISTORY_STORAGE_KEY = 'geopour_recent_history_v1';
export const MAX_HISTORY_ENTRIES = 5;

export function buildConfigSignature(cfg: ComparisonConfigSnapshot): string {
  return JSON.stringify([
    cfg.sourceId,
    cfg.targetId,
    cfg.customTitle.trim(),
    cfg.creatorHandle.trim(),
    cfg.themeId,
    cfg.mapVisualId,
    cfg.mapOverlayId ?? 'none',
    cfg.pourTransition,
    cfg.sceneTransition ?? 'cut',
    cfg.fillStyle,
    cfg.durationSec,
    Number(cfg.glowIntensity.toFixed(1)),
    cfg.includeEndCard,
    cfg.includeCta ?? true,
    cfg.ctaLanguage ?? 'en',
    cfg.exportResolution ?? '1080p',
    cfg.showAreaTicker,
    cfg.showFactTicker,
    cfg.showCapitalPins ?? false,
    cfg.enableFactVoiceover,
    cfg.ttsVoice,
    Number(cfg.voiceoverVolume.toFixed(2)),
    cfg.musicMood,
    Number((cfg.musicFadeInSec ?? 1.0).toFixed(1)),
    Number((cfg.musicFadeOutSec ?? 1.5).toFixed(1)),
    cfg.customKeyframes ?? null,
    cfg.customFrameColors ?? null,
    cfg.annotations ?? [],
  ]);
}

export function loadComparisonHistory(): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as HistoryEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.sourceId === 'string' && typeof item.targetId === 'string')
      .slice(0, MAX_HISTORY_ENTRIES);
  } catch {
    return [];
  }
}

export function saveComparisonHistoryList(list: HistoryEntry[]): HistoryEntry[] {
  const trimmed = list.slice(0, MAX_HISTORY_ENTRIES);
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore storage quota/privacy errors
    }
  }
  return trimmed;
}

export function pushComparisonHistory(
  currentList: HistoryEntry[],
  snapshot: ComparisonConfigSnapshot
): HistoryEntry[] {
  const signature = buildConfigSignature(snapshot);
  if (currentList.length > 0 && currentList[0].signature === signature) {
    return currentList;
  }

  const now = new Date();
  const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const entry: HistoryEntry = {
    ...snapshot,
    id: `${snapshot.sourceId}-${snapshot.targetId}-${now.getTime()}`,
    signature,
    updatedAt: timeLabel,
  };

  const deduped = currentList.filter((item) => item.signature !== signature);
  return saveComparisonHistoryList([entry, ...deduped]);
}

export function removeComparisonHistoryEntry(
  currentList: HistoryEntry[],
  id: string
): HistoryEntry[] {
  return saveComparisonHistoryList(currentList.filter((item) => item.id !== id));
}

export function clearComparisonHistory(): HistoryEntry[] {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return [];
}
