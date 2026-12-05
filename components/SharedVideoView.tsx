'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Film,
  Link2,
  Share2,
} from 'lucide-react';
import type { SharedVideoMeta } from '@/lib/share-store';

interface SharedVideoViewProps {
  meta: SharedVideoMeta;
}

export default function SharedVideoView({ meta }: SharedVideoViewProps) {
  const [copiedType, setCopiedType] = useState<'page' | 'direct' | null>(null);

  const videoSrc = `/api/share/${meta.id}`;
  const downloadHref = `/api/share/${meta.id}?download=1`;

  const copyUrl = async (path: string, kind: 'page' | 'direct') => {
    try {
      const fullUrl = `${window.location.origin}${path}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopiedType(kind);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) return;
    try {
      await navigator.share({
        title: meta.title,
        text: `${meta.sourceName} vs ${meta.targetName} — GeoPour Studio Video`,
        url: `${window.location.origin}/share/${meta.id}`,
      });
    } catch {
      // cancelled
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/90 bg-[#0D121D] px-6 py-3.5 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap font-display"
        >
          GeoPour Studio
        </Link>
        <Link
          href="/"
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-100 rounded-lg flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
          Open Video Studio
        </Link>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        {/* 9:16 Video Player */}
        <div className="md:col-span-5 flex justify-center">
          <div className="w-full max-w-[320px] aspect-[9/16] rounded-xl overflow-hidden border border-slate-700/80 shadow-2xl bg-black">
            <video
              src={videoSrc}
              controls
              playsInline
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        {/* Share & Download Details */}
        <div className="md:col-span-7 bg-[#0F1624] border border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <div className="text-xs font-semibold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5" />
              Shared Comparison Video
            </div>
            <h1 className="text-2xl font-bold text-slate-100 mt-1.5">
              {meta.title}
            </h1>
            <p className="text-xs text-slate-400 mt-1.5">
              {meta.sourceName} compared inside {meta.targetName} ·{' '}
              {meta.doesFit
                ? `Fits (${meta.maxFillPct}% full)`
                : `Doesn't fit (${meta.maxFillPct}% capacity)`}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 p-3.5 bg-[#0B101C] border border-slate-800 rounded-lg text-xs">
            <div>
              <div className="text-slate-400">Resolution</div>
              <div className="font-mono-tabular font-semibold text-slate-100 mt-0.5">
                {meta.resolutionLabel}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Duration</div>
              <div className="font-mono-tabular font-semibold text-slate-100 mt-0.5">
                {meta.durationSec.toFixed(1)}s
              </div>
            </div>
            <div>
              <div className="text-slate-400">File Size</div>
              <div className="font-mono-tabular font-semibold text-slate-100 mt-0.5">
                {(meta.sizeBytes / (1024 * 1024)).toFixed(1)} MB
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <a
              href={downloadHref}
              download={meta.filename}
              className="w-full py-2.5 px-4 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download .{meta.extension.toUpperCase()} Video
            </a>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => copyUrl(`/share/${meta.id}`, 'page')}
                className="py-2 px-3 bg-[#0B101C] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg flex items-center justify-center gap-1.5"
              >
                {copiedType === 'page' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                )}
                {copiedType === 'page' ? 'Page Link Copied' : 'Copy Share Link'}
              </button>

              <button
                type="button"
                onClick={() => copyUrl(videoSrc, 'direct')}
                className="py-2 px-3 bg-[#0B101C] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg flex items-center justify-center gap-1.5"
              >
                {copiedType === 'direct' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-cyan-400" />
                )}
                {copiedType === 'direct'
                  ? 'MP4 Link Copied'
                  : `Copy Direct .${meta.extension.toUpperCase()} URL`}
              </button>
            </div>

            {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="w-full py-2 px-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium rounded-lg flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5 text-cyan-300" />
                Share via Device
              </button>
            )}
          </div>

          <p className="text-[11px] text-slate-500">
            Temporary share links remain available for up to 24 hours on this server instance.
          </p>
        </div>
      </main>
    </div>
  );
}
