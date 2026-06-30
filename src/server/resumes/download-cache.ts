import { randomUUID } from "crypto";

const TTL_MS = 2 * 60 * 60 * 1000;

type CachedDownload = {
  buffer: Buffer;
  filename: string;
  expiresAt: number;
};

function globalForResumeCache() {
  const key = "__resumeDownloadCache";
  const globalStore = globalThis as typeof globalThis & {
    [key]?: Map<string, CachedDownload>;
  };
  if (!globalStore[key]) {
    globalStore[key] = new Map();
  }
  return { cache: globalStore[key]! };
}

const cache = globalForResumeCache().cache;

function pruneExpired() {
  const now = Date.now();
  for (const [id, entry] of cache) {
    if (entry.expiresAt <= now) {
      cache.delete(id);
    }
  }
}

export function storeResumeDownload(buffer: Buffer, filename: string): string {
  pruneExpired();
  const id = randomUUID();
  cache.set(id, {
    buffer,
    filename,
    expiresAt: Date.now() + TTL_MS,
  });
  return id;
}

export function getResumeDownload(id: string): CachedDownload | null {
  pruneExpired();
  const entry = cache.get(id);
  if (!entry || entry.expiresAt <= Date.now()) {
    cache.delete(id);
    return null;
  }
  return entry;
}
