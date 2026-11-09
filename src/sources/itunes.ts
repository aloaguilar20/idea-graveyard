import { toIsoDate } from '../core/dates';
import type { IsoDate } from '../core/types';
import { getJson, type SourceContext } from './context';

/**
 * iTunes Search API (R20). This is the only Apple endpoint we call; the apps.apple.com
 * web pages are excluded by Apple's site terms (R22.1c) and blocked by the hook.
 */
export interface AppRecord {
  id: number;
  name: string;
  developer: string;
  url: string;
  sellerUrl?: string;
  description: string;
  downloadPrice: number;
  currency: string;
  rating?: number;
  reviews?: number;
  releasedAt?: IsoDate;
  lastVersionAt?: IsoDate;
  genre?: string;
  /** Declared localizations (`languageCodesISO2A`). Under-reports: Bible App for Kids declares only EN but has a Spanish name in MX. */
  languages?: string[];
  contentRating?: string;
  version?: string;
  ratingsCurrentVersion?: number;
  /** Per storefront: ratings and the name shown there (R23, app-niche Req 1.2). */
  byStore?: Record<string, { ratings?: number; rating?: number; name: string }>;
  /** App Store phrases or seeds that found it. */
  matched?: string[];
  /** Store genre ids, primary first (charts are per genre). */
  genreIds?: string[];
}

interface ItunesResponse {
  resultCount: number;
  results: Array<Record<string, unknown>>;
}

function toApp(r: Record<string, unknown>): AppRecord | null {
  if (typeof r.trackId !== 'number' || typeof r.trackName !== 'string') return null;
  const str = (k: string) => (typeof r[k] === 'string' ? (r[k] as string) : undefined);
  const num = (k: string) => (typeof r[k] === 'number' ? (r[k] as number) : undefined);
  return {
    id: r.trackId,
    name: r.trackName,
    developer: str('artistName') ?? '',
    url: str('trackViewUrl') ?? `https://apps.apple.com/app/id${r.trackId}`,
    sellerUrl: str('sellerUrl'),
    description: (str('description') ?? '').slice(0, 6000),
    downloadPrice: num('price') ?? 0,
    currency: str('currency') ?? 'USD',
    rating: num('averageUserRating'),
    reviews: num('userRatingCount'),
    releasedAt: str('releaseDate') ? toIsoDate(str('releaseDate')!) : undefined,
    lastVersionAt: str('currentVersionReleaseDate') ? toIsoDate(str('currentVersionReleaseDate')!) : undefined,
    genre: str('primaryGenreName'),
    languages: Array.isArray(r.languageCodesISO2A) ? (r.languageCodesISO2A as unknown[]).map(String) : undefined,
    contentRating: str('contentAdvisoryRating'),
    version: str('version'),
    ratingsCurrentVersion: num('userRatingCountForCurrentVersion'),
    genreIds: [str('primaryGenreId') ?? (num('primaryGenreId') !== undefined ? String(num('primaryGenreId')) : undefined), ...(Array.isArray(r.genreIds) ? (r.genreIds as unknown[]).map(String) : [])].filter((g, i, all): g is string => Boolean(g) && all.indexOf(g) === i),
  };
}

export const DEFAULT_STORES = ['us', 'mx', 'es', 'br'] as const;
const STORE_RE = /^[a-z]{2}$/;

/**
 * One storefront, several phrases (app-niche Req 1.1–1.3). Merged by app id; each app keeps the
 * ratings and the name of this store. Paced: the Search API allows about 20 calls a minute.
 */
export async function searchNiche(
  phrases: readonly string[],
  store: string,
  ctx: SourceContext,
  { limit = 50, paceMs = 2500 }: { limit?: number; paceMs?: number } = {},
): Promise<{ store: string; totals: Record<string, number>; apps: AppRecord[] }> {
  if (!STORE_RE.test(store)) throw new Error(`invalid store ${store}`);
  const totals: Record<string, number> = {};
  const byId = new Map<number, AppRecord>();
  let lastWasNetwork = false;
  for (const phrase of phrases) {
    // Pace only after a real request; a cache hit returns in a few milliseconds.
    if (lastWasNetwork) await ctx.sleep(paceMs);
    const t0 = ctx.clock();
    const r = await searchApps(phrase, ctx, limit, store);
    lastWasNetwork = ctx.clock() - t0 > 40;
    totals[phrase] = r.total;
    for (const a of r.apps) {
      const e = byId.get(a.id) ?? { ...a, byStore: {}, matched: [] };
      e.byStore![store] = { ratings: a.reviews, rating: a.rating, name: a.name };
      if (!e.matched!.includes(phrase)) e.matched!.push(phrase);
      byId.set(a.id, e);
    }
  }
  return { store, totals, apps: [...byId.values()] };
}

/** Merge per-store results: one record per app, all stores, all phrases. The first store's fields win. */
export function mergeStores(results: ReadonlyArray<{ apps: AppRecord[] }>): AppRecord[] {
  const byId = new Map<number, AppRecord>();
  for (const r of results) {
    for (const a of r.apps) {
      const e = byId.get(a.id);
      if (!e) {
        byId.set(a.id, { ...a, byStore: { ...a.byStore }, matched: [...(a.matched ?? [])] });
        continue;
      }
      Object.assign(e.byStore!, a.byStore);
      for (const m of a.matched ?? []) if (!e.matched!.includes(m)) e.matched!.push(m);
    }
  }
  return [...byId.values()];
}

export async function searchApps(term: string, ctx: SourceContext, limit = 25, country = 'us'): Promise<{ term: string; total: number; apps: AppRecord[] }> {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=software&limit=${limit}&country=${country}`;
  const data = await getJson<ItunesResponse>(ctx, 'itunes', url);
  const apps = data.results.map(toApp).filter((a): a is AppRecord => a !== null);
  return { term, total: data.resultCount, apps };
}

/** R20.3: an app that no longer appears in lookup is a closure signal (only if known from another source). */
export async function lookupApps(ids: readonly number[], ctx: SourceContext, country = 'us'): Promise<Map<number, AppRecord>> {
  const out = new Map<number, AppRecord>();
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    const data = await getJson<ItunesResponse>(ctx, 'itunes', `https://itunes.apple.com/lookup?id=${batch.join(',')}&country=${country}`);
    for (const r of data.results) {
      const a = toApp(r);
      if (a) out.set(a.id, a);
    }
  }
  return out;
}
