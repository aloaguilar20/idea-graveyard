import type { PriceMention } from '../core/prices';

export const fmtDate = (iso?: string, style: 'day' | 'month' = 'day') =>
  iso ? new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', year: 'numeric', ...(style === 'day' ? { day: 'numeric' } : {}) }) : '—';

export const months = (a: string, b: string) => Math.round(((Date.parse(b) - Date.parse(a)) / (30.44 * 86_400_000)) * 10) / 10;

export const money = (cur: string, v: number) => {
  const sym = cur === 'USD' ? '$' : cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : `${cur} `;
  return `${sym}${Number.isInteger(v) ? v : v.toFixed(2)}`;
};

export const priceText = (e: PriceMention) =>
  e.period === 'one_time' ? `${money(e.currency, e.amount)} once` : e.period ? `${money(e.currency, e.amount)} / ${e.period}` : money(e.currency, e.amount);

/** Display name: hosts as they are, repos without the prefix, apps by name. */
export const displayName = (p: { id: string; name: string; kind: string }) => (p.kind === 'app' ? p.name : p.id.replace(/^repo:/, ''));

export const hostOf = (url: string) => {
  const wb = /web\.archive\.org\/web\/\d+(?:id_|if_)?\/(?:https?:\/\/)?([^/]+)/.exec(url);
  if (wb) return wb[1].replace(/^www\./, '');
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/** "Wayback capture, Jul 11, 2026" or "live page, Nov 9, 2026". */
export const whereRead = (url: string, analyzedAt: string) => {
  const m = /web\.archive\.org\/web\/(\d{8})/.exec(url);
  if (m) return `Wayback capture, ${fmtDate(`${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6, 8)}`)}`;
  if (url.startsWith('deck:')) return 'your pitch deck';
  if (/\/rss\/customerreviews\//.test(url)) return 'App Store review';
  return `live page, ${fmtDate(analyzedAt)}`;
};

/** Trim a page quote to start at a word and end with an ellipsis. */
export const cleanQuote = (q: string, max = 110) => {
  // Price quotes are cut mid-word ("ly Yearly –18%…"): skip to the first capital, digit or currency sign if one is close.
  // An all-lowercase quote ("unrestricted biblical content") is kept whole.
  const s = q.replace(/\s+/g, ' ').trim();
  const start = s.search(/[A-Z$€£"“0-9]/);
  const t = start > 0 && start <= 20 ? s.slice(start) : s;
  return t.length > max ? `${t.slice(0, max).replace(/\s+\S*$/, '')}…` : t;
};

type You = NonNullable<import('../core/marketCompare').Compare['you']>;
/** Where your column comes from, in the words used on every screen. */
export const youSource = (label: string) => (label === 'your pitch deck' ? 'from your pitch deck' : label === 'your page' ? 'from your page' : 'self-reported');
/** Short form for headlines: "Your deck", "Your page". */
export const youNoun = (label: string) => (label === 'your pitch deck' ? 'Your deck' : label === 'your page' ? 'Your page' : 'What you told us');
/** Your ratings from your own listing (iTunes lookup), in the store where it was found. */
export const youRatings = (y: You, mainStore: string) =>
  !y.app ? 'not launched' : y.app.ratings ? `${y.app.ratings.toLocaleString('en-US')}${y.app.rating ? ` · ${y.app.rating.toFixed(1)}★` : ''}${y.app.store !== mainStore ? ` (${y.app.store.toUpperCase()} store)` : ''}` : 'no ratings yet';
export const youLanguages = (y: You) =>
  y.app?.languages ? `${y.app.languages} declared` : y.siteLanguages?.length ? `${y.siteLanguages.length} on your site` : y.traits.includes('bilingual') ? '2 or more' : '—';
