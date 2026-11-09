import type { IsoDate } from '../core/types';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/** Everything an adapter needs from the outside world, injected (steering/tech.md). */
export interface SourceContext {
  fetch: FetchLike;
  /** e.g. "IdeaGraveyard/0.1 (+mailto:you@example.com)" */
  userAgent: string;
  sleep: (ms: number) => Promise<void>;
  /** Wall clock in ms, used only for pacing. */
  clock: () => number;
  /** Analysis date, used to date our own checks. */
  today: IsoDate;
  githubToken?: string;
  /** Response cache (KV in the Worker, a folder for the CLI). REQUIREMENTS NF-Caché: 7 days. */
  cache?: SourceCache;
}

export interface SourceCache {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, ttlSeconds: number): Promise<void>;
}

export const CACHE_TTL_SECONDS = 7 * 24 * 3600;

export function makeUserAgent(contact: string | undefined): string {
  return `IdeaGraveyard/0.1 (evidence-based product research${contact ? `; +mailto:${contact}` : ''})`;
}

export class SourceError extends Error {
  constructor(
    readonly source: string,
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

export async function getJson<T>(ctx: SourceContext, source: string, url: string, headers: Record<string, string> = {}): Promise<T> {
  // Only successful JSON is cached, so a failure is retried next time. The token never goes into the key.
  const key = `json:${url}`;
  if (ctx.cache) {
    const hit = await ctx.cache.get(key).catch(() => null);
    if (hit) {
      try {
        return JSON.parse(hit) as T;
      } catch {
        /* corrupt entry: fetch again */
      }
    }
  }
  const data = await getJsonUncached<T>(ctx, source, url, headers);
  if (ctx.cache) await ctx.cache.put(key, JSON.stringify(data), CACHE_TTL_SECONDS).catch(() => undefined);
  return data;
}

async function getJsonUncached<T>(ctx: SourceContext, source: string, url: string, headers: Record<string, string>): Promise<T> {
  let res: Response;
  try {
    res = await ctx.fetch(url, { headers: { 'User-Agent': ctx.userAgent, Accept: 'application/json', ...headers } });
  } catch (e) {
    throw new SourceError(source, `request failed: ${(e as Error).message}`);
  }
  if (!res.ok) throw new SourceError(source, res.status === 429 ? 'rate limited' : `HTTP ${res.status}`, res.status);
  try {
    return (await res.json()) as T;
  } catch {
    throw new SourceError(source, 'invalid JSON');
  }
}
