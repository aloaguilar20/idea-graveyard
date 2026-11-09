/**
 * Runs an analysis step by step and assembles the saved analysis the report is built from.
 * The same orchestration runs in the CLI (steps called directly) and in the browser (steps
 * called through the Worker API), so both produce the same result. No I/O of its own.
 */
import { buildAnalysis } from '../core/analysis';
import type { SourceReport } from '../core/coverage';
import { groupCandidates, type Candidate } from '../core/discovery';
import type { PageFacts } from '../core/facts';
import type { SavedAnalysis } from '../core/report';
import type { IsoDate, Peer } from '../core/types';
import type { AppRecord } from '../sources/itunes';
import type { PriceFinding } from '../sources/pricing';
import type { ReadOut, RelevanceOut, SearchOut, StepFailure, UserOut } from './steps';
import { appPeer } from './steps';

export interface Steps {
  search(term: string, apps: boolean): Promise<SearchOut>;
  check(draft: ReturnType<typeof groupCandidates>['peers'][number]): Promise<{ peer: Peer; failures: StepFailure[] }>;
  relevance(idea: string, items: Array<{ id: string; text: string; matchedTerms: string[] }>, budgetUsd: number): Promise<RelevanceOut>;
  read(target: { id: string; kind: 'site' | 'app'; app?: AppRecord }, budgetUsd: number): Promise<ReadOut>;
  ghost(target: { id: string; timestamp: string }, budgetUsd: number): Promise<ReadOut>;
  user(url: string, budgetUsd: number): Promise<UserOut>;
}

export type Stage = 'search' | 'check' | 'relevance' | 'read' | 'ghost' | 'user' | 'done';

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
  facts?: PageFacts;
  price?: { model: PriceFinding['model']; entry?: PriceFinding['entry']; source?: { url: string } };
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
  today: IsoDate;
  /** Wait between Wayback-heavy steps (NF-Fuentes: 1.5 s). The local Wayback client paces itself, so 0 is fine there. */
  paceMs?: number;
  sleep: (ms: number) => Promise<void>;
  onUpdate?: (partial: SavedAnalysis, progress: Progress) => void;
}

export const MAX_APP_PEERS = 20;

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

  const snapshot = (): SavedAnalysis => {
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
    } as SavedAnalysis;
  };
  const emit = () => o.onUpdate?.(snapshot(), { ...progress, sources: { ...progress.sources } });

  // 1. Search every term (Show HN, GitHub, App Store).
  for (const [i, term] of o.terms.entries()) {
    progress.current = term;
    const r = await steps.search(term, Boolean(o.apps));
    used('show_hn', r.failures.some((f) => f.source === 'show_hn'));
    used('github', r.failures.some((f) => f.source === 'github'));
    if (o.apps) used('itunes', r.failures.some((f) => f.source === 'itunes'));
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

  // 2. Group and check each peer.
  const grouped = groupCandidates(candidates);
  const appEntries = [...appsById.values()]
    .sort((a, b) => b.terms.size - a.terms.size || (b.app.reviews ?? 0) - (a.app.reviews ?? 0) || a.app.id - b.app.id)
    .slice(0, MAX_APP_PEERS);
  for (const { app, terms: t } of appEntries) {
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
  const rel = await steps.relevance(o.idea, peers.map((p) => ({ id: p.id, text: p.match?.text ?? p.name, matchedTerms: [...p.matchedTerms] })), budget());
  charge(rel.cost);
  used('ai', !rel.usedAi);
  if (rel.usedAi) usedFor.add('relevance');
  if (rel.error) aiErrors.push(`relevance: ${rel.error}`);
  for (const p of peers) {
    const v = rel.verdicts[p.id];
    if (v) Object.assign(p, { relevance: v.relevance, relevanceReason: v.reason, relevanceBy: v.by });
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
  const active = peers.filter((p) => p.claim.status === 'active' && p.kind !== 'repo' && p.relevance === 'same_idea');
  const appsByReviews = active.filter((p) => p.kind === 'app').sort((a, b) => (apps[b.id]?.reviews ?? 0) - (apps[a.id]?.reviews ?? 0));
  const toRead = [...active.filter((p) => p.kind === 'site').slice(0, limit), ...appsByReviews.slice(0, limit)];
  Object.assign(progress, { stage: 'read', done: 0, total: toRead.length });
  for (const p of toRead) {
    progress.current = p.id;
    const r = await steps.read({ id: p.id, kind: p.kind === 'app' ? 'app' : 'site', app: apps[p.id] }, budget());
    used('pages', r.failures.length > 0);
    absorb(p.id, r);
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
    const r = await steps.ghost({ id: p.id, timestamp: ts }, budget());
    used('wayback', r.failures.length > 0);
    absorb(p.id, r);
    progress.done++;
    emit();
  }

  // 6. The user's product: their page, or what they provided (deck, form, coding agent).
  if (o.provided) {
    userProduct = { url: '', ...o.provided };
  } else if (o.userUrl) {
    Object.assign(progress, { stage: 'user', done: 0, total: 1, current: o.userUrl });
    const u = await steps.user(o.userUrl, budget());
    charge(u.cost);
    rejected.push(...u.rejected.map((q) => ({ peerId: 'your-product', ...q })));
    userProduct = { url: u.url, facts: u.facts, price: u.price, error: u.error, label: 'your page' };
  }

  if (rejected.length) aiErrors.push(`${rejected.length} AI ${rejected.length === 1 ? 'fact' : 'facts'} rejected: quote not found on the page`);
  Object.assign(progress, { stage: 'done', done: 1, total: 1, current: undefined });
  const final = snapshot();
  o.onUpdate?.(final, { ...progress });
  return final;
}
