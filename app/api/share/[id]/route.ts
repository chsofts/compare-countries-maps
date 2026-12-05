import fs from 'node:fs/promises';
import { NextRequest, NextResponse } from 'next/server';
import { getSharedVideoFilePath, readSharedVideoMeta } from '@/lib/share-store';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const meta = await readSharedVideoMeta(id);
    if (!meta) {
      return NextResponse.json({ error: 'Shared video not found or expired.' }, { status: 404 });
    }

    const filePath = getSharedVideoFilePath(meta);
    const stat = await fs.stat(filePath);
    const totalSize = stat.size;
    const isDownload = req.nextUrl.searchParams.get('download') === '1';

    const baseHeaders: Record<string, string> = {
      'Content-Type': meta.mimeType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600',
    };

    if (isDownload) {
      baseHeaders['Content-Disposition'] = `attachment; filename="${meta.filename}"`;
    } else {
      baseHeaders['Content-Disposition'] = `inline; filename="${meta.filename}"`;
    }

    const rangeHeader = req.headers.get('range');
    if (rangeHeader && !isDownload) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader.trim());
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(totalSize - 1, Number(match[2])) : totalSize - 1;
        if (start >= totalSize || end < start) {
          return new NextResponse(null, {
            status: 416,
            headers: {
              'Content-Range': `bytes */${totalSize}`,
            },
          });
        }

        const chunkLen = end - start + 1;
        const fh = await fs.open(filePath, 'r');
        try {
          const buffer = Buffer.alloc(chunkLen);
          await fh.read(buffer, 0, chunkLen, start);
          return new NextResponse(new Uint8Array(buffer), {
            status: 206,
            headers: {
              ...baseHeaders,
              'Content-Range': `bytes ${start}-${end}/${totalSize}`,
              'Content-Length': String(chunkLen),
            },
          });
        } finally {
          await fh.close();
        }
      }
    }

    const fileBuffer = await fs.readFile(filePath);
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        ...baseHeaders,
        'Content-Length': String(totalSize),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to stream shared video.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
