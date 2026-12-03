/**
 * The listed-app niche (app-niche Req 3). Apps never enter the base rate: the store only lists
 * live apps, so removed apps are invisible. This group describes what is listed today, with that
 * limit said wherever it appears.
 */
import { MIN_KNOWN_FOR_RATE } from './baseRate';
import type { Traits } from './appTraits';
import type { PriceMention } from './prices';
import type { IsoDate, Peer } from './types';

export interface NicheApp {
  id: string;
  name: string;
  developer?: string;
  status: 'active' | 'inactive' | 'unknown';
  launchedAt?: IsoDate;
  lastVersionAt?: IsoDate;
  ratings: number;
  rating?: number;
  byStore: Record<string, { ratings?: number; rating?: number; name: string }>;
  languages: string[];
  contentRating?: string;
  url: string;
}

export interface AppNiche {
  count: number;
  active: number;
  fading: number;
  unknown: number;
  mainStore: string;
  stores: string[];
  /** The two most-rated apps in the main store; `share` only when there are enough apps (R5.2 spirit). */
  concentration?: { top: Array<{ id: string; name: string; ratings: number }>; topRatings: number; totalRatings: number; share?: number };
  launchesByYear: Array<{ year: string; launched: number; reached100: number }>;
  /** Apps listed under another name in a store (e.g. "Biblia App para Niños" in MX). */
  localized: Array<{ id: string; store: string; name: string; localName: string }>;
  /** Apps that declare a language, for the languages of the stores searched. */
  languages: Record<string, number>;
  apps: NicheApp[];
  sentence: string;
  note: string;
}

export const SURVIVORSHIP_NOTE =
  'The App Store lists live apps only: apps that were removed are not visible here, so this is not a death rate. "Fading" means listed, with no update in more than 2 years.';

const STORE_LANG: Record<string, string> = { us: 'EN', gb: 'EN', mx: 'ES', es: 'ES', ar: 'ES', co: 'ES', br: 'PT', pt: 'PT', fr: 'FR', de: 'DE' };
const STORE_NAME: Record<string, string> = { us: 'US', mx: 'Mexico', es: 'Spain', br: 'Brazil', gb: 'UK' };

export interface SlimApp {
  id: number;
  name: string;
  developer: string;
  url: string;
  /** Developer site from the store listing; lets "How they grow" run later on a saved case. */
  sellerUrl?: string;
  rating?: number;
  reviews?: number;
  releasedAt?: IsoDate;
  lastVersionAt?: IsoDate;
  genre?: string;
  languages?: string[];
  contentRating?: string;
  byStore?: Record<string, { ratings?: number; rating?: number; name: string }>;
  genreIds?: string[];
  /** From the store description (appTraits), computed when the analysis runs. */
  traits?: Traits;
  /** First 2,000 characters of the store description, so trait patterns can improve without re-running. */
  description?: string;
  /** Download price in the main store (0 = free download). */
  downloadPrice?: number;
  currency?: string;
  /** Prices the app's own description states, with their quotes. */
  descPrices?: PriceMention[];
}

export function buildAppNiche(peers: readonly Peer[], apps: Readonly<Record<string, SlimApp>>): AppNiche | undefined {
  const same = peers.filter((p) => p.kind === 'app' && !p.isUserProduct && (p.relevance === undefined || p.relevance === 'same_idea'));
  if (!same.length) return undefined;
  const list: NicheApp[] = same.map((p) => {
    const a = apps[p.id];
    const byStore = a?.byStore ?? {};
    const ratings = Math.max(a?.reviews ?? 0, ...Object.values(byStore).map((s) => s.ratings ?? 0));
    const s = p.claim.status;
    return {
      id: p.id,
      name: a?.name ?? p.name,
      developer: a?.developer,
      status: s === 'active' ? 'active' : s === 'inactive' ? 'inactive' : 'unknown',
      launchedAt: p.launchedAt,
      lastVersionAt: a?.lastVersionAt,
      ratings,
      rating: a?.rating,
      byStore,
      languages: a?.languages ?? [],
      contentRating: a?.contentRating,
      url: p.url,
    };
  });
  list.sort((x, y) => y.ratings - x.ratings || x.id.localeCompare(y.id));

  const stores = [...new Set(list.flatMap((a) => Object.keys(a.byStore)))].sort((x, y) => (x === 'us' ? -1 : y === 'us' ? 1 : x.localeCompare(y)));
  const storeTotal = (st: string) => list.reduce((n, a) => n + (a.byStore[st]?.ratings ?? 0), 0);
  const mainStore = stores.includes('us') ? 'us' : [...stores].sort((x, y) => storeTotal(y) - storeTotal(x))[0] ?? 'us';
  const inMain = list.filter((a) => a.byStore[mainStore]).sort((x, y) => (y.byStore[mainStore].ratings ?? 0) - (x.byStore[mainStore].ratings ?? 0));
  const totalRatings = storeTotal(mainStore);
  const top = inMain.slice(0, 2).map((a) => ({ id: a.id, name: a.name, ratings: a.byStore[mainStore].ratings ?? 0 }));
  const topRatings = top.reduce((n, t) => n + t.ratings, 0);
  const concentration =
    top.length === 2 && totalRatings > 0
      ? { top, topRatings, totalRatings, share: list.length >= MIN_KNOWN_FOR_RATE ? Math.round((100 * topRatings) / totalRatings) : undefined }
      : undefined;

  const years = new Map<string, { launched: number; reached100: number }>();
  for (const a of list) {
    const y = a.launchedAt?.slice(0, 4);
    if (!y) continue;
    const e = years.get(y) ?? { launched: 0, reached100: 0 };
    e.launched++;
    if (a.ratings >= 100) e.reached100++;
    years.set(y, e);
  }
  const localized = list.flatMap((a) =>
    Object.entries(a.byStore)
      .filter(([, s]) => s.name && s.name.toLowerCase() !== a.name.toLowerCase())
      .map(([store, s]) => ({ id: a.id, store, name: a.name, localName: s.name })),
  );
  const languages: Record<string, number> = {};
  for (const lang of new Set(stores.map((s) => STORE_LANG[s]).filter(Boolean))) languages[lang] = list.filter((a) => a.languages.includes(lang)).length;

  const active = list.filter((a) => a.status === 'active').length;
  const fading = list.filter((a) => a.status === 'inactive').length;
  const parts = [`${list.length} listed ${list.length === 1 ? 'app' : 'apps'} for this idea: ${active} shipped an update in the last 12 months, ${fading} ${fading === 1 ? 'has' : 'have'} not in more than 2 years.`];
  if (concentration) {
    parts.push(
      concentration.share !== undefined
        ? `The two most-rated hold ${concentration.share}% of ratings in the ${STORE_NAME[mainStore] ?? mainStore.toUpperCase()} store.`
        : `The two most-rated hold ${topRatings.toLocaleString('en-US')} of ${totalRatings.toLocaleString('en-US')} ratings in the ${STORE_NAME[mainStore] ?? mainStore.toUpperCase()} store.`,
    );
  }
  return {
    count: list.length,
    active,
    fading,
    unknown: list.length - active - fading,
    mainStore,
    stores,
    concentration,
    launchesByYear: [...years.entries()].sort((x, y) => x[0].localeCompare(y[0])).map(([year, v]) => ({ year, ...v })),
    localized,
    languages,
    apps: list,
    sentence: parts.join(' '),
    note: SURVIVORSHIP_NOTE,
  };
}
