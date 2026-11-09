import { toIsoDate } from '../core/dates';
import type { PeerSignals } from '../core/types';
import { getJson, SourceError, type SourceContext } from './context';

/** NF-Fuentes: spacing and retry learned in the validation run (31 of 160 refused without them). */
export const WAYBACK_MIN_GAP_MS = 1500;
export const WAYBACK_RETRY_MS = 8000;

export type WaybackSignals = NonNullable<PeerSignals['wayback']>;

export function parseCdx(rows: string[][], host: string): WaybackSignals {
  const data = rows.length && rows[0][0] === 'timestamp' ? rows.slice(1) : rows;
  const live = data.filter((r) => r[1] === '200');
  if (live.length === 0) return { captures: 0 };
  const first = live[0][0];
  const last = live[live.length - 1][0];
  return {
    captures: live.length,
    firstLive: toIsoDate(first),
    lastLive: toIsoDate(last),
    // With collapse=digest each row is a new content version, so the last one is the last change.
    lastChange: toIsoDate(last),
    lastLiveUrl: `https://web.archive.org/web/${last}/${host}`,
  };
}

/** One client per analysis, so pacing state is not shared across requests in a Worker isolate. */
export function createWaybackClient(ctx: SourceContext) {
  let lastRequestAt: number | null = null;

  async function paced<T>(run: () => Promise<T>): Promise<T> {
    if (lastRequestAt !== null) {
      const wait = WAYBACK_MIN_GAP_MS - (ctx.clock() - lastRequestAt);
      if (wait > 0) await ctx.sleep(wait);
    }
    lastRequestAt = ctx.clock();
    return run();
  }

  /** Live captures and content changes for a product host (R4.3, R6.1). Retries once. */
  async function signals(host: string): Promise<WaybackSignals> {
    const url =
      `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(host)}` +
      '&output=json&fl=timestamp,statuscode,digest&collapse=digest&filter=statuscode:200';
    const cached = ctx.cache ? await ctx.cache.get(`json:${url}`).catch(() => null) : null;
    if (cached) {
      try {
        return parseCdx(JSON.parse(cached) as string[][], host);
      } catch {
        /* fall through to a live request */
      }
    }
    const once = () => paced(() => getJson<string[][]>(ctx, 'wayback', url));
    let rows: string[][];
    try {
      rows = await once();
    } catch (e) {
      if (!(e instanceof SourceError)) throw e;
      await ctx.sleep(WAYBACK_RETRY_MS);
      rows = await once();
    }
    return parseCdx(rows, host);
  }

  return { signals };
}
