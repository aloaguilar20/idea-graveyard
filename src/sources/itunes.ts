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
  };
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
