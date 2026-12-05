'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  ComparisonScene,
  TimelineKeyframeFractions,
  getDefaultKeyframeFractions,
  resolveTimelineSeconds,
} from '@/lib/geo-slicer';

type KeyframeId = keyof TimelineKeyframeFractions;

interface KeyframeMeta {
  id: KeyframeId;
  label: string;
  shortLabel: string;
  track: 'map' | 'ticker';
  colorClass: string;
  dotHex: string;
}

const KEYFRAME_META: KeyframeMeta[] = [
  {
    id: 'pourStart',
    label: 'Pour Start',
    shortLabel: 'Pour',
    track: 'map',
    colorClass: 'bg-cyan-400 border-cyan-100',
    dotHex: '#22D3EE',
  },
  {
    id: 'pourEnd',
    label: 'Pour End',
    shortLabel: 'Full',
    track: 'map',
    colorClass: 'bg-emerald-400 border-emerald-100',
    dotHex: '#34D399',
  },
  {
    id: 'verdictStart',
    label: 'Verdict Reveal',
    shortLabel: 'Verdict',
    track: 'map',
    colorClass: 'bg-amber-400 border-amber-100',
    dotHex: '#FBBF24',
  },
  {
    id: 'punchlineStart',
    label: 'Comparison',
    shortLabel: 'Compare',
    track: 'map',
    colorClass: 'bg-violet-400 border-violet-100',
    dotHex: '#A78BFA',
  },
  {
    id: 'endCardStart',
    label: 'End Card',
    shortLabel: 'End',
    track: 'map',
    colorClass: 'bg-slate-200 border-white',
    dotHex: '#E2E8F0',
  },
  {
    id: 'tickerStart',
    label: 'Ticker Appear',
    shortLabel: 'T-Start',
    track: 'ticker',
    colorClass: 'bg-sky-400 border-sky-100',
    dotHex: '#38BDF8',
  },
  {
    id: 'tickerEnd',
    label: 'Ticker Hide',
    shortLabel: 'T-End',
    track: 'ticker',
    colorClass: 'bg-rose-400 border-rose-100',
    dotHex: '#FB7185',
  },
];

interface KeyframeTimelineProps {
  timeline: ComparisonScene['timeline'];
  baseDuration: number;
  includeEndCard: boolean;
  includeCta: boolean;
  showAreaTicker: boolean;
  showFactTicker: boolean;
  currentTime: number;
  customKeyframes: TimelineKeyframeFractions | null;
  onChangeKeyframes: (next: TimelineKeyframeFractions | null) => void;
  onSeek: (timeSec: number) => void;
}

export default function KeyframeTimeline({
  timeline,
  baseDuration,
  includeEndCard,
  includeCta,
  showAreaTicker,
  showFactTicker,
  currentTime,
  customKeyframes,
  onChangeKeyframes,
  onSeek,
}: KeyframeTimelineProps) {
  const [selectedKey, setSelectedKey] = useState<KeyframeId>('pourStart');
  const [draggingKey, setDraggingKey] = useState<KeyframeId | null>(null);
  const [scrubbingRuler, setScrubbingRuler] = useState<boolean>(false);

  const trackContainerRef = useRef<HTMLDivElement>(null);
  const totalDuration = Math.max(1, timeline.totalDuration);

  const activeKeyframesList = useMemo(
    () =>
      KEYFRAME_META.filter((k) => {
        if (k.id === 'endCardStart' && !includeEndCard) return false;
        return true;
      }),
    [includeEndCard]
  );

  const resolvedSeconds = useMemo(
    () => ({
      pourStart: timeline.pourStart,
      pourEnd: timeline.pourEnd,
      verdictStart: timeline.verdictStart,
      punchlineStart: timeline.punchlineStart,
      endCardStart: timeline.endCardStart,
      tickerStart: timeline.tickerStart,
      tickerEnd: timeline.tickerEnd,
    }),
    [timeline]
  );

  const updateSingleKeyframeSec = useCallback(
    (keyId: KeyframeId, targetSec: number) => {
      const defaults = getDefaultKeyframeFractions(baseDuration, includeEndCard);
      const currentFracs: TimelineKeyframeFractions = customKeyframes
        ? { ...defaults, ...customKeyframes }
        : defaults;

      const clampedSec = Math.max(0.2, Math.min(baseDuration - 0.1, targetSec));
      const draft: TimelineKeyframeFractions = {
        ...currentFracs,
        [keyId]: clampedSec / baseDuration,
      };
      const resolved = resolveTimelineSeconds(baseDuration, includeEndCard, draft);
      onChangeKeyframes({
        pourStart: resolved.pourStart / baseDuration,
        pourEnd: resolved.pourEnd / baseDuration,
        verdictStart: resolved.verdictStart / baseDuration,
        punchlineStart: resolved.punchlineStart / baseDuration,
        endCardStart: includeEndCard ? resolved.endCardStart / baseDuration : defaults.endCardStart,
        tickerStart: resolved.tickerStart / baseDuration,
        tickerEnd: resolved.tickerEnd / baseDuration,
      });
    },
    [baseDuration, customKeyframes, includeEndCard, onChangeKeyframes]
  );

  const clientXToTime = useCallback(
    (clientX: number): number => {
      const el = trackContainerRef.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      return Math.round(ratio * totalDuration * 10) / 10;
    },
    [totalDuration]
  );

  useEffect(() => {
    if (!draggingKey && !scrubbingRuler) return;

    const handleMove = (e: PointerEvent) => {
      const nextTime = clientXToTime(e.clientX);
      if (draggingKey) {
        updateSingleKeyframeSec(draggingKey, nextTime);
      } else if (scrubbingRuler) {
        onSeek(nextTime);
      }
    };

    const handleUp = () => {
      setDraggingKey(null);
      setScrubbingRuler(false);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [draggingKey, scrubbingRuler, clientXToTime, updateSingleKeyframeSec, onSeek]);

  const pct = (sec: number) => `${Math.max(0, Math.min(100, (sec / totalDuration) * 100)).toFixed(2)}%`;

  const activeMeta =
    activeKeyframesList.find((k) => k.id === selectedKey) ?? activeKeyframesList[0];
  const activeSec = resolvedSeconds[activeMeta.id];

  const tickerCards = useMemo(() => {
    const list: Array<{ label: string; color: string }> = [];
    if (showAreaTicker) {
      list.push({ label: 'Area 1', color: 'bg-amber-400/35' });
      list.push({ label: 'Area 2', color: 'bg-cyan-400/35' });
    }
    if (showFactTicker) {
      list.push({ label: 'Fact 1', color: 'bg-emerald-400/35' });
      list.push({ label: 'Fact 2', color: 'bg-violet-400/35' });
    }
    return list;
  }, [showAreaTicker, showFactTicker]);

  const rulerTicks = useMemo(() => {
    const step = totalDuration <= 15 ? 2 : totalDuration <= 35 ? 5 : 10;
    const marks: number[] = [];
    for (let s = 0; s <= totalDuration; s += step) {
      marks.push(s);
    }
    if (!marks.includes(baseDuration)) {
      marks.push(baseDuration);
    }
    return marks.sort((a, b) => a - b);
  }, [totalDuration, baseDuration]);

  return (
    <div className="bg-[#0B101C] border border-slate-800/90 rounded-xl p-3.5 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-xs font-semibold text-slate-200">
            Keyframe Timeline (Map Transitions & Ticker)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {customKeyframes && (
            <button
              type="button"
              onClick={() => onChangeKeyframes(null)}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-medium text-slate-200 flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-3 h-3 text-cyan-400" />
              Reset Timing
            </button>
          )}
          <span className="text-[11px] font-mono-tabular text-slate-400">
            {currentTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
          </span>
        </div>
      </div>

      {/* Multi-Track Interactive Timeline */}
      <div ref={trackContainerRef} className="relative select-none pt-1">
        {/* Scrubbable Time Ruler */}
        <div
          onPointerDown={(e) => {
            e.preventDefault();
            setScrubbingRuler(true);
            onSeek(clientXToTime(e.clientX));
          }}
          className="relative h-5 border-b border-slate-800 cursor-ew-resize mb-2"
          title="Click or drag to scrub preview time"
        >
          {rulerTicks.map((tickSec) => (
            <div
              key={tickSec}
              className="absolute top-0 bottom-0 flex flex-col justify-between -translate-x-1/2 pointer-events-none"
              style={{ left: pct(tickSec) }}
            >
              <span
                className={`text-[10px] font-mono-tabular ${
                  tickSec === baseDuration ? 'text-emerald-300 font-semibold' : 'text-slate-500'
                }`}
              >
                {tickSec}s
              </span>
              <span className="w-px h-1.5 bg-slate-700 mx-auto" />
            </div>
          ))}
        </div>

        {/* Continuous Playhead Line spanning both tracks */}
        <div
          className="absolute top-1 bottom-0 w-0.5 bg-cyan-300 z-20 pointer-events-none shadow-[0_0_8px_rgba(34,211,238,0.8)]"
          style={{ left: pct(currentTime) }}
        >
          <div className="w-2.5 h-2.5 -ml-[4px] -mt-0.5 rounded-full bg-cyan-300 border border-slate-950" />
        </div>

        {/* Track 1: Map Transitions */}
        <div className="space-y-1 mb-2.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="font-medium text-slate-300">Map Transitions</span>
            <span>Drag diamonds to shift transitions</span>
          </div>

          <div className="relative h-8 rounded-lg bg-[#070B14] border border-slate-800 overflow-visible">
            {/* Background colored beat spans */}
            <div className="absolute inset-0 rounded-lg overflow-hidden flex pointer-events-none">
              {/* Hook */}
              <div
                className="h-full bg-slate-700/35 flex items-center justify-center text-[10px] text-slate-300 truncate px-1"
                style={{ width: pct(resolvedSeconds.pourStart) }}
              >
                Hook
              </div>
              {/* Pour */}
              <div
                className="h-full bg-cyan-500/25 border-l border-cyan-400/40 flex items-center justify-center text-[10px] font-medium text-cyan-200 truncate px-1"
                style={{ width: pct(resolvedSeconds.pourEnd - resolvedSeconds.pourStart) }}
              >
                Map Pour
              </div>
              {/* Post-pour hold */}
              <div
                className="h-full bg-emerald-500/20 border-l border-emerald-400/40"
                style={{ width: pct(resolvedSeconds.verdictStart - resolvedSeconds.pourEnd) }}
              />
              {/* Verdict */}
              <div
                className="h-full bg-amber-500/25 border-l border-amber-400/40 flex items-center justify-center text-[10px] text-amber-200 truncate px-1"
                style={{ width: pct(resolvedSeconds.punchlineStart - resolvedSeconds.verdictStart) }}
              >
                Verdict
              </div>
              {/* Comparison */}
              <div
                className="h-full bg-violet-500/25 border-l border-violet-400/40 flex items-center justify-center text-[10px] text-violet-200 truncate px-1"
                style={{
                  width: pct(
                    (includeEndCard ? resolvedSeconds.endCardStart : baseDuration) -
                      resolvedSeconds.punchlineStart
                  ),
                }}
              >
                Compare
              </div>
              {/* End Card */}
              {includeEndCard && (
                <div
                  className="h-full bg-slate-300/20 border-l border-slate-200/40 flex items-center justify-center text-[10px] text-slate-200 truncate px-1"
                  style={{ width: pct(baseDuration - resolvedSeconds.endCardStart) }}
                >
                  End
                </div>
              )}
              {/* Extra CTA */}
              {includeCta && (
                <div
                  className="h-full bg-emerald-500/15 border-l border-dashed border-emerald-400/50 flex items-center justify-center text-[10px] text-emerald-300 truncate px-1"
                  style={{ width: pct(totalDuration - baseDuration) }}
                >
                  +CTA
                </div>
              )}
            </div>

            {/* Draggable Keyframe Diamonds */}
            {activeKeyframesList
              .filter((k) => k.track === 'map')
              .map((kf) => {
                const sec = resolvedSeconds[kf.id];
                const isSelected = selectedKey === kf.id;
                const isDragging = draggingKey === kf.id;
                return (
                  <button
                    key={kf.id}
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setSelectedKey(kf.id);
                      setDraggingKey(kf.id);
                    }}
                    title={`${kf.label}: ${sec.toFixed(1)}s`}
                    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 rounded-[2px] border transition-transform cursor-grab active:cursor-grabbing z-10 ${
                      kf.colorClass
                    } ${
                      isDragging || isSelected
                        ? 'scale-125 ring-2 ring-white/70 z-30'
                        : 'hover:scale-110'
                    }`}
                    style={{ left: pct(sec) }}
                  />
                );
              })}
          </div>
        </div>

        {/* Track 2: Area & Fact Ticker */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="font-medium text-slate-300">Fact & Area Ticker</span>
            <span>
              {showAreaTicker || showFactTicker
                ? `${resolvedSeconds.tickerStart.toFixed(1)}s → ${resolvedSeconds.tickerEnd.toFixed(1)}s`
                : 'Enable Area or Fact cards to display'}
            </span>
          </div>

          <div className="relative h-7 rounded-lg bg-[#070B14] border border-slate-800 overflow-visible">
            {(showAreaTicker || showFactTicker) && (
              <div
                className="absolute top-0.5 bottom-0.5 rounded overflow-hidden flex border border-sky-400/40 pointer-events-none"
                style={{
                  left: pct(resolvedSeconds.tickerStart),
                  width: pct(resolvedSeconds.tickerEnd - resolvedSeconds.tickerStart),
                }}
              >
                {tickerCards.map((c) => (
                  <div
                    key={c.label}
                    className={`flex-1 h-full ${c.color} border-r last:border-r-0 border-slate-950/50 flex items-center justify-center text-[10px] font-medium text-slate-100 truncate px-1`}
                  >
                    {c.label}
                  </div>
                ))}
              </div>
            )}

            {activeKeyframesList
              .filter((k) => k.track === 'ticker')
              .map((kf) => {
                const sec = resolvedSeconds[kf.id];
                const isSelected = selectedKey === kf.id;
                const isDragging = draggingKey === kf.id;
                return (
                  <button
                    key={kf.id}
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setSelectedKey(kf.id);
                      setDraggingKey(kf.id);
                    }}
                    title={`${kf.label}: ${sec.toFixed(1)}s`}
                    className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 rounded-[2px] border transition-transform cursor-grab active:cursor-grabbing z-10 ${
                      kf.colorClass
                    } ${
                      isDragging || isSelected
                        ? 'scale-125 ring-2 ring-white/70 z-30'
                        : 'hover:scale-110'
                    }`}
                    style={{ left: pct(sec) }}
                  />
                );
              })}
          </div>
        </div>
      </div>

      {/* Keyframe Selector & Fine-Tune Stepper Strip */}
      <div className="pt-2 border-t border-slate-800/70 space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {activeKeyframesList.map((kf) => {
            const isSelected = kf.id === activeMeta.id;
            return (
              <button
                key={kf.id}
                type="button"
                onClick={() => {
                  setSelectedKey(kf.id);
                  onSeek(resolvedSeconds[kf.id]);
                }}
                className={`px-2 py-1 rounded-md border text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
                  isSelected
                    ? 'bg-slate-800 border-cyan-400/70 text-slate-100'
                    : 'bg-[#070B14] border-slate-800 hover:border-slate-600 text-slate-400'
                }`}
              >
                <span
                  className="w-2 h-2 rotate-45 inline-block shrink-0"
                  style={{ backgroundColor: kf.dotHex }}
                />
                <span>{kf.shortLabel}</span>
                <span className="font-mono-tabular text-slate-300">
                  {resolvedSeconds[kf.id].toFixed(1)}s
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#070B14] border border-slate-800/90 rounded-lg px-2.5 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rotate-45 inline-block shrink-0"
              style={{ backgroundColor: activeMeta.dotHex }}
            />
            <span className="text-xs font-semibold text-slate-200 truncate">
              {activeMeta.label}
            </span>
            <span className="text-xs font-mono-tabular text-cyan-300">
              {activeSec.toFixed(1)}s
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateSingleKeyframeSec(activeMeta.id, activeSec - 0.5)}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-mono-tabular text-slate-200"
            >
              -0.5s
            </button>
            <button
              type="button"
              onClick={() => updateSingleKeyframeSec(activeMeta.id, activeSec - 0.1)}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-mono-tabular text-slate-200"
            >
              -0.1s
            </button>
            <input
              type="range"
              min={0.2}
              max={baseDuration - 0.1}
              step={0.1}
              value={activeSec}
              onChange={(e) => updateSingleKeyframeSec(activeMeta.id, parseFloat(e.target.value))}
              className="w-24 sm:w-32 accent-cyan-400"
            />
            <button
              type="button"
              onClick={() => updateSingleKeyframeSec(activeMeta.id, activeSec + 0.1)}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-mono-tabular text-slate-200"
            >
              +0.1s
            </button>
            <button
              type="button"
              onClick={() => updateSingleKeyframeSec(activeMeta.id, activeSec + 0.5)}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-mono-tabular text-slate-200"
            >
              +0.5s
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
