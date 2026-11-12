import { toIsoDate } from '../core/dates';
import type { IsoDate } from '../core/types';
import { getJson, type SourceContext } from './context';

/**
 * iTunes customer-reviews RSS (app-niche Req 4.1). Same host as the Search API (itunes.apple.com),
 * public, no key. Returns up to 50 of the most recent reviews per page and storefront.
 */
export interface Review {
  appId: number;
  store: string;
  stars: number;
  date: IsoDate;
  title: string;
  text: string;
  version?: string;
  /** The RSS feed for this app and store: the feed has no per-review link. */
  url: string;
}

type Label = { label?: string };
interface RssEntry {
  'im:rating'?: Label;
  'im:version'?: Label;
  updated?: Label;
  title?: Label;
  content?: Label;
}

export const reviewsUrl = (appId: number, store: string, page = 1) => `https://itunes.apple.com/${store}/rss/customerreviews/page=${page}/id=${appId}/sortby=mostrecent/json`;

/** Parses the feed. The feed returns one object instead of an array when there is one entry, and older feeds put the app itself first (no rating). */
export function parseReviews(data: unknown, appId: number, store: string): Review[] {
  const raw = (data as { feed?: { entry?: RssEntry | RssEntry[] } })?.feed?.entry;
  const entries = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const url = reviewsUrl(appId, store);
  const out: Review[] = [];
  for (const e of entries) {
    const stars = Number(e['im:rating']?.label);
    // The feed's local date (e.g. "2026-11-03T14:54:38-07:00" → 2026-11-03): the day the reviewer saw.
    const date = e.updated?.label ? toIsoDate(e.updated.label) : undefined;
    if (!Number.isInteger(stars) || stars < 1 || stars > 5 || !date) continue;
    out.push({
      appId,
      store,
      stars,
      date,
      title: (e.title?.label ?? '').slice(0, 160),
      text: (e.content?.label ?? '').replace(/\s+/g, ' ').trim().slice(0, 1200),
      version: e['im:version']?.label,
      url,
    });
  }
  return out;
}

/** One page of 50; the feed serves pages 1 to 10 (page 11 answers 400, checked Nov 9). */
export async function fetchReviews(appId: number, store: string, ctx: SourceContext, page = 1): Promise<Review[]> {
  if (!/^[a-z]{2}$/.test(store) || !Number.isInteger(appId) || !Number.isInteger(page) || page < 1 || page > 10) throw new Error('invalid app, store or page');
  const r = parseReviews(await getJson<unknown>(ctx, 'itunes', reviewsUrl(appId, store, page)), appId, store);
  return page === 1 ? r : r.map((x) => ({ ...x, url: reviewsUrl(appId, store, page) }));
}

/**
 * Review history for the pace chart (growth-signals G1): pages of 50 until the window is covered,
 * the feed runs out, or page 10 (the feed's last). Paced like the other RSS reads.
 * `covered` = every review since `since` was seen (the feed ended or went past the window).
 */
export async function fetchReviewHistory(appId: number, store: string, since: IsoDate, ctx: SourceContext, maxPages = 10): Promise<{ dates: IsoDate[]; covered: boolean; pages: number }> {
  const dates: IsoDate[] = [];
  for (let page = 1; page <= maxPages; page++) {
    if (page > 1) await ctx.sleep(1500);
    const r = await fetchReviews(appId, store, ctx, page);
    dates.push(...r.map((x) => x.date));
    if (r.length < 50) return { dates, covered: true, pages: page };
    if (r.some((x) => x.date < since)) return { dates, covered: true, pages: page };
  }
  return { dates, covered: false, pages: maxPages };
}
