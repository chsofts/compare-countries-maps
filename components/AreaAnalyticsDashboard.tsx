'use client';

import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Globe2, History as HistoryIcon } from 'lucide-react';
import { COUNTRIES, CountryRecord, getCountryById } from '@/lib/countries-data';
import { HistoryEntry } from '@/lib/comparison-history';
import { ComparisonScene } from '@/lib/geo-slicer';

interface AreaAnalyticsDashboardProps {
  sourceRecord: CountryRecord;
  targetRecord: CountryRecord;
  scene: ComparisonScene;
  recentHistory: HistoryEntry[];
}

type ChartTab = 'history' | 'distribution' | 'continent';

function formatCompactKm2(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}K`;
  return `${val}`;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

function DarkChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const rawSubtitle = payload[0]?.payload?.subtitle;
  return (
    <div className="bg-[#0B101C] border border-slate-700 rounded-lg px-3 py-2 shadow-xl text-xs">
      <div className="font-semibold text-slate-100 mb-1">{label}</div>
      {typeof rawSubtitle === 'string' && rawSubtitle && (
        <div className="text-[11px] text-slate-400 mb-1">{rawSubtitle}</div>
      )}
      <div className="space-y-0.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: entry.color || '#38BDF8' }}
              />
              {entry.name}:
            </span>
            <span className="font-mono-tabular font-semibold text-slate-100">
              {typeof entry.value === 'number'
                ? `${entry.value.toLocaleString('en-US')} km²`
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AreaAnalyticsDashboard({
  sourceRecord,
  targetRecord,
  scene,
  recentHistory,
}: AreaAnalyticsDashboardProps) {
  const [chartTab, setChartTab] = useState<ChartTab>('history');

  // 1. Historical Project Comparisons (Active pair + Recent History pairs + Closest Match baseline)
  const historyComparisonData = useMemo(() => {
    const items: Array<{
      pairLabel: string;
      subtitle: string;
      sourceArea: number;
      targetArea: number;
      fillRatioPct: number;
    }> = [];

    const seenPairs = new Set<string>();
    const addPair = (src: CountryRecord, tgt: CountryRecord, tag: string) => {
      const key = `${src.id}->${tgt.id}`;
      if (seenPairs.has(key)) return;
      seenPairs.add(key);
      const ratio = Math.min(100, Math.round((src.totalAreaKm2 / Math.max(1, tgt.totalAreaKm2)) * 100));
      items.push({
        pairLabel: `${src.id} → ${tgt.id}`,
        subtitle: `${src.name} vs ${tgt.name} (${tag})`,
        sourceArea: src.totalAreaKm2,
        targetArea: tgt.totalAreaKm2,
        fillRatioPct: ratio,
      });
    };

    addPair(sourceRecord, targetRecord, 'Active');

    for (const h of recentHistory) {
      const s = getCountryById(h.sourceId);
      const t = getCountryById(h.targetId);
      if (s && t) {
        addPair(s, t, h.updatedAt || 'Recent');
      }
    }

    // If user has fewer than 3 historical comparisons recorded yet, add Closest Match benchmark so chart shows clear trend context
    if (items.length < 3) {
      addPair(scene.comparison.country, targetRecord, 'Closest Match');
    }

    return items.slice(0, 6);
  }, [sourceRecord, targetRecord, recentHistory, scene.comparison.country]);

  // 2. Land Area Distribution Curve across the selected countries' continent(s)
  const distributionData = useMemo(() => {
    const targetContinents = new Set(
      [
        ...sourceRecord.continent.split('/').map((s) => s.trim()),
        ...targetRecord.continent.split('/').map((s) => s.trim()),
      ].filter(Boolean)
    );

    const peers = COUNTRIES.filter((c) =>
      c.continent
        .split('/')
        .map((s) => s.trim())
        .some((cont) => targetContinents.has(cont))
    ).sort((a, b) => a.totalAreaKm2 - b.totalAreaKm2);

    // Sample up to 12 evenly spaced ranked countries + always include source, target, and closest match
    const selectedIds = new Set<string>([
      sourceRecord.id,
      targetRecord.id,
      scene.comparison.country.id,
    ]);
    const sampled: CountryRecord[] = [];
    const step = Math.max(1, Math.floor(peers.length / 10));
    peers.forEach((c, idx) => {
      if (idx % step === 0 || idx === peers.length - 1 || selectedIds.has(c.id)) {
        sampled.push(c);
      }
    });

    return sampled
      .sort((a, b) => a.totalAreaKm2 - b.totalAreaKm2)
      .map((c) => {
        const isSource = c.id === sourceRecord.id;
        const isTarget = c.id === targetRecord.id;
        return {
          code: isSource ? `${c.id} (1st)` : isTarget ? `${c.id} (2nd)` : c.id,
          subtitle: `${c.name} · ${c.continent}`,
          areaKm2: c.totalAreaKm2,
          isHighlighted: isSource || isTarget,
          color: isSource ? '#FBBF24' : isTarget ? '#22D3EE' : '#334155',
        };
      });
  }, [sourceRecord, targetRecord, scene.comparison.country.id]);

  // 3. Regional & Selected Pair Share Breakdown
  const continentalBreakdown = useMemo(() => {
    const totals = new Map<string, { area: number; count: number }>();
    for (const c of COUNTRIES) {
      const primaryCont = c.continent.split('/')[0].trim();
      const prev = totals.get(primaryCont) ?? { area: 0, count: 0 };
      totals.set(primaryCont, {
        area: prev.area + c.totalAreaKm2,
        count: prev.count + 1,
      });
    }
    const palette = ['#22D3EE', '#F5C518', '#34D399', '#A78BFA', '#FB7185', '#38BDF8'];
    return Array.from(totals.entries())
      .map(([continent, info], idx) => ({
        name: continent,
        subtitle: `${info.count} countries in atlas`,
        value: info.area,
        color: palette[idx % palette.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, []);

  const selectedSharePie = useMemo(() => {
    if (scene.doesFit) {
      return [
        { name: sourceRecord.name, value: sourceRecord.totalAreaKm2, color: '#F5C518' },
        { name: `Remaining Room in ${targetRecord.name}`, value: scene.leftoverKm2, color: '#1E293B' },
      ];
    }
    return [
      { name: `Fits inside ${targetRecord.name}`, value: targetRecord.totalAreaKm2, color: '#22D3EE' },
      { name: `Leftover ${sourceRecord.name}`, value: scene.leftoverKm2, color: '#22C55E' },
    ];
  }, [scene.doesFit, scene.leftoverKm2, sourceRecord, targetRecord]);

  return (
    <div className="bg-[#0F1624] border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-cyan-400" />
            Land Area & Historical Comparison Dashboard
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Visualizing project comparison history and verified land area distribution across {COUNTRIES.length} nations
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0B101C] border border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setChartTab('history')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
              chartTab === 'history'
                ? 'bg-slate-800 text-cyan-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <HistoryIcon className="w-3.5 h-3.5" />
            Project History
          </button>
          <button
            type="button"
            onClick={() => setChartTab('distribution')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
              chartTab === 'distribution'
                ? 'bg-slate-800 text-cyan-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Area Curve
          </button>
          <button
            type="button"
            onClick={() => setChartTab('continent')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
              chartTab === 'continent'
                ? 'bg-slate-800 text-cyan-200'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            Share & Regions
          </button>
        </div>
      </div>

      {chartTab === 'history' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Comparing 1st vs 2nd country areas across active & saved project runs
            </span>
            <span className="font-mono-tabular text-cyan-300">
              {historyComparisonData.length} comparisons shown
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={historyComparisonData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.12)" />
                <XAxis
                  dataKey="pairLabel"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={{ stroke: '#1E293B' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatCompactKm2}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                />
                <Tooltip content={<DarkChartTooltip />} />
                <Bar
                  dataKey="sourceArea"
                  name="1st Country (Source)"
                  fill="#F5C518"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="targetArea"
                  name="2nd Country (Target)"
                  fill="#22D3EE"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {chartTab === 'distribution' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              Sorted land area distribution across {sourceRecord.continent} & {targetRecord.continent}
            </span>
            <span className="font-mono-tabular text-amber-300">
              {sourceRecord.id} vs {targetRecord.id}
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={distributionData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <defs>
                  <linearGradient id="areaDistGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.12)" />
                <XAxis
                  dataKey="code"
                  tick={{ fill: '#94A3B8', fontSize: 10 }}
                  axisLine={{ stroke: '#1E293B' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatCompactKm2}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                />
                <Tooltip content={<DarkChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="areaKm2"
                  name="Land Area"
                  stroke="#22D3EE"
                  strokeWidth={2.2}
                  fill="url(#areaDistGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {chartTab === 'continent' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">
              Selected Pair Fit Ratio ({scene.maxFillPct}% full)
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={selectedSharePie}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {selectedSharePie.map((slice, idx) => (
                      <Cell key={idx} fill={slice.color} stroke="#0B101C" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip content={<DarkChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-300 mb-2">
              Continental Landmass Distribution
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={continentalBreakdown}
                  layout="vertical"
                  margin={{ top: 4, right: 14, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.1)" horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={formatCompactKm2}
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fill: '#CBD5E1', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={92}
                  />
                  <Tooltip content={<DarkChartTooltip />} />
                  <Bar dataKey="value" name="Total Area" radius={[0, 4, 4, 0]}>
                    {continentalBreakdown.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
