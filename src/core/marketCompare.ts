/**
 * Your product next to the listed apps of the same idea: what the most-rated say they do, what the
 * rest do, where you differ, and what the market shows (Apple's charts, launches per year, review pace).
 * Pure. "Most-rated" is visibility in the store, not revenue; top grossing is the only revenue signal.
 */
import { MIN_KNOWN_FOR_RATE } from './baseRate';
import type { AppNiche } from './appNiche';
import { FORMAT_TRAITS, TRAIT_LABEL, type TraitKey, type Traits } from './appTraits';
import type { ReviewSample, Voice } from './complaints';
import { extractPrices, type PriceMention, type PricingModel } from './prices';
import type { SlimApp } from './appNiche';
import type { IsoDate } from './types';

export const TOP_TIER_RATINGS = 1000;

export interface CompareRow {
  id: string;
  name: string;
  url: string;
  ratings: number;
  rating?: number;
  lastVersionAt?: IsoDate;
  status: 'active' | 'inactive' | 'unknown';
  top: boolean;
  formats: TraitKey[];
  traits: TraitKey[];
  quotes: Partial<Record<TraitKey, string>>;
  languages: number;
  ages?: { min: number; max: number };
  price?: { text: string; model: PricingModel; sourceUrl?: string };
  /** Every price we saw, each with where it comes from. "users" prices are what reviewers wrote, not verified. */
  prices: Array<{ text: string; from: 'seller page' | 'store description' | 'store listing' | 'users in reviews'; quote?: string; url?: string }>;
  /** How it charges, from its own words and prices. */
  model: string;
  contentRating?: string;
  launchedYear?: string;
  byStore: Record<string, number>;
  /** Share of its recent reviews with 3 stars or less, and the theme most of them mention. */
  lowReviews?: { low: number; read: number };
  topComplaint?: { label: string; count: number };
  charts: Array<{ store: string; list: string; genreName?: string; rank: number; url: string }>;
  /** Reviews per month in the main store over the reviews read (last 24 months at most). */
  reviewsPerMonth?: number;
}

export interface TraitRow {
  key: TraitKey;
  label: string;
  top: { have: number; of: number };
  rest: { have: number; of: number };
  you?: boolean;
}

export interface Compare {
  mainStore: string;
  threshold: string;
  rows: CompareRow[];
  you?: {
    label: string;
    formats: TraitKey[];
    traits: TraitKey[];
    quotes: Partial<Record<TraitKey, string>>;
    ages?: { min: number; max: number };
    price?: string;
    model?: PricingModel;
    modelText: string;
    /** Your own App Store listing, when your site links to it (same fields as the rows). */
    app?: { name: string; url: string; store: string; ratings?: number; rating?: number; lastVersionAt?: IsoDate; languages: number; contentRating?: string };
    /** Languages your site names, when there is no listing. */
    siteLanguages?: string[];
  };
  traits: TraitRow[];
  /** The most-rated mostly say it, you don't (at least 3 and at least 60% of them). */
  gaps: TraitRow[];
  /** You say it, few of the most-rated do (at most a third). */
  edges: TraitRow[];
  market: {
    launchesByYear: AppNiche['launchesByYear'];
    recent: { years: string; launched: number; reached100: number } | undefined;
    inCharts: Array<{ id: string; name: string; store: string; list: string; genreName?: string; rank: number; url: string }>;
    chartsChecked: Array<{ store: string; list: string; genreName?: string; url: string; date: string }>;
    pace: Array<{ id: string; name: string; perMonth: number }>;
  };
  notes: string[];
}

const LIST_LABEL: Record<string, string> = { topgrossingapplications: 'Top grossing', topfreeapplications: 'Top free', toppaidapplications: 'Top paid' };

const priceText = (e: PriceMention) => {
  const sym = e.currency === 'USD' ? '$' : e.currency === 'EUR' ? '€' : '£';
  return `${sym}${e.amount}${e.period === 'one_time' ? ' once' : e.period ? ` / ${e.period}` : ''}`;
};

const monthsBetween = (a: IsoDate, b: IsoDate) => Math.max(0.5, (Date.parse(b) - Date.parse(a)) / (30.44 * 86_400_000));

export interface CompareInput {
  niche: AppNiche;
  traits: Readonly<Record<string, Traits | undefined>>;
  prices: Readonly<Record<string, { model: PricingModel; entry?: PriceMention; sourceUrl?: string } | undefined>>;
  charts: ReadonlyArray<{ store: string; genreName?: string; list: string; date: string; url: string; ids: number[] }>;
  reviews: readonly ReviewSample[];
  today: IsoDate;
  apps?: Readonly<Record<string, SlimApp>>;
  voice?: Voice;
  you?: {
    label: string;
    traits?: Traits;
    price?: { model: PricingModel; entry?: PriceMention; mentions?: Array<PriceMention | undefined> };
    app?: { name: string; url: string; store: string; ratings?: number; rating?: number; lastVersionAt?: string; languages?: string[]; contentRating?: string };
    siteLanguages?: string[];
  };
}

function paceOf(samples: readonly ReviewSample[], appId: number, store: string, today: IsoDate): number | undefined {
  const s = samples.find((x) => x.appId === appId && x.store === store);
  if (!s) return undefined;
  if (s.read === 0) return 0;
  const months = s.feedFull && s.oldest ? monthsBetween(s.oldest, today) : 24;
  return Math.round((s.read / months) * 10) / 10;
}

const uniq = <T,>(xs: T[], key: (x: T) => string) => xs.filter((x, i) => xs.findIndex((y) => key(y) === key(x)) === i);

function pricing(id: string, appId: number, t: Traits | undefined, pr: CompareInput['prices'][string], input: CompareInput): Pick<CompareRow, 'prices' | 'model'> {
  const slim = input.apps?.[id];
  const prices: CompareRow['prices'] = [];
  if (slim?.downloadPrice) prices.push({ text: `${slim.currency === 'USD' ? '$' : `${slim.currency ?? ''} `}${slim.downloadPrice} to download`, from: 'store listing' });
  if (pr?.entry) prices.push({ text: priceText(pr.entry), from: 'seller page', quote: pr.entry.quote, url: pr.sourceUrl });
  for (const m of slim?.descPrices ?? []) if (m.period && !m.perUnit) prices.push({ text: priceText(m), from: 'store description', quote: m.quote });
  // What reviewers say they pay: only amounts with a period ("$10 a month"), never a bare charge ("charged $50").
  for (const s of input.reviews.filter((x) => x.appId === appId)) {
    for (const r of s.low) for (const m of extractPrices(r.text, 3)) if (m.period && m.period !== 'one_time') prices.push({ text: priceText(m), from: 'users in reviews', quote: m.quote, url: r.url });
  }
  const has = (k: TraitKey) => Boolean(t?.has[k]);
  const periodic = prices.some((p) => p.from !== 'users in reviews' && /\/ (?:month|year|week)/.test(p.text));
  const parts: string[] = [];
  if (has('free_forever') && !has('subscription') && !periodic) parts.push(pr?.model === 'in_app_purchases' ? 'Free download · in-app purchases' : 'Free');
  else if (slim?.downloadPrice) parts.push('Paid download');
  else if (has('subscription') || periodic) parts.push('Subscription');
  else if (pr?.model === 'in_app_purchases') parts.push('In-app purchases');
  else parts.push('Free download, model not stated');
  if (has('free_trial')) parts.push('free trial');
  if (has('lifetime')) parts.push('lifetime');
  // Not stated by the app, but its users write about paying: say so, as what users write.
  const paywallTheme = input.voice?.themes.find((t) => t.theme === 'paywall')?.apps.find((x) => x.appId === appId);
  if (parts[0].startsWith('Free download') && paywallTheme && paywallTheme.count >= 3) parts[0] = `Free download · ${paywallTheme.count} unhappy reviews mention paying`;
  return { prices: uniq(prices, (p) => `${p.from}:${p.text}`).slice(0, 5), model: parts.join(' · ') };
}

function complaintsOf(appId: number, voice: Voice | undefined): Pick<CompareRow, 'lowReviews' | 'topComplaint'> {
  const a = voice?.apps.find((x) => x.appId === appId);
  if (!a || !voice) return {};
  const top = voice.themes
    .map((t) => ({ label: t.label, count: t.apps.find((x) => x.appId === appId)?.count ?? 0 }))
    .filter((t) => t.count > 0)
    .sort((x, y) => y.count - x.count || x.label.localeCompare(y.label))[0];
  return { lowReviews: { low: a.low, read: a.read }, topComplaint: top && top.count >= 2 ? top : undefined };
}

export function buildCompare(input: CompareInput): Compare {
  const { niche } = input;
  const main = niche.mainStore;
  const mainRatings = (a: AppNiche['apps'][number]) => a.byStore[main]?.ratings ?? 0;
  // Most-rated: 1,000+ ratings in the main store when at least 3 apps reach it; otherwise the top 5.
  const over = niche.apps.filter((a) => mainRatings(a) >= TOP_TIER_RATINGS);
  const topIds = new Set((over.length >= 3 ? over : [...niche.apps].sort((x, y) => mainRatings(y) - mainRatings(x)).slice(0, 5)).map((a) => a.id));
  const threshold = over.length >= 3 ? `${TOP_TIER_RATINGS.toLocaleString('en-US')}+ ratings in the ${main.toUpperCase()} store` : `the 5 most-rated in the ${main.toUpperCase()} store`;

  const chartHits = (appId: number) =>
    input.charts.flatMap((c) => {
      const i = c.ids.indexOf(appId);
      return i < 0 ? [] : [{ store: c.store, list: LIST_LABEL[c.list] ?? c.list, genreName: c.genreName, rank: i + 1, url: c.url }];
    });

  const rows: CompareRow[] = niche.apps.map((a) => {
    const t = input.traits[a.id];
    const keys = (Object.keys(t?.has ?? {}) as TraitKey[]).sort();
    const pr = input.prices[a.id];
    const num = Number(a.id.replace(/^app:/, ''));
    return {
      id: a.id,
      name: a.name,
      url: a.url,
      ratings: mainRatings(a),
      rating: a.byStore[main]?.rating ?? a.rating,
      lastVersionAt: a.lastVersionAt,
      status: a.status,
      top: topIds.has(a.id),
      formats: keys.filter((k) => FORMAT_TRAITS.includes(k)),
      traits: keys,
      quotes: Object.fromEntries(keys.map((k) => [k, t!.has[k]!.quote])),
      languages: a.languages.length,
      ages: t?.ages ? { min: t.ages.min, max: t.ages.max } : undefined,
      price: pr && (pr.entry || pr.model !== 'unknown') ? { text: pr.entry ? priceText(pr.entry) : pr.model.replace(/_/g, ' '), model: pr.model, sourceUrl: pr.sourceUrl } : undefined,
      ...pricing(a.id, num, t, pr, input),
      contentRating: a.contentRating,
      launchedYear: a.launchedAt?.slice(0, 4),
      byStore: Object.fromEntries(Object.entries(a.byStore).map(([st, v]) => [st, v.ratings ?? 0])),
      ...complaintsOf(num, input.voice),
      charts: chartHits(num),
      reviewsPerMonth: paceOf(input.reviews, num, main, input.today),
    };
  });

  const withTraits = rows.filter((r) => input.traits[r.id]);
  const top = withTraits.filter((r) => r.top);
  const rest = withTraits.filter((r) => !r.top);
  const youKeys = new Set(Object.keys(input.you?.traits?.has ?? {}) as TraitKey[]);
  const traits: TraitRow[] = (Object.keys(TRAIT_LABEL) as TraitKey[]).map((key) => ({
    key,
    label: TRAIT_LABEL[key],
    top: { have: top.filter((r) => r.traits.includes(key)).length, of: top.length },
    rest: { have: rest.filter((r) => r.traits.includes(key)).length, of: rest.length },
    you: input.you?.traits ? youKeys.has(key) : undefined,
  }));
  const share = (x: { have: number; of: number }) => (x.of ? x.have / x.of : 0);
  const gaps = input.you?.traits ? traits.filter((t) => t.you === false && t.top.have >= 3 && share(t.top) >= 0.6) : [];
  // "Mentions AI" is never an edge: users complain about AI in this kind of niche (voice themes); it is listed, not praised.
  const edges = input.you?.traits ? traits.filter((t) => t.key !== 'ai' && t.you === true && top.length >= 3 && share(t.top) <= 1 / 3) : [];

  const last = niche.launchesByYear[niche.launchesByYear.length - 1];
  const prev = niche.launchesByYear[niche.launchesByYear.length - 2];
  const recentYears = last ? niche.launchesByYear.filter((y) => Number(y.year) >= Number(last.year) - 1) : [];
  const inCharts = rows.flatMap((r) => r.charts.map((c) => ({ id: r.id, name: r.name, ...c }))).sort((a, b) => a.rank - b.rank);
  const pace = rows.filter((r) => r.reviewsPerMonth !== undefined).map((r) => ({ id: r.id, name: r.name, perMonth: r.reviewsPerMonth! })).sort((a, b) => b.perMonth - a.perMonth);

  const you = input.you
    ? {
        label: input.you.label,
        formats: [...youKeys].filter((k) => FORMAT_TRAITS.includes(k)).sort(),
        traits: [...youKeys].sort(),
        quotes: Object.fromEntries([...youKeys].map((k) => [k, input.you!.traits!.has[k]!.quote])),
        ages: input.you.traits?.ages ? { min: input.you.traits.ages.min, max: input.you.traits.ages.max } : undefined,
        price: input.you.price?.mentions?.length
          ? uniq(input.you.price.mentions.filter((m): m is PriceMention => Boolean(m)).map(priceText), (x) => x).join(' · ')
          : input.you.price?.entry ? priceText(input.you.price.entry) : undefined,
        model: input.you.price?.model,
        modelText: [
          youKeys.has('subscription') || input.you.price?.model === 'subscription' || [input.you.price?.entry, ...(input.you.price?.mentions ?? [])].some((m) => m?.period && m.period !== 'one_time') ? 'Subscription' : input.you.price?.model === 'free' ? 'Free' : 'Model not stated',
          ...(youKeys.has('free_forever') ? ['free tier'] : []),
          ...(youKeys.has('free_trial') ? ['free trial'] : []),
          ...(youKeys.has('lifetime') ? ['lifetime'] : []),
        ].join(' · '),
        app: input.you.app
          ? { name: input.you.app.name, url: input.you.app.url, store: input.you.app.store, ratings: input.you.app.ratings, rating: input.you.app.rating, lastVersionAt: input.you.app.lastVersionAt, languages: input.you.app.languages?.length ?? 0, contentRating: input.you.app.contentRating }
          : undefined,
        siteLanguages: input.you.siteLanguages?.length ? input.you.siteLanguages : undefined,
      }
    : undefined;

  const notes = [
    'Traits come from what each app says in its store description; "says so" is not "does it well".',
    'Ratings measure visibility in the store, not downloads or revenue. Top grossing is Apple\'s own ranking of what earns most in a genre today.',
  ];
  if (niche.count < MIN_KNOWN_FOR_RATE) notes.push('Fewer than 8 apps: read the counts as cases, not as a pattern.');
  return {
    mainStore: main,
    threshold,
    rows,
    you,
    traits,
    gaps,
    edges,
    market: {
      launchesByYear: niche.launchesByYear,
      recent: recentYears.length && prev ? { years: recentYears.map((y) => y.year).join('–'), launched: recentYears.reduce((n, y) => n + y.launched, 0), reached100: recentYears.reduce((n, y) => n + y.reached100, 0) } : undefined,
      inCharts,
      chartsChecked: input.charts.map((c) => ({ store: c.store, list: LIST_LABEL[c.list] ?? c.list, genreName: c.genreName, url: c.url, date: c.date })),
      pace,
    },
    notes,
  };
}
