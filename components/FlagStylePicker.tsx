'use client';

import React, { useMemo, useState } from 'react';
import { Check, Palette, RotateCcw, Sparkles } from 'lucide-react';
import { CountryRecord } from '@/lib/countries-data';
import {
  CustomFrameColors,
  extractDominantFlagColors,
  getHexLuminance,
  suggestFrameStylesFromFlag,
} from '@/lib/flag-color-extractor';

interface FlagStylePickerProps {
  sourceRecord: CountryRecord;
  targetRecord: CountryRecord;
  customFrameColors: CustomFrameColors | null;
  onChangeCustomColors: (next: CustomFrameColors | null) => void;
}

type FlagOriginMode = 'source' | 'target' | 'both';
type ColorSlotKey = 'bgColor' | 'targetBorderColor' | 'sourceBorderColor' | 'accentColor';

const SLOT_LABELS: Array<{ key: ColorSlotKey; label: string }> = [
  { key: 'bgColor', label: 'Background' },
  { key: 'targetBorderColor', label: '2nd Border' },
  { key: 'sourceBorderColor', label: '1st Border' },
  { key: 'accentColor', label: 'Accent HUD' },
];

export default function FlagStylePicker({
  sourceRecord,
  targetRecord,
  customFrameColors,
  onChangeCustomColors,
}: FlagStylePickerProps) {
  const [flagSource, setFlagSource] = useState<FlagOriginMode>('source');
  const [activeSlot, setActiveSlot] = useState<ColorSlotKey>('targetBorderColor');

  const extractedColors = useMemo(() => {
    if (flagSource === 'source') return extractDominantFlagColors(sourceRecord);
    if (flagSource === 'target') return extractDominantFlagColors(targetRecord);
    return extractDominantFlagColors(sourceRecord, targetRecord);
  }, [flagSource, sourceRecord, targetRecord]);

  const suggestedStyles = useMemo(() => {
    if (flagSource === 'source') return suggestFrameStylesFromFlag(sourceRecord);
    if (flagSource === 'target') return suggestFrameStylesFromFlag(targetRecord);
    return suggestFrameStylesFromFlag(sourceRecord, targetRecord);
  }, [flagSource, sourceRecord, targetRecord]);

  const activeColors: CustomFrameColors = customFrameColors?.enabled
    ? customFrameColors
    : suggestedStyles[0].colors;

  const isCustomActive = Boolean(customFrameColors?.enabled);

  const handleApplySuggestion = (colors: CustomFrameColors) => {
    onChangeCustomColors({ ...colors, enabled: true });
  };

  const handleSlotColorChange = (slot: ColorSlotKey, hex: string) => {
    const next: CustomFrameColors = {
      ...activeColors,
      enabled: true,
      [slot]: hex.toUpperCase(),
    };
    if (slot === 'bgColor') {
      next.isLightBg = getHexLuminance(hex) > 0.45;
    }
    onChangeCustomColors(next);
  };

  return (
    <div className="border-t border-slate-800/80 pt-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Palette className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-slate-200">
            Flag Color Extractor & Frame Style
          </h2>
        </div>

        {isCustomActive ? (
          <button
            type="button"
            onClick={() => onChangeCustomColors(null)}
            className="text-[11px] font-medium text-amber-300 hover:text-amber-200 flex items-center gap-1 whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            Use Theme Preset
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleApplySuggestion(suggestedStyles[0].colors)}
            className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 flex items-center gap-1 whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3" />
            Auto-Apply Flag Style
          </button>
        )}
      </div>

      {/* Flag Source Switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B101C] border border-slate-800 rounded-lg">
        <button
          type="button"
          onClick={() => setFlagSource('source')}
          className={`py-1.5 px-2 text-[11px] font-medium rounded truncate transition-colors ${
            flagSource === 'source'
              ? 'bg-slate-800 text-cyan-200'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          1st: {sourceRecord.name}
        </button>
        <button
          type="button"
          onClick={() => setFlagSource('target')}
          className={`py-1.5 px-2 text-[11px] font-medium rounded truncate transition-colors ${
            flagSource === 'target'
              ? 'bg-slate-800 text-cyan-200'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          2nd: {targetRecord.name}
        </button>
        <button
          type="button"
          onClick={() => setFlagSource('both')}
          className={`py-1.5 px-2 text-[11px] font-medium rounded truncate transition-colors ${
            flagSource === 'both'
              ? 'bg-slate-800 text-cyan-200'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Blend Both
        </button>
      </div>

      {/* Extracted Dominant Flag Swatches */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Dominant Flag Colors (click to paint active slot)</span>
          <span className="text-cyan-300 font-medium">
            Target: {SLOT_LABELS.find((s) => s.key === activeSlot)?.label}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {extractedColors.map((swatch, idx) => (
            <button
              key={`${swatch.hex}-${idx}`}
              type="button"
              onClick={() => handleSlotColorChange(activeSlot, swatch.hex)}
              title={`Apply ${swatch.hex} (${swatch.weightPct}%) to ${SLOT_LABELS.find((s) => s.key === activeSlot)?.label}`}
              className="group p-1.5 rounded-lg bg-[#0B101C] border border-slate-800 hover:border-cyan-400/70 transition-colors text-left"
            >
              <div
                className="w-full h-5 rounded border border-white/15"
                style={{ backgroundColor: swatch.hex }}
              />
              <div className="text-[10px] font-mono-tabular text-slate-200 mt-1 truncate">
                {swatch.hex}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {swatch.weightPct}%
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Suggested Auto-Generated Frame Presets */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-medium text-slate-400">
          Suggested Frame & Border Styles
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {suggestedStyles.map((preset) => {
            const matchesPreset =
              isCustomActive &&
              activeColors.bgColor === preset.colors.bgColor &&
              activeColors.targetBorderColor === preset.colors.targetBorderColor &&
              activeColors.accentColor === preset.colors.accentColor;

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplySuggestion(preset.colors)}
                className={`px-3 py-2 rounded-lg border flex items-center justify-between gap-3 text-left transition-colors ${
                  matchesPreset
                    ? 'bg-cyan-500/15 border-cyan-400/70'
                    : 'bg-[#0B101C] border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Mini Frame Visual Swatch */}
                  <div
                    className="w-9 h-9 rounded-md border-2 shrink-0 flex items-center justify-center gap-0.5"
                    style={{
                      backgroundColor: preset.colors.bgColor,
                      borderColor: preset.colors.targetBorderColor,
                    }}
                  >
                    <span
                      className="w-2.5 h-3.5 rounded-xs border"
                      style={{ borderColor: preset.colors.sourceBorderColor }}
                    />
                    <span
                      className="w-1.5 h-3.5 rounded-xs"
                      style={{ backgroundColor: preset.colors.accentColor }}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                      <span className="truncate">{preset.name}</span>
                      {matchesPreset && <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {preset.description}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fine-Tune Color Picker Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        {SLOT_LABELS.map((slot) => {
          const val = activeColors[slot.key];
          const isTarget = activeSlot === slot.key;
          return (
            <div
              key={slot.key}
              onClick={() => setActiveSlot(slot.key)}
              className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                isTarget && isCustomActive
                  ? 'bg-cyan-500/10 border-cyan-400/60'
                  : 'bg-[#0B101C] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="text-[10px] font-medium text-slate-400 mb-1.5 truncate">
                {slot.label}
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="color"
                  value={val}
                  onChange={(e) => {
                    setActiveSlot(slot.key);
                    handleSlotColorChange(slot.key, e.target.value);
                  }}
                  className="w-6 h-5 p-0 border-0 bg-transparent rounded cursor-pointer shrink-0"
                />
                <span className="text-[10px] font-mono-tabular text-slate-200 truncate">
                  {val}
                </span>
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}
