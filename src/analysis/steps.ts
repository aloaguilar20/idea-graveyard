/**
 * The analysis as small, serializable steps. Each step does a few outbound requests, so it fits
 * one Worker invocation on the free plan (50 external subrequests per invocation, Cloudflare
 * limits page, checked Nov 9). The same functions run locally from the CLI.
 */
import { classifyRelevance, type RelevanceVerdict } from '../ai/relevance';
import { extractPageFacts, type RejectedQuote } from '../ai/facts';
import { extractProfile } from '../ai/profile';
import { checkKnown, proposeClosed, proposeField, refineTerms, type FieldCard } from '../ai/field';
import { inRange } from '../core/fieldTerms';
import { proposeTerms } from '../core/terms';
import { detectTraits, type Traits } from '../core/appTraits';
import { CostMeter } from '../ai/meter';
import type { AiClient } from '../ai/client';
import type { Candidate, PeerDraft } from '../core/discovery';
import type { ListedApp, PageFacts, ProductProfile } from '../core/facts';
import { summarizePrices } from '../core/prices';
import { decideStatus, shutdownNotice } from '../core/status';
import { acquisitionFromTitles, buyerNames } from '../core/announcements';
import type { IsoDate, Peer, PeerSignals } from '../core/types';
import { SourceError, type SourceContext } from '../sources/context';
import { searchGithubRepos } from '../sources/github';
import { countShowHn, linkHistory, searchShowHn, searchStories } from '../sources/hn';
import { DEFAULT_STORES, lookupApps, searchApps, searchNiche, type AppRecord } from '../sources/itunes';
import { fetchReviewHistory, fetchReviews, reviewsUrl } from '../sources/reviews';
import { toSample, type VelocitySample } from '../core/velocity';
import { AD_TAG_LABEL, campaignPaths, detectAdTags, type AdTag, type MarketingSignal } from '../core/adtrail';
import { hostOf, registrableDomain } from '../core/hosts';
import { fetchChart, type ChartList, type ChartSnapshot } from '../sources/charts';
import type { ReviewSample } from '../core/complaints';
import { createPageReader, isPageRead, productLinks, storeLinks, type PageRead } from '../sources/page';
import { findAppPrice, findSitePrice, pricingLinks, type PriceFinding } from '../sources/pricing';
import { checkDns, checkSite } from '../sources/site';
import { createWaybackClient } from '../sources/wayback';

export interface StepCost {
  neurons: number;
  usd: number;
}

export interface StepFailure {
  source: 'show_hn' | 'github' | 'itunes' | 'wayback' | 'dns' | 'http' | 'pages' | 'ai';
  reason: string;
}

export interface SearchOut {
  term: string;
  showHnTotal?: number;
  githubTotal?: number;
  appStoreTotal?: number;
  tooBroad: boolean;
  candidates: Candidate[];
  apps: AppRecord[];
  failures: StepFailure[];
}

export interface AppsOut {
  store: string;
  totals: Record<string, number>;
  apps: AppRecord[];
  failures: StepFailure[];
}
export interface ChartsOut {
  charts: ChartSnapshot[];
  failures: StepFailure[];
}
export interface ReviewsOut {
  samples: ReviewSample[];
  failures: StepFailure[];
}
export interface ReadOut {
  price?: PriceFinding;
  facts?: PageFacts;
  rejected: Array<RejectedQuote & { url: string }>;
  cost: StepCost;
  failures: StepFailure[];
}

export interface RelevanceOut {
  verdicts: Record<string, RelevanceVerdict>;
  usedAi: boolean;
  error?: string;
  cost: StepCost;
}

export interface UserOut {
  url: string;
  facts?: PageFacts;
  price?: PriceFinding;
  /** Same trait patterns as the apps, so your page is compared like for like. */
  traits?: Traits;
  /** 🔮 A searchable description of the product, from a page quote the code checked. */
  idea?: { text: string; quote: string };
  /** Competitors the page names, each with a checked quote (App Store seeds). */
  competitors?: Array<{ name: string; quote: string }>;
  /** What the site says across its pages: features, platforms, plans, differentiators. */
  profile?: ProductProfile;
  /** The product's own App Store listing, when the site links to it. */
  app?: ListedApp;
  /** Google Play package ids linked from the site (not fetched: Google Play is not an authorized source). */
  googlePlay?: string[];
  /** What the page says about itself, so the user can confirm we read the right one. */
  page?: { url: string; via: 'live' | 'wayback'; title?: string; description?: string; h1?: string };
  error?: string;
  rejected: Array<RejectedQuote & { url: string }>;
  cost: StepCost;
}

const reasonOf = (e: unknown) => (e instanceof SourceError ? e.message : ((e as Error)?.message ?? 'error')).slice(0, 160);
/** An AI error inside a page read is an AI failure, not a Wayback or page failure (demo of Nov 9 showed "wayback: Workers AI 429"). */
const failureOf = (e: unknown, fallback: StepFailure['source']): StepFailure => {
  const reason = reasonOf(e);
  return { source: /Workers AI|AiError/.test(reason) ? 'ai' : fallback, reason };
};
const costOf = (m: CostMeter): StepCost => ({ neurons: m.spentNeurons, usd: m.spentUsd });

export interface StepDeps {
  ctx: SourceContext;
  ai: AiClient | null;
}

export async function searchStep(term: string, withApps: boolean, { ctx }: StepDeps): Promise<SearchOut> {
  const failures: StepFailure[] = [];
  const [hn, gh, ap] = await Promise.allSettled([searchShowHn(term, ctx), searchGithubRepos(term, ctx), withApps ? searchApps(term, ctx) : Promise.resolve(null)]);
  const out: SearchOut = { term, tooBroad: false, candidates: [], apps: [], failures };
  if (hn.status === 'fulfilled') {
    out.showHnTotal = hn.value.total;
    out.tooBroad = hn.value.tooBroad;
    out.candidates.push(...hn.value.candidates);
  } else failures.push({ source: 'show_hn', reason: reasonOf(hn.reason) });
  if (gh.status === 'fulfilled') {
    out.githubTotal = gh.value.total;
    out.candidates.push(...gh.value.candidates);
  } else failures.push({ source: 'github', reason: reasonOf(gh.reason) });
  if (ap.status === 'fulfilled' && ap.value) {
    out.appStoreTotal = ap.value.total;
    out.apps = ap.value.apps;
  } else if (ap.status === 'rejected') failures.push({ source: 'itunes', reason: reasonOf(ap.reason) });
  return out;
}

export interface NamedOut {
  candidates: Candidate[];
  /** One row per name: where it was found, or why not. */
  found: Array<{ name: string; via?: 'site' | 'show_hn' | 'github'; url?: string; note?: string }>;
  failures: StepFailure[];
}

/** "cursor.com", "https://zed.dev/": a site, not a name to search. */
export const isSiteLike = (s: string) => /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(s.trim());
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * Competitors the user named, for the web (named-competitors): a site is taken as given; a name is looked
 * up as its own Show HN post ("Show HN: Zed – …") or a GitHub repository with that name. Nothing else is
 * guessed: a name with neither is reported, so the user can give its site. At most 2 requests per name.
 */
export async function namedStep(seeds: readonly string[], { ctx }: StepDeps, source: 'named' | 'suggested' = 'named'): Promise<NamedOut> {
  const out: NamedOut = { candidates: [], found: [], failures: [] };
  for (const raw of seeds.slice(0, source === 'named' ? 5 : 8)) {
    const name = raw.trim();
    if (!name) continue;
    if (isSiteLike(name)) {
      const url = /^https?:\/\//i.test(name) ? name : `https://${name.replace(/\/+$/, '')}/`;
      out.candidates.push({ source, term: name, url, title: name, sourceUrl: url });
      out.found.push({ name, via: 'site', url });
      continue;
    }
    try {
      // Its own launch post: "Show HN: Zed – A high-performance…". The name must end the title or be followed by a
      // separator: "Show HN: GitHub Copilot => OpenAI API Proxy" is someone else's project (live check, Nov 13).
      const own = new RegExp(`^show hn:\\s*${escRe(name)}\\s*(?:[–—:|,(-]|$)`, 'i');
      const hn = (await searchShowHn(name, ctx, 20)).candidates.filter((c) => own.test(c.title)).sort((a, b) => (b.points ?? 0) - (a.points ?? 0))[0];
      if (hn) {
        out.candidates.push({ ...hn, source, term: name });
        out.found.push({ name, via: 'show_hn', url: hn.sourceUrl });
        continue;
      }
      const gh = (await searchGithubRepos(name, ctx)).candidates.filter((c) => c.repo && squash(c.repo.fullName.split('/')[1] ?? '') === squash(name)).sort((a, b) => (b.repo?.stars ?? 0) - (a.repo?.stars ?? 0))[0];
      if (gh) {
        out.candidates.push({ ...gh, source, term: name });
        out.found.push({ name, via: 'github', url: gh.sourceUrl });
        continue;
      }
      out.found.push({ name, note: 'no Show HN post or GitHub repository with this name; give its site instead (e.g. cursor.com)' });
    } catch (e) {
      out.failures.push({ source: 'show_hn', reason: `${name}: ${reasonOf(e)}` });
      out.found.push({ name, note: 'the search failed' });
    }
  }
  return out;
}

/** One storefront: the niche phrases, then the seeds (competitors named by the user or the deck). About 12 requests. */
export async function appsStep(phrases: readonly string[], store: string, seeds: readonly string[], { ctx }: StepDeps): Promise<AppsOut> {
  const out: AppsOut = { store, totals: {}, apps: [], failures: [] };
  try {
    const niche = await searchNiche(phrases, store, ctx);
    out.totals = niche.totals;
    out.apps = niche.apps;
    if (seeds.length) {
      // Seeds: the top results of a name search only, so a brand name doesn't pull in the whole store.
      const s = await searchNiche(seeds, store, ctx, { limit: 3 });
      const known = new Set(out.apps.map((a) => a.id));
      for (const a of s.apps) {
        const e = out.apps.find((x) => x.id === a.id);
        if (e) e.matched = [...new Set([...(e.matched ?? []), ...(a.matched ?? []).map((m) => `seed:${m}`)])];
        else if (!known.has(a.id)) out.apps.push({ ...a, matched: (a.matched ?? []).map((m) => `seed:${m}`) });
      }
    }
  } catch (e) {
    out.failures.push({ source: 'itunes', reason: reasonOf(e) });
  }
  return out;
}

/** Recent reviews (RSS) for a few apps and stores; keeps only reviews of 3 stars or less, cut to 400 characters. */
export async function reviewsStep(appIds: readonly number[], stores: readonly string[], { ctx }: StepDeps): Promise<ReviewsOut> {
  const out: ReviewsOut = { samples: [], failures: [] };
  let last = 0;
  for (const appId of appIds) {
    for (const store of stores) {
      const wait = 1500 - (ctx.clock() - last);
      if (last && wait > 0) await ctx.sleep(wait);
      last = ctx.clock();
      try {
        // Only the last 24 months: for a small app the 50 most recent reviews can go back to 2017.
        const since = new Date(Date.parse(ctx.today) - 730 * 86_400_000).toISOString().slice(0, 10);
        const all = await fetchReviews(appId, store, ctx);
        const reviews = all.filter((r) => r.date >= since);
        out.samples.push({
          appId,
          store,
          read: reviews.length,
          // For the review pace: a full page (50) that is all inside the window means the feed, not the window, cut it.
          feedFull: all.length >= 50 && reviews.length === all.length,
          oldest: reviews.length ? reviews.map((r) => r.date).sort()[0] : undefined,
          low: reviews.filter((r) => r.stars <= 3).map((r) => ({ appId, store, stars: r.stars, date: r.date, title: r.title, text: r.text.slice(0, 400), url: r.url })),
        });
      } catch (e) {
        out.failures.push({ source: 'itunes', reason: reasonOf(e) });
      }
    }
  }
  return out;
}

/** Top grossing and top free for a few genres in one store: up to 6 requests. */
export async function chartsStep(store: string, genreIds: readonly string[], { ctx }: StepDeps): Promise<ChartsOut> {
  const out: ChartsOut = { charts: [], failures: [] };
  const lists: ChartList[] = ['topgrossingapplications', 'topfreeapplications'];
  for (const genreId of genreIds.slice(0, 3)) {
    for (const list of lists) {
      try {
        out.charts.push(await fetchChart(store, list, genreId, ctx));
      } catch (e) {
        out.failures.push({ source: 'itunes', reason: reasonOf(e) });
      }
      await ctx.sleep(800);
    }
  }
  return out;
}

/** R8.1: earliest Show HN post is the launch channel; otherwise the repo. */
function launchAndVisibility(d: PeerDraft): Pick<Peer, 'launch' | 'visibility'> {
  const hn = d.candidates.filter((c) => c.source === 'show_hn' && c.date).sort((a, b) => a.date!.localeCompare(b.date!));
  const repoCand = d.candidates.find((c) => c.repo);
  const hnPoints = Math.max(0, ...d.candidates.map((c) => c.points ?? 0)) || undefined;
  const launch = hn[0]
    ? { channel: 'show_hn' as const, date: hn[0].date, url: hn[0].sourceUrl }
    : repoCand
      ? { channel: 'github' as const, date: repoCand.date, url: repoCand.sourceUrl }
      : undefined;
  return { launch, visibility: { hnPoints, githubStars: repoCand?.repo?.stars } };
}

/** One peer's status: DNS, HTTP and Wayback for sites; repo fields for repos (R4). */
export async function checkStep(d: PeerDraft, { ctx }: StepDeps): Promise<{ peer: Peer; failures: StepFailure[] }> {
  const failures: StepFailure[] = [];
  const repoCandidate = d.candidates.find((c) => c.repo);
  const repo = repoCandidate?.repo ? { url: repoCandidate.repo.url, archived: repoCandidate.repo.archived, lastCommit: repoCandidate.repo.lastCommit } : undefined;
  const posts = d.candidates.filter((c) => c.source === 'show_hn' && c.date).map((c) => ({ date: c.date!, url: c.sourceUrl, source: 'Hacker News', title: c.title }));
  let signals: PeerSignals;
  if (d.kind === 'repo') signals = { kind: 'repo', repo, posts };
  else {
    const host = d.host!;
    const [dns, http] = await Promise.all([checkDns(host, ctx), checkSite(d.url, ctx)]);
    if (dns.resolves === null) failures.push({ source: 'dns', reason: 'DNS check failed' });
    let wayback: PeerSignals['wayback'];
    try {
      wayback = await createWaybackClient(ctx).signals(host);
    } catch (e) {
      failures.push({ source: 'wayback', reason: reasonOf(e) });
    }
    const { html: _html, ...httpSignals } = http;
    signals = { kind: 'site', dns, http: httpSignals, wayback, repo, posts };
    // A site that now sends visitors to another company's domain: look for a dated headline that says it was
    // bought by that company (core/announcements). One HN request, only for these peers.
    const toHost = http.finalUrl ? hostOf(http.finalUrl) : null;
    if (http.crossDomainRedirect && toHost && !shutdownNotice(httpSignals)) {
      const brand = registrableDomain(host).split('.')[0];
      try {
        const hit = acquisitionFromTitles(brand, buyerNames(toHost, http.title), await searchStories(`${brand} acqui`, ctx));
        if (hit) signals.announcements = [{ kind: 'acquisition', date: hit.date, url: hit.url, source: 'Hacker News' }];
      } catch (e) {
        failures.push({ source: 'show_hn', reason: reasonOf(e) });
      }
    }
  }
  const best = d.candidates.find((c) => c.source === 'show_hn') ?? d.candidates[0];
  const peer: Peer = {
    id: d.id,
    name: d.kind === 'repo' ? d.name : d.id,
    kind: d.kind,
    url: d.url,
    launchedAt: d.launchedAt,
    matchedTerms: d.matchedTerms,
    match: { text: best.title, url: best.sourceUrl, source: best.source === 'show_hn' ? 'Hacker News' : best.source === 'named' ? 'You named it' : 'GitHub' },
    ...launchAndVisibility(d),
    claim: decideStatus(signals, ctx.today),
  };
  return { peer, failures };
}

/** App peers need no network: App Store search already gave their version dates (R20, R5.5). */
export function appPeer(app: AppRecord, terms: readonly string[], today: string): Peer {
  return {
    id: `app:${app.id}`,
    name: app.name,
    kind: 'app',
    url: app.url,
    launchedAt: app.releasedAt,
    matchedTerms: [...terms].sort(),
    match: { text: `${app.name} by ${app.developer}`, url: app.url, source: 'App Store' },
    launch: { channel: 'app_store', date: app.releasedAt, url: app.url },
    visibility: { appRating: app.rating, appReviews: app.reviews },
    appSearchOnly: true,
    claim: decideStatus({ kind: 'app', app: { url: app.url, listedToday: true, lastVersion: app.lastVersionAt, knownFromOtherSource: false } }, today),
  };
}

export async function relevanceStep(
  idea: string,
  items: Array<{ id: string; text: string; matchedTerms: string[] }>,
  budgetUsd: number,
  { ai }: StepDeps,
  field?: string,
): Promise<RelevanceOut> {
  const meter = new CostMeter(budgetUsd);
  const r = await classifyRelevance(idea, items, ai, meter, field);
  return { verdicts: Object.fromEntries(r.verdicts), usedAi: r.usedAi, error: r.error, cost: costOf(meter) };
}

/** Price and page facts of a living peer, reading each page once (R2.4, R22.1b). */
export async function readStep(target: { id: string; kind: 'site' | 'app'; app?: AppRecord }, budgetUsd: number, { ctx, ai }: StepDeps): Promise<ReadOut> {
  const meter = new CostMeter(budgetUsd);
  const deps = ai ? { client: ai, meter } : null;
  const reader = createPageReader(ctx);
  const out: ReadOut = { rejected: [], cost: { neurons: 0, usd: 0 }, failures: [] };
  try {
    if (target.kind === 'app' && target.app) {
      const a = target.app;
      out.price = await findAppPrice(a, reader, deps);
      const r = await extractPageFacts({ url: a.url, via: 'app_store_description', title: a.name, text: a.description }, deps);
      out.facts = r.facts;
      out.rejected.push(...r.rejectedQuotes.map((q) => ({ ...q, url: a.url })));
    } else {
      out.price = await findSitePrice(`https://${target.id}/`, reader, {}, deps);
      const page = await reader.read(`https://${target.id}/`);
      if (isPageRead(page)) {
        const r = await extractPageFacts({ ...page, via: page.via }, deps);
        out.facts = r.facts;
        out.rejected.push(...r.rejectedQuotes.map((q) => ({ ...q, url: page.url })));
      }
    }
  } catch (e) {
    out.failures.push(failureOf(e, 'pages'));
  }
  out.cost = costOf(meter);
  return out;
}

/** A closed peer's last live capture: what it promised and charged before it died (R22.3). */
export async function ghostStep(target: { id: string; timestamp: string }, budgetUsd: number, { ctx, ai }: StepDeps): Promise<ReadOut> {
  const meter = new CostMeter(budgetUsd);
  const deps = ai ? { client: ai, meter } : null;
  const reader = createPageReader(ctx);
  const out: ReadOut = { rejected: [], cost: { neurons: 0, usd: 0 }, failures: [] };
  try {
    const home = await reader.readArchived(`https://${target.id}/`, target.timestamp);
    if (!isPageRead(home)) return out;
    const r = await extractPageFacts({ ...home, via: 'wayback' }, deps);
    out.facts = r.facts;
    out.rejected.push(...r.rejectedQuotes.map((q) => ({ ...q, url: home.url })));
    await ctx.sleep(1500); // Wayback pace (NF-Fuentes)
    const pricing = await reader.readArchived(`https://${target.id}/pricing`, target.timestamp);
    const text = [home.text, isPageRead(pricing) ? pricing.text : ''].join(' \n ');
    const s = summarizePrices(text);
    const src = isPageRead(pricing) && summarizePrices(pricing.text).entry ? pricing.url : home.url;
    out.price = s.entry
      ? { model: s.model, entry: s.entry, mentions: s.mentions.slice(0, 6), source: { url: src, via: 'wayback', step: 'last_capture', by: 'patterns' }, tried: [{ step: 'last_capture', url: src, outcome: `price ${s.entry.amount}` }], status: 'found' }
      : { model: s.model, mentions: s.mentions.slice(0, 6), source: { url: home.url, via: 'wayback', step: 'last_capture' }, tried: [{ step: 'last_capture', url: home.url, outcome: 'no price' }], status: s.model === 'free' ? 'free_only' : 'not_public' };
  } catch (e) {
    out.failures.push(failureOf(e, 'wayback'));
  }
  out.cost = costOf(meter);
  return out;
}

/**
 * The user's own site (R2.1–R2.4): the home, up to 3 pages about the product and the pricing page;
 * its App Store listing when the site links to one. Facts, price, traits, a profile and a suggested idea.
 * About 15 outbound requests, so it fits one Worker invocation.
 */
export async function userStep(url: string, budgetUsd: number, { ctx, ai }: StepDeps): Promise<UserOut> {
  const meter = new CostMeter(budgetUsd);
  const deps = ai ? { client: ai, meter } : null;
  const reader = createPageReader(ctx);
  const home = await reader.read(url);
  if (!isPageRead(home)) return { url, error: `We couldn't read that page (${home.reason.replace('_', ' ')}). Describe it in a sentence instead.`, rejected: [], cost: costOf(meter) };

  const pages: PageRead[] = [home];
  for (const link of productLinks(home)) {
    const r = await reader.read(link, { allowWayback: false });
    if (isPageRead(r) && r.text.length > 200) pages.push(r);
  }
  const price = await findSitePrice(url, reader, {}, deps).catch(() => undefined);
  // The plans page, for the profile (the price finder stops at the home when it finds a price there).
  for (const link of pricingLinks(home).slice(0, 1)) {
    if (pages.some((p) => p.requestedUrl === link)) continue;
    const r = await reader.read(link, { allowWayback: false });
    if (isPageRead(r)) pages.push(r);
  }

  const links = storeLinks(pages.flatMap((p) => p.links));
  let record: AppRecord | undefined;
  let store = '';
  for (const id of links.appStore.slice(0, 1)) {
    for (const st of DEFAULT_STORES) {
      record = (await lookupApps([id], ctx, st).catch(() => new Map<number, AppRecord>())).get(id);
      if (record) {
        store = st;
        break;
      }
    }
  }

  const r = await extractPageFacts({ ...home, via: home.via }, deps).catch(() => null);
  const forProfile = pages.map((p) => ({ url: p.url, text: [p.title, p.description, p.h1, p.mainText || p.text].filter(Boolean).join(' \n ') }));
  if (record) forProfile.push({ url: record.url, text: `${record.name}. ${record.description}` });
  const prof = deps ? await extractProfile(forProfile, deps).catch(() => null) : null;
  const own = forProfile.map((p) => p.text).join(' \n ');
  const appPrice = !price?.entry && record ? await findAppPrice(record, reader, deps).catch(() => undefined) : undefined;
  return {
    url,
    facts: r?.facts,
    price: appPrice?.entry ? appPrice : price,
    traits: detectTraits(own, record?.languages ?? []),
    idea: prof?.profile.idea ? { text: prof.profile.idea.value, quote: prof.profile.idea.quote } : undefined,
    competitors: prof?.profile.competitors.length ? prof.profile.competitors.map((c) => ({ name: c.value, quote: c.quote })) : undefined,
    profile: prof?.profile,
    app: record
      ? { id: record.id, name: record.name, url: record.url, store, rating: record.rating, ratings: record.reviews, releasedAt: record.releasedAt, lastVersionAt: record.lastVersionAt, languages: record.languages, contentRating: record.contentRating, genre: record.genre, downloadPrice: record.downloadPrice, currency: record.currency }
      : undefined,
    googlePlay: links.googlePlay.length ? links.googlePlay : undefined,
    page: { url: home.url, via: home.via, title: home.title, description: home.description, h1: home.h1 },
    error: r ? undefined : 'Facts could not be extracted.',
    rejected: [...(r?.rejectedQuotes ?? []).map((q) => ({ ...q, url: home.url })), ...(prof?.rejected ?? []).map((q) => ({ ...q, url: home.url }))],
    cost: costOf(meter),
  };
}

export interface VelocityOut {
  sample?: VelocitySample;
  failures: StepFailure[];
}

/** Review pace of one app in one store (growth-signals G1): up to 10 RSS pages, about 15 s. */
export async function velocityStep(appId: number, store: string, { ctx }: StepDeps): Promise<VelocityOut> {
  const since = new Date(Date.parse(ctx.today) - 730 * 86_400_000).toISOString().slice(0, 10);
  try {
    const h = await fetchReviewHistory(appId, store, since, ctx);
    return { sample: toSample(appId, store, h.dates, since, h.covered, reviewsUrl(appId, store)), failures: [] };
  } catch (e) {
    return { failures: [{ source: 'itunes', reason: reasonOf(e) }] };
  }
}

/**
 * Growth for a site (growth-signals, web): Hacker News stories linking to its domain, per month, over the
 * last 24 months. One request. It measures attention on HN, not users or revenue.
 */
export async function linksStep(target: { peerId: string; domain: string }, { ctx }: StepDeps): Promise<VelocityOut> {
  const since = new Date(Date.parse(ctx.today) - 730 * 86_400_000).toISOString().slice(0, 10) as IsoDate;
  try {
    const h = await linkHistory(target.domain, since, ctx);
    return { sample: { ...toSample(0, 'hn', h.dates, since, h.complete, h.url), peerId: target.peerId, unit: 'hn_links' }, failures: [] };
  } catch (e) {
    return { failures: [{ source: 'show_hn', reason: reasonOf(e) }] };
  }
}

export interface AdTrailOut {
  signals: MarketingSignal[];
  /** Which parts ran: the live site, the Wayback index. */
  checked: { site: boolean; wayback: boolean };
  failures: StepFailure[];
}

/**
 * Ad and attribution tags on a competitor's site today and in one capture per year, plus campaign
 * pages and UTM sources from the Wayback index (growth-signals G2, G3). About 6 requests, Wayback paced.
 */
export async function adTrailStep(target: { appId?: number; peerId?: string; site: string }, { ctx }: StepDeps): Promise<AdTrailOut> {
  const out: AdTrailOut = { signals: [], checked: { site: false, wayback: false }, failures: [] };
  const host = hostOf(target.site);
  if (!host) return out;
  const reader = createPageReader(ctx);
  const page = await reader.read(target.site, { allowWayback: false });
  const today = detectAdTags(isPageRead(page) ? page.html : '');
  if (isPageRead(page)) out.checked.site = true;
  else out.failures.push({ source: 'pages', reason: page.reason });
  const wb = createWaybackClient(ctx);
  try {
    // When did each tag first show up? One capture per year, oldest first.
    const stamps = await wb.yearly(host, 3);
    const seen = new Map<AdTag, { ts: string; quote: string }>();
    const before = new Map<AdTag, string>();
    let prev: string | undefined;
    for (const ts of stamps) {
      const html = await wb.html(host, ts);
      if (html === null) continue;
      for (const t of detectAdTags(html)) {
        if (seen.has(t.tag)) continue;
        seen.set(t.tag, { ts, quote: t.quote });
        // Not in the previous capture we read: it appeared between the two.
        if (prev) before.set(t.tag, prev);
      }
      prev = ts;
    }
    const iso = (ts: string) => `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;
    for (const [tag, v] of seen) {
      out.signals.push({ appId: target.appId ?? 0, peerId: target.peerId, kind: 'ad_tag', tag, label: AD_TAG_LABEL[tag], date: iso(v.ts), notBefore: before.get(tag) ? iso(before.get(tag)!) : undefined, url: `https://web.archive.org/web/${v.ts}/https://${host}/`, quote: v.quote, source: 'Wayback Machine' });
    }
    // Recent campaigns only (last 3 years): the question is how apps grow now.
    const recent = `${Number(ctx.today.slice(0, 4)) - 3}${ctx.today.slice(4)}`;
    for (const c of campaignPaths(await wb.paths(host), host).filter((x) => x.firstSeen >= recent)) {
      out.signals.push({ appId: target.appId ?? 0, peerId: target.peerId, kind: c.kind, label: c.label, date: c.firstSeen, url: c.url, source: 'Wayback Machine' });
    }
    out.checked.wayback = true;
  } catch (e) {
    out.failures.push({ source: 'wayback', reason: reasonOf(e) });
  }
  // Tags on the live site that no yearly capture had: dated by our own check today.
  for (const t of today) {
    if (out.signals.some((s) => s.kind === 'ad_tag' && s.tag === t.tag)) continue;
    out.signals.push({ appId: target.appId ?? 0, peerId: target.peerId, kind: 'ad_tag', tag: t.tag, label: AD_TAG_LABEL[t.tag], date: ctx.today, url: isPageRead(page) ? page.url : target.site, quote: t.quote, source: 'Idea Graveyard check' });
  }
  return out;
}

export interface CountsOut {
  /** Show HN posts per term; null when the count failed. */
  counts: Record<string, number | null>;
}

/** Show HN counts for the terms on the dig form, before the dig (one request each, no hits). */
export async function countsStep(terms: readonly string[], { ctx }: StepDeps): Promise<CountsOut> {
  const counts: Record<string, number | null> = {};
  for (const t of terms.slice(0, 8)) counts[t] = await countShowHn(t, ctx).catch(() => null);
  return { counts };
}

export interface FieldOut {
  card?: FieldCard;
  /** Show HN posts per proposed term (the code's check on the AI). */
  counts: Record<string, number | null>;
  error?: string;
  cost: StepCost;
}

/** The field card (R1.2), with every proposed term counted on Show HN. One AI call and up to 6 counts. */
export async function fieldStep(idea: string, pageText: string | undefined, budgetUsd: number, { ctx, ai }: StepDeps): Promise<FieldOut> {
  const meter = new CostMeter(budgetUsd);
  const r = await proposeField(idea, pageText, ai, meter);
  const counts: Record<string, number | null> = {};
  const count = async (t: string) => {
    if (!(t in counts)) counts[t] = await countShowHn(t, ctx).catch(() => null);
  };
  // The idea's own phrase is counted too: the code may drop it when it is too broad.
  for (const t of proposeTerms(idea, 1).filter((x) => x.split(' ').length >= 3)) await count(t);
  for (const t of r.card?.terms ?? []) await count(t.term);
  // Terms outside the useful range get one more AI call for replacements, which are counted the same way.
  const bad = (r.card?.terms ?? []).filter((t) => typeof counts[t.term] === 'number' && !inRange(counts[t.term] as number)).map((t) => ({ term: t.term, showHn: counts[t.term] as number }));
  if (r.card && bad.length) {
    const more = await refineTerms(idea, bad, ai, meter);
    for (const t of more) await count(t.term);
    r.card.terms = [...r.card.terms, ...more.filter((t) => !r.card!.terms.some((x) => x.term === t.term))].slice(0, 12);
  }
  if (r.card) {
    const closed = await proposeClosed(idea, r.card.what, ai, meter);
    r.card.known = checkKnown([...closed, ...r.card.known], 10);
  }
  return { card: r.card, counts, error: r.error, cost: costOf(meter) };
}
