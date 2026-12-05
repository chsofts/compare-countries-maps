'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ArrowLeftRight,
  Volume2,
  VolumeX,
  Upload,
  BookmarkPlus,
  Trash2,
  Check,
  Film,
  X,
  Maximize2,
  Minimize2,
  Mic,
  Loader2,
  History as HistoryIcon,
  MapPin,
  Layers,
} from 'lucide-react';
import {
  COUNTRIES,
  MAP_OVERLAY_TEMPLATES,
  MAP_VISUAL_THEMES,
  MapOverlayId,
  MapVisualId,
  POUR_TRANSITIONS,
  PourTransitionId,
  PRESET_PAIRS,
  SCENE_TRANSITIONS,
  SceneTransitionId,
  VIDEO_THEMES,
  getCountryById,
} from '@/lib/countries-data';
import { CAPITALS_BY_COUNTRY } from '@/lib/capitals-data';
import {
  CTA_LANGUAGES,
  CtaLanguageId,
  getCtaLanguage,
} from '@/lib/cta-config';
import {
  CANVAS_H,
  CANVAS_W,
  ComparisonScene,
  TimelineKeyframeFractions,
  buildComparisonScene,
} from '@/lib/geo-slicer';
import { RenderConfig, renderFrame } from '@/lib/canvas-renderer';
import {
  MUSIC_MOODS,
  MusicMood,
  TTS_VOICES,
  TtsVoiceName,
  VoiceoverClipPlacement,
  computeFactTickerWindows,
  renderSceneAudioBuffer,
} from '@/lib/audio-synth';
import {
  ComparisonConfigSnapshot,
  HistoryEntry,
  MAX_HISTORY_ENTRIES,
  buildConfigSignature,
  clearComparisonHistory,
  loadComparisonHistory,
  pushComparisonHistory,
  removeComparisonHistoryEntry,
} from '@/lib/comparison-history';
import {
  EXPORT_RESOLUTIONS,
  ExportResolutionId,
  ExportResult,
  exportComparisonVideo,
  getExportResolution,
} from '@/lib/video-exporter';
import { CustomFrameColors } from '@/lib/flag-color-extractor';
import { AnnotationTool, MapAnnotation } from '@/lib/map-annotations';
import CountrySelect from './CountrySelect';
import AtlasBrowser from './AtlasBrowser';
import KeyframeTimeline from './KeyframeTimeline';
import FlagStylePicker from './FlagStylePicker';
import AreaAnalyticsDashboard from './AreaAnalyticsDashboard';
import { MapAnnotationOverlay, MapAnnotationToolbar } from './MapAnnotationLayer';
import VideoShareModule from './VideoShareModal';

interface SavedProject {
  id: string;
  name: string;
  sourceId: string;
  targetId: string;
  customTitle: string;
  creatorHandle: string;
  themeId: string;
  mapVisualId?: MapVisualId;
  mapOverlayId?: MapOverlayId;
  pourTransition?: PourTransitionId;
  sceneTransition?: SceneTransitionId;
  showCapitalPins?: boolean;
  fillStyle: 'bands' | 'solid';
  durationSec: number;
  glowIntensity: number;
  includeEndCard: boolean;
  includeCta?: boolean;
  ctaLanguage?: CtaLanguageId;
  exportResolution?: ExportResolutionId;
  showAreaTicker?: boolean;
  showFactTicker?: boolean;
  enableFactVoiceover?: boolean;
  ttsVoice?: TtsVoiceName;
  voiceoverVolume?: number;
  musicMood: MusicMood;
  musicFadeInEnabled?: boolean;
  musicFadeInSec?: number;
  musicFadeOutEnabled?: boolean;
  musicFadeOutSec?: number;
  customKeyframes?: TimelineKeyframeFractions | null;
  customFrameColors?: CustomFrameColors | null;
  annotations?: MapAnnotation[];
  savedAt: string;
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

const STORAGE_KEY = 'geopour_saved_projects_v1';

export default function MapFitStudio() {
  const [activeTab, setActiveTab] = useState<'studio' | 'atlas' | 'saved'>('studio');

  // Core country & customization state
  const [sourceId, setSourceId] = useState<string>('IND');
  const [targetId, setTargetId] = useState<string>('ARG');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [creatorHandle, setCreatorHandle] = useState<string>('@geopourstudio');
  const [themeId, setThemeId] = useState<string>(VIDEO_THEMES[0].id);
  const [mapVisualId, setMapVisualId] = useState<MapVisualId>('dark-grid');
  const [mapOverlayId, setMapOverlayId] = useState<MapOverlayId>('none');
  const [pourTransition, setPourTransition] = useState<PourTransitionId>('ribbon-stream');
  const [sceneTransition, setSceneTransition] = useState<SceneTransitionId>('cut');
  const [showCapitalPins, setShowCapitalPins] = useState<boolean>(false);
  const [fillStyle, setFillStyle] = useState<'bands' | 'solid'>('bands');
  const [durationSec, setDurationSec] = useState<number>(25);
  const [glowIntensity, setGlowIntensity] = useState<number>(1.0);
  const [includeEndCard, setIncludeEndCard] = useState<boolean>(true);
  const [includeCta, setIncludeCta] = useState<boolean>(true);
  const [ctaLanguage, setCtaLanguage] = useState<CtaLanguageId>('en');
  const [exportResolution, setExportResolution] = useState<ExportResolutionId>('1080p');
  const [showAreaTicker, setShowAreaTicker] = useState<boolean>(true);
  const [showFactTicker, setShowFactTicker] = useState<boolean>(true);
  const [customKeyframes, setCustomKeyframes] = useState<TimelineKeyframeFractions | null>(null);
  const [customFrameColors, setCustomFrameColors] = useState<CustomFrameColors | null>(null);
  const [annotations, setAnnotations] = useState<MapAnnotation[]>([]);
  const [annotationTool, setAnnotationTool] = useState<AnnotationTool>('select');
  const [annotationColor, setAnnotationColor] = useState<string>('#22D3EE');
  const [annotationStrokeWidth, setAnnotationStrokeWidth] = useState<number>(6);
  const [annotationFontSize, setAnnotationFontSize] = useState<number>(30);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);

  // Audio & Fact Voiceover state
  const [musicMood, setMusicMood] = useState<MusicMood>('synth-pulse');
  const [volume, setVolume] = useState<number>(0.7);
  const [musicFadeInEnabled, setMusicFadeInEnabled] = useState<boolean>(true);
  const [musicFadeInSec, setMusicFadeInSec] = useState<number>(1.0);
  const [musicFadeOutEnabled, setMusicFadeOutEnabled] = useState<boolean>(true);
  const [musicFadeOutSec, setMusicFadeOutSec] = useState<number>(1.5);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [customAudioBuffer, setCustomAudioBuffer] = useState<AudioBuffer | null>(null);
  const [customAudioName, setCustomAudioName] = useState<string>('');
  const [renderedAudio, setRenderedAudio] = useState<AudioBuffer | null>(null);
  const [ctaAudioBuffer, setCtaAudioBuffer] = useState<AudioBuffer | null>(null);
  const [enableFactVoiceover, setEnableFactVoiceover] = useState<boolean>(false);
  const [ttsVoice, setTtsVoice] = useState<TtsVoiceName>('Kore');
  const [voiceoverVolume, setVoiceoverVolume] = useState<number>(0.9);
  const [voiceoverBuffers, setVoiceoverBuffers] = useState<{
    key: string;
    fact1: AudioBuffer;
    fact2: AudioBuffer;
  } | null>(null);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  // Playback & fullscreen state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Saved projects & recent history
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>([]);
  const [recentHistory, setRecentHistory] = useState<HistoryEntry[]>([]);
  const [justSavedNotice, setJustSavedNotice] = useState<boolean>(false);

  // Export state
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportStatus, setExportStatus] = useState<string>('');
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Refs for canvas & Web Audio playback
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const playStartWallRef = useRef<number>(0);
  const playOffsetRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const audioUploadRef = useRef<HTMLInputElement>(null);
  const playerWrapperRef = useRef<HTMLDivElement>(null);
  const historyLoadedRef = useRef<boolean>(false);
  const ctaBufferCacheRef = useRef<Partial<Record<CtaLanguageId, AudioBuffer>>>({});

  const sourceRecord = useMemo(
    () => getCountryById(sourceId) ?? COUNTRIES[0],
    [sourceId]
  );
  const targetRecord = useMemo(
    () => getCountryById(targetId) ?? COUNTRIES[1],
    [targetId]
  );
  const activeTheme = useMemo(
    () => VIDEO_THEMES.find((t) => t.id === themeId) ?? VIDEO_THEMES[0],
    [themeId]
  );
  const activeMapVisual = useMemo(
    () => MAP_VISUAL_THEMES.find((m) => m.id === mapVisualId) ?? MAP_VISUAL_THEMES[0],
    [mapVisualId]
  );
  const activeCtaLanguage = useMemo(
    () => getCtaLanguage(ctaLanguage),
    [ctaLanguage]
  );
  const activeExportResolution = useMemo(
    () => getExportResolution(exportResolution),
    [exportResolution]
  );

  const renderConfig: RenderConfig = useMemo(
    () => ({
      customTitle,
      creatorHandle,
      theme: activeTheme,
      mapVisual: activeMapVisual,
      mapOverlay: mapOverlayId,
      pourTransition,
      sceneTransition,
      showCapitalPins,
      fillStyle,
      glowIntensity,
      includeEndCard,
      includeCta,
      ctaLanguage,
      showAreaTicker,
      showFactTicker,
      customFrameColors,
      annotations,
    }),
    [
      customTitle,
      creatorHandle,
      activeTheme,
      activeMapVisual,
      mapOverlayId,
      pourTransition,
      sceneTransition,
      showCapitalPins,
      fillStyle,
      glowIntensity,
      includeEndCard,
      includeCta,
      ctaLanguage,
      showAreaTicker,
      showFactTicker,
      customFrameColors,
      annotations,
    ]
  );

  // Build spatial scene synchronously from bundled Natural Earth geometry (CTA adds extra duration on top)
  const scene: ComparisonScene = useMemo(() => {
    return buildComparisonScene(sourceRecord, targetRecord, {
      durationSec,
      includeEndCard,
      includeCta,
      ctaDurationSec: activeCtaLanguage.ctaDurationSec,
      keyframes: customKeyframes,
    });
  }, [
    sourceRecord,
    targetRecord,
    durationSec,
    includeEndCard,
    includeCta,
    activeCtaLanguage.ctaDurationSec,
    customKeyframes,
  ]);

  const currentSnapshot: ComparisonConfigSnapshot = useMemo(
    () => ({
      sourceId,
      targetId,
      customTitle,
      creatorHandle,
      themeId,
      mapVisualId,
      mapOverlayId,
      pourTransition,
      sceneTransition,
      showCapitalPins,
      fillStyle,
      durationSec,
      glowIntensity,
      includeEndCard,
      includeCta,
      ctaLanguage,
      exportResolution,
      showAreaTicker,
      showFactTicker,
      enableFactVoiceover,
      ttsVoice,
      voiceoverVolume,
      musicMood,
      musicFadeInSec: musicFadeInEnabled ? musicFadeInSec : 0,
      musicFadeOutSec: musicFadeOutEnabled ? musicFadeOutSec : 0,
      customKeyframes,
      customFrameColors,
      annotations,
    }),
    [
      sourceId,
      targetId,
      customTitle,
      creatorHandle,
      themeId,
      mapVisualId,
      mapOverlayId,
      pourTransition,
      sceneTransition,
      showCapitalPins,
      fillStyle,
      durationSec,
      glowIntensity,
      includeEndCard,
      includeCta,
      ctaLanguage,
      exportResolution,
      showAreaTicker,
      showFactTicker,
      enableFactVoiceover,
      ttsVoice,
      voiceoverVolume,
      musicMood,
      musicFadeInEnabled,
      musicFadeInSec,
      musicFadeOutEnabled,
      musicFadeOutSec,
      customKeyframes,
      customFrameColors,
      annotations,
    ]
  );

  const currentSignature = useMemo(
    () => buildConfigSignature(currentSnapshot),
    [currentSnapshot]
  );

  // Load saved projects & recent history from localStorage on mount
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SavedProject[];
          if (Array.isArray(parsed)) setSavedProjects(parsed);
        }
      } catch {
        // ignore storage errors
      }
      setRecentHistory(loadComparisonHistory());
      historyLoadedRef.current = true;
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-save recent comparison configuration (debounced) whenever user edits settings
  useEffect(() => {
    if (!historyLoadedRef.current) return;
    const timer = setTimeout(() => {
      setRecentHistory((prev) => pushComparisonHistory(prev, currentSnapshot));
    }, 650);
    return () => clearTimeout(timer);
  }, [currentSnapshot]);

  const expectedVoiceKey = `${sourceRecord.id}-${targetRecord.id}-${ttsVoice}`;

  const fetchSingleTtsClip = useCallback(
    async (text: string, voice: TtsVoiceName, signal?: AbortSignal): Promise<AudioBuffer> => {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voiceName: voice,
          style: 'Clear, engaging short-form geography narrator',
        }),
        signal,
      });
      const data = (await res.json()) as { audioBase64?: string; error?: string };
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'Voiceover generation failed.');
      }

      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const decodeCtx = new Ctx();
      try {
        return await decodeCtx.decodeAudioData(base64ToArrayBuffer(data.audioBase64));
      } finally {
        await decodeCtx.close().catch(() => {});
      }
    },
    []
  );

  const generateFactVoiceoverClips = useCallback(
    async (signal?: AbortSignal) => {
      setIsGeneratingVoice(true);
      setVoiceError(null);
      try {
        const fact1Text = `${sourceRecord.name}. ${sourceRecord.fact}`;
        const fact2Text = `${targetRecord.name}. ${targetRecord.fact}`;
        const [fact1, fact2] = await Promise.all([
          fetchSingleTtsClip(fact1Text, ttsVoice, signal),
          fetchSingleTtsClip(fact2Text, ttsVoice, signal),
        ]);
        const next = { key: expectedVoiceKey, fact1, fact2 };
        setVoiceoverBuffers(next);
        return next;
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setVoiceError((err as Error).message || 'Could not generate voiceover.');
        }
        throw err;
      } finally {
        setIsGeneratingVoice(false);
      }
    },
    [expectedVoiceKey, fetchSingleTtsClip, sourceRecord, targetRecord, ttsVoice]
  );

  const fetchPreGeneratedCtaBuffer = useCallback(
    async (langId: CtaLanguageId, signal?: AbortSignal): Promise<AudioBuffer> => {
      const cached = ctaBufferCacheRef.current[langId];
      if (cached) return cached;
      const spec = getCtaLanguage(langId);
      const res = await fetch(spec.audioUrl, { signal });
      if (!res.ok) {
        throw new Error(`Could not load CTA audio for ${spec.label}.`);
      }
      const arr = await res.arrayBuffer();
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const decodeCtx = new Ctx();
      try {
        const decoded = await decodeCtx.decodeAudioData(arr);
        ctaBufferCacheRef.current[langId] = decoded;
        return decoded;
      } finally {
        await decodeCtx.close().catch(() => {});
      }
    },
    []
  );

  // Load bundled pre-generated CTA audio whenever selected CTA language changes
  useEffect(() => {
    let cancelled = false;
    const syncCtaAudio = async () => {
      await Promise.resolve();
      if (cancelled) return;
      if (!includeCta) {
        setCtaAudioBuffer(null);
        return;
      }
      try {
        const buf = await fetchPreGeneratedCtaBuffer(ctaLanguage);
        if (!cancelled) setCtaAudioBuffer(buf);
      } catch {
        if (!cancelled) setCtaAudioBuffer(null);
      }
    };
    void syncCtaAudio();
    return () => {
      cancelled = true;
    };
  }, [includeCta, ctaLanguage, fetchPreGeneratedCtaBuffer]);

  const buildVoiceoverPlacements = useCallback(
    (
      buffers: { key: string; fact1: AudioBuffer; fact2: AudioBuffer } | null,
      activeCtaBuf: AudioBuffer | null
    ): VoiceoverClipPlacement[] => {
      const clips: VoiceoverClipPlacement[] = [];
      if (showFactTicker && enableFactVoiceover && buffers && buffers.key === expectedVoiceKey) {
        const windows = computeFactTickerWindows(scene, showAreaTicker, showFactTicker);
        if (windows.length >= 2) {
          clips.push(
            {
              buffer: buffers.fact1,
              startSec: windows[0].startSec + 0.1,
              maxDurationSec: Math.max(0.6, windows[0].durationSec - 0.1),
            },
            {
              buffer: buffers.fact2,
              startSec: windows[1].startSec + 0.1,
              maxDurationSec: Math.max(0.6, windows[1].durationSec - 0.1),
            }
          );
        }
      }

      if (
        includeCta &&
        activeCtaBuf &&
        scene.timeline.ctaStart !== null &&
        scene.timeline.ctaEnd !== null
      ) {
        clips.push({
          buffer: activeCtaBuf,
          startSec: scene.timeline.ctaStart + 0.25,
          maxDurationSec: Math.max(1.0, scene.timeline.ctaEnd - scene.timeline.ctaStart - 0.3),
        });
      }

      return clips;
    },
    [enableFactVoiceover, expectedVoiceKey, includeCta, scene, showAreaTicker, showFactTicker]
  );

  // Pre-render synchronized AudioBuffer whenever scene, music, or voiceover/CTA settings change
  useEffect(() => {
    let cancelled = false;
    const voiceoverClips = buildVoiceoverPlacements(voiceoverBuffers, ctaAudioBuffer);
    const effectiveVoiceVol = enableFactVoiceover ? voiceoverVolume : 0.92;
    const fadeIn = musicFadeInEnabled ? musicFadeInSec : 0;
    const fadeOut = musicFadeOutEnabled ? musicFadeOutSec : 0;
    renderSceneAudioBuffer(scene, musicMood, {
      customAudio: customAudioBuffer,
      volume,
      fadeInSec: fadeIn,
      fadeOutSec: fadeOut,
      voiceoverClips,
      voiceoverVolume: effectiveVoiceVol,
    })
      .then((buf) => {
        if (!cancelled) setRenderedAudio(buf);
      })
      .catch(() => {
        if (!cancelled) setRenderedAudio(null);
      });
    return () => {
      cancelled = true;
    };
  }, [
    scene,
    musicMood,
    customAudioBuffer,
    volume,
    musicFadeInEnabled,
    musicFadeInSec,
    musicFadeOutEnabled,
    musicFadeOutSec,
    voiceoverBuffers,
    ctaAudioBuffer,
    voiceoverVolume,
    enableFactVoiceover,
    buildVoiceoverPlacements,
  ]);

  const stopAudio = useCallback(() => {
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch {
        // already stopped
      }
      audioSourceRef.current = null;
    }
  }, []);

  const startAudioAt = useCallback(
    (offsetSec: number) => {
      stopAudio();
      if (!renderedAudio || isMuted) return;

      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new Ctx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const src = ctx.createBufferSource();
        src.buffer = renderedAudio;
        const gain = ctx.createGain();
        gain.gain.value = isMuted ? 0 : 1;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0, Math.max(0, Math.min(offsetSec, renderedAudio.duration - 0.05)));
        audioSourceRef.current = src;
        gainNodeRef.current = gain;
      } catch {
        // ignore audio errors
      }
    },
    [renderedAudio, isMuted, stopAudio]
  );

  // Sync mute state immediately while playing
  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = isMuted ? 0 : 1;
    }
  }, [isMuted]);

  // Draw current frame whenever scene, config, or scrubbed time changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderFrame(ctx, scene, currentTime, renderConfig);
  }, [scene, currentTime, renderConfig, activeTab]);

  // Animation playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopAudio();
      return;
    }

    playStartWallRef.current = performance.now();
    playOffsetRef.current = currentTime >= scene.timeline.totalDuration - 0.05 ? 0 : currentTime;
    startAudioAt(playOffsetRef.current);

    const tick = () => {
      const elapsed = (performance.now() - playStartWallRef.current) / 1000;
      const nextTime = playOffsetRef.current + elapsed;

      if (nextTime >= scene.timeline.totalDuration) {
        setCurrentTime(scene.timeline.totalDuration);
        setIsPlaying(false);
        stopAudio();
        return;
      }

      setCurrentTime(nextTime);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, scene, renderConfig]);

  // Reset playback when countries change
  const selectPair = (newSourceId: string, newTargetId: string) => {
    setIsPlaying(false);
    stopAudio();
    setSourceId(newSourceId);
    setTargetId(newTargetId);
    setCurrentTime(0);
    playOffsetRef.current = 0;
  };

  const handleSwapCountries = () => {
    selectPair(targetId, sourceId);
  };

  const handleSeek = (t: number) => {
    const clamped = Math.max(0, Math.min(t, scene.timeline.totalDuration));
    setCurrentTime(clamped);
    playOffsetRef.current = clamped;
    playStartWallRef.current = performance.now();
    if (isPlaying) {
      startAudioAt(clamped);
    }
  };

  const handleRestart = () => {
    setCurrentTime(0);
    playOffsetRef.current = 0;
    setIsPlaying(true);
  };

  const toggleFullscreen = useCallback(async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (playerWrapperRef.current?.requestFullscreen && !document.fullscreenElement) {
          await playerWrapperRef.current.requestFullscreen();
        }
      } catch {
        // Iframe may block native fullscreen API; theater overlay remains active
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // ignore
      }
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    const onFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [isFullscreen]);

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const arr = await file.arrayBuffer();
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const decoded = await ctx.decodeAudioData(arr);
      setCustomAudioBuffer(decoded);
      setCustomAudioName(file.name);
      await ctx.close();
    } catch {
      setCustomAudioName('Unsupported audio file');
    }
  };

  const handleSaveProject = () => {
    const newEntry: SavedProject = {
      id: `${sourceId}-${targetId}-${Date.now()}`,
      name: customTitle.trim() || `${sourceRecord.name} inside ${targetRecord.name}`,
      sourceId,
      targetId,
      customTitle,
      creatorHandle,
      themeId,
      mapVisualId,
      mapOverlayId,
      pourTransition,
      sceneTransition,
      showCapitalPins,
      fillStyle,
      durationSec,
      glowIntensity,
      includeEndCard,
      includeCta,
      ctaLanguage,
      exportResolution,
      showAreaTicker,
      showFactTicker,
      enableFactVoiceover,
      ttsVoice,
      voiceoverVolume,
      musicMood,
      musicFadeInEnabled,
      musicFadeInSec,
      musicFadeOutEnabled,
      musicFadeOutSec,
      customKeyframes,
      customFrameColors,
      annotations,
      savedAt: new Date().toLocaleDateString(),
    };
    const next = [newEntry, ...savedProjects].slice(0, 24);
    setSavedProjects(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setJustSavedNotice(true);
    setTimeout(() => setJustSavedNotice(false), 1800);
  };

  const handleLoadProject = (proj: SavedProject) => {
    setIsPlaying(false);
    setSourceId(proj.sourceId);
    setTargetId(proj.targetId);
    setCustomTitle(proj.customTitle);
    setCreatorHandle(proj.creatorHandle);
    setThemeId(proj.themeId);
    setMapVisualId(proj.mapVisualId ?? 'dark-grid');
    setMapOverlayId(proj.mapOverlayId ?? 'none');
    setPourTransition(proj.pourTransition ?? 'ribbon-stream');
    setSceneTransition(proj.sceneTransition ?? 'cut');
    setShowCapitalPins(proj.showCapitalPins ?? false);
    setFillStyle(proj.fillStyle);
    setDurationSec(proj.durationSec);
    setGlowIntensity(proj.glowIntensity);
    setIncludeEndCard(proj.includeEndCard);
    setIncludeCta(proj.includeCta ?? true);
    setCtaLanguage(proj.ctaLanguage ?? 'en');
    setExportResolution(proj.exportResolution ?? '1080p');
    setShowAreaTicker(proj.showAreaTicker ?? true);
    setShowFactTicker(proj.showFactTicker ?? true);
    setEnableFactVoiceover(proj.enableFactVoiceover ?? false);
    setTtsVoice(proj.ttsVoice ?? 'Kore');
    setVoiceoverVolume(proj.voiceoverVolume ?? 0.9);
    setMusicMood(proj.musicMood);
    setMusicFadeInEnabled(proj.musicFadeInEnabled ?? true);
    setMusicFadeInSec(proj.musicFadeInSec ?? 1.0);
    setMusicFadeOutEnabled(proj.musicFadeOutEnabled ?? true);
    setMusicFadeOutSec(proj.musicFadeOutSec ?? 1.5);
    setCustomKeyframes(proj.customKeyframes ?? null);
    setCustomFrameColors(proj.customFrameColors ?? null);
    setAnnotations(proj.annotations ?? []);
    setSelectedAnnotationId(null);
    setCurrentTime(0);
    setActiveTab('studio');
  };

  const handleDeleteProject = (id: string) => {
    const next = savedProjects.filter((p) => p.id !== id);
    setSavedProjects(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleRestoreHistory = (entry: HistoryEntry) => {
    setIsPlaying(false);
    stopAudio();
    setSourceId(entry.sourceId);
    setTargetId(entry.targetId);
    setCustomTitle(entry.customTitle);
    setCreatorHandle(entry.creatorHandle);
    setThemeId(entry.themeId);
    setMapVisualId(entry.mapVisualId ?? 'dark-grid');
    setMapOverlayId(entry.mapOverlayId ?? 'none');
    setPourTransition(entry.pourTransition ?? 'ribbon-stream');
    setSceneTransition(entry.sceneTransition ?? 'cut');
    setShowCapitalPins(entry.showCapitalPins ?? false);
    setFillStyle(entry.fillStyle);
    setDurationSec(entry.durationSec);
    setGlowIntensity(entry.glowIntensity);
    setIncludeEndCard(entry.includeEndCard);
    setIncludeCta(entry.includeCta ?? true);
    setCtaLanguage(entry.ctaLanguage ?? 'en');
    setExportResolution(entry.exportResolution ?? '1080p');
    setShowAreaTicker(entry.showAreaTicker);
    setShowFactTicker(entry.showFactTicker);
    setEnableFactVoiceover(entry.enableFactVoiceover);
    setTtsVoice(entry.ttsVoice);
    setVoiceoverVolume(entry.voiceoverVolume);
    setMusicMood(entry.musicMood);
    const inSec = entry.musicFadeInSec ?? 1.0;
    const outSec = entry.musicFadeOutSec ?? 1.5;
    setMusicFadeInEnabled(inSec > 0);
    if (inSec > 0) setMusicFadeInSec(inSec);
    setMusicFadeOutEnabled(outSec > 0);
    if (outSec > 0) setMusicFadeOutSec(outSec);
    setCustomKeyframes(entry.customKeyframes ?? null);
    setCustomFrameColors(entry.customFrameColors ?? null);
    setAnnotations(entry.annotations ?? []);
    setSelectedAnnotationId(null);
    setCurrentTime(0);
    playOffsetRef.current = 0;
    setRecentHistory((prev) => pushComparisonHistory(prev, entry));
  };

  const handleRemoveHistoryItem = (id: string) => {
    setRecentHistory((prev) => removeComparisonHistoryEntry(prev, id));
  };

  const handleClearHistory = () => {
    setRecentHistory(clearComparisonHistory());
  };

  const handleExportVideo = async () => {
    setRecentHistory((prev) => pushComparisonHistory(prev, currentSnapshot));
    setIsPlaying(false);
    stopAudio();
    if (exportUrl) {
      URL.revokeObjectURL(exportUrl);
      setExportUrl(null);
    }
    setExportResult(null);
    setExportError(null);
    setExportProgress(0);
    setExportStatus(`Preparing ${activeExportResolution.shortLabel} render...`);
    setIsExporting(true);

    const abort = new AbortController();
    exportAbortRef.current = abort;

    try {
      let activeVoiceBuffers = voiceoverBuffers;
      if (showFactTicker && enableFactVoiceover && activeVoiceBuffers?.key !== expectedVoiceKey) {
        setExportProgress(2);
        setExportStatus('Generating fact voiceover...');
        activeVoiceBuffers = await generateFactVoiceoverClips(abort.signal);
      }

      let activeCtaAudio = ctaAudioBuffer;
      if (includeCta && !activeCtaAudio) {
        setExportStatus(`Loading ${activeCtaLanguage.label} CTA audio...`);
        activeCtaAudio = await fetchPreGeneratedCtaBuffer(ctaLanguage, abort.signal);
      }

      const voiceoverClips = buildVoiceoverPlacements(activeVoiceBuffers, activeCtaAudio);
      const effectiveVoiceVol = enableFactVoiceover ? voiceoverVolume : 0.92;
      const audio = await renderSceneAudioBuffer(scene, musicMood, {
        customAudio: customAudioBuffer,
        volume,
        fadeInSec: musicFadeInEnabled ? musicFadeInSec : 0,
        fadeOutSec: musicFadeOutEnabled ? musicFadeOutSec : 0,
        voiceoverClips,
        voiceoverVolume: effectiveVoiceVol,
      });
      const result = await exportComparisonVideo(scene, renderConfig, audio, {
        fps: 30,
        resolution: exportResolution,
        signal: abort.signal,
        onProgress: (pct, msg) => {
          setExportProgress(pct);
          setExportStatus(msg);
        },
      });
      const url = URL.createObjectURL(result.blob);
      setExportResult(result);
      setExportUrl(url);
    } catch (err) {
      if ((err as Error).name !== 'AbortError' && (err as Error).message !== 'Export cancelled') {
        setExportError((err as Error).message || 'Video export failed.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
    setIsExporting(false);
  };

  const beatMarkers = useMemo(() => {
    const tl = scene.timeline;
    const markers: Array<{ label: string; time: number }> = [
      { label: 'Hook', time: 0 },
      { label: 'Pour', time: tl.pourStart },
    ];
    if (tl.oneLeftPauseStart !== null) {
      markers.push({ label: 'One Left', time: tl.oneLeftPauseStart });
    }
    markers.push({ label: 'Full', time: tl.pourEnd });
    markers.push({ label: 'Verdict', time: tl.verdictStart });
    markers.push({ label: 'Comparison', time: tl.punchlineStart });
    if (includeEndCard) {
      markers.push({ label: 'End Card', time: tl.endCardStart });
    }
    if (includeCta && tl.ctaStart !== null) {
      markers.push({ label: 'CTA', time: tl.ctaStart });
    }
    return markers;
  }, [scene.timeline, includeEndCard, includeCta]);

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-slate-800/90 bg-[#0D121D] px-6 py-3.5 flex items-center justify-between gap-8 sticky top-0 z-40">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('studio');
          }}
          className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 font-display"
        >
          GeoPour Studio
        </a>

        <nav className="flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
              activeTab === 'studio'
                ? 'text-cyan-300 border-b-2 border-cyan-400'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Video Studio
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('atlas')}
            className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
              activeTab === 'atlas'
                ? 'text-cyan-300 border-b-2 border-cyan-400'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Saved Atlas ({COUNTRIES.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
              activeTab === 'saved'
                ? 'text-cyan-300 border-b-2 border-cyan-400'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            Saved Projects ({savedProjects.length})
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={handleSaveProject}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            {justSavedNotice ? <Check className="w-4 h-4 text-cyan-300" /> : <BookmarkPlus className="w-4 h-4 text-cyan-300" />}
            {justSavedNotice ? 'Project Saved' : 'Save Project'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      {activeTab === 'atlas' ? (
        <AtlasBrowser
          sourceId={sourceId}
          targetId={targetId}
          onSetSource={(id) => selectPair(id, targetId)}
          onSetTarget={(id) => selectPair(sourceId, id)}
          onBackToStudio={() => setActiveTab('studio')}
        />
      ) : activeTab === 'saved' ? (
        <div className="max-w-5xl mx-auto w-full px-6 py-8">
          <div className="flex items-center justify-between pb-5 border-b border-slate-800">
            <div>
              <h1 className="text-2xl font-bold text-slate-100">Saved Comparison Projects</h1>
              <p className="text-sm text-slate-400 mt-1">
                Reload your saved country pairs, titles, and color themes in one click.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold rounded-lg text-slate-100 whitespace-nowrap shrink-0"
            >
              Back to Studio
            </button>
          </div>

          {savedProjects.length === 0 ? (
            <div className="mt-8 p-10 border border-slate-800 rounded-xl bg-[#0E1422] text-center">
              <p className="text-sm text-slate-300 font-medium">No saved projects yet.</p>
              <p className="text-xs text-slate-400 mt-1">
                Configure any pair like India inside Pakistan in the Video Studio and click Save Project.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('studio')}
                className="mt-4 px-4 py-2 bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg"
              >
                Open Studio
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {savedProjects.map((proj) => {
                const s = getCountryById(proj.sourceId);
                const t = getCountryById(proj.targetId);
                return (
                  <div
                    key={proj.id}
                    className="p-4 border border-slate-800 rounded-xl bg-[#0F1624] flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-100 truncate">
                        {proj.name}
                      </div>
                      <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                        <span>{s?.name ?? proj.sourceId} → {t?.name ?? proj.targetId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.durationSec}s</span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.savedAt}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleLoadProject(proj)}
                        className="px-3 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-semibold rounded-md whitespace-nowrap"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(proj.id)}
                        aria-label="Delete saved project"
                        className="p-1.5 text-slate-400 hover:text-rose-400 rounded-md hover:bg-slate-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Column */}
          <section className="lg:col-span-5 space-y-5 bg-[#0F1624] border border-slate-800 rounded-xl p-5">
            {/* Recent History (Last 5 Configurations) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                  <HistoryIcon className="w-3.5 h-3.5 text-cyan-400" />
                  Recent History ({recentHistory.length}/{MAX_HISTORY_ENTRIES})
                </h2>
                {recentHistory.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="text-[11px] font-medium text-slate-400 hover:text-rose-300 transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>

              {recentHistory.length === 0 ? (
                <div className="px-3 py-2.5 bg-[#0B101C] border border-slate-800/90 rounded-lg text-xs text-slate-400">
                  Your last 5 comparison configurations appear here automatically as you customize, preview, or export.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {recentHistory.map((entry) => {
                    const src = getCountryById(entry.sourceId);
                    const tgt = getCountryById(entry.targetId);
                    const mv = MAP_VISUAL_THEMES.find((m) => m.id === entry.mapVisualId);
                    const pt = POUR_TRANSITIONS.find((p) => p.id === entry.pourTransition);
                    const isActive = entry.signature === currentSignature;

                    return (
                      <div
                        key={entry.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border transition-colors ${
                          isActive
                            ? 'bg-cyan-500/10 border-cyan-400/50'
                            : 'bg-[#0B101C] border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleRestoreHistory(entry)}
                          className="flex-1 min-w-0 px-3 py-2 text-left"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-100 truncate">
                              {src?.name ?? entry.sourceId} → {tgt?.name ?? entry.targetId}
                            </span>
                            <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                              {isActive ? 'Active' : entry.updatedAt}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate mt-0.5">
                            {mv?.name ?? 'Studio Grid'} · {pt?.name ?? 'Ribbon Stream'} · {entry.durationSec}s
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveHistoryItem(entry.id)}
                          aria-label="Remove history entry"
                          className="p-2 mr-1 text-slate-500 hover:text-rose-400 rounded-md shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Presets */}
            <div className="border-t border-slate-800/80 pt-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-sm font-semibold text-slate-200">Quick Comparisons</h2>
                <button
                  type="button"
                  onClick={handleSaveProject}
                  className="text-xs font-medium text-cyan-300 hover:text-cyan-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {justSavedNotice ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Saved
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      Save Project
                    </>
                  )}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {PRESET_PAIRS.map((p) => {
                  const active = p.sourceId === sourceId && p.targetId === targetId;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => selectPair(p.sourceId, p.targetId)}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                        active
                          ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-100'
                          : 'bg-[#0B101C] border-slate-800 hover:border-slate-600 text-slate-300'
                      }`}
                    >
                      <div className="text-xs font-semibold truncate">{p.label}</div>
                      <div className="text-[11px] text-slate-400 truncate">{p.tag}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-200">
                  Country Selection (1st into 2nd)
                </h2>
                <button
                  type="button"
                  onClick={handleSwapCountries}
                  className="px-2.5 py-1 bg-[#0B101C] border border-slate-700 hover:border-slate-500 rounded-md text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5 text-cyan-400" />
                  Swap
                </button>
              </div>

              <CountrySelect
                label="1st Country (Source — Poured Right Map)"
                selectedId={sourceId}
                disabledId={targetId}
                onSelect={(id) => selectPair(id, targetId)}
              />

              <CountrySelect
                label="2nd Country (Target — Container Left Outline)"
                selectedId={targetId}
                disabledId={sourceId}
                onSelect={(id) => selectPair(sourceId, id)}
              />

              <label className="flex items-center justify-between gap-3 px-3 py-2.5 bg-[#0B101C] border border-slate-800 hover:border-slate-700 rounded-lg cursor-pointer transition-colors">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-200 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span>Show Capital / Seat of Govt Pins (Both Maps)</span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">
                    1st: {CAPITALS_BY_COUNTRY[sourceId]?.name ?? 'N/A'} · 2nd:{' '}
                    {CAPITALS_BY_COUNTRY[targetId]?.name ?? 'N/A'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={showCapitalPins}
                  onChange={(e) => setShowCapitalPins(e.target.checked)}
                  className="w-4 h-4 accent-cyan-400 rounded shrink-0"
                />
              </label>
            </div>

            {/* Video Title & Handle */}
            <div className="border-t border-slate-800/80 pt-4 space-y-3">
              <h2 className="text-sm font-semibold text-slate-200">Title & Branding</h2>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-400">Video Hook Title</label>
                  {customTitle && (
                    <button
                      type="button"
                      onClick={() => setCustomTitle('')}
                      className="text-[11px] text-cyan-400 hover:underline"
                    >
                      Reset to auto
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder={`Does ${sourceRecord.name} fit inside ${targetRecord.name}?`}
                  className="w-full px-3 py-2 bg-[#0B101C] border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Creator Handle (Watermark & End Card)
                </label>
                <input
                  type="text"
                  value={creatorHandle}
                  onChange={(e) => setCreatorHandle(e.target.value)}
                  placeholder="@geopourstudio"
                  className="w-full px-3 py-2 bg-[#0B101C] border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {/* Map Visual Background Theme */}
            <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-200">
                  Map Visual Theme
                </h2>
                <span className="text-[11px] text-slate-400">{activeMapVisual.name}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {MAP_VISUAL_THEMES.map((mv) => {
                  const selected = mv.id === mapVisualId;
                  return (
                    <button
                      key={mv.id}
                      type="button"
                      onClick={() => setMapVisualId(mv.id)}
                      className={`px-2.5 py-2 rounded-lg border flex items-center gap-2.5 text-left transition-colors ${
                        selected
                          ? 'bg-slate-800/75 border-cyan-400/70'
                          : 'bg-[#0B101C] border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-md border border-white/15 shrink-0 relative overflow-hidden"
                        style={{
                          background: `linear-gradient(155deg, ${mv.swatchTop}, ${mv.swatchBottom})`,
                        }}
                      >
                        <span
                          className="absolute inset-x-1 bottom-1.5 h-0.5 rounded-full opacity-80"
                          style={{ backgroundColor: mv.swatchLine }}
                        />
                        <span
                          className="absolute inset-y-1.5 left-2 w-0.5 rounded-full opacity-45"
                          style={{ backgroundColor: mv.swatchLine }}
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100 truncate">{mv.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{mv.description}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Map Overlay Template Library */}
            <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-cyan-400" />
                  Map Overlay Template Library
                </h2>
                <span className="text-[11px] text-cyan-300">
                  {MAP_OVERLAY_TEMPLATES.find((o) => o.id === mapOverlayId)?.name ?? 'Theme Default'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {MAP_OVERLAY_TEMPLATES.map((ov) => {
                  const selected = ov.id === mapOverlayId;
                  return (
                    <button
                      key={ov.id}
                      type="button"
                      onClick={() => setMapOverlayId(ov.id)}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                        selected
                          ? 'bg-cyan-500/15 border-cyan-400/70 text-cyan-100'
                          : 'bg-[#0B101C] border-slate-800 hover:border-slate-600 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{ov.name}</span>
                        <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-slate-400 shrink-0">
                          {ov.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {ov.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5 Color & Text Styles */}
            <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
              <h2 className="text-sm font-semibold text-slate-200">
                Color & Text Style ({VIDEO_THEMES.length} Presets)
              </h2>
              <div className="grid grid-cols-1 gap-1.5">
                {VIDEO_THEMES.map((t) => {
                  const selected = t.id === themeId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setThemeId(t.id)}
                      className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-3 text-left transition-colors ${
                        selected
                          ? 'bg-slate-800/70 border-cyan-400/70'
                          : 'bg-[#0B101C] border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-100">{t.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{t.description}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20"
                          style={{ backgroundColor: t.targetGlowColor }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20"
                          style={{ backgroundColor: t.accentColor }}
                        />
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/20"
                          style={{ backgroundColor: t.leftoverGlowColor }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flag Dominant Color Extractor & Custom Style Picker */}
            <FlagStylePicker
              sourceRecord={sourceRecord}
              targetRecord={targetRecord}
              customFrameColors={customFrameColors}
              onChangeCustomColors={setCustomFrameColors}
            />

            {/* Visual Effects & Timing */}
            <div className="border-t border-slate-800/80 pt-4 space-y-3">
              <h2 className="text-sm font-semibold text-slate-200">Effects & Pacing</h2>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="pour-transition-select" className="text-xs font-medium text-slate-400">
                    Pouring Transition Effect
                  </label>
                  <span className="text-[11px] text-cyan-300">
                    {POUR_TRANSITIONS.find((pt) => pt.id === pourTransition)?.name}
                  </span>
                </div>
                <div id="pour-transition-select" className="grid grid-cols-2 gap-1.5">
                  {POUR_TRANSITIONS.map((pt) => {
                    const selected = pt.id === pourTransition;
                    return (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => setPourTransition(pt.id)}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                          selected
                            ? 'bg-cyan-500/15 border-cyan-400/70 text-cyan-100'
                            : 'bg-[#0B101C] border-slate-800 hover:border-slate-600 text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{pt.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{pt.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="scene-transition-select" className="text-xs font-medium text-slate-400">
                    Scene-to-Scene Motion Effect
                  </label>
                  <span className="text-[11px] text-cyan-300">
                    {SCENE_TRANSITIONS.find((st) => st.id === sceneTransition)?.name ?? 'Crisp Cut'}
                  </span>
                </div>
                <div id="scene-transition-select" className="grid grid-cols-2 gap-1.5">
                  {SCENE_TRANSITIONS.map((st) => {
                    const selected = st.id === sceneTransition;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setSceneTransition(st.id)}
                        className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                          selected
                            ? 'bg-cyan-500/15 border-cyan-400/70 text-cyan-100'
                            : 'bg-[#0B101C] border-slate-800 hover:border-slate-600 text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{st.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">{st.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Pour Fill Style
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B101C] border border-slate-800 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setFillStyle('bands')}
                      className={`py-1.5 text-xs font-medium rounded ${
                        fillStyle === 'bands'
                          ? 'bg-slate-800 text-slate-100'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Flag Bands
                    </button>
                    <button
                      type="button"
                      onClick={() => setFillStyle('solid')}
                      className={`py-1.5 text-xs font-medium rounded ${
                        fillStyle === 'solid'
                          ? 'bg-slate-800 text-slate-100'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Solid Flag
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="video-length-select" className="block text-xs font-medium text-slate-400 mb-1">
                    Video Length (5s – 60s)
                  </label>
                  <select
                    id="video-length-select"
                    value={durationSec}
                    onChange={(e) => {
                      const nextSec = Number(e.target.value);
                      setDurationSec(nextSec);
                      setCurrentTime(0);
                      setIsPlaying(false);
                    }}
                    className="w-full px-3 py-2 bg-[#0B101C] border border-slate-700/80 hover:border-slate-500 rounded-lg text-xs font-mono-tabular font-semibold text-slate-100 focus:outline-none focus:border-cyan-400"
                  >
                    {[5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60].map((sec) => (
                      <option key={sec} value={sec}>
                        {sec} seconds
                      </option>
                    ))}
                    {![5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60].includes(durationSec) && (
                      <option value={durationSec}>{durationSec} seconds</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <label className="text-xs font-medium text-slate-400 whitespace-nowrap">
                  Outline Glow: <span className="font-mono-tabular text-slate-200">{glowIntensity.toFixed(1)}x</span>
                </label>
                <input
                  type="range"
                  min={0.4}
                  max={1.6}
                  step={0.1}
                  value={glowIntensity}
                  onChange={(e) => setGlowIntensity(parseFloat(e.target.value))}
                  className="w-40 accent-cyan-400"
                />
              </div>

              <label className="flex items-center justify-between cursor-pointer pt-1">
                <span className="text-xs font-medium text-slate-300">
                  Include Creator Handle End Card
                </span>
                <input
                  type="checkbox"
                  checked={includeEndCard}
                  onChange={(e) => setIncludeEndCard(e.target.checked)}
                  className="w-4 h-4 accent-cyan-400 rounded"
                />
              </label>

              {/* Extra-Duration End Comment CTA & 6-Language Audio Selector */}
              <div className="pt-2 border-t border-slate-800/60 space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="text-xs font-medium text-slate-200">
                      Comment CTA Screen (Extra Time)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Adds +{activeCtaLanguage.ctaDurationSec.toFixed(1)}s after {durationSec}s asking viewers to comment 2 countries
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeCta}
                    onChange={(e) => setIncludeCta(e.target.checked)}
                    className="w-4 h-4 accent-cyan-400 rounded shrink-0 ml-3"
                  />
                </label>

                {includeCta && (
                  <div className="pl-3 border-l-2 border-cyan-500/40 space-y-2 pt-0.5">
                    <div className="flex items-center justify-between gap-3">
                      <label htmlFor="cta-language-select" className="text-xs font-medium text-slate-400 whitespace-nowrap">
                        CTA Language
                      </label>
                      <span className="text-[11px] text-emerald-300 font-medium">
                        {ctaAudioBuffer ? 'Audio Ready' : 'Loading...'}
                      </span>
                    </div>
                    <select
                      id="cta-language-select"
                      value={ctaLanguage}
                      onChange={(e) => setCtaLanguage(e.target.value as CtaLanguageId)}
                      className="w-full px-3 py-2 bg-[#0B101C] border border-slate-700/80 hover:border-slate-500 rounded-lg text-xs font-medium text-slate-100 focus:outline-none focus:border-cyan-400"
                    >
                      {CTA_LANGUAGES.map((lang) => (
                        <option key={lang.id} value={lang.id}>
                          {lang.label} ({lang.nativeLabel}) · +{lang.ctaDurationSec.toFixed(1)}s
                        </option>
                      ))}
                    </select>
                    <p
                      dir={activeCtaLanguage.rtl ? 'rtl' : 'ltr'}
                      className="text-[11px] text-slate-400 bg-[#0B101C] border border-slate-800/80 rounded-md px-2.5 py-1.5"
                    >
                      {activeCtaLanguage.headline} {activeCtaLanguage.subline}
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-slate-800/60 space-y-2">
                <div className="text-xs font-medium text-slate-400">
                  Lower-Third Motion Ticker (Starts at 5s)
                </div>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs text-slate-300">
                    Area Cards (1st then 2nd total area)
                  </span>
                  <input
                    type="checkbox"
                    checked={showAreaTicker}
                    onChange={(e) => setShowAreaTicker(e.target.checked)}
                    className="w-4 h-4 accent-cyan-400 rounded"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs text-slate-300">
                    Fact Cards (1st then 2nd country fact)
                  </span>
                  <input
                    type="checkbox"
                    checked={showFactTicker}
                    onChange={(e) => setShowFactTicker(e.target.checked)}
                    className="w-4 h-4 accent-cyan-400 rounded"
                  />
                </label>

                {showFactTicker && (
                  <div className="mt-2 pl-3 border-l-2 border-cyan-500/40 space-y-2.5 pt-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-slate-200">
                        Voiceover for Facts
                      </span>
                      <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#0B101C] border border-slate-800 rounded-md w-28 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEnableFactVoiceover(false)}
                          className={`py-1 text-[11px] font-semibold rounded ${
                            !enableFactVoiceover
                              ? 'bg-slate-800 text-slate-100'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          No
                        </button>
                        <button
                          type="button"
                          onClick={() => setEnableFactVoiceover(true)}
                          className={`py-1 text-[11px] font-semibold rounded ${
                            enableFactVoiceover
                              ? 'bg-cyan-500/20 text-cyan-200'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Yes
                        </button>
                      </div>
                    </div>

                    {enableFactVoiceover && (
                      <div className="space-y-2.5">
                        <div>
                          <label htmlFor="tts-voice-select" className="block text-[11px] font-medium text-slate-400 mb-1">
                            Narrator Voice
                          </label>
                          <select
                            id="tts-voice-select"
                            value={ttsVoice}
                            onChange={(e) => setTtsVoice(e.target.value as TtsVoiceName)}
                            className="w-full px-2.5 py-1.5 bg-[#0B101C] border border-slate-700/80 hover:border-slate-500 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                          >
                            {TTS_VOICES.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.label} — {v.description}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                          <label className="text-xs font-medium text-slate-400 whitespace-nowrap">
                            Voiceover Volume:{' '}
                            <span className="font-mono-tabular text-slate-200">
                              {Math.round(voiceoverVolume * 100)}%
                            </span>
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={voiceoverVolume}
                            onChange={(e) => setVoiceoverVolume(parseFloat(e.target.value))}
                            className="w-36 accent-cyan-400"
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => generateFactVoiceoverClips().catch(() => {})}
                            disabled={isGeneratingVoice}
                            className="px-3 py-1.5 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-50 border border-cyan-500/40 text-cyan-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            {isGeneratingVoice ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Mic className="w-3.5 h-3.5" />
                            )}
                            {isGeneratingVoice
                              ? 'Generating...'
                              : voiceoverBuffers?.key === expectedVoiceKey
                                ? 'Regenerate Voiceover'
                                : 'Generate Voiceover'}
                          </button>

                          <span className="text-[11px] text-slate-400 truncate">
                            {voiceoverBuffers?.key === expectedVoiceKey
                              ? `Ready (${sourceRecord.id} & ${targetRecord.id})`
                              : 'Auto-generates before export'}
                          </span>
                        </div>

                        {voiceError && (
                          <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-md px-2.5 py-1.5">
                            {voiceError}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Music & Audio */}
            <div className="border-t border-slate-800/80 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-200">Music & Sound Sync</h2>
                <button
                  type="button"
                  onClick={() => audioUploadRef.current?.click()}
                  className="text-xs font-medium text-cyan-300 hover:text-cyan-200 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload MP3/WAV
                </button>
                <input
                  ref={audioUploadRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioUpload}
                  className="hidden"
                />
              </div>

              {customAudioName ? (
                <div className="flex items-center justify-between px-3 py-2.5 bg-[#0B101C] border border-cyan-500/40 rounded-lg text-xs">
                  <div className="min-w-0">
                    <div className="text-cyan-200 font-medium truncate">
                      Track: {customAudioName}
                    </div>
                    {customAudioBuffer && (
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {customAudioBuffer.duration.toFixed(1)}s{' '}
                        {customAudioBuffer.duration < scene.timeline.totalDuration
                          ? '· loops to fit video'
                          : '· trimmed to video length'}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomAudioBuffer(null);
                      setCustomAudioName('');
                    }}
                    className="text-slate-400 hover:text-slate-200 ml-3 shrink-0"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  {MUSIC_MOODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMusicMood(m.id)}
                      className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                        musicMood === m.id
                          ? 'bg-slate-800/80 border-cyan-400/60 text-slate-100'
                          : 'bg-[#0B101C] border-slate-800 hover:border-slate-600 text-slate-400'
                      }`}
                    >
                      <div className="text-xs font-semibold">{m.label}</div>
                      <div className="text-[11px] text-slate-500 truncate">{m.description}</div>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-4">
                <label className="text-xs font-medium text-slate-400 whitespace-nowrap">
                  Music Volume: <span className="font-mono-tabular text-slate-200">{Math.round(volume * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-40 accent-cyan-400"
                />
              </div>

              {/* Fade In / Fade Out Controls */}
              <div className="pt-2 border-t border-slate-800/60 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-300">
                    <input
                      type="checkbox"
                      checked={musicFadeInEnabled}
                      onChange={(e) => setMusicFadeInEnabled(e.target.checked)}
                      className="w-3.5 h-3.5 accent-cyan-400 rounded"
                    />
                    <span>Fade In at Start</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.5}
                      max={4.0}
                      step={0.5}
                      disabled={!musicFadeInEnabled}
                      value={musicFadeInSec}
                      onChange={(e) => setMusicFadeInSec(parseFloat(e.target.value))}
                      className="w-28 accent-cyan-400 disabled:opacity-40"
                    />
                    <span className="text-[11px] font-mono-tabular text-slate-300 w-9 text-right">
                      {musicFadeInEnabled ? `${musicFadeInSec.toFixed(1)}s` : 'Off'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-300">
                    <input
                      type="checkbox"
                      checked={musicFadeOutEnabled}
                      onChange={(e) => setMusicFadeOutEnabled(e.target.checked)}
                      className="w-3.5 h-3.5 accent-cyan-400 rounded"
                    />
                    <span>Fade Out at End</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.5}
                      max={5.0}
                      step={0.5}
                      disabled={!musicFadeOutEnabled}
                      value={musicFadeOutSec}
                      onChange={(e) => setMusicFadeOutSec(parseFloat(e.target.value))}
                      className="w-28 accent-cyan-400 disabled:opacity-40"
                    />
                    <span className="text-[11px] font-mono-tabular text-slate-300 w-9 text-right">
                      {musicFadeOutEnabled ? `${musicFadeOutSec.toFixed(1)}s` : 'Off'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Right Stage: 9:16 Live Canvas Preview + Verified Fact Sheet */}
          <section className="lg:col-span-7 flex flex-col gap-5">
            <div
              ref={playerWrapperRef}
              className={
                isFullscreen
                  ? 'fixed inset-0 z-50 bg-[#050810] p-4 sm:p-6 flex flex-col items-center justify-center'
                  : 'bg-[#0F1624] border border-slate-800 rounded-xl p-5 flex flex-col items-center'
              }
            >
              {/* 9:16 Stage Frame */}
              <div
                className={
                  isFullscreen
                    ? 'relative h-[74vh] max-w-[92vw] aspect-[9/16] rounded-xl overflow-hidden border border-slate-700/80 shadow-2xl bg-[#060A15]'
                    : 'relative w-full max-w-[360px] aspect-[9/16] rounded-xl overflow-hidden border border-slate-700/80 shadow-2xl bg-[#060A15]'
                }
              >
                <canvas
                  ref={canvasRef}
                  width={CANVAS_W}
                  height={CANVAS_H}
                  className="w-full h-full block"
                />
                <MapAnnotationOverlay
                  annotations={annotations}
                  activeTool={annotationTool}
                  activeColor={annotationColor}
                  strokeWidth={annotationStrokeWidth}
                  fontSize={annotationFontSize}
                  selectedId={selectedAnnotationId}
                  currentTime={currentTime}
                  timeline={scene.timeline}
                  disabled={
                    (includeEndCard && currentTime >= scene.timeline.endCardStart) ||
                    (includeCta &&
                      scene.timeline.ctaStart !== null &&
                      currentTime >= scene.timeline.ctaStart)
                  }
                  onSelect={setSelectedAnnotationId}
                  onChangeAnnotations={setAnnotations}
                />
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
                  title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Fullscreen preview'}
                  className="absolute top-3 right-3 z-20 p-2 bg-black/65 hover:bg-black/85 border border-white/15 rounded-lg text-slate-100 transition-colors"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>

              {/* Interactive Annotation & Region Marker Toolbar */}
              <MapAnnotationToolbar
                annotations={annotations}
                activeTool={annotationTool}
                activeColor={annotationColor}
                strokeWidth={annotationStrokeWidth}
                fontSize={annotationFontSize}
                selectedId={selectedAnnotationId}
                onChangeTool={(tool) => {
                  setAnnotationTool(tool);
                  if (
                    tool !== 'select' &&
                    ((includeEndCard && currentTime >= scene.timeline.endCardStart) ||
                      (includeCta &&
                        scene.timeline.ctaStart !== null &&
                        currentTime >= scene.timeline.ctaStart))
                  ) {
                    handleSeek(scene.timeline.pourStart);
                  }
                }}
                onChangeColor={setAnnotationColor}
                onChangeStrokeWidth={setAnnotationStrokeWidth}
                onChangeFontSize={setAnnotationFontSize}
                onSelect={setSelectedAnnotationId}
                onChangeAnnotations={setAnnotations}
              />

              {/* Playback Transport */}
              <div className="w-full max-w-[540px] mt-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRecentHistory((prev) => pushComparisonHistory(prev, currentSnapshot));
                        setIsPlaying((p) => !p);
                      }}
                      className="px-4 py-2 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs rounded-lg flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      {isPlaying ? 'Pause' : 'Play Preview'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="p-2 bg-[#0B101C] border border-slate-700 hover:border-slate-500 rounded-lg text-slate-300"
                      title="Restart from 0s"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMuted((m) => !m)}
                      className="p-2 bg-[#0B101C] border border-slate-700 hover:border-slate-500 rounded-lg text-slate-300"
                      title={isMuted ? 'Unmute audio' : 'Mute audio'}
                    >
                      {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      className="p-2 bg-[#0B101C] border border-slate-700 hover:border-slate-500 rounded-lg text-slate-300"
                      title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
                    >
                      {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                    </button>
                  </div>

                  <div className="text-xs font-mono-tabular text-slate-300">
                    {currentTime.toFixed(1)}s / {scene.timeline.totalDuration.toFixed(1)}s
                  </div>
                </div>

                {/* Scrubber */}
                <input
                  type="range"
                  min={0}
                  max={scene.timeline.totalDuration}
                  step={0.05}
                  value={currentTime}
                  onChange={(e) => handleSeek(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />

                {/* Clickable Beat Markers */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {beatMarkers.map((m) => (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => handleSeek(m.time)}
                      className="px-2 py-1 text-[11px] font-medium bg-[#0B101C] border border-slate-800 hover:border-cyan-500/50 text-slate-300 rounded whitespace-nowrap shrink-0"
                    >
                      {m.label} · {m.time.toFixed(1)}s
                    </button>
                  ))}
                </div>

                {/* Export Resolution Selector & Primary Export CTA */}
                <div className="pt-3 border-t border-slate-800/80 space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-medium text-slate-300">
                        Export Resolution
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {activeExportResolution.description}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {EXPORT_RESOLUTIONS.map((resOpt) => {
                        const selected = resOpt.id === exportResolution;
                        return (
                          <button
                            key={resOpt.id}
                            type="button"
                            onClick={() => setExportResolution(resOpt.id)}
                            className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                              selected
                                ? 'bg-cyan-500/15 border-cyan-400/70 text-cyan-100'
                                : 'bg-[#0B101C] border-slate-800 hover:border-slate-600 text-slate-300'
                            }`}
                          >
                            <div className="text-xs font-semibold">{resOpt.label}</div>
                            <div className="text-[11px] font-mono-tabular text-slate-400">
                              {resOpt.shortLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-400">
                      {activeExportResolution.shortLabel} · 30fps · {durationSec}s
                      {includeCta
                        ? ` + ${activeCtaLanguage.ctaDurationSec.toFixed(1)}s CTA (${scene.timeline.totalDuration.toFixed(1)}s total)`
                        : ''}
                    </span>
                    <button
                      type="button"
                      onClick={handleExportVideo}
                      disabled={isExporting}
                      className="px-4 py-2.5 bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-slate-950 font-semibold text-xs rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
                    >
                      <Film className="w-4 h-4" />
                      Export {activeExportResolution.label} MP4
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Keyframe Timeline for Map Transitions & Fact Ticker */}
            <KeyframeTimeline
              timeline={scene.timeline}
              baseDuration={durationSec}
              includeEndCard={includeEndCard}
              includeCta={includeCta}
              showAreaTicker={showAreaTicker}
              showFactTicker={showFactTicker}
              currentTime={currentTime}
              customKeyframes={customKeyframes}
              onChangeKeyframes={(next) => {
                if (isPlaying) setIsPlaying(false);
                setCustomKeyframes(next);
              }}
              onSeek={handleSeek}
            />

            {/* Verified Fact Sheet & Math Check */}
            <div className="bg-[#0F1624] border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <h2 className="text-sm font-semibold text-slate-100">
                  Verified Area Fact Sheet & Scale Check
                </h2>
                <span className="text-xs text-slate-400">
                  Source: CIA World Factbook & Wikipedia Total Area · Equal-Area Projection
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="text-xs text-slate-400">1st: {sourceRecord.name}</div>
                  <div className="text-base font-bold font-mono-tabular text-slate-100 mt-0.5">
                    {sourceRecord.totalAreaKm2.toLocaleString('en-US')} km²
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">2nd: {targetRecord.name}</div>
                  <div className="text-base font-bold font-mono-tabular text-cyan-300 mt-0.5">
                    {targetRecord.totalAreaKm2.toLocaleString('en-US')} km²
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">
                    {scene.doesFit ? 'Remaining Room' : 'Leftover Area'}
                  </div>
                  <div className="text-base font-bold font-mono-tabular text-amber-300 mt-0.5">
                    {scene.leftoverKm2.toLocaleString('en-US')} km²
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Closest Match</div>
                  <div className="text-base font-bold text-emerald-300 mt-0.5 truncate">
                    {scene.comparison.country.name}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-slate-400">
                    {scene.comparison.country.totalAreaKm2.toLocaleString('en-US')} km² ({scene.comparison.diffPercent}% diff)
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-400">
                <div>
                  <span className="font-semibold text-slate-200">{sourceRecord.name}:</span>{' '}
                  {sourceRecord.fact}
                </div>
                <div>
                  <span className="font-semibold text-slate-200">{targetRecord.name}:</span>{' '}
                  {targetRecord.fact}
                </div>
              </div>
            </div>

            {/* Recharts Land Area Distribution & Historical Comparison Dashboard */}
            <AreaAnalyticsDashboard
              sourceRecord={sourceRecord}
              targetRecord={targetRecord}
              scene={scene}
              recentHistory={recentHistory}
            />
          </section>
        </main>
      )}

      {/* Video Export Progress / Download Modal */}
      {(isExporting || exportUrl || exportError) && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#111827] border border-slate-700 rounded-xl p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-100">
                {isExporting
                  ? `Rendering ${activeExportResolution.shortLabel} Video`
                  : exportError
                    ? 'Export Error'
                    : 'Video Export Complete'}
              </h3>
              {!isExporting && (
                <button
                  type="button"
                  onClick={() => {
                    if (exportUrl) URL.revokeObjectURL(exportUrl);
                    setExportUrl(null);
                    setExportError(null);
                  }}
                  className="text-slate-400 hover:text-slate-200 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {isExporting && (
              <div className="space-y-3">
                <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-cyan-400 transition-all duration-150"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="truncate">{exportStatus}</span>
                  <span className="font-mono-tabular shrink-0 ml-2">{exportProgress}%</span>
                </div>
                <button
                  type="button"
                  onClick={handleCancelExport}
                  className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded-lg"
                >
                  Cancel Render
                </button>
              </div>
            )}

            {exportError && (
              <div className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg p-3">
                {exportError}
              </div>
            )}

            {exportUrl && exportResult && (
              <VideoShareModule
                exportResult={exportResult}
                exportUrl={exportUrl}
                sourceName={sourceRecord.name}
                targetName={targetRecord.name}
                sourceId={sourceRecord.id}
                targetId={targetRecord.id}
                customTitle={customTitle}
                durationSec={scene.timeline.totalDuration}
                doesFit={scene.doesFit}
                maxFillPct={scene.maxFillPct}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
