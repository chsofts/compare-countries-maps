'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  MapPin,
  MousePointer2,
  Pencil,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { CANVAS_H, CANVAS_W, ComparisonScene } from '@/lib/geo-slicer';
import {
  ANNOTATION_COLORS,
  AnnotationTool,
  AnnotationVisibility,
  MapAnnotation,
  hitTestAnnotation,
  isAnnotationVisibleAtTime,
} from '@/lib/map-annotations';

interface MapAnnotationOverlayProps {
  annotations: MapAnnotation[];
  activeTool: AnnotationTool;
  activeColor: string;
  strokeWidth: number;
  fontSize: number;
  selectedId: string | null;
  currentTime: number;
  timeline: ComparisonScene['timeline'];
  disabled?: boolean;
  onSelect: (id: string | null) => void;
  onChangeAnnotations: (next: MapAnnotation[]) => void;
}

export function MapAnnotationOverlay({
  annotations,
  activeTool,
  activeColor,
  strokeWidth,
  fontSize,
  selectedId,
  currentTime,
  timeline,
  disabled = false,
  onSelect,
  onChangeAnnotations,
}: MapAnnotationOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [livePoints, setLivePoints] = useState<Array<{ x: number; y: number }>>([]);
  const dragRef = useRef<{
    id: string;
    lastX: number;
    lastY: number;
  } | null>(null);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const el = overlayRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const nx = (clientX - rect.left) / Math.max(1, rect.width);
    const ny = (clientY - rect.top) / Math.max(1, rect.height);
    return {
      x: Math.max(12, Math.min(CANVAS_W - 12, Math.round(nx * CANVAS_W))),
      y: Math.max(12, Math.min(CANVAS_H - 12, Math.round(ny * CANVAS_H))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.button !== 0) return;

    const pt = toCanvasCoords(e.clientX, e.clientY);

    if (activeTool === 'pin') {
      const id = `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextPin: MapAnnotation = {
        id,
        kind: 'pin',
        x: pt.x,
        y: pt.y,
        label: 'Region',
        color: activeColor,
        visibility: 'always',
      };
      onChangeAnnotations([...annotations, nextPin]);
      onSelect(id);
      return;
    }

    if (activeTool === 'text') {
      const id = `txt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextText: MapAnnotation = {
        id,
        kind: 'text',
        x: pt.x,
        y: pt.y,
        text: 'Region Label',
        color: activeColor,
        fontSize,
        visibility: 'always',
      };
      onChangeAnnotations([...annotations, nextText]);
      onSelect(id);
      return;
    }

    if (activeTool === 'draw') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setLivePoints([pt]);
      return;
    }

    // Select / Drag mode
    for (let i = annotations.length - 1; i >= 0; i--) {
      const ann = annotations[i];
      if (!isAnnotationVisibleAtTime(ann, currentTime, timeline)) continue;
      if (hitTestAnnotation(ann, pt.x, pt.y)) {
        onSelect(ann.id);
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = { id: ann.id, lastX: pt.x, lastY: pt.y };
        return;
      }
    }
    onSelect(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);

    if (activeTool === 'draw' && livePoints.length > 0) {
      const prev = livePoints[livePoints.length - 1];
      if (Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 8) {
        setLivePoints((curr) => [...curr, pt]);
      }
      return;
    }

    if (dragRef.current) {
      const dx = pt.x - dragRef.current.lastX;
      const dy = pt.y - dragRef.current.lastY;
      if (dx === 0 && dy === 0) return;

      const targetId = dragRef.current.id;
      dragRef.current.lastX = pt.x;
      dragRef.current.lastY = pt.y;

      onChangeAnnotations(
        annotations.map((ann) => {
          if (ann.id !== targetId) return ann;
          if (ann.kind === 'stroke') {
            return {
              ...ann,
              points: ann.points.map((p) => ({
                x: Math.max(8, Math.min(CANVAS_W - 8, p.x + dx)),
                y: Math.max(8, Math.min(CANVAS_H - 8, p.y + dy)),
              })),
            };
          }
          return {
            ...ann,
            x: Math.max(16, Math.min(CANVAS_W - 16, ann.x + dx)),
            y: Math.max(16, Math.min(CANVAS_H - 16, ann.y + dy)),
          };
        })
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (activeTool === 'draw' && livePoints.length >= 2) {
      const id = `str-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextStroke: MapAnnotation = {
        id,
        kind: 'stroke',
        points: livePoints,
        color: activeColor,
        strokeWidth,
        visibility: 'always',
      };
      onChangeAnnotations([...annotations, nextStroke]);
      onSelect(id);
    }
    setLivePoints([]);
    dragRef.current = null;
  };

  const livePathD = useMemo(() => {
    if (livePoints.length < 2) return '';
    return livePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  }, [livePoints]);

  const selectedAnnotation = useMemo(
    () => annotations.find((a) => a.id === selectedId) ?? null,
    [annotations, selectedId]
  );

  const cursorClass =
    disabled
      ? 'cursor-default pointer-events-none'
      : activeTool === 'draw'
        ? 'cursor-crosshair'
        : activeTool === 'pin' || activeTool === 'text'
          ? 'cursor-copy'
          : 'cursor-grab active:cursor-grabbing';

  return (
    <div
      ref={overlayRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`absolute inset-0 z-10 touch-none select-none ${cursorClass}`}
    >
      <svg
        viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
        className="w-full h-full pointer-events-none"
      >
        {/* Live freehand stroke preview while dragging */}
        {livePathD && (
          <path
            d={livePathD}
            fill="none"
            stroke={activeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Selected annotation bounding/anchor indicator */}
        {selectedAnnotation &&
          isAnnotationVisibleAtTime(selectedAnnotation, currentTime, timeline) && (
            <>
              {selectedAnnotation.kind === 'pin' && (
                <circle
                  cx={selectedAnnotation.x}
                  cy={selectedAnnotation.y}
                  r={36}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={3}
                  strokeDasharray="8 6"
                  opacity={0.9}
                />
              )}
              {selectedAnnotation.kind === 'text' && (
                <rect
                  x={Math.max(12, selectedAnnotation.x - 160)}
                  y={Math.max(12, selectedAnnotation.y - (selectedAnnotation.fontSize + 36) / 2)}
                  width={320}
                  height={selectedAnnotation.fontSize + 36}
                  rx={14}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={2.5}
                  strokeDasharray="8 6"
                  opacity={0.85}
                />
              )}
              {selectedAnnotation.kind === 'stroke' && selectedAnnotation.points.length > 0 && (
                <circle
                  cx={selectedAnnotation.points[0].x}
                  cy={selectedAnnotation.points[0].y}
                  r={18}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={3}
                  strokeDasharray="6 4"
                  opacity={0.9}
                />
              )}
            </>
          )}
      </svg>
    </div>
  );
}

interface MapAnnotationToolbarProps {
  annotations: MapAnnotation[];
  activeTool: AnnotationTool;
  activeColor: string;
  strokeWidth: number;
  fontSize: number;
  selectedId: string | null;
  onChangeTool: (tool: AnnotationTool) => void;
  onChangeColor: (color: string) => void;
  onChangeStrokeWidth: (w: number) => void;
  onChangeFontSize: (s: number) => void;
  onSelect: (id: string | null) => void;
  onChangeAnnotations: (next: MapAnnotation[]) => void;
}

const TOOL_BUTTONS: Array<{
  id: AnnotationTool;
  label: string;
  hint: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'select', label: 'Move', hint: 'Select & drag markers', Icon: MousePointer2 },
  { id: 'pin', label: 'Pin', hint: 'Click map to drop pin', Icon: MapPin },
  { id: 'text', label: 'Text', hint: 'Click map to add label', Icon: Type },
  { id: 'draw', label: 'Draw', hint: 'Draw freely on map', Icon: Pencil },
];

export function MapAnnotationToolbar({
  annotations,
  activeTool,
  activeColor,
  strokeWidth,
  fontSize,
  selectedId,
  onChangeTool,
  onChangeColor,
  onChangeStrokeWidth,
  onChangeFontSize,
  onSelect,
  onChangeAnnotations,
}: MapAnnotationToolbarProps) {
  const selectedAnnotation = useMemo(
    () => annotations.find((a) => a.id === selectedId) ?? null,
    [annotations, selectedId]
  );

  const updateSelected = (updater: (ann: MapAnnotation) => MapAnnotation) => {
    if (!selectedId) return;
    onChangeAnnotations(annotations.map((a) => (a.id === selectedId ? updater(a) : a)));
  };

  const handleDeleteSelected = () => {
    if (!selectedId) return;
    onChangeAnnotations(annotations.filter((a) => a.id !== selectedId));
    onSelect(null);
  };

  const handleUndo = () => {
    if (annotations.length === 0) return;
    const removed = annotations[annotations.length - 1];
    onChangeAnnotations(annotations.slice(0, -1));
    if (selectedId === removed.id) onSelect(null);
  };

  return (
    <div className="w-full max-w-[540px] mt-4 bg-[#0B101C] border border-slate-800 rounded-xl p-3 space-y-2.5">
      {/* Header & Undo / Clear */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-200">
            Map Annotations & Highlight Layer
          </span>
          <span className="text-[11px] font-mono-tabular text-slate-400">
            ({annotations.length})
          </span>
        </div>

        <div className="flex items-center gap-2">
          {annotations.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleUndo}
                className="px-2 py-1 text-[11px] font-medium text-slate-300 hover:text-slate-100 bg-slate-900 border border-slate-700/80 rounded-md flex items-center gap-1"
              >
                <Undo2 className="w-3 h-3" />
                Undo
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeAnnotations([]);
                  onSelect(null);
                }}
                className="px-2 py-1 text-[11px] font-medium text-rose-300 hover:text-rose-200 bg-slate-900 border border-slate-700/80 rounded-md flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tool Selector + Color Palette */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="grid grid-cols-4 gap-1 p-1 bg-[#070B14] border border-slate-800 rounded-lg">
          {TOOL_BUTTONS.map(({ id, label, hint, Icon }) => {
            const active = activeTool === id;
            return (
              <button
                key={id}
                type="button"
                title={hint}
                onClick={() => onChangeTool(id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/50'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Color Swatches + Custom Color Input */}
        <div className="flex items-center gap-1.5">
          {ANNOTATION_COLORS.map((hex) => {
            const currentHex = selectedAnnotation ? selectedAnnotation.color : activeColor;
            const selected = currentHex.toUpperCase() === hex;
            return (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  onChangeColor(hex);
                  if (selectedAnnotation) {
                    updateSelected((a) => ({ ...a, color: hex }));
                  }
                }}
                aria-label={`Select color ${hex}`}
                className={`w-5 h-5 rounded-full border transition-transform ${
                  selected ? 'border-white scale-110' : 'border-slate-600'
                }`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
          <input
            type="color"
            value={selectedAnnotation ? selectedAnnotation.color : activeColor}
            onChange={(e) => {
              const hex = e.target.value.toUpperCase();
              onChangeColor(hex);
              if (selectedAnnotation) {
                updateSelected((a) => ({ ...a, color: hex }));
              }
            }}
            aria-label="Custom annotation color"
            className="w-6 h-5 p-0 border-0 bg-transparent rounded cursor-pointer"
          />
        </div>
      </div>

      {/* Contextual Hint or Size Slider */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>
          {activeTool === 'pin'
            ? 'Click anywhere on the map preview above to place a region pin.'
            : activeTool === 'text'
              ? 'Click anywhere on the map preview above to place a custom text callout.'
              : activeTool === 'draw'
                ? 'Click and drag across the map preview to circle or highlight regions.'
                : 'Click a placed pin, label, or drawing on the preview to select or drag it.'}
        </span>

        {(activeTool === 'draw' || selectedAnnotation?.kind === 'stroke') && (
          <div className="flex items-center gap-2 shrink-0">
            <span>Stroke:</span>
            <input
              type="range"
              min={3}
              max={16}
              step={1}
              value={selectedAnnotation?.kind === 'stroke' ? selectedAnnotation.strokeWidth : strokeWidth}
              onChange={(e) => {
                const val = Number(e.target.value);
                onChangeStrokeWidth(val);
                if (selectedAnnotation?.kind === 'stroke') {
                  updateSelected((a) => (a.kind === 'stroke' ? { ...a, strokeWidth: val } : a));
                }
              }}
              className="w-20 accent-cyan-400"
            />
          </div>
        )}

        {(activeTool === 'text' || selectedAnnotation?.kind === 'text') && (
          <div className="flex items-center gap-2 shrink-0">
            <span>Size:</span>
            <input
              type="range"
              min={20}
              max={48}
              step={2}
              value={selectedAnnotation?.kind === 'text' ? selectedAnnotation.fontSize : fontSize}
              onChange={(e) => {
                const val = Number(e.target.value);
                onChangeFontSize(val);
                if (selectedAnnotation?.kind === 'text') {
                  updateSelected((a) => (a.kind === 'text' ? { ...a, fontSize: val } : a));
                }
              }}
              className="w-20 accent-cyan-400"
            />
          </div>
        )}
      </div>

      {/* Selected Annotation Quick Editor */}
      {selectedAnnotation && (
        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
          {(selectedAnnotation.kind === 'pin' || selectedAnnotation.kind === 'text') && (
            <input
              type="text"
              value={
                selectedAnnotation.kind === 'pin'
                  ? selectedAnnotation.label
                  : selectedAnnotation.text
              }
              onChange={(e) => {
                const val = e.target.value;
                updateSelected((a) => {
                  if (a.kind === 'pin') return { ...a, label: val };
                  if (a.kind === 'text') return { ...a, text: val };
                  return a;
                });
              }}
              placeholder={
                selectedAnnotation.kind === 'pin'
                  ? 'Enter region or landmark name...'
                  : 'Enter callout text...'
              }
              className="flex-1 min-w-[160px] px-2.5 py-1.5 bg-[#070B14] border border-cyan-500/40 rounded-md text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          )}

          {selectedAnnotation.kind === 'stroke' && (
            <span className="text-xs text-slate-300 flex-1">
              Freehand Highlight Stroke Selected
            </span>
          )}

          <select
            value={selectedAnnotation.visibility}
            onChange={(e) => {
              const vis = e.target.value as AnnotationVisibility;
              updateSelected((a) => ({ ...a, visibility: vis }));
            }}
            aria-label="Annotation visibility timing"
            className="px-2 py-1.5 bg-[#070B14] border border-slate-700 rounded-md text-[11px] text-slate-200 focus:outline-none focus:border-cyan-400"
          >
            <option value="always">Show All Scene</option>
            <option value="pour">Only During Pour</option>
            <option value="verdict">Only At Verdict</option>
          </select>

          <button
            type="button"
            onClick={handleDeleteSelected}
            title="Delete selected annotation"
            className="px-2.5 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-medium rounded-md flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remove
          </button>

          <button
            type="button"
            onClick={() => onSelect(null)}
            title="Done editing"
            className="p-1.5 text-slate-400 hover:text-slate-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
