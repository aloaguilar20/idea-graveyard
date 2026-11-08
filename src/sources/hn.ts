import type { Candidate } from '../core/discovery';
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
