import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export const SHARE_ROOT_DIR = '/tmp/geopour-shares';
export const SHARE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const MAX_SHARE_SIZE_BYTES = 160 * 1024 * 1024; // 160 MB max

export interface SharedVideoMeta {
  id: string;
  title: string;
  sourceName: string;
  targetName: string;
  extension: 'mp4' | 'webm';
  mimeType: 'video/mp4' | 'video/webm';
  filename: string;
  resolutionLabel: string;
  width: number;
  height: number;
  durationSec: number;
  sizeBytes: number;
  doesFit: boolean;
  maxFillPct: number;
  createdAt: number;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{8,32}$/;

export function isValidShareId(id: string): boolean {
  return VALID_ID_REGEX.test(id);
}

export function generateShareId(): string {
  return crypto.randomBytes(8).toString('base64url');
}

export function getShareDir(id: string): string {
  if (!isValidShareId(id)) {
    throw new Error('Invalid share identifier.');
  }
  return path.join(SHARE_ROOT_DIR, id);
}

export function sanitizeFilename(raw: string, ext: 'mp4' | 'webm'): string {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'geopour-comparison'}.${ext}`;
}

export async function ensureShareRoot(): Promise<void> {
  await fs.mkdir(SHARE_ROOT_DIR, { recursive: true });
}

export async function pruneExpiredShares(): Promise<void> {
  try {
    await ensureShareRoot();
    const entries = await fs.readdir(SHARE_ROOT_DIR, { withFileTypes: true });
    const now = Date.now();

    await Promise.all(
      entries
        .filter((e) => e.isDirectory() && isValidShareId(e.name))
        .map(async (entry) => {
          const dir = path.join(SHARE_ROOT_DIR, entry.name);
          const metaPath = path.join(dir, 'meta.json');
          try {
            const raw = await fs.readFile(metaPath, 'utf8');
            const meta = JSON.parse(raw) as SharedVideoMeta;
            if (now - meta.createdAt > SHARE_TTL_MS) {
              await fs.rm(dir, { recursive: true, force: true });
            }
          } catch {
            // Incomplete staging folder older than 1 hour
            try {
              const stat = await fs.stat(dir);
              if (now - stat.mtimeMs > 60 * 60 * 1000) {
                await fs.rm(dir, { recursive: true, force: true });
              }
            } catch {
              // ignore
            }
          }
        })
    );
  } catch {
    // ignore background cleanup failures
  }
}

export async function readSharedVideoMeta(id: string): Promise<SharedVideoMeta | null> {
  if (!isValidShareId(id)) return null;
  try {
    const dir = getShareDir(id);
    const raw = await fs.readFile(path.join(dir, 'meta.json'), 'utf8');
    const meta = JSON.parse(raw) as SharedVideoMeta;
    if (Date.now() - meta.createdAt > SHARE_TTL_MS) {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
      return null;
    }
    const videoPath = path.join(dir, `video.${meta.extension}`);
    await fs.access(videoPath);
    return meta;
  } catch {
    return null;
  }
}

export function getSharedVideoFilePath(meta: SharedVideoMeta): string {
  return path.join(getShareDir(meta.id), `video.${meta.extension}`);
}
