import { getJson, type SourceContext } from './context';

/**
 * Apple's own top charts per storefront and genre (legacy iTunes RSS on itunes.apple.com, the same
 * allowed host as the Search API; checked Nov 9, 2026: 100 entries per list). Top grossing is Apple's
 * ranking of what earns most in that genre today: the only revenue signal we can show without estimating.
 */
export type ChartList = 'topgrossingapplications' | 'topfreeapplications' | 'toppaidapplications';

export const CHART_LABEL: Record<ChartList, string> = {
  topgrossingapplications: 'Top grossing',
  topfreeapplications: 'Top free',
  toppaidapplications: 'Top paid',
};

export interface ChartSnapshot {
  store: string;
  genreId: string;
  genreName?: string;
  list: ChartList;
  date: string;
  url: string;
  /** App ids in rank order (rank = index + 1). */
  ids: number[];
  /** Names in the same order. */
  names?: string[];
}

export const chartUrl = (store: string, list: ChartList, genreId: string) => `https://itunes.apple.com/${store}/rss/${list}/limit=200/genre=${genreId}/json`;

export function parseChart(data: unknown, store: string, list: ChartList, genreId: string, date: string): ChartSnapshot {
  const raw = (data as { feed?: { entry?: unknown } })?.feed?.entry;
  const entries = (Array.isArray(raw) ? raw : raw ? [raw] : []) as Array<{ id?: { attributes?: { 'im:id'?: string } }; category?: { attributes?: { label?: string } }; 'im:name'?: { label?: string } }>;
  const valid = entries.filter((e) => Number.isInteger(Number(e.id?.attributes?.['im:id'])) && Number(e.id?.attributes?.['im:id']) > 0);
  return { store, genreId, genreName: entries[0]?.category?.attributes?.label, list, date, url: chartUrl(store, list, genreId), ids: valid.map((e) => Number(e.id!.attributes!['im:id'])), names: valid.map((e) => e['im:name']?.label ?? '') };
}

export async function fetchChart(store: string, list: ChartList, genreId: string, ctx: SourceContext): Promise<ChartSnapshot> {
  if (!/^[a-z]{2}$/.test(store) || !/^\d{4,5}$/.test(genreId)) throw new Error('invalid store or genre');
  return parseChart(await getJson<unknown>(ctx, 'itunes', chartUrl(store, list, genreId)), store, list, genreId, ctx.today);
}
