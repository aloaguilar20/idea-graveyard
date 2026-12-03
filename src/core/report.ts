/**
 * The report: the only shape the UI reads (docs/UX_UI.md §4.0). Built from a saved analysis
 * (`public/demo/*.json`, written by `npm run dig`) or, later, from the live API. Pure.
 */
import { buildAnalysis } from './analysis';
import { buildAppNiche, type AppNiche, type SlimApp } from './appNiche';
import { detectTraits, type Traits } from './appTraits';
import { buildCompare, type Compare } from './marketCompare';
import { buildGrowth, type Growth, type GrowthCoverage, type MarketingSignal } from './adtrail';
import type { VelocitySample } from './velocity';
import { buildVoice, complaintMoves, type ReviewSample, type Voice } from './complaints';
import { exclusionReason, MIN_KNOWN_FOR_RATE, type BaseRate, type ExclusionReason } from './baseRate';
import { buildBenchmark, type Benchmark, type BenchPrice, type Move } from './benchmark';
import { growthMoves } from './growthMoves';
import { buildWebCompare, webMoves, type WebCompare } from './webCompare';
import type { Coverage, SourceReport } from './coverage';
import type { ListedApp, PageFacts, ProductProfile } from './facts';
import type { PriceMention, PricingModel } from './prices';
import type { ClosureRange, Evidence, IsoDate, Peer, Relevance, Status } from './types';

export const REPORT_SCHEMA = 'idea-graveyard/report@1';

/** What `dig` saves today (schema idea-graveyard/analysis@1). Only the fields the report needs. */
export interface SavedAnalysis {
  idea: string;
  generatedAt: string;
  terms: Array<{ term: string; showHnTotal?: number; githubTotal?: number; appStoreTotal?: number; tooBroad: boolean }>;
  peers: Peer[];
  baseRate: BaseRate;
  baseRateText: string;
  exclusionsText: string | null;
  coverage: Coverage;
  prices?: Record<string, { model: PricingModel; entry?: PriceMention; status: 'found' | 'free_only' | 'not_public'; source?: { url: string; by?: 'patterns' | 'ai' } }>;
  facts?: Record<string, PageFacts>;
  userProduct?: { url: string; facts?: PageFacts; price?: { model: PricingModel; entry?: PriceMention; mentions?: Array<PriceMention | undefined>; source?: { url: string } }; error?: string; label?: 'your page' | 'your pitch deck' | 'your self-reported data'; traits?: Traits; profile?: ProductProfile; app?: ListedApp; googlePlay?: string[] };
  ai?: { usedFor: string[]; costUsd: number; neurons: number; capUsd: number; skipped: number; errors: string[]; rejected?: Array<{ peerId: string; url: string; field: string; quote: string }> };
  /** App records of the app peers, keyed by peer id ("app:<id>"), without descriptions (app-niche). */
  apps?: Record<string, SlimApp>;
  /** Recent customer reviews of the top same-idea apps: counts read, low ones kept (app-niche Req 4). */
  reviews?: ReviewSample[];
  appSearch?: AppSearchSummary;
  /** The field card the dig used (AI-proposed, 🔮), with the terms the code dropped and why. */
  field?: { what?: string; buyer?: string; alternatives: string[]; terms: Array<{ term: string; era?: string; showHn?: number | null }>; dropped: Array<{ term: string; reason: string }>; known?: Array<{ name: string; site?: string }>; knownFound?: Array<{ name: string; via?: string; url?: string; peerId?: string; note?: string }>; by: 'ai' };
  /** Competitors the user named, for the web search: where each was found (`peerId`), or why not. */
  named?: Array<{ name: string; via?: 'site' | 'show_hn' | 'github'; url?: string; peerId?: string; note?: string }>;
  /** Apple's top charts for the niche's genres, on the analysis date. */
  charts?: Array<{ store: string; genreId: string; genreName?: string; list: string; date: string; url: string; ids: number[] }>;
  /** Growth signals (growth-signals): review pace per month and how the top apps promote themselves. */
  velocity?: VelocitySample[];
  marketing?: MarketingSignal[];
  growthCoverage?: GrowthCoverage[];
}

export interface AppSearchSummary {
  phrases: string[];
  stores: string[];
  seeds: string[];
  /** Results per store and phrase, as the Search API reported them. */
  totals: Record<string, Record<string, number>>;
  candidates: number;
  /** Left before relevance because name and description never mention the topic. */
  offTopic: number;
  judged: number;
  unrelated: number;
  kept: number;
}

/** UI labels (UX_UI §2). Data words in the app, decoration words only in titles. */
export const STATUS_LABEL: Record<Status, string> = {
  active: 'Active',
  inactive: 'Inactive',
  closed: 'Closed',
  acquired: 'Acquired',
  unknown: 'Unknown',
};

export interface ReportPeer {
  id: string;
  name: string;
  kind: Peer['kind'];
  url: string;
  status: Status;
  statusLabel: string;
  rule: string;
  explanation: string;
  evidence: readonly Evidence[];
  /** 💎 count: distinct sources behind the status (product.md, Evidence Standards). */
  evidenceStrength: 0 | 1 | 2 | 3;
  closure?: ClosureRange;
  launchedAt?: IsoDate;
  match?: Peer['match'];
  matchedTerms: readonly string[];
  /** 🔮 when by === 'ai'. */
  relevance?: { value: Relevance; reason?: string; by: 'ai' | 'terms' };
  /** 🔮 A buyer would weigh it instead (Where you stand); never in the base rate. */
  alternative?: boolean;
  /** 🔮 Named by the AI as a known attempt; shown with its evidence, not in the rate. */
  suggestedByAi?: boolean;
  launch?: Peer['launch'];
  visibility?: Peer['visibility'];
  price?: { model: PricingModel; entry?: PriceMention; status: 'found' | 'free_only' | 'not_public'; sourceUrl?: string; byAi: boolean };
  facts?: PageFacts;
  inBaseRate: boolean;
  excludedBecause?: ExclusionReason;
  /** R7.1: last live capture in Wayback, for closed and inactive peers. */
  ghost?: { url: string; date: IsoDate; iframeUrl: string };
  /** R7.3: same-idea peers launched after this one stopped. */
  laterPeers: string[];
  /** Lifespan in years (launch → last sign of life), for closed and inactive peers. */
  lifespanYears?: number;
}

export interface Report {
  schema: typeof REPORT_SCHEMA;
  idea: string;
  generatedAt: string;
  analyzedAt: IsoDate;
  terms: SavedAnalysis['terms'];
  headline: { text: string; enough: boolean; known: number; active: number; minForRate: number };
  exclusionsText: string | null;
  /** Peers in display order: same idea first, then by launch date (UX_UI §4.3). */
  peers: ReportPeer[];
  counts: Record<Status, number> & { sameIdea: number; adjacent: number; unrelated: number };
  /** The one set every screen counts (benchmark.inCohort): living vs closed or inactive. */
  cohort: { active: number; gone: number; ids: string[]; read: { active: number; gone: number } };
  /**
   * Where every found product went. The parts always add up to `found` (property in tests):
   * shown = the cohort; the rest is why each other product is not counted.
   */
  funnel: { found: number; shown: number; notSameIdea: number; unknownFate: number; appSearchOnly: number; yourProduct: number; aiSuggested: number };
  /**
   * "Seen alive for": launch → last live capture, in months, for closed and inactive sites in the cohort.
   * A lower bound of the real life (we don't know the exact closing day). Repos left out (R5.4 note).
   */
  lifelines: { goneMonths: number[]; medianGoneMonths?: number; byLaunchYear: Array<{ year: string; launched: number; stillRunning: number }> };
  benchmark: Benchmark;
  /** Notes the UI must show next to the benchmark (R22.5a, R5.5). */
  notes: string[];
  userProduct?: SavedAnalysis['userProduct'];
  /** The listed-app niche, when the App Store was searched (app-niche Req 3). */
  appNiche?: AppNiche;
  /** What users of the top same-idea apps complain about (app-niche Req 4). */
  voice?: Voice;
  appSearch?: AppSearchSummary;
  field?: SavedAnalysis['field'];
  /** Competitors the user named for the web search (SavedAnalysis.named). */
  named?: SavedAnalysis['named'];
  /** Your product next to the listed apps (prices, approach, charts, review pace). */
  compare?: Compare;
  /** Where you stand, for web products (no App Store comparison). */
  webCompare?: WebCompare;
  /** Review pace and promotion signals of the top apps. */
  growth?: Growth;
  /** What each stitched source contributed to this case, in the order they are used (the Frankenstein ribbon). */
  stitch: Array<{ source: string; label: string; count: number; unit: string; failed: boolean }>;
  coverage: {
    analyzedAt: IsoDate;
    sources: SourceReport[];
    peersFound: number;
    peersWithProvenStatus: number;
    peersUnknown: number;
    excludedFromBaseRate: number;
    ai: { usedFor: string[]; neurons: number; costUsd: number; capUsd: number; notes: string[]; rejected: Array<{ peerId: string; url: string; field: string; quote: string }> };
  };
}

function strength(evidence: readonly Evidence[]): 0 | 1 | 2 | 3 {
  const sources = new Set(evidence.map((e) => e.source));
  return Math.min(3, sources.size) as 0 | 1 | 2 | 3;
}

function ghostOf(p: Peer): ReportPeer['ghost'] {
  if (p.claim.status !== 'closed' && p.claim.status !== 'inactive') return undefined;
  const snap = [...p.claim.evidence].reverse().find((e) => e.kind === 'snapshot' && e.url.startsWith('https://web.archive.org/web/'));
  if (!snap) return undefined;
  // "web/<ts>/<url>" → "web/<ts>if_/<url>": the capture without the Wayback toolbar, for an iframe.
  const iframeUrl = snap.url.replace(/\/web\/(\d{8,14})\//, '/web/$1if_/');
  return { url: snap.url, date: snap.date, iframeUrl };
}

export function buildReport(a: SavedAnalysis): Report {
  const prices = a.prices ?? {};
  const facts = a.facts ?? {};
  const same = (p: Peer) => p.relevance === undefined || p.relevance === 'same_idea';

  const peers: ReportPeer[] = a.peers.map((p) => {
    const reason = exclusionReason(p);
    const c = p.claim;
    const closure = c.status === 'unknown' ? undefined : c.closure;
    const pr = prices[p.id];
    const lifespan = closure && p.launchedAt ? (Date.parse(closure.lastAlive) - Date.parse(p.launchedAt)) / (365.25 * 86_400_000) : undefined;
    return {
      id: p.id,
      name: p.name,
      kind: p.kind,
      url: p.url,
      status: c.status,
      statusLabel: STATUS_LABEL[c.status],
      rule: c.rule,
      explanation: c.explanation,
      evidence: c.evidence,
      evidenceStrength: strength(c.evidence),
      closure,
      launchedAt: p.launchedAt,
      match: p.match,
      matchedTerms: p.matchedTerms,
      relevance: p.relevance ? { value: p.relevance, reason: p.relevanceReason, by: p.relevanceBy ?? 'ai' } : undefined,
      alternative: p.alternative,
      suggestedByAi: p.suggestedByAi,
      launch: p.launch,
      visibility: p.visibility,
      price: pr ? { model: pr.model, entry: pr.entry, status: pr.status, sourceUrl: pr.source?.url, byAi: pr.source?.by === 'ai' } : undefined,
      facts: facts[p.id],
      inBaseRate: reason === null,
      excludedBecause: reason ?? undefined,
      ghost: ghostOf(p),
      laterPeers: [],
      lifespanYears: lifespan !== undefined && lifespan >= 0 && p.kind !== 'repo' ? Math.round(lifespan * 10) / 10 : undefined,
    };
  });

  // R7.3: for each stopped same-idea peer, the same-idea peers launched after its last sign of life.
  for (const p of peers) {
    if (!p.closure || !(p.relevance === undefined || p.relevance.value === 'same_idea')) continue;
    p.laterPeers = peers
      .filter((q) => q.id !== p.id && q.launchedAt && q.launchedAt > p.closure!.lastAlive && (q.relevance === undefined || q.relevance.value === 'same_idea'))
      .map((q) => q.id);
  }

  const rank = (p: ReportPeer) => (p.relevance === undefined || p.relevance.value === 'same_idea' ? 0 : p.relevance.value === 'adjacent' ? 1 : 2);
  peers.sort((x, y) => rank(x) - rank(y) || (x.launchedAt ?? '9999').localeCompare(y.launchedAt ?? '9999') || x.id.localeCompare(y.id));

  const counts = { active: 0, inactive: 0, closed: 0, acquired: 0, unknown: 0, sameIdea: 0, adjacent: 0, unrelated: 0 };
  for (const p of a.peers) {
    if (same(p)) {
      counts[p.claim.status]++;
      counts.sameIdea++;
    } else if (p.relevance === 'adjacent') counts.adjacent++;
    else counts.unrelated++;
  }

  const benchPrices: Record<string, BenchPrice> = Object.fromEntries(Object.entries(prices).map(([k, f]) => [k, { model: f.model, entry: f.entry, sourceUrl: f.source?.url }]));
  const up = a.userProduct;
  const benchmark = buildBenchmark({
    peers: a.peers,
    prices: benchPrices,
    facts,
    queryWords: [a.idea, ...a.terms.map((t) => t.term)],
    user: up?.facts || up?.price ? { facts: up.facts, price: up.price ? { model: up.price.model, entry: up.price.entry, sourceUrl: up.price.source?.url } : undefined, label: up.label ?? 'your page' } : undefined,
  });

  const appNiche = buildAppNiche(a.peers, a.apps ?? {});
  const voice = a.reviews?.length
    ? buildVoice({ apps: (appNiche?.apps ?? []).map((x) => ({ id: Number(x.id.replace(/^app:/, '')), name: x.name, rating: x.rating, ratings: x.ratings })), samples: a.reviews })
    : undefined;
  const youLabel = up ? (up.label === 'your pitch deck' ? 'Your deck' : up.label === 'your page' ? 'Your page' : 'What you told us') : '';
  const sites = Object.fromEntries(a.peers.filter((p) => p.kind !== 'app').map((p) => [p.id, { name: p.name, url: p.url, launchedAt: p.launchedAt }]));
  const growth = buildGrowth({ velocity: a.velocity ?? [], signals: a.marketing ?? [], apps: a.apps ?? {}, sites, coverage: a.growthCoverage ?? [], today: a.coverage.analyzedAt });
  // Web products (no App Store comparison): your page next to the living same-idea products and alternatives.
  const webCompare = appNiche
      ? undefined
      : buildWebCompare({
          peers: a.peers
            .filter((p) => p.kind === 'site' && p.claim.status === 'active' && !p.isUserProduct && (p.relevance === undefined || p.relevance === 'same_idea' || p.alternative))
            .map((p) => ({ id: p.id, name: p.name, url: p.url, kind: p.relevance === undefined || p.relevance === 'same_idea' ? ('same_idea' as const) : ('alternative' as const), named: (a.named ?? []).some((n) => n.peerId === p.id), facts: facts[p.id], price: prices[p.id] ? { entry: prices[p.id].entry, model: prices[p.id].model, url: prices[p.id].source?.url } : undefined })),
          you: up && !up.app ? { url: up.url, facts: up.facts, price: up.price ? { entry: up.price.entry, model: up.price.model, url: up.price.source?.url } : undefined } : undefined,
        });
  const fromWeb = webCompare ? webMoves(webCompare).filter((m) => !benchmark.moves.some((x) => x.id === m.id.replace(/^web_/, ''))) : [];
  if (fromWeb.length) benchmark.moves = [...fromWeb, ...benchmark.moves];
  if (voice || growth) {
    const order = { this_week: 0, next: 1, stop: 2 } as const;
    const fromVoice = voice ? complaintMoves(voice, up ? { label: youLabel, traits: up.traits } : undefined) : [];
    const youText = up ? JSON.stringify([up.facts, up.profile, up.traits]) : '';
    const fromGrowth = growth ? growthMoves({ growth, you: up ? { label: youLabel, text: youText } : undefined }) : [];
    // Open moves first; a complaint you already answer goes last, so the plan stays about what to try.
    const covered = (m: Move) => Number(m.you?.status === 'yes');
    benchmark.moves = [...fromVoice, ...fromGrowth, ...benchmark.moves].sort((x, y) => covered(x) - covered(y) || order[x.horizon] - order[y.horizon]).slice(0, 6);
  }

  const notes: string[] = [];
  const showHnLaunches = a.peers.filter((p) => exclusionReason(p) === null && p.launch?.channel === 'show_hn').length;
  if (showHnLaunches * 2 > a.peers.filter((p) => exclusionReason(p) === null).length) {
    notes.push('Most peers here were found by searching Show HN, so "launched on Show HN" describes how we found them, not what made them last.');
  }
  if (a.baseRate.excluded.app_search_only > 0) {
    notes.push('Apps found only through App Store search are left out of the rate: the App Store lists live apps only.');
  }
  // Competitors named for the web search: always counted, so they are not a random sample of the market.
  const namedFound = (a.named ?? []).filter((n) => n.peerId);
  if (namedFound.length) notes.push(`${namedFound.length} ${namedFound.length === 1 ? 'product was' : 'products were'} added because you named ${namedFound.length === 1 ? 'it' : 'them'} (${namedFound.map((n) => n.name).join(', ')}); they count like the rest, so the rate also reflects who you chose to name.`);
  for (const n of (a.named ?? []).filter((x) => !x.peerId)) notes.push(`You named “${n.name}”, but it was not added: ${n.note ?? 'it is not a product site we can check'}.`);

  // Rejected AI facts are a sign the quote check works, not a source failure.
  const aiNotes = (a.ai?.errors ?? []).filter(Boolean);
  // An AI error raised while reading a capture was once filed under Wayback (analyses before Nov 10): file it under the AI.
  const misfiled = a.coverage.sources.find((s) => s.source === 'wayback' && s.state === 'failed' && s.reason && /Workers AI|AiError/.test(s.reason));
  const sources = a.coverage.sources.map((s) => {
    if (s === misfiled) return { source: s.source, state: 'checked' as const };
    if (s.source === 'ai' && misfiled) return { ...misfiled, source: 'ai' as const };
    if (s.source === 'ai' && s.reason && /rejected/.test(s.reason)) return { source: s.source, state: 'checked' as const };
    return s;
  });

  return {
    schema: REPORT_SCHEMA,
    idea: a.idea,
    generatedAt: a.generatedAt,
    analyzedAt: a.coverage.analyzedAt,
    terms: a.terms,
    headline: { text: a.baseRateText, enough: a.baseRate.enough, known: a.baseRate.known, active: a.baseRate.active, minForRate: MIN_KNOWN_FOR_RATE },
    exclusionsText: a.exclusionsText,
    peers,
    counts,
    cohort: {
      active: benchmark.activeCount,
      gone: benchmark.closedCount,
      // Same set as the base rate and the funnel's "shown": no separate rule per screen.
      ids: a.peers.filter((p) => exclusionReason(p) === null).map((p) => p.id).sort(),
      // Cohort products whose page (live, or last capture for the dead) gave us a price or facts.
      read: (() => {
        const r = { active: 0, gone: 0 };
        for (const p of a.peers) {
          if (exclusionReason(p) !== null || !(prices[p.id] || facts[p.id])) continue;
          if (p.claim.status === 'active') r.active++;
          else if (p.claim.status === 'closed' || p.claim.status === 'inactive') r.gone++;
        }
        return r;
      })(),
    },
    funnel: (() => {
      const f = { found: a.peers.length, shown: 0, notSameIdea: 0, unknownFate: 0, appSearchOnly: 0, yourProduct: 0, aiSuggested: 0 };
      for (const p of a.peers) {
        const r = exclusionReason(p);
        if (r === null) f.shown++;
        else if (r === 'not_same_idea') f.notSameIdea++;
        else if (r === 'unknown_status') f.unknownFate++;
        else if (r === 'app_search_only') f.appSearchOnly++;
        else if (r === 'ai_suggested') f.aiSuggested++;
        else f.yourProduct++;
      }
      return f;
    })(),
    lifelines: (() => {
      const months = (a: string, b: string) => Math.round(((Date.parse(b) - Date.parse(a)) / (30.44 * 86_400_000)) * 10) / 10;
      const cohortPeers = a.peers.filter((p) => exclusionReason(p) === null);
      const goneMonths = cohortPeers
        .filter((p) => p.kind === 'site' && (p.claim.status === 'closed' || p.claim.status === 'inactive') && p.launchedAt && p.claim.closure)
        .map((p) => months(p.launchedAt!, (p.claim as { closure: ClosureRange }).closure.lastAlive))
        .filter((m) => m >= 0)
        .sort((x, y) => x - y);
      const mid = goneMonths.length ? (goneMonths.length % 2 ? goneMonths[(goneMonths.length - 1) / 2] : (goneMonths[goneMonths.length / 2 - 1] + goneMonths[goneMonths.length / 2]) / 2) : undefined;
      const years = new Map<string, { launched: number; stillRunning: number }>();
      for (const p of cohortPeers) {
        const y = p.launchedAt?.slice(0, 4);
        if (!y) continue;
        const e = years.get(y) ?? { launched: 0, stillRunning: 0 };
        e.launched++;
        if (p.claim.status === 'active') e.stillRunning++;
        years.set(y, e);
      }
      return {
        goneMonths,
        medianGoneMonths: mid === undefined ? undefined : Math.round(mid * 10) / 10,
        byLaunchYear: [...years.entries()].sort((x, y) => x[0].localeCompare(y[0])).map(([year, v]) => ({ year, ...v })),
      };
    })(),
    benchmark,
    notes,
    userProduct: a.userProduct,
    growth,
    appNiche,
    voice,
    appSearch: a.appSearch,
    named: a.named,
    field: a.field,
    stitch: (() => {
      const failed = (id: string) => sources.some((x) => x.source === id && x.state === 'failed');
      const sum = (k: 'showHnTotal' | 'githubTotal') => a.terms.reduce((n, t) => n + (t[k] ?? 0), 0);
      const withEv = (kind: Evidence['kind']) => a.peers.filter((p) => p.claim.evidence.some((e) => e.kind === kind)).length;
      const rows = [
        { source: 'show_hn', label: 'Show HN', count: sum('showHnTotal'), unit: 'posts matched' },
        { source: 'github', label: 'GitHub', count: sum('githubTotal'), unit: 'repos matched' },
        { source: 'wayback', label: 'Wayback', count: withEv('snapshot'), unit: 'products with captures' },
        { source: 'http', label: 'DNS + HTTP', count: withEv('http_check'), unit: 'sites checked today' },
        { source: 'itunes', label: 'App Store', count: a.appSearch?.kept ?? 0, unit: a.appSearch ? `of ${a.appSearch.candidates} apps kept` : 'apps' },
        { source: 'reviews', label: 'Reviews', count: voice?.read ?? 0, unit: 'read' },
        { source: 'deck', label: 'Your deck', count: up?.label === 'your pitch deck' ? Object.keys(up.traits?.has ?? {}).length : 0, unit: 'traits read' },
        { source: 'ai', label: 'Workers AI', count: a.ai?.rejected?.length ?? 0, unit: 'quotes rejected' },
      ];
      return rows.filter((r) => r.count > 0 || r.source === 'ai' && (a.ai?.usedFor.length ?? 0) > 0).map((r) => ({ ...r, failed: failed(r.source === 'reviews' || r.source === 'deck' ? 'none' : r.source) }));
    })(),
    compare: appNiche
      ? buildCompare({
          niche: appNiche,
          // Traits come from the full description at analysis time; the saved 2,000 characters are only a fallback.
          traits: Object.fromEntries(Object.entries(a.apps ?? {}).map(([id, x]) => [id, x.traits ?? (x.description ? detectTraits(`${x.name}. ${x.description}`, x.languages ?? []) : undefined)])),
          prices: Object.fromEntries(Object.entries(prices).map(([id, x]) => [id, { model: x.model, entry: x.entry, sourceUrl: x.source?.url }])),
          charts: a.charts ?? [],
          reviews: a.reviews ?? [],
          today: a.coverage.analyzedAt,
          apps: a.apps,
          voice,
          you: up ? { label: up.label ?? 'your page', traits: up.traits, price: up.price, app: up.app, siteLanguages: up.profile?.languages.map((l) => l.value) } : undefined,
        })
      : undefined,
    webCompare,
    coverage: {
      analyzedAt: a.coverage.analyzedAt,
      sources,
      peersFound: a.coverage.peersFound,
      peersWithProvenStatus: a.coverage.peersWithProvenStatus,
      peersUnknown: a.coverage.peersUnknown,
      excludedFromBaseRate: a.coverage.excludedFromBaseRate,
      ai: { usedFor: a.ai?.usedFor ?? [], neurons: a.ai?.neurons ?? 0, costUsd: a.ai?.costUsd ?? a.coverage.aiCostUsd, capUsd: a.ai?.capUsd ?? a.coverage.aiCapUsd, notes: aiNotes, rejected: a.ai?.rejected ?? [] },
    },
  };
}

/**
 * The report after the user removes peers ("Not a peer", R3.5). The base rate, coverage and
 * benchmark are recomputed from the remaining set; adding a peer back restores the report (P3).
 */
export function reportWithout(a: SavedAnalysis, removed: ReadonlySet<string>): Report {
  if (removed.size === 0) return buildReport(a);
  const kept = a.peers.filter((p) => !removed.has(p.id));
  const re = buildAnalysis({ peers: kept, analyzedAt: a.coverage.analyzedAt, sources: a.coverage.sources, aiCostUsd: a.coverage.aiCostUsd, aiCapUsd: a.coverage.aiCapUsd });
  return buildReport({ ...a, ...re });
}
