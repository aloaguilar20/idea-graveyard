import type { Candidate } from '../core/discovery';
import type { StoryHit } from '../core/announcements';
import type { IsoDate } from '../core/types';
import { toIsoDate } from '../core/dates';
import { getJson, type SourceContext } from './context';

/** R1.3: more Show HN results than this means the term is too broad. */
export const TOO_BROAD = 200;

interface AlgoliaResponse {
  nbHits: number;
  hits: Array<{ objectID: string; title?: string; url?: string | null; created_at?: string; points?: number | null }>;
}

export interface ShowHnResult {
  term: string;
  total: number;
  tooBroad: boolean;
  candidates: Candidate[];
}

/** Show HN posts with a URL for one term (R3.1, R3.1a). Algolia requires every word of the query. */
export async function searchShowHn(term: string, ctx: SourceContext, hitsPerPage = 50): Promise<ShowHnResult> {
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(term)}&tags=show_hn&hitsPerPage=${hitsPerPage}`;
  const data = await getJson<AlgoliaResponse>(ctx, 'show_hn', url);
  const candidates: Candidate[] = [];
  for (const h of data.hits) {
    if (!h.url) continue;
    candidates.push({
      source: 'show_hn',
      term,
      url: h.url,
      title: h.title ?? '',
      date: h.created_at ? toIsoDate(h.created_at) : undefined,
      sourceUrl: `https://news.ycombinator.com/item?id=${h.objectID}`,
      points: h.points ?? undefined,
    });
  }
  return { term, total: data.nbHits, tooBroad: data.nbHits > TOO_BROAD, candidates };
}

/** HN stories (any kind) for a query, newest relevance first; for acquisition headlines (core/announcements). */
export async function searchStories(query: string, ctx: SourceContext, hitsPerPage = 30): Promise<StoryHit[]> {
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=${hitsPerPage}`;
  const data = await getJson<AlgoliaResponse>(ctx, 'show_hn', url);
  return data.hits.flatMap((h) => {
    const date = h.title && h.created_at ? toIsoDate(h.created_at) : undefined;
    return date ? [{ title: h.title!, date, url: `https://news.ycombinator.com/item?id=${h.objectID}`, points: h.points ?? undefined }] : [];
  });
}

/**
 * HN stories that link to a domain since a date (growth for sites): the dates, and whether the list is
 * complete. Algolia returns at most 1000 hits per query; matching is by the story URL's domain, checked
 * here again, because Algolia's text match also finds "cursor" in other hosts.
 */
export async function linkHistory(domain: string, since: IsoDate, ctx: SourceContext): Promise<{ dates: IsoDate[]; complete: boolean; url: string }> {
  const ts = Math.floor(Date.parse(`${since}T00:00:00Z`) / 1000);
  const api = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(domain)}&restrictSearchableAttributes=url&tags=story&numericFilters=${encodeURIComponent(`created_at_i>${ts}`)}&hitsPerPage=1000`;
  const data = await getJson<AlgoliaResponse>(ctx, 'show_hn', api);
  const dates = data.hits.flatMap((h) => {
    const d = h.url && h.created_at && linksTo(h.url, domain) ? toIsoDate(h.created_at) : undefined;
    return d ? [d] : [];
  });
  return { dates, complete: data.nbHits <= data.hits.length, url: `https://hn.algolia.com/?type=story&dateRange=all&query=${encodeURIComponent(domain)}` };
}

function linksTo(url: string, domain: string): boolean {
  try {
    const h = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    return h === domain || h.endsWith(`.${domain}`);
  } catch {
    return false;
  }
}

/** How many Show HN posts match a term (no hits fetched): shown on the dig form before anything runs. */
export async function countShowHn(term: string, ctx: SourceContext): Promise<number> {
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(term)}&tags=show_hn&hitsPerPage=0`;
  return (await getJson<AlgoliaResponse>(ctx, 'show_hn', url)).nbHits;
}
