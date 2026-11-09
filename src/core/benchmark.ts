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
  user?: { facts?: PageFacts; price?: BenchPrice; label: 'your page' | 'your self-reported data' };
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
  /** Monthly equivalent (yearly / 12, weekly × 52 / 12), same currency for the whole comparison. */
  monthly: number;
  original: PriceMention;
  url: string;
}

export interface PriceComparison {
  currency: string;
  alive: PricePoint[];
  closed: PricePoint[];
  /** Prices left out because they are in another currency or have no period. */
  leftOut: Array<{ peerId: string; reason: string }>;
  /** R5.2 spirit: both sides need 3 or more prices before this counts as a pattern. */
  enough: boolean;
}

/** A founder-facing action (review of Nov 9: "a founder doesn't know what to do with this"). */
export interface Move {
  id: string;
  title: string;
  /** Counted evidence, observation language. */
  why: string;
  /** Our suggestion for a small, cheap test. Advice, not data: the UI labels it so. */
  howToTest: string;
  strength: 'differentiator' | 'gap' | 'survivor_trait' | 'table_stakes' | 'small_sample';
  supporters: Supporter[];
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
  /** At most 3, in order: what to try next. */
  moves: Move[];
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
    has: (p, d) => {
      const pr = d.prices[p.id];
      const cta = d.facts[p.id]?.primaryCta;
      if (!pr && !cta) return undefined;
      const value = pr?.model === 'free_trial' || /\btrial\b|\bdays? free\b/i.test(cta?.value ?? '');
      return { value, url: pr?.sourceUrl ?? d.facts[p.id]?.url ?? p.url, note: value ? (cta?.quote ?? 'Free trial on pricing page') : 'No free trial found' };
    },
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
export const inCohort = (p: Peer) => !p.isUserProduct && !p.appSearchOnly && (p.relevance === undefined || p.relevance === 'same_idea');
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

function priceComparison(active: Peer[], gone: Peer[], input: BenchmarkInput): PriceComparison | undefined {
  const leftOut: PriceComparison['leftOut'] = [];
  const points = (ps: Peer[]) =>
    ps.flatMap((p) => {
      const pr = input.prices[p.id];
      const e = pr?.entry;
      if (!e) return [];
      if (!e.period || !(e.period in MONTHLY)) {
        leftOut.push({ peerId: p.id, reason: e.period === 'one_time' ? 'one-time price' : 'no billing period' });
        return [];
      }
      return [{ peerId: p.id, monthly: Math.round(e.amount * MONTHLY[e.period] * 100) / 100, original: e, url: pr.sourceUrl ?? p.url }];
    });
  const a = points(active);
  const g = points(gone);
  const all = [...a, ...g];
  if (all.length === 0) return undefined;
  // One currency for the whole comparison; the most common one. No conversion: rates would be a new claim.
  const byCur = new Map<string, number>();
  for (const x of all) byCur.set(x.original.currency, (byCur.get(x.original.currency) ?? 0) + 1);
  const currency = [...byCur.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0][0];
  const keep = (xs: PricePoint[]) => {
    for (const x of xs) if (x.original.currency !== currency) leftOut.push({ peerId: x.peerId, reason: `priced in ${x.original.currency}` });
    return xs.filter((x) => x.original.currency === currency).sort((x, y) => x.monthly - y.monthly || x.peerId.localeCompare(y.peerId));
  };
  const alive = keep(a);
  const closed = keep(g);
  leftOut.sort((x, y) => x.peerId.localeCompare(y.peerId));
  return { currency, alive, closed, leftOut, enough: alive.length >= MIN_SUPPORT && closed.length >= MIN_SUPPORT };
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

const MOVE_COPY: Partial<Record<TraitId, { title: string; how: (s: Supporter[], pc?: PriceComparison) => string }>> = {
  free_trial: {
    title: 'Offer a free trial',
    how: (s) => `Put a ${trialLength(s) ? `${trialLength(s)}-day` : 'short'} free trial on your entry plan for two weeks and compare how many trial users pay at the end.`,
  },
  public_price: {
    title: 'Show your price on the home page',
    how: (_s, pc) => `Put the entry price next to the main button${pc && pc.alive.length ? ` (survivors start between ${money(pc.currency, pc.alive[0].monthly)} and ${money(pc.currency, pc.alive[pc.alive.length - 1].monthly)} a month)` : ''} and compare sign-ups with the week before.`,
  },
  free_entry: { title: 'Give people a free way in', how: () => 'Let a first-time visitor finish one story for free before asking for payment, and count how many come back.' },
  social_proof: { title: 'Show proof from real users', how: () => 'Add two or three testimonials or a user count near the main button and compare clicks with the week before.' },
  try_free_cta: { title: 'Make the main button a free try', how: () => 'Change the main button to "Try it free" for two weeks and compare clicks on it.' },
  hn_traction: { title: 'Prepare the Show HN post carefully', how: () => 'Write the post as a story about the problem, link a working demo without sign-up, and answer every comment the first day.' },
};

const PROMISE_STOP = new Set('a an the and or for of to in on with your you that their every from into by is are be it this our new more make makes made just one all any get gets help helps create creates powered using based'.split(' '));

/** Messaging (R22.1 "Mensaje"): the word survivors' promises share most, compared with the dead. */
export function promiseWord(active: Peer[], gone: Peer[], input: BenchmarkInput) {
  const skip = new Set((input.queryWords ?? []).flatMap((w) => w.toLowerCase().split(/[^a-z]+/)).filter(Boolean));
  const wordsOf = (p: Peer) => {
    // The verbatim quote, never the AI's paraphrase: the word must be on the page (bug found Nov 9:
    // the paraphrase said "personalized" where the page did not).
    const v = input.facts[p.id]?.promise?.quote;
    return v ? new Set(v.toLowerCase().match(/[a-z]+/g)?.filter((w) => w.length > 3 && !PROMISE_STOP.has(w) && !skip.has(w) && !skip.has(w.replace(/s$/, ''))) ?? []) : null;
  };
  const a = active.map((p) => ({ p, w: wordsOf(p) })).filter((x) => x.w);
  const g = gone.map((p) => ({ p, w: wordsOf(p) })).filter((x) => x.w);
  const freq = new Map<string, number>();
  for (const x of a) for (const w of x.w!) freq.set(w, (freq.get(w) ?? 0) + 1);
  const top = [...freq.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))[0];
  // A shared word only means something if a clear majority of survivors use it (live run: "child", 4 of 8).
  if (!top || top[1] < MIN_SUPPORT || top[1] / a.length < 0.6) return undefined;
  const [word, activeHave] = top;
  const closedHave = g.filter((x) => x.w!.has(word)).length;
  const supporters = a.filter((x) => x.w!.has(word)).map((x) => ({ peerId: x.p.id, url: input.facts[x.p.id].url, note: input.facts[x.p.id].promise!.quote }));
  return { word, activeHave, activeWithData: a.length, closedHave, closedWithData: g.length, supporters };
}

function buildMoves(playbook: Recommendation[], gaps: Gap[], pc: PriceComparison | undefined, pw?: ReturnType<typeof promiseWord>): Move[] {
  const moves: Move[] = [];
  if (pw) {
    const aShare = pw.activeHave / pw.activeWithData;
    const gShare = pw.closedWithData >= MIN_SUPPORT ? pw.closedHave / pw.closedWithData : null;
    const separates = gShare !== null && aShare - gShare >= MIN_DIFFERENCE;
    moves.push({
      id: 'promise_word',
      title: separates ? `Survivors put "${pw.word}" in their promise` : `"${pw.word}" is what everyone promises`,
      why: `${pw.activeHave} of ${pw.activeWithData} survivors use "${pw.word}" in their main promise${gShare !== null ? `; ${pw.closedHave} of ${pw.closedWithData} closed products did` : ''}.`,
      howToTest: separates
        ? `Write two headlines, one that says concretely what "${pw.word}" means in your product and one without it, and send half your visitors to each for two weeks.`
        : `Most of the market already says "${pw.word}". Write a headline around what only you do and compare it with a "${pw.word}" headline for two weeks.`,
      strength: separates ? 'differentiator' : 'survivor_trait',
      supporters: pw.supporters,
    });
  }
  if (pc && pc.alive.length >= MIN_SUPPORT) {
    const lo = pc.alive[0].monthly;
    const hi = pc.alive[pc.alive.length - 1].monthly;
    const closedText = pc.closed.length
      ? ` The ${pc.closed.length} closed ${pc.closed.length === 1 ? 'one' : 'ones'} with a monthly price started at ${pc.closed.map((x) => money(pc.currency, x.monthly)).join(' and ')}.`
      : '';
    moves.push({
      id: 'price_range',
      title: `Start your entry plan between ${money(pc.currency, lo)} and ${money(pc.currency, hi)} a month`,
      why: `That is where all ${pc.alive.length} survivors with a public monthly price in ${pc.currency} start.${closedText}${pc.enough ? '' : ' Small sample: a pattern to test, not a rule.'}`,
      howToTest: `Launch at the low end, ${money(pc.currency, lo)}, and offer a yearly plan; check after a month how many pick each.`,
      strength: pc.enough ? 'differentiator' : 'small_sample',
      supporters: pc.alive.map((x) => ({ peerId: x.peerId, url: x.url, note: x.original.quote })),
    });
  }
  const rank: Record<Recommendation['kind'], number> = { differentiator: 0, survivor_trait: 2, table_stakes: 3 };
  const candidates = playbook
    .map((r) => ({ r, isGap: gaps.some((g) => g.trait === r.trait) }))
    .sort((a, b) => (a.isGap ? 1 : rank[a.r.kind]) - (b.isGap ? 1 : rank[b.r.kind]));
  for (const { r, isGap } of candidates) {
    const copy = MOVE_COPY[r.trait];
    if (!copy) continue;
    if (r.trait === 'public_price' && moves.some((m) => m.id === 'price_range')) continue; // same advice
    moves.push({
      id: r.trait,
      title: r.kind === 'table_stakes' && !isGap ? `Don't skip: ${copy.title.toLowerCase()}` : copy.title,
      why: [r.observation, r.contrast, r.gap].filter(Boolean).join(' '),
      howToTest: copy.how(r.supporters, pc),
      strength: isGap ? 'gap' : r.kind,
      supporters: r.supporters,
    });
  }
  const order: Record<Move['strength'], number> = { differentiator: 0, gap: 1, small_sample: 2, survivor_trait: 3, table_stakes: 4 };
  return moves.sort((a, b) => order[a.strength] - order[b.strength] || a.id.localeCompare(b.id)).slice(0, 3);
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
  const priced = active.map((p) => input.prices[p.id]?.entry).filter((e): e is PriceMention => Boolean(e));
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
    moves: buildMoves(playbook, gaps, pc, promiseWord(active, gone, input)),
    mode: user ? 'gaps' : 'launch',
  };
}
