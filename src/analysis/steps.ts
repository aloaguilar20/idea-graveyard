/**
 * The analysis as small, serializable steps. Each step does a few outbound requests, so it fits
 * one Worker invocation on the free plan (50 external subrequests per invocation, Cloudflare
 * limits page, checked Nov 9). The same functions run locally from the CLI.
 */
import { classifyRelevance, type RelevanceVerdict } from '../ai/relevance';
import { extractPageFacts, type RejectedQuote } from '../ai/facts';
import { CostMeter } from '../ai/meter';
import type { AiClient } from '../ai/client';
import type { Candidate, PeerDraft } from '../core/discovery';
import type { PageFacts } from '../core/facts';
import { summarizePrices } from '../core/prices';
import { decideStatus } from '../core/status';
import type { Peer, PeerSignals } from '../core/types';
import { SourceError, type SourceContext } from '../sources/context';
import { searchGithubRepos } from '../sources/github';
import { searchShowHn } from '../sources/hn';
import { searchApps, searchNiche, type AppRecord } from '../sources/itunes';
import { fetchReviews } from '../sources/reviews';
import { fetchChart, type ChartList, type ChartSnapshot } from '../sources/charts';
import type { ReviewSample } from '../core/complaints';
import { createPageReader, isPageRead } from '../sources/page';
import { findAppPrice, findSitePrice, type PriceFinding } from '../sources/pricing';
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
  }
  const best = d.candidates.find((c) => c.source === 'show_hn') ?? d.candidates[0];
  const peer: Peer = {
    id: d.id,
    name: d.kind === 'repo' ? d.name : d.id,
    kind: d.kind,
    url: d.url,
    launchedAt: d.launchedAt,
    matchedTerms: d.matchedTerms,
    match: { text: best.title, url: best.sourceUrl, source: best.source === 'show_hn' ? 'Hacker News' : 'GitHub' },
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
): Promise<RelevanceOut> {
  const meter = new CostMeter(budgetUsd);
  const r = await classifyRelevance(idea, items, ai, meter);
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

/** The user's own public page (R2.1–R2.3). */
export async function userStep(url: string, budgetUsd: number, { ctx, ai }: StepDeps): Promise<UserOut> {
  const meter = new CostMeter(budgetUsd);
  const deps = ai ? { client: ai, meter } : null;
  const reader = createPageReader(ctx);
  const page = await reader.read(url);
  if (!isPageRead(page)) return { url, error: `We couldn't read that page (${page.reason}).`, rejected: [], cost: costOf(meter) };
  const r = await extractPageFacts({ ...page, via: page.via }, deps).catch(() => null);
  const price = await findSitePrice(url, reader, {}, deps).catch(() => undefined);
  return {
    url,
    facts: r?.facts,
    price,
    error: r ? undefined : 'Facts could not be extracted.',
    rejected: (r?.rejectedQuotes ?? []).map((q) => ({ ...q, url: page.url })),
    cost: costOf(meter),
  };
}
