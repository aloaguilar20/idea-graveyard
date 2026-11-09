import { groupCandidates, type Candidate, type PeerDraft } from '../core/discovery';
import type { SourceReport } from '../core/coverage';
import { decideStatus } from '../core/status';
import type { Peer, PeerSignals } from '../core/types';
import { SourceError, type SourceContext } from './context';
import { searchGithubRepos } from './github';
import { searchShowHn } from './hn';
import { checkDns, checkSite } from './site';
import { createWaybackClient } from './wayback';
import { searchApps, type AppRecord } from './itunes';
import { createPageReader, isPageRead } from './page';
import { extractPageFacts } from '../ai/facts';
import type { PageFacts } from '../core/facts';
import { summarizePrices } from '../core/prices';
import { findAppPrice, findSitePrice, type AiDeps, type PriceFinding } from './pricing';
import { classifyRelevance } from '../ai/relevance';
import { CostMeter } from '../ai/meter';
import type { AiClient } from '../ai/client';

export interface TermReport {
  term: string;
  showHnTotal?: number;
  githubTotal?: number;
  appStoreTotal?: number;
  tooBroad: boolean;
}

export interface DiscoveryResult {
  peers: Peer[];
  terms: TermReport[];
  sources: SourceReport[];
  found: number;
  capped: boolean;
  dropped: { prohibited: number; notAProduct: number; invalidUrl: number };
  /** R22.1b: price findings for active peers, by peer id. */
  prices: Record<string, PriceFinding>;
  apps: Record<string, AppRecord>;
  /** R2.4: facts for same-idea active peers, by peer id. */
  facts: Record<string, PageFacts>;
  /** Facts of the user's own page, when a URL was given. */
  userProduct?: { url: string; facts?: PageFacts; price?: PriceFinding; error?: string };
  ai: { usedFor: string[]; costUsd: number; neurons: number; capUsd: number; skipped: number; errors: string[]; rejected: Array<{ peerId: string; url: string; field: string; quote: string }> };
}

export interface DiscoverOptions {
  /** Search the App Store too (mobile ideas, R20). */
  apps?: boolean;
  /** How many active sites, and separately how many active apps, to price (R22.1: up to 12). 0 disables pricing. */
  priceActive?: number;
  /** The idea in the user's words, for relevance (R3.6). */
  idea?: string;
  /** null = no AI: term fallback for relevance, patterns only for prices. */
  ai?: AiClient | null;
  aiCapUsd?: number;
  /** How many closed or inactive same-idea sites to read from Wayback (R22.3). */
  readGone?: number;
  /** The user's own product page (R2.1, R2.2). */
  userUrl?: string;
}

export const MAX_APP_PEERS = 20;

type Failures = Map<SourceReport['source'], { reason: string; peers: number }>;

function fail(f: Failures, source: SourceReport['source'], reason: string, peers = 0) {
  const prev = f.get(source);
  f.set(source, { reason: prev?.reason ?? reason, peers: (prev?.peers ?? 0) + peers });
}

const reasonOf = (e: unknown) => (e instanceof SourceError ? e.message : (e as Error).message ?? 'error');

async function signalsFor(d: PeerDraft, ctx: SourceContext, wayback: ReturnType<typeof createWaybackClient>, f: Failures): Promise<PeerSignals> {
  const repoCandidate = d.candidates.find((c) => c.repo);
  const repo = repoCandidate?.repo ? { url: repoCandidate.repo.url, archived: repoCandidate.repo.archived, lastCommit: repoCandidate.repo.lastCommit } : undefined;
  const posts = d.candidates
    .filter((c) => c.source === 'show_hn' && c.date)
    .map((c) => ({ date: c.date!, url: c.sourceUrl, source: 'Hacker News', title: c.title }));
  if (d.kind === 'repo') return { kind: 'repo', repo, posts };

  const host = d.host!;
  const [dns, http] = await Promise.all([checkDns(host, ctx), checkSite(d.url, ctx)]);
  if (dns.resolves === null) fail(f, 'dns', 'DNS check failed', 1);
  let wb: PeerSignals['wayback'];
  try {
    wb = await wayback.signals(host);
  } catch (e) {
    fail(f, 'wayback', reasonOf(e), 1);
  }
  const { html: _html, ...httpSignals } = http;
  return { kind: 'site', dns, http: httpSignals, wayback: wb, repo, posts };
}

/** R8.1: earliest Show HN post is the launch channel; otherwise the repo. Visibility from the same APIs. */
function launchAndVisibility(d: PeerDraft): Pick<Peer, 'launch' | 'visibility'> {
  const hn = d.candidates.filter((c) => c.source === 'show_hn' && c.date).sort((a, b) => a.date!.localeCompare(b.date!));
  const repo = d.candidates.find((c) => c.repo)?.repo;
  const repoCand = d.candidates.find((c) => c.repo);
  const hnPoints = Math.max(0, ...d.candidates.map((c) => c.points ?? 0)) || undefined;
  const launch = hn[0]
    ? { channel: 'show_hn' as const, date: hn[0].date, url: hn[0].sourceUrl }
    : repoCand ? { channel: 'github' as const, date: repoCand.date, url: repoCand.sourceUrl } : undefined;
  return { launch, visibility: { hnPoints, githubStars: repo?.stars } };
}

function toPeer(d: PeerDraft, signals: PeerSignals, today: string): Peer {
  const best: Candidate = d.candidates.find((c) => c.source === 'show_hn') ?? d.candidates[0];
  return {
    id: d.id,
    name: d.kind === 'repo' ? d.name : d.id,
    kind: d.kind,
    url: d.url,
    launchedAt: d.launchedAt,
    matchedTerms: d.matchedTerms,
    match: { text: best.title, url: best.sourceUrl, source: best.source === 'show_hn' ? 'Hacker News' : 'GitHub' },
    ...launchAndVisibility(d),
    claim: decideStatus(signals, today),
  };
}

/**
 * Peer discovery end to end (spec peer-discovery): search every term in Show HN and GitHub,
 * group into peers, gather signals, decide status. A failing source never stops the run (R9.2).
 */
export type DiscoveryProgress =
  | { stage: 'search'; term: string }
  | { stage: 'grouped'; peers: number; found: number }
  | { stage: 'checking'; index: number; total: number; id: string }
  | { stage: 'checked'; index: number; total: number; id: string; status: string; ms: number }
  | { stage: 'pricing'; index: number; total: number; id: string }
  | { stage: 'facts'; index: number; total: number; id: string }
  | { stage: 'ghost'; index: number; total: number; id: string };

export async function discover(
  terms: readonly string[],
  ctx: SourceContext,
  onProgress: (p: DiscoveryProgress) => void = () => undefined,
  options: DiscoverOptions = {},
): Promise<DiscoveryResult> {
  const appsById = new Map<number, { app: AppRecord; terms: Set<string> }>();
  const failures: Failures = new Map();
  const termReports: TermReport[] = [];
  const candidates: Candidate[] = [];

  for (const term of terms) {
    onProgress({ stage: 'search', term });
    const report: TermReport = { term, tooBroad: false };
    const [hn, gh, ap] = await Promise.allSettled([
      searchShowHn(term, ctx),
      searchGithubRepos(term, ctx),
      options.apps ? searchApps(term, ctx) : Promise.resolve(null),
    ]);
    if (ap.status === 'fulfilled' && ap.value) {
      report.appStoreTotal = ap.value.total;
      for (const app of ap.value.apps) {
        const e = appsById.get(app.id) ?? { app, terms: new Set<string>() };
        e.terms.add(term);
        appsById.set(app.id, e);
      }
    } else if (ap.status === 'rejected') fail(failures, 'itunes', reasonOf(ap.reason));
    if (hn.status === 'fulfilled') {
      report.showHnTotal = hn.value.total;
      report.tooBroad = hn.value.tooBroad;
      candidates.push(...hn.value.candidates);
    } else fail(failures, 'show_hn', reasonOf(hn.reason));
    if (gh.status === 'fulfilled') {
      report.githubTotal = gh.value.total;
      candidates.push(...gh.value.candidates);
    } else fail(failures, 'github', reasonOf(gh.reason));
    termReports.push(report);
  }

  const grouped = groupCandidates(candidates);
  const wayback = createWaybackClient(ctx);
  const peers: Peer[] = [];
  onProgress({ stage: 'grouped', peers: grouped.peers.length, found: grouped.found });
  for (const [index, d] of grouped.peers.entries()) {
    const total = grouped.peers.length;
    const started = ctx.clock();
    onProgress({ stage: 'checking', index, total, id: d.id });
    const signals = await signalsFor(d, ctx, wayback, failures);
    const peer = toPeer(d, signals, ctx.today);
    peers.push(peer);
    onProgress({ stage: 'checked', index, total, id: d.id, status: peer.claim.status, ms: ctx.clock() - started });
  }

  // App peers (R20): found by App Store search only, so they stay out of the base rate (R5.5).
  const appEntries = [...appsById.values()]
    .sort((a, b) => b.terms.size - a.terms.size || (b.app.reviews ?? 0) - (a.app.reviews ?? 0) || a.app.id - b.app.id)
    .slice(0, MAX_APP_PEERS);
  const apps: Record<string, AppRecord> = {};
  for (const { app, terms: t } of appEntries) {
    const id = `app:${app.id}`;
    apps[id] = app;
    peers.push({
      id,
      name: app.name,
      kind: 'app',
      url: app.url,
      launchedAt: app.releasedAt,
      matchedTerms: [...t].sort(),
      match: { text: `${app.name} by ${app.developer}`, url: app.url, source: 'App Store' },
      launch: { channel: 'app_store', date: app.releasedAt, url: app.url },
      visibility: { appRating: app.rating, appReviews: app.reviews },
      appSearchOnly: true,
      claim: decideStatus({ kind: 'app', app: { url: app.url, listedToday: true, lastVersion: app.lastVersionAt, knownFromOtherSource: false } }, ctx.today),
    });
  }

  // R3.6–R3.8: relevance for every peer in one call (AI) or by matched terms (fallback).
  const meter = new CostMeter(options.aiCapUsd ?? 0.25);
  const aiErrors: string[] = [];
  const usedFor: string[] = [];
  const rel = await classifyRelevance(
    options.idea ?? terms.join(', '),
    peers.map((p) => ({ id: p.id, text: p.match?.text ?? p.name, matchedTerms: p.matchedTerms })),
    options.ai ?? null,
    meter,
  );
  if (rel.usedAi) usedFor.push('relevance');
  if (rel.error) aiErrors.push(`relevance: ${rel.error}`);
  for (const p of peers) {
    const v = rel.verdicts.get(p.id);
    if (v) Object.assign(p, { relevance: v.relevance, relevanceReason: v.reason, relevanceBy: v.by });
  }
  const aiDeps: AiDeps = options.ai ? { client: options.ai, meter } : null;

  // R22.1b: price chain for active peers (sites first, then apps), up to options.priceActive.
  const prices: Record<string, PriceFinding> = {};
  const facts: Record<string, PageFacts> = {};
  const limit = options.priceActive ?? 12;
  const reader = createPageReader(ctx);
  let factsRejected = 0;
  const rejectedQuotes: DiscoveryResult['ai']['rejected'] = [];
  if (limit > 0) {
    // Only peers judged the same idea feed the benchmark (R3.7).
    const active = peers.filter((p) => p.claim.status === 'active' && p.kind !== 'repo' && p.relevance === 'same_idea');
    // Sites and apps each get their own quota; apps by review count (the visibility signal).
    const appsByReviews = active.filter((p) => p.kind === 'app').sort((a, b) => (apps[b.id]?.reviews ?? 0) - (apps[a.id]?.reviews ?? 0));
    const pick = [...active.filter((p) => p.kind === 'site').slice(0, limit), ...appsByReviews.slice(0, limit)];
    for (const [index, p] of pick.entries()) {
      onProgress({ stage: 'pricing', index, total: pick.length, id: p.id });
      try {
        prices[p.id] = p.kind === 'app' ? await findAppPrice(apps[p.id], reader, aiDeps) : await findSitePrice(`https://${p.id}/`, reader, {}, aiDeps);
      } catch (e) {
        fail(failures, 'pages', reasonOf(e), 1);
      }
    }

    // R2.4: page facts for the same peers. Home pages are already cached by the price chain.
    for (const [index, p] of pick.entries()) {
      onProgress({ stage: 'facts', index, total: pick.length, id: p.id });
      try {
        if (p.kind === 'app') {
          const a = apps[p.id];
          const r = await extractPageFacts({ url: a.url, via: 'app_store_description', title: a.name, text: a.description }, aiDeps);
          facts[p.id] = r.facts;
          factsRejected += r.rejected;
          for (const q of r.rejectedQuotes) rejectedQuotes.push({ peerId: p.id, url: a.url, ...q });
        } else {
          const page = await reader.read(`https://${p.id}/`);
          if (!isPageRead(page)) continue;
          const r = await extractPageFacts({ ...page, via: page.via }, aiDeps);
          facts[p.id] = r.facts;
          factsRejected += r.rejected;
          for (const q of r.rejectedQuotes) rejectedQuotes.push({ peerId: p.id, url: page.url, ...q });
        }
      } catch (e) {
        fail(failures, 'pages', reasonOf(e), 1);
      }
    }
  }

  // R22.3: the same reading for closed and inactive same-idea sites, from their last live capture.
  // This is what lets the benchmark compare the living with the dead on price and page facts.
  const goneLimit = options.readGone ?? 10;
  const gone = peers.filter((p) => p.kind === 'site' && (p.claim.status === 'closed' || p.claim.status === 'inactive') && p.relevance === 'same_idea').slice(0, goneLimit);
  for (const [index, p] of gone.entries()) {
    const snap = [...p.claim.evidence].reverse().find((e) => e.kind === 'snapshot' && e.url.startsWith('https://web.archive.org/web/'));
    const ts = snap?.url.match(/\/web\/(\d{8,14})\//)?.[1];
    if (!ts) continue;
    onProgress({ stage: 'ghost', index, total: gone.length, id: p.id });
    try {
      await ctx.sleep(1500); // same pace as CDX (NF-Fuentes)
      const home = await reader.readArchived(`https://${p.id}/`, ts);
      if (!isPageRead(home)) continue;
      const r = await extractPageFacts({ ...home, via: 'wayback' }, aiDeps);
      facts[p.id] = r.facts;
      factsRejected += r.rejected;
      for (const q of r.rejectedQuotes) rejectedQuotes.push({ peerId: p.id, url: home.url, ...q });
      await ctx.sleep(1500);
      const pricing = await reader.readArchived(`https://${p.id}/pricing`, ts);
      const text = [home.text, isPageRead(pricing) ? pricing.text : ''].join(' \n ');
      const s = summarizePrices(text);
      const src = isPageRead(pricing) && summarizePrices(pricing.text).entry ? pricing.url : home.url;
      prices[p.id] = s.entry
        ? { model: s.model, entry: s.entry, mentions: s.mentions.slice(0, 6), source: { url: src, via: 'wayback', step: 'last_capture', by: 'patterns' }, tried: [{ step: 'last_capture', url: src, outcome: `price ${s.entry.amount}` }], status: 'found' }
        : { model: s.model, mentions: s.mentions.slice(0, 6), source: { url: home.url, via: 'wayback', step: 'last_capture' }, tried: [{ step: 'last_capture', url: home.url, outcome: 'no price' }], status: s.model === 'free' ? 'free_only' : 'not_public' };
    } catch (e) {
      fail(failures, 'wayback', reasonOf(e), 1);
    }
  }

  // R2.1–R2.3: the user's own page.
  let userProduct: DiscoveryResult['userProduct'];
  if (options.userUrl) {
    const page = await reader.read(options.userUrl);
    if (isPageRead(page)) {
      const r = await extractPageFacts({ ...page, via: page.via }, aiDeps).catch(() => null);
      const price = await findSitePrice(options.userUrl, reader, {}, aiDeps).catch(() => undefined);
      userProduct = r ? { url: options.userUrl, facts: r.facts, price } : { url: options.userUrl, price, error: 'facts could not be extracted' };
      if (r) factsRejected += r.rejected;
    } else {
      userProduct = { url: options.userUrl, error: `We couldn't read that page (${page.reason}).` };
    }
  }
  if (Object.values(facts).some((f) => f.promise?.by === 'ai' || f.audience)) usedFor.push('page_facts');
  if (factsRejected) aiErrors.push(`${factsRejected} AI facts rejected: quote not found on the page`);

  if (Object.values(prices).some((f) => f.source?.by === 'ai')) usedFor.push('prices');
  if (meter.skipped) aiErrors.push(`${meter.skipped} AI calls skipped: budget reached`);
  if (aiErrors.length) fail(failures, 'ai', aiErrors[0]);

  const used: SourceReport['source'][] = ['show_hn', 'github', 'wayback', 'http', 'dns', ...(options.apps ? (['itunes'] as const) : []), ...(limit > 0 ? (['pages'] as const) : []), 'ai'];
  const sources: SourceReport[] = used.map((source) => {
    const f = failures.get(source);
    return f ? { source, state: 'failed', reason: f.reason, peersAffected: f.peers || undefined } : { source, state: 'checked' };
  });

  return {
    peers,
    terms: termReports,
    sources,
    found: grouped.found + appsById.size,
    capped: grouped.capped,
    dropped: grouped.dropped,
    prices,
    apps,
    facts,
    userProduct,
    ai: { usedFor, costUsd: meter.spentUsd, neurons: meter.spentNeurons, capUsd: meter.capUsd, skipped: meter.skipped, errors: aiErrors, rejected: rejectedQuotes },
  };
}
