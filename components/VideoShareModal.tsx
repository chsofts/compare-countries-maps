'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Share2,
} from 'lucide-react';
import type { ExportResult } from '@/lib/video-exporter';

interface VideoShareModuleProps {
  exportResult: ExportResult;
  exportUrl: string;
  sourceName: string;
  targetName: string;
  sourceId: string;
  targetId: string;
  customTitle: string;
  durationSec: number;
  doesFit: boolean;
  maxFillPct: number;
}

interface GeneratedShareLinks {
  id: string;
  shareUrl: string;
  directVideoUrl: string;
}

const CHUNK_SIZE_BYTES = 6 * 1024 * 1024; // 6 MB chunks for reliable uploads

export default function VideoShareModule({
  exportResult,
  exportUrl,
  sourceName,
  targetName,
  sourceId,
  targetId,
  customTitle,
  durationSec,
  doesFit,
  maxFillPct,
}: VideoShareModuleProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareLinks, setShareLinks] = useState<GeneratedShareLinks | null>(null);
  const [copiedField, setCopiedField] = useState<'page' | 'direct' | 'caption' | null>(null);

  const downloadFilename = useMemo(
    () =>
      `${sourceId.toLowerCase()}-in-${targetId.toLowerCase()}-${exportResult.resolutionId}.${exportResult.extension}`,
    [sourceId, targetId, exportResult.resolutionId, exportResult.extension]
  );

  const displayTitle = useMemo(
    () => customTitle.trim() || `Does ${sourceName} fit inside ${targetName}?`,
    [customTitle, sourceName, targetName]
  );

  const socialCaption = useMemo(
    () =>
      `${displayTitle} ${
        doesFit
          ? `${sourceName} fits inside ${targetName} (${maxFillPct}% full)!`
          : `${targetName} hits 100% capacity — ${sourceName} doesn't fit!`
      } #geography #maps #mapcomparison`,
    [displayTitle, doesFit, maxFillPct, sourceName, targetName]
  );

  const handleCopy = async (text: string, field: 'page' | 'direct' | 'caption') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleGenerateDirectLink = async () => {
    setIsUploading(true);
    setUploadPct(0);
    setShareError(null);

    try {
      const blob = exportResult.blob;
      const totalChunks = Math.max(1, Math.ceil(blob.size / CHUNK_SIZE_BYTES));
      let uploadId = '';

      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * CHUNK_SIZE_BYTES;
        const end = Math.min(blob.size, start + CHUNK_SIZE_BYTES);
        const chunkBlob = blob.slice(start, end);

        const fd = new FormData();
        fd.append('chunk', chunkBlob);
        fd.append('chunkIndex', String(chunkIndex));
        fd.append('totalChunks', String(totalChunks));
        fd.append('extension', exportResult.extension);
        if (uploadId) fd.append('uploadId', uploadId);

        if (chunkIndex === totalChunks - 1) {
          fd.append('filename', downloadFilename);
          fd.append('title', displayTitle);
          fd.append('sourceName', sourceName);
          fd.append('targetName', targetName);
          fd.append('resolutionLabel', `${exportResult.width}×${exportResult.height}`);
          fd.append('width', String(exportResult.width));
          fd.append('height', String(exportResult.height));
          fd.append('durationSec', String(durationSec));
          fd.append('doesFit', String(doesFit));
          fd.append('maxFillPct', String(maxFillPct));
        }

        const res = await fetch('/api/share', {
          method: 'POST',
          body: fd,
        });
        const data = (await res.json()) as {
          uploadId?: string;
          completed?: boolean;
          id?: string;
          sharePath?: string;
          videoPath?: string;
          error?: string;
        };

        if (!res.ok) {
          throw new Error(data.error || 'Could not generate share link.');
        }

        if (data.uploadId) {
          uploadId = data.uploadId;
        }
        setUploadPct(Math.round(((chunkIndex + 1) / totalChunks) * 100));

        if (data.completed && data.id && data.sharePath && data.videoPath) {
          const origin = window.location.origin;
          setShareLinks({
            id: data.id,
            shareUrl: `${origin}${data.sharePath}`,
            directVideoUrl: `${origin}${data.videoPath}`,
          });
        }
      }
    } catch (err) {
      setShareError((err as Error).message || 'Failed to generate direct link.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator === 'undefined' || !navigator.share) return;
    try {
      const file = new File([exportResult.blob], downloadFilename, {
        type: exportResult.mimeType,
      });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: displayTitle,
          text: socialCaption,
          files: [file],
        });
        return;
      }
      await navigator.share({
        title: displayTitle,
        text: socialCaption,
        url: shareLinks?.shareUrl || window.location.href,
      });
    } catch {
      // user cancelled
    }
  };

  const supportsWebShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="space-y-4">
      <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
        <span>
          {exportResult.width}×{exportResult.height} · 30fps
        </span>
        <span aria-hidden="true">·</span>
        <span>{exportResult.encoderUsed}</span>
        <span aria-hidden="true">·</span>
        <span>{(exportResult.blob.size / (1024 * 1024)).toFixed(1)} MB</span>
      </div>

      <div className="w-44 mx-auto aspect-[9/16] rounded-lg overflow-hidden border border-slate-700 bg-black">
        <video src={exportUrl} controls playsInline className="w-full h-full object-contain" />
      </div>

      {/* Primary Download & Native Share */}
      <div className="flex flex-col sm:flex-row gap-2">
        <a
          href={exportUrl}
          download={downloadFilename}
          className="flex-1 py-2.5 px-4 bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs sm:text-sm rounded-lg flex items-center justify-center gap-2 transition-colors"
        >
          <Download className="w-4 h-4" />
          Download .{exportResult.extension.toUpperCase()} Video
        </a>

        {supportsWebShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="py-2.5 px-3.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs rounded-lg flex items-center justify-center gap-1.5 shrink-0"
          >
            <Share2 className="w-4 h-4 text-cyan-300" />
            Share File
          </button>
        )}
      </div>

      {/* Direct Link Sharing Module */}
      <div className="bg-[#0B101C] border border-slate-800 rounded-xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-cyan-400" />
              Direct Video Link Sharing
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Host your rendered video temporarily for instant viewing or direct MP4 URL sharing
            </div>
          </div>
        </div>

        {!shareLinks ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleGenerateDirectLink}
              disabled={isUploading}
              className="w-full py-2 px-3 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-60 border border-cyan-500/40 text-cyan-200 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Generating Direct Link... {uploadPct}%
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  Generate Direct Link
                </>
              )}
            </button>

            {isUploading && (
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all duration-150"
                  style={{ width: `${uploadPct}%` }}
                />
              </div>
            )}

            {shareError && (
              <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-md px-2.5 py-1.5">
                {shareError}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {/* Shareable Player Page URL */}
            <div>
              <div className="text-[11px] font-medium text-slate-400 mb-1">
                Share Page Link (Preview & Download)
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={shareLinks.shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#070B14] border border-slate-700/80 rounded-md text-[11px] font-mono-tabular text-slate-200 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(shareLinks.shareUrl, 'page')}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 rounded-md flex items-center gap-1 shrink-0"
                >
                  {copiedField === 'page' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-cyan-300" />
                  )}
                  {copiedField === 'page' ? 'Copied' : 'Copy'}
                </button>
                <a
                  href={shareLinks.shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open shared page"
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-md shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Direct Raw MP4 File Link */}
            <div>
              <div className="text-[11px] font-medium text-slate-400 mb-1">
                Direct .{exportResult.extension.toUpperCase()} Video Stream URL
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={shareLinks.directVideoUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#070B14] border border-slate-700/80 rounded-md text-[11px] font-mono-tabular text-slate-200 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(shareLinks.directVideoUrl, 'direct')}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-100 rounded-md flex items-center gap-1 shrink-0"
                >
                  {copiedField === 'direct' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-cyan-300" />
                  )}
                  {copiedField === 'direct' ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Caption Copy */}
        <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400 truncate">
            {socialCaption}
          </span>
          <button
            type="button"
            onClick={() => handleCopy(socialCaption, 'caption')}
            className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 flex items-center gap-1"
          >
            {copiedField === 'caption' ? (
              <>
                <Check className="w-3 h-3 text-emerald-400" />
                Copied Caption
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                Copy Caption
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
