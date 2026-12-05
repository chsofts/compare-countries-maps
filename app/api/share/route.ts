import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import {
  MAX_SHARE_SIZE_BYTES,
  SharedVideoMeta,
  ensureShareRoot,
  generateShareId,
  getShareDir,
  isValidShareId,
  pruneExpiredShares,
  sanitizeFilename,
} from '@/lib/share-store';

export async function POST(req: NextRequest) {
  try {
    await ensureShareRoot();
    void pruneExpiredShares();

    const formData = await req.formData();
    const chunk = formData.get('chunk');
    if (!(chunk instanceof Blob)) {
      return NextResponse.json({ error: 'Missing video chunk payload.' }, { status: 400 });
    }

    const chunkIndex = Number(formData.get('chunkIndex') ?? 0);
    const totalChunks = Number(formData.get('totalChunks') ?? 1);
    if (
      !Number.isInteger(chunkIndex) ||
      !Number.isInteger(totalChunks) ||
      totalChunks < 1 ||
      totalChunks > 40 ||
      chunkIndex < 0 ||
      chunkIndex >= totalChunks
    ) {
      return NextResponse.json({ error: 'Invalid upload chunk parameters.' }, { status: 400 });
    }

    const requestedId = String(formData.get('uploadId') ?? '').trim();
    const shareId =
      chunkIndex === 0 && !requestedId ? generateShareId() : requestedId;

    if (!isValidShareId(shareId)) {
      return NextResponse.json({ error: 'Invalid upload identifier.' }, { status: 400 });
    }

    const rawExt = String(formData.get('extension') ?? 'mp4').toLowerCase();
    const extension: 'mp4' | 'webm' = rawExt === 'webm' ? 'webm' : 'mp4';
    const mimeType: 'video/mp4' | 'video/webm' =
      extension === 'webm' ? 'video/webm' : 'video/mp4';

    const dir = getShareDir(shareId);
    await fs.mkdir(dir, { recursive: true });
    const videoFilePath = path.join(dir, `video.${extension}`);

    const buf = Buffer.from(await chunk.arrayBuffer());
    if (buf.byteLength === 0 || buf.byteLength > 24 * 1024 * 1024) {
      return NextResponse.json({ error: 'Chunk exceeds allowed size.' }, { status: 413 });
    }

    if (chunkIndex === 0) {
      await fs.writeFile(videoFilePath, buf);
    } else {
      await fs.access(videoFilePath);
      const existingStat = await fs.stat(videoFilePath);
      if (existingStat.size + buf.byteLength > MAX_SHARE_SIZE_BYTES) {
        await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
        return NextResponse.json(
          { error: 'Video exceeds the 160 MB temporary share limit.' },
          { status: 413 }
        );
      }
      await fs.appendFile(videoFilePath, buf);
    }

    if (chunkIndex < totalChunks - 1) {
      return NextResponse.json({
        uploadId: shareId,
        chunkIndex,
        completed: false,
      });
    }

    const finalStat = await fs.stat(videoFilePath);
    const title = String(formData.get('title') ?? 'Country Area Comparison').slice(0, 140);
    const sourceName = String(formData.get('sourceName') ?? 'Source').slice(0, 64);
    const targetName = String(formData.get('targetName') ?? 'Target').slice(0, 64);
    const resolutionLabel = String(formData.get('resolutionLabel') ?? '1080×1920').slice(0, 32);
    const width = Number(formData.get('width') ?? 1080) || 1080;
    const height = Number(formData.get('height') ?? 1920) || 1920;
    const durationSec = Number(formData.get('durationSec') ?? 25) || 25;
    const doesFit = String(formData.get('doesFit') ?? 'false') === 'true';
    const maxFillPct = Number(formData.get('maxFillPct') ?? 100) || 100;
    const filename = sanitizeFilename(
      String(formData.get('filename') ?? `${sourceName}-in-${targetName}`),
      extension
    );

    const meta: SharedVideoMeta = {
      id: shareId,
      title,
      sourceName,
      targetName,
      extension,
      mimeType,
      filename,
      resolutionLabel,
      width,
      height,
      durationSec,
      sizeBytes: finalStat.size,
      doesFit,
      maxFillPct,
      createdAt: Date.now(),
    };

    await fs.writeFile(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');

    return NextResponse.json({
      uploadId: shareId,
      completed: true,
      id: shareId,
      sharePath: `/share/${shareId}`,
      videoPath: `/api/share/${shareId}`,
      downloadPath: `/api/share/${shareId}?download=1`,
      sizeBytes: finalStat.size,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to store shared video.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
