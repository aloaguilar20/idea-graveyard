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

  async function retryOnce<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (e) {
      if (!(e instanceof SourceError)) throw e;
      await ctx.sleep(WAYBACK_RETRY_MS);
      return run();
    }
  }

  /** CDX rows: the product host's unique URLs captured in the last 3 years (G3), at most 2000. */
  async function paths(host: string): Promise<Array<[string, string]>> {
    const url = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(`${host}/*`)}&output=json&fl=original,timestamp&collapse=urlkey&filter=statuscode:200&from=${Number(ctx.today.slice(0, 4)) - 3}&limit=2000`;
    const rows = await retryOnce(() => paced(() => getJson<string[][]>(ctx, 'wayback', url)));
    return rows.filter((r) => r[0] !== 'original' && r.length >= 2).map((r) => [r[0], r[1]] as [string, string]);
  }

  /** The first live capture of the home in each of the last `years` years, oldest first (G2.1). */
  async function yearly(host: string, years = 3): Promise<string[]> {
    const from = Number(ctx.today.slice(0, 4)) - years + 1;
    const url = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(host)}&output=json&fl=timestamp&filter=statuscode:200&collapse=timestamp:4&from=${from}`;
    const rows = await retryOnce(() => paced(() => getJson<string[][]>(ctx, 'wayback', url)));
    return rows.filter((r) => /^\d{14}$/.test(r[0])).map((r) => r[0]).slice(-years);
  }

  /** Raw HTML of a capture (id_ = without the Wayback toolbar), paced. */
  async function html(host: string, timestamp: string): Promise<string | null> {
    return paced(async () => {
      try {
        const res = await ctx.fetch(`https://web.archive.org/web/${timestamp}id_/https://${host}/`, { headers: { 'User-Agent': ctx.userAgent } });
        return res.ok ? (await res.text()).slice(0, 600_000) : null;
      } catch {
        return null;
      }
    });
  }

  return { signals, paths, yearly, html };
}
