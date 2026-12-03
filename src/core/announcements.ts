/**
 * Acquisition announcements from Hacker News story titles. Pure: the titles come from src/sources/hn.ts.
 * Used only for a peer whose site already redirects to another domain, and the headline must name both
 * the product and whoever it now redirects to. So three things agree: our redirect check, the buyer's
 * page, and a dated public headline. A deal that was reported and fell through (OpenAI and Windsurf,
 * 2025) does not name the domain the site redirects to today, so it is not taken.
 */
import type { IsoDate } from './types';

export interface StoryHit {
  title: string;
  date: IsoDate;
  /** The HN item. */
  url: string;
  points?: number;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const word = (w: string) => `(^|[^a-z0-9])${esc(w)}([^a-z0-9]|$)`;
/** The brand is the one bought: "Cognition to acquire Windsurf", "Windsurf acquired by Cognition". Not "Windsurf acquires X". */
const boughtPatterns = (b: string) => [
  // The object comes right after the verb, at most 4 words later and with no comma in between:
  // "acquisition of programming tool Windsurf" yes; "acquiring Windsurf, Cognition offers…" is not about Cognition.
  new RegExp(`\\b(acquires|acquired|acquiring|to acquire|agrees to acquire|completes acquisition of|acquisition of|buys|to buy)\\s+(?:[^\\s,;:]+\\s+){0,4}?${esc(b)}([^a-z0-9]|$)`, 'i'),
  new RegExp(`${word(b)}.{0,40}\\b(acquired by|is acquired|has been acquired|was acquired|acquisition by)\\b`, 'i'),
];
/** Headlines about a deal that may not have happened, or did not. */
const NOT_DONE = /\b(rumou?rs?|in talks|talks to|considering|reportedly|explores?|exploring|denies|deal (?:off|collapses|falls)|falls (?:apart|through)|walks away|scrapped|won't|will not|no longer)\b|\?/i;
const STOP = new Set(['home', 'page', 'welcome', 'official', 'site', 'desktop', 'download', 'products', 'product', 'platform', 'login', 'sign', 'with', 'your', 'from', 'that', 'this', 'the', 'and', 'for', 'about', 'blog', 'news']);

/** Who the product now belongs to, as far as the redirect shows: the target domain's name and the capitalized words of its title. */
export function buyerNames(finalHost: string, title?: string): string[] {
  const label = finalHost.replace(/^www\./, '').split('.')[0].toLowerCase();
  const fromTitle = (title ?? '').split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 4 && /^[A-Z]/.test(w) && !STOP.has(w.toLowerCase())).map((w) => w.toLowerCase());
  return [...new Set([label, ...fromTitle])].filter((w) => w.length >= 3);
}

/** The first headline saying `brand` was acquired by one of `buyers`. `brand` is the first label of the product's domain. */
export function acquisitionFromTitles(brand: string, buyers: readonly string[], hits: readonly StoryHit[]): StoryHit | undefined {
  const b = brand.toLowerCase();
  if (b.length < 3 || !buyers.length) return undefined;
  const bought = boughtPatterns(b);
  const byBuyer = buyers.filter((x) => x !== b).map((x) => new RegExp(word(x), 'i'));
  return hits
    .filter((h) => bought.some((re) => re.test(h.title)) && byBuyer.some((re) => re.test(h.title)) && !NOT_DONE.test(h.title))
    // The first headline is the announcement; later ones ("three weeks after acquiring…") only repeat it.
    .sort((x, y) => x.date.localeCompare(y.date) || x.url.localeCompare(y.url))[0];
}
