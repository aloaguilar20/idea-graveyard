/**
 * Market benchmark, gaps and playbook (REQUIREMENTS R8.2, R14, R22). Pure and deterministic:
 * counts, gaps and order are decided here (R22.7). Every number links back to peers with evidence.
 */
import type { PageFacts } from './facts';
import type { PriceMention, PricingModel } from './prices';
import type { Peer } from './types';

/** The parts of a price finding the benchmark needs (sources/pricing.ts produces it). */
export interface BenchPrice {
  model: PricingModel;
  entry?: PriceMention;
  sourceUrl?: string;
}

export interface BenchmarkInput {
  peers: readonly Peer[];
  prices: Readonly<Record<string, BenchPrice>>;
  facts: Readonly<Record<string, PageFacts>>;
  /** The user's product, from their page (R2.4) or self-reported (R2.7, R2.8). */
  user?: { facts?: PageFacts; price?: BenchPrice; label: 'your page' | 'your pitch deck' | 'your self-reported data' };
  /** Words from the idea and search terms, left out of the promise comparison (they describe the market, not a choice). */
  queryWords?: readonly string[];
}

export interface Supporter {
  peerId: string;
  url: string;
  note: string;
}

export interface TraitCount {
  trait: TraitId;
  /** Peers with data for this trait, and how many have it. */
  activeWithData: number;
  activeHave: number;
  closedWithData: number;
  closedHave: number;
  supporters: Supporter[];
}

export interface Gap {
  trait: TraitId;
  text: string;
  activeHave: number;
  activeWithData: number;
  supporters: Supporter[];
}

export interface Recommendation {
  trait: TraitId;
  /**
   * differentiator: more common among the living than the dead.
   * table_stakes: common to both; expected, but not what separates them.
   * survivor_trait: common among the living, no dead peers with data to compare.
   */
  kind: 'differentiator' | 'table_stakes' | 'survivor_trait';
  observation: string;
  contrast?: string;
  gap?: string;
  action: string;
  supporters: Supporter[];
  activeHave: number;
  activeWithData: number;
}

export interface PricePoint {
  peerId: string;
  /** Monthly equivalent, only to place it on one axis. Never shown as if it were the listed price. */
  monthly: number;
  original: PriceMention;
  /** How the page lists it, e.g. "$49 / year (≈ $4.08 / month)". */
  listed: string;
  url: string;
}

export interface PriceComparison {
  currency: string;
  alive: PricePoint[];
  closed: PricePoint[];
  /** Listed monthly plans only (the honest range to quote): lowest and highest. */
  aliveMonthlyRange?: { min: number; max: number; count: number };
  closedMonthly: number[];
  /** One-time prices, shown apart: they are a different model, not a cheaper month. */
  oneTime: { alive: PricePoint[]; closed: PricePoint[] };
  /** Prices left out because they are in another currency or have no period. */
  leftOut: Array<{ peerId: string; reason: string }>;
  /** R5.2 spirit: both sides need 3 or more prices before this counts as a pattern. */
  enough: boolean;
}

/** A founder-facing action (reviews of Nov 9: actionable, prioritized, measurable, about *your* product). */
export interface Move {
  id: string;
  /** this_week: cheap and backed; next: worth it, more work; stop: more common among the dead. */
  horizon: 'this_week' | 'next' | 'stop';
  title: string;
  /** Counted evidence, observation language. */
  why: string;
  /** Our suggestion for a small test. Advice, not data: the UI labels it so. */
  howToTest: string;
  /** What to watch and when to decide. Relative to your own baseline: we invent no benchmarks. */
  measure: string;
  effort: 'S' | 'M' | 'L';
  strength: 'differentiator' | 'gap' | 'survivor_trait' | 'table_stakes' | 'small_sample' | 'user_complaints' | 'growth_signal';
  /** Where the user's product stands, when we know it. */
  you?: { status: 'yes' | 'no' | 'unknown'; note: string };
  supporters: Supporter[];
}

/** Shown when the measurable habits don't separate the living from the dead (R22.5b). An interpretation. */
export interface MarketNote {
  text: string;
  opinion: true;
}

export interface Benchmark {
  activeCount: number;
  closedCount: number;
  traits: TraitCount[];
  entryPrice?: { currency: string; median: number; min: number; max: number; count: number; period?: string };
  launchChannels: Array<{ channel: string; active: number; closed: number }>;
  gaps: Gap[];
  playbook: Recommendation[];
  priceComparison?: PriceComparison;
  /** At most 4, ordered by horizon then strength. */
  moves: Move[];
  /** Habits both the living and the dead had: expected, not decisive. */
  tableStakes: Array<{ trait: TraitId; label: string; activeHave: number; activeWithData: number; closedHave: number; closedWithData: number; you?: 'yes' | 'no' | 'unknown' }>;
  marketNote?: MarketNote;
  /** "Launch playbook" when there is no user product (R22.6). */
  mode: 'gaps' | 'launch';
}

export type TraitId = 'public_price' | 'free_entry' | 'free_trial' | 'social_proof' | 'try_free_cta' | 'launched_on_show_hn' | 'hn_traction';

interface TraitDef {
  id: TraitId;
  /** "N of M active peers ___" */
  label: string;
  action: string;
  /** undefined = no data for this peer. */
  has: (p: Peer, d: BenchmarkInput) => { value: boolean; url: string; note: string } | undefined;
  user?: (u: NonNullable<BenchmarkInput['user']>) => boolean | undefined;
  userNo: string;
  /**
   * false = describe it in the benchmark but never recommend it. Used when the trait is an
   * artifact of how peers were found (peers come from Show HN search, so most "launched on Show HN").
   */
  recommendable?: false;
}

const FREE_MODELS: ReadonlySet<PricingModel> = new Set(['free', 'freemium', 'free_trial']);
const TRY_FREE = /\bfree\b|\btry\b|\btrial\b/i;
/** "7-day trial", "7 days free", "Try Free for 7 Days" (storybooks.app, missed before Nov 9). */
export const TRIAL_TEXT = /\btrial\b|\b\d+[- ]days? free\b|\bfree for \d+ days?\b/i;

/**
 * Evidence rule for yes/no traits (review of Nov 9): "yes" needs a positive sign anywhere we read;
 * "no" needs a pricing model we actually read. A missing price is "no data", never "no".
 */
function trialEvidence(p: Peer, d: BenchmarkInput) {
  const pr = d.prices[p.id];
  const cta = d.facts[p.id]?.primaryCta;
  const url = pr?.sourceUrl ?? d.facts[p.id]?.url ?? p.url;
  if (pr?.model === 'free_trial') return { value: true, url, note: pr.entry?.quote ?? 'Free trial on pricing page' };
  if (cta && TRIAL_TEXT.test(cta.value)) return { value: true, url: d.facts[p.id].url, note: `Main button: "${cta.value}"` };
  if (pr && pr.model !== 'unknown') return { value: false, url, note: `Pricing model: ${pr.model}` };
  return undefined;
}

const TRAITS: readonly TraitDef[] = [
  {
    id: 'public_price',
    label: 'show a price on their site or store listing',
    action: 'Consider testing a public price',
    has: (p, d) => {
      const pr = d.prices[p.id];
      if (!pr) return undefined;
      return { value: Boolean(pr.entry), url: pr.sourceUrl ?? p.url, note: pr.entry ? pr.entry.quote : 'No public price found' };
    },
    user: (u) => (u.price ? Boolean(u.price.entry) : undefined),
    userNo: 'no public price',
  },
  {
    id: 'free_entry',
    label: 'offer a free way in (free plan, freemium or free trial)',
    action: 'Consider testing a free way in',
    has: (p, d) => {
      const trial = trialEvidence(p, d);
      if (trial?.value) return trial;
      const pr = d.prices[p.id];
      if (!pr || pr.model === 'unknown') return undefined;
      return { value: FREE_MODELS.has(pr.model), url: pr.sourceUrl ?? p.url, note: `Pricing model: ${pr.model}` };
    },
    user: (u) => (u.price && u.price.model !== 'unknown' ? FREE_MODELS.has(u.price.model) : undefined),
    userNo: 'no free plan or trial',
  },
  {
    id: 'free_trial',
    label: 'offer a free trial',
    action: 'Consider testing a free trial',
    has: trialEvidence,
    user: (u) => (u.price || u.facts?.primaryCta ? u.price?.model === 'free_trial' || /\btrial\b/i.test(u.facts?.primaryCta?.value ?? '') : undefined),
    userNo: 'no free trial',
  },
  {
    id: 'social_proof',
    label: 'show social proof (testimonials, user counts, ratings or logos)',
    action: 'Consider adding social proof to your page',
    has: (p, d) => {
      const f = d.facts[p.id];
      if (!f) return undefined;
      const first = f.socialProof[0];
      return { value: f.socialProof.length > 0, url: f.url, note: first ? first.quote : 'No social proof found' };
    },
    user: (u) => (u.facts ? u.facts.socialProof.length > 0 : undefined),
    userNo: 'no social proof',
  },
  {
    id: 'try_free_cta',
    label: 'invite visitors to try it for free in their main button',
    action: 'Consider a main button that lets people try it for free',
    has: (p, d) => {
      const cta = d.facts[p.id]?.primaryCta;
      if (!cta) return undefined;
      return { value: TRY_FREE.test(cta.value), url: d.facts[p.id].url, note: `Main button: "${cta.value}"` };
    },
    user: (u) => (u.facts?.primaryCta ? TRY_FREE.test(u.facts.primaryCta.value) : undefined),
    userNo: 'main button does not offer a free try',
  },
  {
    id: 'launched_on_show_hn',
    label: 'launched on Show HN',
    action: 'Consider launching on Show HN',
    recommendable: false,
    has: (p) => (p.kind === 'app' || !p.launch ? undefined : { value: p.launch.channel === 'show_hn', url: p.launch.url, note: `Launch: ${p.launch.channel}${p.launch.date ? ` (${p.launch.date})` : ''}` }),
    userNo: '',
  },
  {
    id: 'hn_traction',
    label: 'got 10 or more points on Hacker News',
    action: 'Consider preparing the Show HN post as carefully as the product',
    has: (p) => (p.launch?.channel !== 'show_hn' ? undefined : { value: (p.visibility?.hnPoints ?? 0) >= 10, url: p.launch.url, note: `${p.visibility?.hnPoints ?? 0} points on Hacker News` }),
    userNo: '',
  },
];

/**
 * The cohort: the same peers the base rate counts (R5.4, R5.5). Same idea, not the user's product,
 * and not apps found only by App Store search, which lists live apps only and would bias any
 * living-vs-dead comparison. One rule for every screen (review of Nov 9).
 */
export const inCohort = (p: Peer) => !p.isUserProduct && !p.appSearchOnly && !p.suggestedByAi && (p.relevance === undefined || p.relevance === 'same_idea');
const counts = inCohort;
const isActive = (p: Peer) => p.claim.status === 'active';
const isGone = (p: Peer) => p.claim.status === 'closed' || p.claim.status === 'inactive';

/** R22.5: recommend only what at least 3 active peers do. */
export const MIN_SUPPORT = 3;
/** Share difference (active − closed) that counts as a difference and not noise. */
export const MIN_DIFFERENCE = 0.15;

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round(((s[m - 1] + s[m]) / 2) * 100) / 100;
}

const MONTHLY: Record<string, number> = { month: 1, year: 1 / 12, week: 52 / 12 };
const PERIOD_WORD: Record<string, string> = { month: 'month', year: 'year', week: 'week' };

function listedText(e: PriceMention, monthly: number): string {
  if (e.period === 'one_time') return `${money(e.currency, e.amount)} once`;
  const base = `${money(e.currency, e.amount)} / ${PERIOD_WORD[e.period!]}`;
  return e.period === 'month' ? base : `${base} (≈ ${money(e.currency, monthly)} / month)`;
}

function priceComparison(active: Peer[], gone: Peer[], input: BenchmarkInput): PriceComparison | undefined {
  const leftOut: PriceComparison['leftOut'] = [];
  const points = (ps: Peer[]) =>
    ps.flatMap((p) => {
      const pr = input.prices[p.id];
      const e = pr?.entry;
      if (!e) return [];
      if (e.period === 'one_time') return [{ peerId: p.id, monthly: NaN, original: e, listed: listedText(e, NaN), url: pr.sourceUrl ?? p.url }];
      if (!e.period || !(e.period in MONTHLY)) {
        leftOut.push({ peerId: p.id, reason: 'no billing period on the page' });
        return [];
      }
      const monthly = Math.round(e.amount * MONTHLY[e.period] * 100) / 100;
      return [{ peerId: p.id, monthly, original: e, listed: listedText(e, monthly), url: pr.sourceUrl ?? p.url }];
    });
  const a = points(active);
  const g = points(gone);
  const all = [...a, ...g];
  if (all.length === 0) return undefined;
  // One currency for the whole comparison; the most common one. No conversion: rates would be a new claim.
  const byCur = new Map<string, number>();
  for (const x of all) byCur.set(x.original.currency, (byCur.get(x.original.currency) ?? 0) + 1);
  const currency = [...byCur.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0][0];
  const keep = (xs: PricePoint[]): PricePoint[] => {
    for (const x of xs) if (x.original.currency !== currency) leftOut.push({ peerId: x.peerId, reason: `priced in ${x.original.currency}` });
    return xs.filter((x) => x.original.currency === currency).sort((x, y) => x.monthly - y.monthly || x.peerId.localeCompare(y.peerId));
  };
  const aliveAll = keep(a);
  const closedAll = keep(g);
  const recurring = (x: PricePoint) => x.original.period !== 'one_time';
  const alive = aliveAll.filter(recurring);
  const closed = closedAll.filter(recurring);
  const listedMonthly = alive.filter((x) => x.original.period === 'month').map((x) => x.original.amount);
  leftOut.sort((x, y) => x.peerId.localeCompare(y.peerId));
  return {
    currency,
    alive,
    closed,
    aliveMonthlyRange: listedMonthly.length ? { min: Math.min(...listedMonthly), max: Math.max(...listedMonthly), count: listedMonthly.length } : undefined,
    closedMonthly: closed.filter((x) => x.original.period === 'month').map((x) => x.original.amount).sort((x, y) => x - y),
    oneTime: { alive: aliveAll.filter((x) => !recurring(x)), closed: closedAll.filter((x) => !recurring(x)) },
    leftOut,
    enough: alive.length >= MIN_SUPPORT && closed.length >= MIN_SUPPORT,
  };
}

const money = (cur: string, v: number) => `${cur === 'USD' ? '$' : cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : `${cur} `}${Number.isInteger(v) ? v : v.toFixed(2)}`;

/** Most common "N-day" trial length in the supporters' quotes. */
function trialLength(supporters: Supporter[]): number | undefined {
  const n = new Map<number, number>();
  for (const s of supporters) {
    const m = /(\d+)[- ]days?\b/i.exec(s.note);
    if (m) n.set(Number(m[1]), (n.get(Number(m[1])) ?? 0) + 1);
  }
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
}

interface MoveCopy {
  title: string;
  stopTitle?: string;
  effort: Move['effort'];
  how: (s: Supporter[], pc?: PriceComparison) => string;
  measure: string;
}

const MOVE_COPY: Partial<Record<TraitId, MoveCopy>> = {
  free_trial: {
    title: 'Offer a free trial',
    effort: 'M',
    how: (s) => `Put a ${trialLength(s) ? `${trialLength(s)}-day` : 'short'} free trial in front of your entry plan.`,
    measure: 'How many trial users pay when it ends. Decide after 4 weeks, against the weeks before.',
  },
  public_price: {
    title: 'Show your price before sign-up',
    effort: 'S',
    how: () => 'Put the entry price next to the main button.',
    measure: 'Sign-ups per 100 visitors. Decide after 2 weeks, against the 2 weeks before.',
  },
  free_entry: {
    title: 'Let people try one story for free',
    effort: 'M',
    how: () => 'Let a first-time visitor finish one story before asking for payment.',
    measure: 'How many free users come back in 7 days, and how many of those pay.',
  },
  social_proof: {
    title: 'Show proof from real users',
    effort: 'S',
    how: () => 'Add two or three real testimonials or a user count near the main button.',
    measure: 'Clicks on the main button per 100 visitors, 2 weeks against the 2 weeks before.',
  },
  try_free_cta: {
    title: 'Make the main button a free try',
    effort: 'S',
    how: () => 'Change the main button to "Try it free".',
    measure: 'Clicks on the main button per 100 visitors, 2 weeks against the 2 weeks before.',
  },
};

const youOf = (t: TraitDef, user: BenchmarkInput['user']): Move['you'] => {
  if (!user || !t.user) return undefined;
  const v = t.user(user);
  return v === undefined ? { status: 'unknown', note: `Not found on ${user.label}` } : v ? { status: 'yes', note: `${user.label[0].toUpperCase()}${user.label.slice(1)} already does this` } : { status: 'no', note: `${user.label[0].toUpperCase()}${user.label.slice(1)}: ${t.userNo}` };
};

function priceMove(pc: PriceComparison, user: BenchmarkInput['user']): Move | undefined {
  const r = pc.aliveMonthlyRange;
  if (!r || r.count < 2) return undefined;
  const cur = pc.currency;
  const closedM = pc.closedMonthly;
  const oneTimeClosed = pc.oneTime.closed;
  const parts = [`${r.count} survivors list a monthly entry plan between ${money(cur, r.min)} and ${money(cur, r.max)}.`];
  const yearly = pc.alive.filter((x) => x.original.period !== 'month');
  if (yearly.length) parts.push(`${yearly.length === 1 ? 'One more lists' : `${yearly.length} more list`} only a yearly plan: ${yearly.map((x) => x.listed).join(', ')}.`);
  if (closedM.length) parts.push(`The closed ${closedM.length === 1 ? 'one' : 'ones'} with a monthly plan started at ${closedM.map((v) => money(cur, v)).join(' and ')}.`);
  if (oneTimeClosed.length) parts.push(`${oneTimeClosed.length === 1 ? 'One' : oneTimeClosed.length} closed product charged once instead: ${oneTimeClosed.map((x) => x.listed).join(', ')}.`);
  if (!pc.enough) parts.push('Small sample: a pattern to test, not a rule.');
  let you: Move['you'];
  const ue = user?.price?.entry;
  if (user) {
    if (!ue) you = { status: 'unknown', note: `No price found on ${user.label}` };
    else if (ue.currency !== cur || ue.period !== 'month') you = { status: 'unknown', note: `${user.label[0].toUpperCase()}${user.label.slice(1)}: ${money(ue.currency, ue.amount)}${ue.period ? ` / ${ue.period}` : ''}, not comparable` };
    else if (ue.amount > r.max) you = { status: 'no', note: `${user.label[0].toUpperCase()}${user.label.slice(1)}: ${money(cur, ue.amount)} / month, above the survivors` };
    else you = { status: 'yes', note: `${user.label[0].toUpperCase()}${user.label.slice(1)}: ${money(cur, ue.amount)} / month, inside the range` };
  }
  return {
    id: 'price_range',
    horizon: 'this_week',
    title: `Price your monthly entry plan between ${money(cur, r.min)} and ${money(cur, r.max)}`,
    why: parts.join(' '),
    howToTest: `Launch at ${money(cur, r.min)} a month with a yearly option.`,
    measure: 'Paying customers per 100 sign-ups, and how many choose yearly. Decide after 4 weeks.',
    effort: 'S',
    strength: pc.enough ? 'differentiator' : 'small_sample',
    you,
    supporters: pc.alive.map((x) => ({ peerId: x.peerId, url: x.url, note: x.original.quote })),
  };
}

function buildPlan(traits: TraitCount[], pc: PriceComparison | undefined, user: BenchmarkInput['user']) {
  const moves: Move[] = [];
  const tableStakes: Benchmark['tableStakes'] = [];
  const pm = pc ? priceMove(pc, user) : undefined;
  if (pm) moves.push(pm);
  let differentiators = 0;
  TRAITS.forEach((t, i) => {
    const c = traits[i];
    if (t.recommendable === false || !c.activeWithData) return;
    const copy = MOVE_COPY[t.id];
    const aShare = c.activeHave / c.activeWithData;
    const gShare = c.closedWithData >= MIN_SUPPORT ? c.closedHave / c.closedWithData : null;
    const you = youOf(t, user);
    const observation = `${c.activeHave} of ${c.activeWithData} survivors ${t.label}${gShare !== null ? `; ${c.closedHave} of ${c.closedWithData} closed products did` : ''}.`;
    if (gShare !== null && aShare - gShare >= MIN_DIFFERENCE && c.activeHave >= MIN_SUPPORT && copy) {
      differentiators++;
      moves.push({ id: t.id, horizon: copy.effort === 'S' ? 'this_week' : 'next', title: copy.title, why: observation, howToTest: copy.how(c.supporters, pc), measure: copy.measure, effort: copy.effort, strength: 'differentiator', you, supporters: c.supporters });
    } else if (gShare !== null && gShare - aShare >= 0.3 && aShare < 0.5 && c.closedHave >= 4 && copy) {
      // "Stop" is strong advice: only when clearly more common among the dead (3 vs 3 was not enough, Nov 9).
      // More common among the dead, and rare among survivors: worth questioning, not copying.
      const deadSupporters = c.supporters; // survivors that did it, for balance
      moves.push({ id: `stop_${t.id}`, horizon: 'stop', title: `Don't count on: ${copy.title.toLowerCase()}`, why: observation, howToTest: 'If you already do this, keep it only if your own numbers show it working.', measure: copy.measure, effort: 'S', strength: 'survivor_trait', you, supporters: deadSupporters.length ? deadSupporters : [] });
    } else if (gShare !== null && c.activeHave >= MIN_SUPPORT) {
      tableStakes.push({ trait: t.id, label: t.label, activeHave: c.activeHave, activeWithData: c.activeWithData, closedHave: c.closedHave, closedWithData: c.closedWithData, you: you?.status });
      // A table-stakes habit the user lacks is a real gap: cheap to add, expected by the market.
      if (you?.status === 'no' && copy) {
        moves.push({ id: t.id, horizon: 'this_week', title: copy.title, why: `${observation} Expected in this market, and ${you.note.toLowerCase().replace(/^your page: /, 'your page has ')}.`, howToTest: copy.how(c.supporters, pc), measure: copy.measure, effort: copy.effort, strength: 'gap', you, supporters: c.supporters });
      }
    }
  });
  const marketNote: MarketNote | undefined =
    // Only when shared habits were actually measured: with too few pages there is nothing to say "they did the same" about (live run Nov 9).
    differentiators === 0 && tableStakes.length > 0
      ? { text: 'Survivors and closed products did the same things on their pages: price, free entry, trials, proof. What decided who lasted is probably not on these pages, so put your effort where pages can\'t show it: how you reach your first users, and whether they come back.', opinion: true }
      : undefined;
  const order = { this_week: 0, next: 1, stop: 2 } as const;
  const rank = { gap: 0, differentiator: 1, user_complaints: 2, growth_signal: 2, small_sample: 3, survivor_trait: 4, table_stakes: 5 } as const;
  moves.sort((a, b) => order[a.horizon] - order[b.horizon] || rank[a.strength] - rank[b.strength] || a.id.localeCompare(b.id));
  return { moves: moves.filter((m) => m.supporters.length > 0).slice(0, 4), tableStakes, marketNote };
}

export function buildBenchmark(input: BenchmarkInput): Benchmark {
  // Canonical order so the result is a function of the peer set.
  const peers = [...input.peers].filter(counts).sort((a, b) => a.id.localeCompare(b.id));
  const active = peers.filter(isActive);
  const gone = peers.filter(isGone);

  const traits: TraitCount[] = TRAITS.map((t) => {
    const a = active.map((p) => ({ p, r: t.has(p, input) })).filter((x) => x.r);
    const g = gone.map((p) => ({ p, r: t.has(p, input) })).filter((x) => x.r);
    return {
      trait: t.id,
      activeWithData: a.length,
      activeHave: a.filter((x) => x.r!.value).length,
      closedWithData: g.length,
      closedHave: g.filter((x) => x.r!.value).length,
      supporters: a.filter((x) => x.r!.value).map((x) => ({ peerId: x.p.id, url: x.r!.url, note: x.r!.note })),
    };
  });

  // Entry price: most common currency among active peers with a price.
  // Only listed monthly plans: mixing a $49 yearly plan into a monthly median misleads (live run, Nov 9).
  const priced = active.map((p) => input.prices[p.id]?.entry).filter((e): e is PriceMention => Boolean(e) && e!.period === 'month');
  const byCur = new Map<string, PriceMention[]>();
  for (const e of priced) byCur.set(e.currency, [...(byCur.get(e.currency) ?? []), e]);
  const top = [...byCur.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))[0];
  const entryPrice = top
    ? (() => {
        const amounts = top[1].map((e) => e.amount);
        const periods = new Set(top[1].map((e) => e.period ?? 'unspecified'));
        return { currency: top[0], median: median(amounts), min: Math.min(...amounts), max: Math.max(...amounts), count: amounts.length, period: periods.size === 1 ? [...periods][0] : undefined };
      })()
    : undefined;

  const channels = new Map<string, { active: number; closed: number }>();
  for (const p of [...active, ...gone]) {
    if (!p.launch) continue;
    const c = channels.get(p.launch.channel) ?? { active: 0, closed: 0 };
    if (isActive(p)) c.active++;
    else c.closed++;
    channels.set(p.launch.channel, c);
  }

  const pc = priceComparison(active, gone, input);
  const user = input.user;
  const gaps: Gap[] = [];
  const playbook: Recommendation[] = [];
  const scored = TRAITS.map((t, i) => ({ t, c: traits[i] }))
    .filter(({ t, c }) => t.recommendable !== false && c.activeHave >= MIN_SUPPORT)
    .map(({ t, c }) => {
      const userHas = user && t.user ? t.user(user) : undefined;
      const activeShare = c.activeHave / c.activeWithData;
      const closedShare = c.closedWithData >= MIN_SUPPORT ? c.closedHave / c.closedWithData : null;
      // Case-control reading (R22.3): a trait only "separates" the living from the dead if it is
      // clearly more common among the living. If the dead did it as often, it is table stakes.
      const kind: Recommendation['kind'] =
        closedShare === null ? 'survivor_trait' : activeShare - closedShare >= MIN_DIFFERENCE ? 'differentiator' : 'table_stakes';
      const keep = kind === 'differentiator' || activeShare >= 0.5;
      const order = kind === 'differentiator' ? 0 : kind === 'survivor_trait' ? 1 : 2;
      return { t, c, userHas, kind, keep, order, score: activeShare - (closedShare ?? 0.5) };
    })
    .filter((x) => x.keep)
    .sort((a, b) => a.order - b.order || Number(b.userHas === false) - Number(a.userHas === false) || b.score - a.score || a.t.id.localeCompare(b.t.id));

  for (const { t, c, userHas, kind } of scored) {
    const observation = `${c.activeHave} of ${c.activeWithData} active peers ${t.label}.`;
    const contrast =
      c.closedWithData >= MIN_SUPPORT
        ? kind === 'table_stakes'
          ? `${c.closedHave} of ${c.closedWithData} closed or inactive peers did too, so it does not separate them.`
          : `Only ${c.closedHave} of ${c.closedWithData} closed or inactive peers did.`
        : undefined;
    const gap = userHas === false && user ? `${user.label[0].toUpperCase()}${user.label.slice(1)}: ${t.userNo}.` : undefined;
    if (gap) gaps.push({ trait: t.id, text: `${observation} ${gap}`, activeHave: c.activeHave, activeWithData: c.activeWithData, supporters: c.supporters });
    if (playbook.length < 5 && userHas !== true) {
      const action = kind === 'table_stakes' ? `Expected in this market: ${t.action.replace(/^Consider /, 'consider ')}.` : `${t.action}.`;
      playbook.push({ trait: t.id, kind, observation, contrast, gap, action, supporters: c.supporters, activeHave: c.activeHave, activeWithData: c.activeWithData });
    }
  }

  return {
    activeCount: active.length,
    closedCount: gone.length,
    traits,
    entryPrice,
    launchChannels: [...channels.entries()].map(([channel, v]) => ({ channel, ...v })).sort((a, b) => b.active + b.closed - (a.active + a.closed) || a.channel.localeCompare(b.channel)),
    gaps,
    playbook,
    priceComparison: pc,
    ...buildPlan(traits, pc, user),
    mode: user ? 'gaps' : 'launch',
  };
}
