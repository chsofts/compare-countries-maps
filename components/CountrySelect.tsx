'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, Check } from 'lucide-react';
import { COUNTRIES, CountryRecord } from '@/lib/countries-data';

interface CountrySelectProps {
  label: string;
  selectedId: string;
  onSelect: (id: string) => void;
  disabledId?: string;
}

export default function CountrySelect({
  label,
  selectedId,
  onSelect,
  disabledId,
}: CountrySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => COUNTRIES.find((c) => c.id === selectedId) ?? COUNTRIES[0],
    [selectedId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.continent.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutside);
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const handleChoose = (country: CountryRecord) => {
    if (country.id === disabledId) return;
    onSelect(country.id);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-xs font-medium text-slate-400 mb-1.5">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-[#0D1320] border border-slate-700/80 hover:border-slate-500 rounded-lg text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        <div className="min-w-0 flex items-center gap-2.5">
          <span
            className="w-4 h-3 rounded-[2px] shrink-0 border border-white/15"
            style={{
              background: `linear-gradient(180deg, ${selected.flag.bands[0]} 0%, ${
                selected.flag.bands[Math.floor(selected.flag.bands.length / 2)] ??
                selected.flag.bands[0]
              } 50%, ${selected.flag.bands[selected.flag.bands.length - 1]} 100%)`,
            }}
          />
          <span className="text-sm font-semibold text-slate-100 truncate">{selected.name}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono-tabular text-slate-400">
            {selected.totalAreaKm2.toLocaleString('en-US')} km²
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      {open && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-[#111827] border border-slate-700 rounded-lg shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-slate-800 flex items-center gap-2 bg-[#0D1320]">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 198 countries..."
              className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />
          </div>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/60">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-xs text-slate-400 text-center">
                No matching countries found.
              </div>
            ) : (
              filtered.map((country) => {
                const isSelected = country.id === selectedId;
                const isDisabled = country.id === disabledId;
                return (
                  <button
                    key={country.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleChoose(country)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors ${
                      isDisabled
                        ? 'opacity-40 cursor-not-allowed'
                        : isSelected
                          ? 'bg-cyan-500/10 text-cyan-200'
                          : 'hover:bg-slate-800/70 text-slate-200'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        className="w-4 h-3 rounded-[2px] shrink-0 border border-white/15"
                        style={{
                          background: `linear-gradient(180deg, ${country.flag.bands[0]} 0%, ${
                            country.flag.bands[country.flag.bands.length - 1]
                          } 100%)`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{country.name}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {country.continent}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono-tabular text-slate-400">
                        {country.totalAreaKm2.toLocaleString('en-US')} km²
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
