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

export interface Benchmark {
  activeCount: number;
  closedCount: number;
  traits: TraitCount[];
  entryPrice?: { currency: string; median: number; min: number; max: number; count: number; period?: string };
  launchChannels: Array<{ channel: string; active: number; closed: number }>;
  gaps: Gap[];
  playbook: Recommendation[];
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

/** Peers that count: same idea, known status, not the user's product (R3.7, R5.4). */
const counts = (p: Peer) => !p.isUserProduct && (p.relevance === undefined || p.relevance === 'same_idea');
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
    mode: user ? 'gaps' : 'launch',
  };
}
