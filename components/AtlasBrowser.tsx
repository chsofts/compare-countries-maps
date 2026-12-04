'use client';

import React, { useMemo, useState } from 'react';
import { Search, ArrowRightLeft } from 'lucide-react';
import { COUNTRIES, CountryRecord } from '@/lib/countries-data';

interface AtlasBrowserProps {
  sourceId: string;
  targetId: string;
  onSetSource: (id: string) => void;
  onSetTarget: (id: string) => void;
  onBackToStudio: () => void;
}

export default function AtlasBrowser({
  sourceId,
  targetId,
  onSetSource,
  onSetTarget,
  onBackToStudio,
}: AtlasBrowserProps) {
  const [search, setSearch] = useState('');
  const [continentFilter, setContinentFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'area' | 'name'>('area');

  const continents = ['All', 'Asia', 'Europe', 'Africa', 'North America', 'South America', 'Oceania'];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COUNTRIES.filter((c) => {
      const matchesQ =
        !q || c.name.toLowerCase().includes(q) || c.fact.toLowerCase().includes(q);
      const matchesCont =
        continentFilter === 'All' || c.continent.includes(continentFilter);
      return matchesQ && matchesCont;
    }).sort((a, b) =>
      sortBy === 'area' ? b.totalAreaKm2 - a.totalAreaKm2 : a.name.localeCompare(b.name)
    );
  }, [search, continentFilter, sortBy]);

  const pickCountry = (country: CountryRecord, role: 'source' | 'target') => {
    if (role === 'source' && country.id !== targetId) {
      onSetSource(country.id);
      onBackToStudio();
    } else if (role === 'target' && country.id !== sourceId) {
      onSetTarget(country.id);
      onBackToStudio();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
            Saved World Country Atlas & Verified Area Facts
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            All {COUNTRIES.length} country outlines, flags, and CIA World Factbook / Wikipedia total
            areas are stored offline inside this project.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter country or fact..."
              className="pl-9 pr-3 py-2 bg-[#111827] border border-slate-700 rounded-lg text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 w-64"
            />
          </div>
          <button
            type="button"
            onClick={() => setSortBy((s) => (s === 'area' ? 'name' : 'area'))}
            className="px-3 py-2 bg-[#111827] border border-slate-700 hover:border-slate-500 rounded-lg text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-400" />
            Sort: {sortBy === 'area' ? 'Largest Area' : 'A–Z'}
          </button>
        </div>
      </div>

      {/* Continent filter tabs */}
      <div className="flex flex-wrap items-center gap-1.5 py-4">
        {continents.map((cont) => (
          <button
            key={cont}
            type="button"
            onClick={() => setContinentFilter(cont)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              continentFilter === cont
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                : 'bg-[#111827] text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            {cont}
          </button>
        ))}
      </div>

      {/* Dense, clean fact table */}
      <div className="border border-slate-800 rounded-xl overflow-hidden bg-[#0E1422]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#111827] text-xs font-semibold text-slate-400">
                <th className="py-3 px-4">Country</th>
                <th className="py-3 px-4">Continent</th>
                <th className="py-3 px-4 text-right">Verified Total Area</th>
                <th className="py-3 px-4">Fact Note</th>
                <th className="py-3 px-4 text-right">Use in Video</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {filtered.map((country) => {
                const isSource = country.id === sourceId;
                const isTarget = country.id === targetId;
                return (
                  <tr key={country.id} className="hover:bg-slate-800/35 transition-colors">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-5 h-3.5 rounded-[2px] shrink-0 border border-white/15"
                          style={{
                            background: `linear-gradient(180deg, ${country.flag.bands[0]} 0%, ${
                              country.flag.bands[country.flag.bands.length - 1]
                            } 100%)`,
                          }}
                        />
                        <span className="font-semibold text-slate-100">{country.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-400">{country.continent}</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-200">
                      {country.totalAreaKm2.toLocaleString('en-US')} km²
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-400 max-w-md">{country.fact}</td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isTarget}
                          onClick={() => pickCountry(country, 'source')}
                          className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                            isSource
                              ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                              : isTarget
                                ? 'opacity-30 border-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-[#111827] border-slate-700 hover:border-amber-400 text-slate-300'
                          }`}
                        >
                          {isSource ? '1st (Active)' : 'Set 1st'}
                        </button>
                        <button
                          type="button"
                          disabled={isSource}
                          onClick={() => pickCountry(country, 'target')}
                          className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                            isTarget
                              ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200'
                              : isSource
                                ? 'opacity-30 border-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-[#111827] border-slate-700 hover:border-cyan-400 text-slate-300'
                          }`}
                        >
                          {isTarget ? '2nd (Active)' : 'Set 2nd'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
