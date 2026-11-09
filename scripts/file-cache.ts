// Local stand-in for KV used by the CLI: one file per key under .cache/sources (gitignored).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import type { SourceCache } from '../src/sources/context';

export function fileCache(dir = '.cache/sources'): SourceCache {
  mkdirSync(dir, { recursive: true });
  const path = (key: string) => `${dir}/${createHash('sha256').update(key).digest('hex').slice(0, 32)}.json`;
  return {
    async get(key) {
      try {
        const p = path(key);
        const { ttl, value } = JSON.parse(readFileSync(p, 'utf8')) as { ttl: number; value: string };
        return Date.now() - statSync(p).mtimeMs < ttl * 1000 ? value : null;
      } catch {
        return null;
      }
    },
    async put(key, value, ttlSeconds) {
      writeFileSync(path(key), JSON.stringify({ ttl: ttlSeconds, value }));
    },
  };
}
