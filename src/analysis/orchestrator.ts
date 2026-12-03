/**
 * Runs an analysis step by step and assembles the saved analysis the report is built from.
 * The same orchestration runs in the CLI (steps called directly) and in the browser (steps
 * called through the Worker API), so both produce the same result. No I/O of its own.
 */
import { buildAnalysis } from '../core/analysis';
import { hostOf, isNotAProduct, isProhibited, registrableDomain } from '../core/hosts';
import type { SourceReport } from '../core/coverage';
import { groupCandidates, type Candidate } from '../core/discovery';
import type { ListedApp, PageFacts, ProductProfile } from '../core/facts';
import type { SlimApp } from '../core/appNiche';
import type { ReviewSample } from '../core/complaints';
import type { AppSearchSummary, SavedAnalysis } from '../core/report';
import { appPhrases, audienceTest, fold, proposeTerms, topicStems } from '../core/terms';
import { knownLookup, pickTerms } from '../core/fieldTerms';
import { detectTraits, type Traits } from '../core/appTraits';
import { extractPrices } from '../core/prices';
import type { IsoDate, Peer } from '../core/types';
import { DEFAULT_STORES, mergeStores, type AppRecord } from '../sources/itunes';
import type { PriceFinding } from '../sources/pricing';
import type { AdTrailOut, AppsOut, ChartsOut, CountsOut, FieldOut, NamedOut, ReadOut, RelevanceOut, ReviewsOut, SearchOut, StepFailure, UserOut, VelocityOut } from './steps';
import type { GrowthCoverage, MarketingSignal } from '../core/adtrail';
import type { VelocitySample } from '../core/velocity';
import type { ChartSnapshot } from '../sources/charts';
import { appPeer, isSiteLike } from './steps';

export interface Steps {
  search(term: string, apps: boolean): Promise<SearchOut>;
  check(draft: ReturnType<typeof groupCandidates>['peers'][number]): Promise<{ peer: Peer; failures: StepFailure[] }>;
  /** `field`: the field card in words (what, buyer, alternatives), so the AI also says who is an alternative. */
  relevance(idea: string, items: Array<{ id: string; text: string; matchedTerms: string[] }>, budgetUsd: number, field?: string): Promise<RelevanceOut>;
  /** The field card before a dig: AI-proposed terms, each counted on Show HN. */
  field(idea: string, pageText: string | undefined, budgetUsd: number): Promise<FieldOut>;
  read(target: { id: string; kind: 'site' | 'app'; app?: AppRecord }, budgetUsd: number): Promise<ReadOut>;
  ghost(target: { id: string; timestamp: string }, budgetUsd: number): Promise<ReadOut>;
  user(url: string, budgetUsd: number): Promise<UserOut>;
  apps(phrases: string[], store: string, seeds: string[]): Promise<AppsOut>;
  reviews(appIds: number[], stores: string[]): Promise<ReviewsOut>;
  charts(store: string, genreIds: string[]): Promise<ChartsOut>;
  velocity(appId: number, store: string): Promise<VelocityOut>;
  adTrail(target: { appId?: number; peerId?: string; site: string }): Promise<AdTrailOut>;
  /** Competitors the user named, for the web (named-competitors). */
  named(seeds: string[], suggested?: boolean): Promise<NamedOut>;
  /** HN stories linking to a site, per month (growth for sites). */
  links(target: { peerId: string; domain: string }): Promise<VelocityOut>;
  /** Show HN counts per term, for the form before a dig. */
  counts(terms: string[]): Promise<CountsOut>;
}

export type Stage = 'search' | 'apps' | 'check' | 'relevance' | 'read' | 'ghost' | 'user' | 'reviews' | 'growth' | 'done';

export interface Progress {
  stage: Stage;
  done: number;
  total: number;
  /** Peer or term being worked on. */
  current?: string;
  /** For the live screen: one line per source as it is used. */
  sources: Record<StepFailure['source'], { calls: number; failed: number }>;
}

/** Facts given by the user instead of a public page (R2.7 form, R2.8 coding agent, R2.9 pitch deck). */
export interface ProvidedProduct {
  label: 'your page' | 'your pitch deck' | 'your self-reported data';
  /** The page the facts were read from, when the user gave a URL and we read it before the dig. */
  url?: string;
  facts?: PageFacts;
  /** Same trait patterns as the apps (appTraits), so you are compared like for like. */
  traits?: Traits;
  price?: { model: PriceFinding['model']; entry?: PriceFinding['entry']; mentions?: PriceFinding['entry'][]; source?: { url: string } };
  profile?: ProductProfile;
  app?: ListedApp;
  googlePlay?: string[];
}

export interface RunOptions {
  idea: string;
  terms: string[];
  apps?: boolean;
  aiCapUsd?: number;
  priceLimit?: number;
  goneLimit?: number;
  userUrl?: string;
  provided?: ProvidedProduct;
  /** App Store storefronts (default us, mx, es, br) and phrases (default `appPhrases(idea)`). */
  stores?: string[];
  appPhrases?: string[];
  /** The field card the terms came from (shown in How we know; its words guide the relevance call). */
  field?: SavedAnalysis['field'];
  /** Competitor names from the user or the deck, searched by name (app-niche Req 1.3). */
  seeds?: string[];
  today: IsoDate;
  /** Wait between Wayback-heavy steps (NF-Fuentes: 1.5 s). The local Wayback client paces itself, so 0 is fine there. */
  paceMs?: number;
  sleep: (ms: number) => Promise<void>;
  onUpdate?: (partial: SavedAnalysis, progress: Progress) => void;
  /** Review pace and ad signals of the top apps; without `apps`, HN links and ad signals of the top sites. Default on. */
  growth?: boolean;
}

export const MAX_APP_PEERS = 40;
const RELEVANCE_BATCH = 60;
/** Relevance batches in flight at once: 2 halves the wait and stays well under the Worker's rate limit. */
const RELEVANCE_PARALLEL = 2;
const MAX_APP_CANDIDATES = 240;
const REVIEW_APPS = 10;
export const GROWTH_APPS = 10;

/**
 * Apps for the growth signals (growth-signals G1): the 6 most-rated same-idea apps, then up to 4
 * launched in the last 3 years, by ratings. The site is the developer's (sellerUrl), never Apple's.
 */
export function growthTargets(peers: readonly Peer[], apps: Readonly<Record<string, Pick<AppRecord, 'id' | 'name' | 'developer' | 'sellerUrl' | 'reviews' | 'releasedAt' | 'byStore'>>>, today: IsoDate, max = GROWTH_APPS): Array<{ appId: number; name: string; developer: string; site?: string }> {
  const ratings = (a: { reviews?: number; byStore?: Record<string, { ratings?: number }> }) => Math.max(a.reviews ?? 0, ...Object.values(a.byStore ?? {}).map((x) => x.ratings ?? 0));
  const same = peers
    .filter((p) => p.kind === 'app' && p.relevance === 'same_idea' && !p.isUserProduct && apps[p.id])
    .map((p) => apps[p.id])
    .sort((a, b) => ratings(b) - ratings(a) || a.id - b.id);
  const cutoff = `${Number(today.slice(0, 4)) - 3}${today.slice(4)}`;
  const top = same.slice(0, 6);
  const recent = same.filter((a) => !top.includes(a) && (a.releasedAt ?? '') >= cutoff).slice(0, Math.max(0, max - top.length));
  return [...top, ...recent].map((a) => {
    const host = a.sellerUrl ? hostOf(a.sellerUrl) : null;
    const site = host && !host.endsWith('apple.com') && !isProhibited(host) ? a.sellerUrl : undefined;
    return { appId: a.id, name: a.name, developer: a.developer, site };
  });
}

/** Sites for the web growth signals: the living same-idea sites you named, then the ones with most HN points, up to 8. */
export function webGrowthTargets(peers: readonly Peer[], namedIds: ReadonlySet<string>, max = 8): Array<{ peerId: string; name: string; domain: string }> {
  const pts = (p: Peer) => p.visibility?.hnPoints ?? 0;
  return peers
    .filter((p) => p.kind === 'site' && p.claim.status === 'active' && p.relevance === 'same_idea' && !p.isUserProduct)
    .sort((a, b) => Number(namedIds.has(b.id)) - Number(namedIds.has(a.id)) || pts(b) - pts(a) || a.id.localeCompare(b.id))
    .slice(0, max)
    .map((p) => ({ peerId: p.id, name: p.name, domain: p.id }));
}

export interface GrowthRun {
  peers: readonly Peer[];
  apps: Readonly<Record<string, Pick<AppRecord, 'id' | 'name' | 'developer' | 'sellerUrl' | 'reviews' | 'releasedAt' | 'byStore'>>>;
  withApps: boolean;
  store: string;
  namedIds: ReadonlySet<string>;
  today: IsoDate;
  paceMs?: number;
  sleep: (ms: number) => Promise<void>;
  onProgress?: (p: { done: number; total: number; current?: string }) => void;
  used?: (source: StepFailure['source'], failed?: boolean) => void;
}

/**
 * How they grow (growth-signals): review pace and ad trail of the top apps, or, without the App Store, HN
 * links and ad trail of the top sites. Part of a dig, or run later on a finished live case ("Measure how
 * they grow"). One source that fails for one product is a coverage gap, never the end.
 */
export async function measureGrowth(steps: Steps, g: GrowthRun): Promise<{ velocity: VelocitySample[]; marketing: MarketingSignal[]; growthCoverage: GrowthCoverage[] }> {
  const velocity: VelocitySample[] = [];
  const marketing: MarketingSignal[] = [];
  const growthCoverage: GrowthCoverage[] = [];
  const used = g.used ?? (() => undefined);
  const prog = { done: 0, total: 0, current: undefined as string | undefined };
  const tick = (current?: string, step = 0) => {
    prog.done += step;
    prog.current = current;
    g.onProgress?.({ ...prog });
  };
  if (g.withApps) {
    const targets = growthTargets(g.peers, g.apps, g.today);
    prog.total = targets.length * 2;
    tick();
    let paceFailed: string | undefined;
    for (const t of targets) {
      tick(t.name);
      // One app whose review feed cannot be read is a gap, not the end of the dig.
      const v = await steps.velocity(t.appId, g.store).catch((e: Error) => ({ sample: undefined, failures: [{ source: 'itunes' as const, reason: `${t.name}: ${e.message}` }] }));
      used('itunes', v.failures.length > 0);
      if (v.sample) velocity.push(v.sample);
      else paceFailed = v.failures[0]?.reason;
      tick(t.name, 1);
    }
    growthCoverage.push(paceFailed && !velocity.length ? { source: 'review_pace', state: 'failed', reason: paceFailed } : { source: 'review_pace', state: 'checked', apps: velocity.length });
    const sites = new Set<string>();
    let tagSites = 0;
    let waybackSites = 0;
    let trailFailed: string | undefined;
    for (const t of targets) {
      tick(t.name);
      const host = t.site ? hostOf(t.site) : null;
      if (t.site && host && !sites.has(host)) {
        sites.add(host);
        if (g.paceMs) await g.sleep(g.paceMs);
        const r = await steps.adTrail({ appId: t.appId, site: t.site }).catch((e: Error) => ({ signals: [], checked: { site: false, wayback: false }, failures: [{ source: 'wayback' as const, reason: `${t.name}: ${e.message}` }] }));
        used('wayback', r.failures.some((f) => f.source === 'wayback'));
        marketing.push(...r.signals);
        if (r.checked.site) tagSites++;
        if (r.checked.wayback) waybackSites++;
        trailFailed ??= r.failures.find((f) => f.source === 'wayback')?.reason;
      }
      tick(t.name, 1);
    }
    growthCoverage.push({ source: 'ad_tags', state: sites.size ? 'checked' : 'skipped', apps: tagSites, reason: sites.size ? `${tagSites} of ${sites.size} developer sites read` : 'no developer sites listed' });
    growthCoverage.push(trailFailed && !waybackSites ? { source: 'wayback_paths', state: 'failed', reason: trailFailed } : { source: 'wayback_paths', state: sites.size ? 'checked' : 'skipped', apps: waybackSites });
    return { velocity, marketing, growthCoverage };
  }
  // Without the App Store: HN stories linking to each site per month, and dated ad tags and campaign pages
  // on the site. Named competitors first, then the same-idea sites HN readers noticed most.
  const targets = webGrowthTargets(g.peers, g.namedIds);
  prog.total = targets.length * 2;
  tick();
  let linksFailed: string | undefined;
  for (const t of targets) {
    tick(t.name);
    const v = await steps.links({ peerId: t.peerId, domain: t.domain }).catch((e: Error) => ({ sample: undefined, failures: [{ source: 'show_hn' as const, reason: `${t.name}: ${e.message}` }] }));
    used('show_hn', v.failures.length > 0);
    if (v.sample) velocity.push(v.sample);
    else linksFailed = v.failures[0]?.reason;
    tick(t.name, 1);
  }
  growthCoverage.push(linksFailed && !velocity.length ? { source: 'hn_links', state: 'failed', reason: linksFailed } : { source: 'hn_links', state: targets.length ? 'checked' : 'skipped', apps: velocity.length, reason: targets.length ? undefined : 'no living same-idea sites' });
  let tagSites = 0;
  let waybackSites = 0;
  let trailFailed: string | undefined;
  for (const t of targets) {
    tick(t.name);
    if (g.paceMs) await g.sleep(g.paceMs);
    const r = await steps.adTrail({ peerId: t.peerId, site: `https://${t.domain}/` }).catch((e: Error) => ({ signals: [], checked: { site: false, wayback: false }, failures: [{ source: 'wayback' as const, reason: `${t.name}: ${e.message}` }] }));
    used('wayback', r.failures.some((f) => f.source === 'wayback'));
    marketing.push(...r.signals);
    if (r.checked.site) tagSites++;
    if (r.checked.wayback) waybackSites++;
    trailFailed ??= r.failures.find((f) => f.source === 'wayback')?.reason;
    tick(t.name, 1);
  }
  growthCoverage.push({ source: 'ad_tags', state: targets.length ? 'checked' : 'skipped', apps: tagSites, reason: targets.length ? `${tagSites} of ${targets.length} sites read` : 'no living same-idea sites' });
  growthCoverage.push(trailFailed && !waybackSites ? { source: 'wayback_paths', state: 'failed', reason: trailFailed } : { source: 'wayback_paths', state: targets.length ? 'checked' : 'skipped', apps: waybackSites });
  return { velocity, marketing, growthCoverage };
}

/** Growth for a finished analysis (the live case's "Measure how they grow"): same stage, saved fields replaced. */
export async function addGrowth(steps: Steps, a: SavedAnalysis, o: { today: IsoDate; paceMs?: number; sleep: (ms: number) => Promise<void>; onProgress?: GrowthRun['onProgress'] }): Promise<SavedAnalysis> {
  const g = await measureGrowth(steps, {
    peers: a.peers,
    apps: (a.apps ?? {}) as unknown as GrowthRun['apps'],
    withApps: Boolean(a.appSearch),
    store: a.appSearch?.stores[0] ?? 'us',
    namedIds: new Set((a.named ?? []).flatMap((n) => (n.peerId ? [n.peerId] : []))),
    today: o.today,
    paceMs: o.paceMs,
    sleep: o.sleep,
    onProgress: o.onProgress,
  });
  return { ...a, velocity: g.velocity, marketing: g.marketing, growthCoverage: g.growthCoverage };
}

/**
 * Terms and the saved field card from the AI's proposal (R1.2): the idea's own 3–4 word phrase first, then
 * the proposed terms that have Show HN posts, at most 6. Without a card, the words of the idea.
 */
export function fieldTerms(idea: string, out?: FieldOut): { terms: string[]; field?: SavedAnalysis['field'] } {
  const card = out?.card;
  if (!card) return { terms: proposeTerms(idea, 4) };
  const own = proposeTerms(idea, 1).filter((t) => t.split(' ').length >= 3);
  const picked = pickTerms(own, card.terms.map((t) => t.term), out!.counts);
  return {
    terms: picked.terms,
    field: { what: card.what, buyer: card.buyer, alternatives: card.alternatives, terms: card.terms.map((t) => ({ ...t, showHn: out!.counts[t.term] ?? null })), dropped: picked.dropped, known: card.known ?? [], by: 'ai' },
  };
}

export async function runAnalysis(steps: Steps, o: RunOptions): Promise<SavedAnalysis> {
  const cap = o.aiCapUsd ?? 0.25;
  let spentUsd = 0;
  let neurons = 0;
  const budget = () => Math.max(0, cap - spentUsd);
  const charge = (c: { usd: number; neurons: number }) => {
    spentUsd += c.usd;
    neurons += c.neurons;
  };

  const failures = new Map<StepFailure['source'], { reason: string; peers: number }>();
  const fail = (f: StepFailure, peers = 0) => {
    const prev = failures.get(f.source);
    failures.set(f.source, { reason: prev?.reason ?? f.reason, peers: (prev?.peers ?? 0) + peers });
  };
  const progress: Progress = { stage: 'search', done: 0, total: o.terms.length, sources: {} as Progress['sources'] };
  const used = (source: StepFailure['source'], failed = false) => {
    const s = (progress.sources[source] ??= { calls: 0, failed: 0 });
    s.calls++;
    if (failed) s.failed++;
  };

  const terms: SavedAnalysis['terms'] = [];
  const candidates: Candidate[] = [];
  const appsById = new Map<number, { app: AppRecord; terms: Set<string> }>();
  const peers: Peer[] = [];
  const prices: Record<string, PriceFinding> = {};
  const facts: Record<string, PageFacts> = {};
  const apps: Record<string, AppRecord> = {};
  const rejected: NonNullable<NonNullable<SavedAnalysis['ai']>['rejected']> = [];
  const usedFor = new Set<string>();
  const aiErrors: string[] = [];
  let userProduct: SavedAnalysis['userProduct'];
  let named: SavedAnalysis['named'];
  let suggestedFound: NamedOut['found'] = [];
  const suggestedBy = new Map<string, string>();
  const namedBy = new Map<string, string>();
  let appSearch: AppSearchSummary | undefined;
  const appVerdicts = new Map<string, RelevanceOut['verdicts'][string]>();
  const reviews: ReviewSample[] = [];
  const charts: ChartSnapshot[] = [];
  const velocity: VelocitySample[] = [];
  const marketing: MarketingSignal[] = [];
  const growthCoverage: GrowthCoverage[] = [];

  // R2.2: your own site or app can turn up in the search; it is "your product", never a peer in the base rate.
  const yourDomain = (() => {
    const h = hostOf(o.provided?.url || o.userUrl || '');
    return h ? registrableDomain(h) : undefined;
  })();
  const markYou = () => {
    const appId = o.provided?.app?.id ?? userProduct?.app?.id;
    for (const p of peers) {
      const h = p.kind === 'site' ? hostOf(p.url) : null;
      if ((appId && p.id === `app:${appId}`) || (yourDomain && h && registrableDomain(h) === yourDomain)) p.isUserProduct = true;
    }
  };
  const snapshot = (): SavedAnalysis => {
    markYou();
    const sources: SourceReport[] = [...new Set<SourceReport['source']>(['show_hn', 'github', 'wayback', 'http', 'dns', ...(o.apps ? (['itunes'] as const) : []), 'pages', 'ai'])].map((source) => {
      const f = failures.get(source as StepFailure['source']);
      return f ? { source, state: 'failed', reason: f.reason, peersAffected: f.peers || undefined } : { source, state: 'checked' };
    });
    const a = buildAnalysis({ peers, analyzedAt: o.today, sources, aiCostUsd: spentUsd, aiCapUsd: cap });
    return {
      idea: o.idea,
      generatedAt: new Date().toISOString(),
      terms,
      ...a,
      prices,
      facts,
      userProduct,
      ai: { usedFor: [...usedFor], costUsd: spentUsd, neurons, capUsd: cap, skipped: 0, errors: aiErrors, rejected },
      apps: Object.fromEntries(
        Object.entries(apps).map(([id, a]): [string, SlimApp] => [
          id,
          { id: a.id, name: a.name, developer: a.developer, url: a.url, sellerUrl: a.sellerUrl, rating: a.rating, reviews: a.reviews, releasedAt: a.releasedAt, lastVersionAt: a.lastVersionAt, genre: a.genre, languages: a.languages, contentRating: a.contentRating, byStore: a.byStore, genreIds: a.genreIds, traits: detectTraits(`${a.name}. ${a.description}`, a.languages ?? []), downloadPrice: a.downloadPrice, currency: a.currency, descPrices: extractPrices(a.description, 4), description: a.description.slice(0, 2000) },
        ]),
      ),
      reviews,
      appSearch,
      named,
      field: o.field ? { ...o.field, knownFound: suggestedFound.map((f) => ({ ...f, peerId: [...suggestedBy].find(([, t]) => t === f.name)?.[0] })) } : undefined,
      charts,
      velocity,
      marketing,
      growthCoverage,
    } as SavedAnalysis;
  };
  const emit = () => o.onUpdate?.(snapshot(), { ...progress, sources: { ...progress.sources } });

  // 1. Search every term (Show HN, GitHub, App Store).
  for (const [i, term] of o.terms.entries()) {
    progress.current = term;
    // App Store discovery is its own stage now (niche phrases × stores); search covers Show HN and GitHub.
    const r = await steps.search(term, false);
    used('show_hn', r.failures.some((f) => f.source === 'show_hn'));
    used('github', r.failures.some((f) => f.source === 'github'));
    r.failures.forEach((f) => fail(f));
    terms.push({ term, showHnTotal: r.showHnTotal, githubTotal: r.githubTotal, appStoreTotal: r.appStoreTotal, tooBroad: r.tooBroad });
    candidates.push(...r.candidates);
    for (const app of r.apps) {
      const e = appsById.get(app.id) ?? { app, terms: new Set<string>() };
      e.terms.add(term);
      appsById.set(app.id, e);
    }
    progress.done = i + 1;
    emit();
  }

  // 1a. Competitors the user named, on the web: sites as given; names when there is no App Store search
  // (with it, names go to the store search below). Always kept past the 40-peer cap and counted.
  const webSeeds = (o.seeds ?? []).filter((x) => !o.apps || isSiteLike(x)).slice(0, 5);
  if (webSeeds.length) {
    progress.current = 'competitors you named';
    const r = await steps.named(webSeeds);
    used('show_hn', r.failures.length > 0);
    r.failures.forEach((f) => fail(f));
    candidates.push(...r.candidates);
    named = r.found;
    emit();
  }

  // 1a'. Known attempts the AI named (field card), alive or closed: found and checked like named competitors,
  // shown with their evidence, never counted in the rate. Your own product and names you gave are skipped.
  const yours = (x: string) => Boolean(yourDomain && x.toLowerCase().includes(yourDomain.split('.')[0]));
  const known = (o.field?.known ?? []).map((k) => knownLookup(k, isNotAProduct)).filter((x) => !yours(x) && !(o.seeds ?? []).some((s) => s.toLowerCase() === x.toLowerCase())).filter((x, i, all) => all.indexOf(x) === i).slice(0, 8);
  if (known.length && !o.apps) {
    progress.current = 'known attempts the AI named';
    const r = await steps.named(known, true);
    used('show_hn', r.failures.length > 0);
    r.failures.forEach((f) => fail(f));
    candidates.push(...r.candidates);
    suggestedFound = r.found;
    emit();
  }

  // 1b. App Store niche (app-niche Req 1): phrases × stores, seeds, relevance BEFORE the cap.
  if (o.apps) {
    const stores = (o.stores?.length ? o.stores : [...DEFAULT_STORES]).slice(0, 4);
    const phrases = (o.appPhrases?.length ? o.appPhrases : appPhrases(o.idea)).slice(0, 8);
    const seeds = (o.seeds ?? []).slice(0, 5);
    Object.assign(progress, { stage: 'apps', done: 0, total: stores.length });
    const results: AppsOut[] = [];
    for (const store of stores) {
      progress.current = store;
      const r = await steps.apps(phrases, store, seeds);
      used('itunes', r.failures.length > 0);
      r.failures.forEach((f) => fail(f));
      results.push(r);
      progress.done++;
      emit();
    }
    const merged = mergeStores(results);
    const maxRatings = (a: AppRecord) => Math.max(a.reviews ?? 0, ...Object.values(a.byStore ?? {}).map((x) => x.ratings ?? 0));
    // Apps that never mention the topic are not judged (YouTube Kids, Bluey, ReelShort on Nov 9). Seeds always are.
    const stems = topicStems(o.idea);
    const onTopic = merged.filter((a) => a.matched?.some((m) => m.startsWith('seed:')) || !stems.length || stems.some((st) => fold(`${a.name} ${Object.values(a.byStore ?? {}).map((x) => x.name).join(' ')} ${a.description.slice(0, 600)}`).includes(st)));
    // Competitors the user named are always judged, however few ratings they have.
    const seeded = (a: AppRecord) => Number(Boolean(a.matched?.some((m) => m.startsWith('seed:'))));
    const candidatesForAi = onTopic.sort((a, b) => seeded(b) - seeded(a) || maxRatings(b) - maxRatings(a) || a.id - b.id).slice(0, MAX_APP_CANDIDATES);
    Object.assign(progress, { stage: 'apps', done: stores.length, total: stores.length, current: 'judging relevance' });
    emit();
    // Batches run RELEVANCE_PARALLEL at a time (each one took 50–140 s in turn on Nov 13); each gets its share of
    // what is left of the budget, so running them together never spends past the cap.
    const batches: AppRecord[][] = [];
    for (let i = 0; i < candidatesForAi.length; i += RELEVANCE_BATCH) batches.push(candidatesForAi.slice(i, i + RELEVANCE_BATCH));
    for (let i = 0; i < batches.length; i += RELEVANCE_PARALLEL) {
      const group = batches.slice(i, i + RELEVANCE_PARALLEL);
      const share = budget() / group.length;
      const results = await Promise.all(
        group.map((batch) =>
          steps.relevance(
            o.idea,
            batch.map((a) => ({ id: `app:${a.id}`, text: `${a.name} (${a.genre ?? 'app'}, by ${a.developer}): ${a.description.replace(/\s+/g, ' ').slice(0, 140)}`, matchedTerms: (a.matched ?? []).slice(0, 8) })),
            share,
          ),
        ),
      );
      for (const rel of results) {
        charge(rel.cost);
        used('ai', !rel.usedAi);
        if (rel.usedAi) usedFor.add('relevance');
        if (rel.error) aiErrors.push(`app relevance: ${rel.error}`);
        for (const [id, v] of Object.entries(rel.verdicts)) appVerdicts.set(id, v);
      }
    }
    // Deterministic guard on top of the AI: the idea's audience must appear in the listing.
    const forAudience = audienceTest(o.idea);
    if (forAudience) {
      for (const a of candidatesForAi) {
        const id = `app:${a.id}`;
        const v = appVerdicts.get(id);
        // Name and the top of the description: a long description of a general app says "family" somewhere.
        const text = `${a.name} ${Object.values(a.byStore ?? {}).map((x) => x.name).join(' ')} ${a.description.slice(0, 400)}`;
        if (v?.relevance === 'same_idea' && !forAudience(text)) appVerdicts.set(id, { relevance: 'adjacent', reason: 'Its listing never mentions the audience of the idea', by: 'terms' });
      }
    }
    // A competitor the user named is the user's call, not the AI's: for each name, the best-rated listing whose
    // name contains it counts as the same idea (Theo and Bible Bff were left out of the Biblicuentos case, Nov 13).
    // The AI's reading stays in the reason, so the record says who decided.
    // The name must match as whole words ("Theo: Prayer" yes, "TheoTown" no), and when the AI already took one
    // listing of that name as the same idea, nothing else is promoted (TheoTown, a city builder, got in on Nov 13).
    const named = new Map<string, AppRecord>();
    const satisfied = new Set<string>();
    for (const a of candidatesForAi) {
      for (const m of a.matched ?? []) {
        if (!m.startsWith('seed:')) continue;
        const name = m.slice(5);
        const words = fold(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').trim();
        if (!words || !new RegExp(`(^|[^a-z0-9])${words}($|[^a-z0-9])`).test(fold(`${a.name} ${Object.values(a.byStore ?? {}).map((x) => x.name).join(' ')}`))) continue;
        if (appVerdicts.get(`app:${a.id}`)?.relevance === 'same_idea') satisfied.add(name);
        const best = named.get(name);
        if (!best || maxRatings(a) > maxRatings(best)) named.set(name, a);
      }
    }
    for (const name of satisfied) named.delete(name);
    const namedIds = new Set([...named.values()].map((a) => a.id));
    for (const [name, a] of named) {
      const id = `app:${a.id}`;
      const v = appVerdicts.get(id);
      if (v?.relevance === 'same_idea') continue;
      appVerdicts.set(id, { relevance: 'same_idea', reason: `You named “${name}” as a competitor${v ? `; the AI read it as ${v.relevance === 'adjacent' ? 'adjacent' : 'unrelated'}${v.reason ? ` (${v.reason})` : ''}` : ''}`, by: 'terms' });
    }
    const rank = (a: AppRecord) => ({ same_idea: 0, adjacent: 1, unrelated: 2 })[appVerdicts.get(`app:${a.id}`)?.relevance ?? 'adjacent'];
    const keep = candidatesForAi
      .filter((a) => appVerdicts.get(`app:${a.id}`)?.relevance !== 'unrelated')
      // Named competitors first, so the cap never drops them.
      .sort((a, b) => Number(namedIds.has(b.id)) - Number(namedIds.has(a.id)) || rank(a) - rank(b) || maxRatings(b) - maxRatings(a) || a.id - b.id)
      .slice(0, MAX_APP_PEERS);
    for (const app of keep) {
      apps[`app:${app.id}`] = app;
      const p = appPeer(app, app.matched ?? [], o.today);
      const v = appVerdicts.get(p.id);
      if (v) Object.assign(p, { relevance: v.relevance, relevanceReason: v.reason, relevanceBy: v.by });
      peers.push(p);
    }
    appSearch = {
      phrases,
      stores,
      seeds,
      totals: Object.fromEntries(results.map((r) => [r.store, r.totals])),
      candidates: merged.length,
      offTopic: merged.length - onTopic.length,
      judged: candidatesForAi.length,
      unrelated: candidatesForAi.filter((a) => appVerdicts.get(`app:${a.id}`)?.relevance === 'unrelated').length,
      kept: keep.length,
    };
  }

  // 2. Group and check each peer.
  const grouped = groupCandidates(candidates);
  for (const d of grouped.peers) {
    const c = d.candidates.find((x) => x.source === 'named');
    if (c) namedBy.set(d.id, c.term);
    const s = d.candidates.find((x) => x.source === 'suggested');
    if (s && !c) suggestedBy.set(d.id, s.term);
  }
  if (named) named = named.map((n) => ({ ...n, peerId: [...namedBy].find(([, name]) => name === n.name)?.[0], note: n.note ?? ([...namedBy.values()].includes(n.name) ? undefined : 'it is not a product site we can check (for example a page on github.com)') }));
  const appEntries = [...appsById.values()]
    .sort((a, b) => b.terms.size - a.terms.size || (b.app.reviews ?? 0) - (a.app.reviews ?? 0) || a.app.id - b.app.id)
    .slice(0, Math.max(0, MAX_APP_PEERS - peers.length));
  for (const { app, terms: t } of appEntries) {
    if (apps[`app:${app.id}`]) continue;
    apps[`app:${app.id}`] = app;
    peers.push(appPeer(app, [...t], o.today));
  }
  Object.assign(progress, { stage: 'check', done: 0, total: grouped.peers.length });
  for (const d of grouped.peers) {
    progress.current = d.id;
    if (o.paceMs && d.kind === 'site') await o.sleep(o.paceMs);
    const r = await steps.check(d);
    if (d.kind === 'site') {
      used('dns', r.failures.some((f) => f.source === 'dns'));
      used('http');
      used('wayback', r.failures.some((f) => f.source === 'wayback'));
    }
    r.failures.forEach((f) => fail(f, 1));
    peers.push(r.peer);
    progress.done++;
    emit();
  }

  // 3. Relevance, one call for all peers.
  Object.assign(progress, { stage: 'relevance', done: 0, total: 1, current: undefined });
  emit();
  const toJudge = peers.filter((p) => !appVerdicts.has(p.id));
  const fieldText = o.field ? [o.field.what, o.field.buyer && `used by ${o.field.buyer}`, o.field.alternatives.length && `alternatives a buyer weighs: ${o.field.alternatives.join('; ')}`].filter(Boolean).join('. ') : undefined;
  const rel = await steps.relevance(o.idea, toJudge.slice(0, 80).map((p) => ({ id: p.id, text: p.match?.text ?? p.name, matchedTerms: [...p.matchedTerms] })), budget(), fieldText);
  charge(rel.cost);
  used('ai', !rel.usedAi);
  if (rel.usedAi) usedFor.add('relevance');
  if (rel.error) aiErrors.push(`relevance: ${rel.error}`);
  for (const p of toJudge) {
    const v = rel.verdicts[p.id];
    if (v) Object.assign(p, { relevance: v.relevance, relevanceReason: v.reason, relevanceBy: v.by, alternative: v.alternative });
    if (namedBy.has(p.id)) p.alternative = true;
    const sug = suggestedBy.get(p.id);
    if (sug) Object.assign(p, { suggestedByAi: true, relevanceReason: `Named by the AI as a known attempt (“${sug}”).${p.relevanceReason ? ` ${p.relevanceReason}` : ''}` });
    // A competitor you named is always counted; when the AI disagreed, the reason says so (same as apps).
    const name = namedBy.get(p.id);
    if (name && p.relevance !== 'same_idea') {
      Object.assign(p, { relevance: 'same_idea', relevanceReason: `You named “${name}” as a competitor${v ? `; the AI read it as ${v.relevance === 'adjacent' ? 'adjacent' : 'unrelated'}${v.reason ? ` (${v.reason})` : ''}` : ''}`, relevanceBy: 'terms' });
    } else if (name && v) Object.assign(p, { relevanceReason: `You named “${name}” as a competitor. ${v.reason ?? ''}`.trim() });
  }
  progress.done = 1;
  emit();

  const absorb = (id: string, r: ReadOut) => {
    charge(r.cost);
    if (r.price) prices[id] = r.price;
    if (r.facts) facts[id] = r.facts;
    if (r.price?.source?.by === 'ai') usedFor.add('prices');
    if (r.facts?.promise?.by === 'ai' || r.facts?.audience) usedFor.add('page_facts');
    rejected.push(...r.rejected.map((q) => ({ peerId: id, ...q })));
    r.failures.forEach((f) => fail(f, 1));
  };

  // 4. Read the living same-idea peers (sites and apps have separate quotas).
  const limit = o.priceLimit ?? 12;
  // Same idea first, then the alternatives a buyer weighs (field card), so "Where you stand" has their pages too.
  const active = [
    ...peers.filter((p) => p.claim.status === 'active' && p.kind !== 'repo' && p.relevance === 'same_idea'),
    ...peers.filter((p) => p.claim.status === 'active' && p.kind === 'site' && p.relevance !== 'same_idea' && p.alternative),
  ];
  const appsByReviews = active.filter((p) => p.kind === 'app').sort((a, b) => (apps[b.id]?.reviews ?? 0) - (apps[a.id]?.reviews ?? 0));
  // Apps: the 6 most-rated; their reviews (step 5b) say more than their pages, and each read takes a while.
  const toRead = [...active.filter((p) => p.kind === 'site').slice(0, limit), ...appsByReviews.slice(0, Math.min(limit, 6))];
  Object.assign(progress, { stage: 'read', done: 0, total: toRead.length });
  for (const p of toRead) {
    progress.current = p.id;
    // A seller site on a prohibited host is never sent: the app is read from its store text alone.
    const a = apps[p.id];
    const sellerHost = a?.sellerUrl ? hostOf(a.sellerUrl) : undefined;
    const app = a && sellerHost && isProhibited(sellerHost) ? { ...a, sellerUrl: undefined } : a;
    // One page that cannot be read is a gap in coverage, not the end of the dig.
    const r = await steps.read({ id: p.id, kind: p.kind === 'app' ? 'app' : 'site', app }, budget()).catch((e: Error) => {
      fail({ source: 'pages', reason: `${p.name}: ${e.message}` }, 1);
      return undefined;
    });
    used('pages', !r || r.failures.length > 0);
    if (r) absorb(p.id, r);
    progress.done++;
    emit();
  }

  // 5. Read the dead from their last live capture (R22.3).
  const gone = peers
    .filter((p) => p.kind === 'site' && (p.claim.status === 'closed' || p.claim.status === 'inactive') && p.relevance === 'same_idea')
    .map((p) => ({ p, ts: [...p.claim.evidence].reverse().find((e) => e.kind === 'snapshot')?.url.match(/\/web\/(\d{8,14})\//)?.[1] }))
    .filter((x): x is { p: Peer; ts: string } => Boolean(x.ts))
    .slice(0, o.goneLimit ?? 10);
  Object.assign(progress, { stage: 'ghost', done: 0, total: gone.length });
  for (const { p, ts } of gone) {
    progress.current = p.id;
    if (o.paceMs) await o.sleep(o.paceMs);
    const r = await steps.ghost({ id: p.id, timestamp: ts }, budget()).catch((e: Error) => {
      fail({ source: 'wayback', reason: `${p.name}: ${e.message}` }, 1);
      return undefined;
    });
    used('wayback', !r || r.failures.length > 0);
    if (r) absorb(p.id, r);
    progress.done++;
    emit();
  }

  // 5b. What users of the most-rated same-idea apps complain about (app-niche Req 4).
  const reviewApps = peers
    .filter((p) => p.kind === 'app' && p.relevance === 'same_idea' && apps[p.id])
    .sort((a, b) => (apps[b.id].reviews ?? 0) - (apps[a.id].reviews ?? 0) || a.id.localeCompare(b.id))
    .slice(0, REVIEW_APPS)
    .map((p) => apps[p.id].id);
  // 5c. Apple's charts for the genres of the same-idea apps (top grossing = what earns most there today).
  const sameApps = peers.filter((p) => p.kind === 'app' && p.relevance === 'same_idea' && apps[p.id]);
  if (sameApps.length) {
    const genreCount = new Map<string, number>();
    for (const p of sameApps) {
      const g = apps[p.id].genreIds?.[0];
      if (g) genreCount.set(g, (genreCount.get(g) ?? 0) + 1);
    }
    const genres = [...genreCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 2).map(([g]) => g);
    if (genres.length) {
      for (const store of (appSearch?.stores ?? ['us']).slice(0, 4)) {
        progress.current = `charts ${store}`;
        const r = await steps.charts(store, genres);
        used('itunes', r.failures.length > 0);
        r.failures.forEach((f) => fail(f));
        charts.push(...r.charts);
      }
    }
  }
  if (reviewApps.length) {
    const stores = (appSearch?.stores ?? ['us']).slice(0, 2);
    Object.assign(progress, { stage: 'reviews', done: 0, total: reviewApps.length, current: undefined });
    emit();
    // Two calls of up to 5 apps × 2 stores, so each Worker invocation stays near 20 requests.
    for (let i = 0; i < reviewApps.length; i += 5) {
      const r = await steps.reviews(reviewApps.slice(i, i + 5), stores);
      used('itunes', r.failures.length > 0);
      r.failures.forEach((f) => fail(f));
      reviews.push(...r.samples);
      progress.done = Math.min(reviewApps.length, i + 5);
      emit();
    }
  }

  // 5d–5e. How they grow: run as part of the dig unless asked not to (the web form measures it later, from the case).
  if (o.growth !== false) {
    const g = await measureGrowth(steps, {
      peers,
      apps,
      withApps: Boolean(o.apps),
      store: (appSearch?.stores ?? ['us'])[0],
      namedIds: new Set(namedBy.keys()),
      today: o.today,
      paceMs: o.paceMs,
      sleep: o.sleep,
      onProgress: (p) => {
        Object.assign(progress, { stage: 'growth', ...p });
        emit();
      },
      used,
    });
    velocity.push(...g.velocity);
    marketing.push(...g.marketing);
    growthCoverage.push(...g.growthCoverage);
  }

  // 6. The user's product: their page, or what they provided (deck, form, coding agent).
  if (o.provided) {
    userProduct = { ...o.provided, url: o.provided.url ?? '' };
  } else if (o.userUrl) {
    Object.assign(progress, { stage: 'user', done: 0, total: 1, current: o.userUrl });
    const u = await steps.user(o.userUrl, budget());
    charge(u.cost);
    rejected.push(...u.rejected.map((q) => ({ peerId: 'your-product', ...q })));
    userProduct = { url: u.page?.url ?? u.url, facts: u.facts, price: u.price, traits: u.traits, profile: u.profile, app: u.app, googlePlay: u.googlePlay, error: u.error, label: 'your page' };
  }

  if (rejected.length) aiErrors.push(`${rejected.length} AI ${rejected.length === 1 ? 'fact' : 'facts'} rejected: quote not found on the page`);
  Object.assign(progress, { stage: 'done', done: 1, total: 1, current: undefined });
  const final = snapshot();
  o.onUpdate?.(final, { ...progress });
  return final;
}
