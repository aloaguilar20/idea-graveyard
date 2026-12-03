import { hostOf, isNotAProduct, isProhibited, productHost } from './hosts';
import type { IsoDate, PeerKind } from './types';

/** One search hit, before grouping (peer-discovery design.md). */
export interface Candidate {
  /** `named`: a competitor the user named. `suggested`: a known attempt the AI named (kept out of the rate). */
  source: 'show_hn' | 'github' | 'named' | 'suggested';
  term: string;
  /** Product URL: the HN link, or the repo homepage, or the repo page when there is no homepage. */
  url: string;
  title: string;
  date?: IsoDate;
  /** HN item or GitHub repo page. */
  sourceUrl: string;
  repo?: { fullName: string; url: string; archived: boolean; lastCommit?: IsoDate; stars: number };
  points?: number;
}

export interface PeerDraft {
  id: string;
  kind: PeerKind;
  /** URL to check (site) or repo page (repo). */
  url: string;
  host?: string;
  name: string;
  matchedTerms: string[];
  candidates: Candidate[];
  launchedAt?: IsoDate;
}

export interface GroupResult {
  peers: PeerDraft[];
  found: number;
  capped: boolean;
  dropped: { prohibited: number; notAProduct: number; invalidUrl: number };
}

export const MAX_PEERS = 40;

function keyOf(c: Candidate): { id: string; kind: PeerKind; host?: string } | 'prohibited' | 'not_a_product' | 'invalid' {
  const host = hostOf(c.url);
  if (!host) return 'invalid';
  if (isProhibited(host)) return 'prohibited';
  if (c.repo && (host === 'github.com' || host === 'www.github.com')) {
    return { id: `repo:${c.repo.fullName.toLowerCase()}`, kind: 'repo' };
  }
  if (isNotAProduct(host)) return 'not_a_product';
  const ph = productHost(host);
  return { id: ph, kind: 'site', host: ph };
}

function minDate(a?: IsoDate, b?: IsoDate): IsoDate | undefined {
  if (!a) return b;
  if (!b) return a;
  return a < b ? a : b;
}

const named = (p: PeerDraft) => Number(p.candidates.some((c) => c.source === 'named' || c.source === 'suggested'));
/**
 * How noticed a product is: its best Hacker News score, or its GitHub stars on a log scale, whichever is
 * higher (40 per factor of 10: 1,000 stars ≈ 120 points, 95,000 ≈ 199). Stars count too, so open-source
 * tools that never had a Show HN keep their place (regression: the Kiro dig of Nov 14 kept 1 repo of 40).
 */
export function notability(p: Pick<PeerDraft, 'candidates'>): number {
  const pts = Math.max(0, ...p.candidates.map((c) => c.points ?? 0));
  const stars = Math.max(0, ...p.candidates.map((c) => c.repo?.stars ?? 0));
  return Math.max(pts, Math.round(40 * Math.log10(stars + 1)));
}
const points = notability;
const byRank = (a: PeerDraft, b: PeerDraft) =>
  named(b) - named(a) ||
  b.matchedTerms.length - a.matchedTerms.length ||
  points(b) - points(a) ||
  b.candidates.length - a.candidates.length ||
  (a.launchedAt ?? '9999').localeCompare(b.launchedAt ?? '9999') ||
  a.id.localeCompare(b.id);

/** Launch eras for the cap: the graveyard lives in the older years, so every era keeps places. */
export const ERAS = ['2015', '2019', '2022', '2024', '9999'] as const;
const eraOf = (p: PeerDraft) => ERAS.findIndex((e) => (p.launchedAt ?? '9999').slice(0, 4) <= e);
/** A product found only through GitHub search (no Show HN post, not named). */
const githubOnly = (p: PeerDraft) => p.candidates.every((c) => c.source === 'github');

/**
 * The 40 places (Kiro dig of Nov 16: 33 of 40 went to agent-tooling repos from 2025 and 2026, so nothing
 * that could have closed was left). Named and AI-suggested products first, always. The rest are taken one
 * era at a time, in turn, each era's best-ranked first, and GitHub-only products fill at most half.
 * Deterministic: the result depends only on the candidates.
 */
export function pickByEra(sorted: readonly PeerDraft[], cap = MAX_PEERS): PeerDraft[] {
  const out = sorted.filter((p) => named(p)).slice(0, cap);
  const maxGithub = Math.floor(cap / 2);
  let github = out.filter(githubOnly).length;
  const queues = ERAS.map((_, i) => sorted.filter((p) => !named(p) && eraOf(p) === i));
  while (out.length < cap && queues.some((q) => q.length)) {
    for (const q of queues) {
      if (out.length >= cap) break;
      let i = q.findIndex((p) => !githubOnly(p) || github < maxGithub);
      if (i < 0) {
        q.length = 0;
        continue;
      }
      const [p] = q.splice(i, 1);
      if (githubOnly(p)) github++;
      out.push(p);
    }
  }
  return [...out].sort(byRank);
}

/**
 * R3.2–R3.4: group by product, cap at 40. Order: competitors the user named (never cut), matched terms,
 * then Hacker News points, candidates, earliest date. Points come before age so that, for a broad term
 * ("AI code editor": 414 Show HN posts on Nov 13), the products people noticed take the 40 places, not
 * the oldest weekend projects.
 */
export function groupCandidates(candidates: readonly Candidate[], cap = MAX_PEERS): GroupResult {
  const dropped = { prohibited: 0, notAProduct: 0, invalidUrl: 0 };
  const map = new Map<string, PeerDraft>();
  for (const c of candidates) {
    const k = keyOf(c);
    if (k === 'prohibited') { dropped.prohibited++; continue; }
    if (k === 'not_a_product') { dropped.notAProduct++; continue; }
    if (k === 'invalid') { dropped.invalidUrl++; continue; }
    let p = map.get(k.id);
    if (!p) {
      p = { id: k.id, kind: k.kind, url: c.url, host: k.host, name: k.kind === 'repo' ? c.repo!.fullName : k.id, matchedTerms: [], candidates: [] };
      map.set(k.id, p);
    }
    p.candidates.push(c);
    if (!p.matchedTerms.includes(c.term)) p.matchedTerms.push(c.term);
    p.launchedAt = minDate(p.launchedAt, c.date);
    // Prefer the Show HN link as the URL to check: it is what the founder launched.
    if (c.source === 'show_hn' && p.kind === 'site') p.url = c.url;
  }
  const all = [...map.values()].map((p) => ({ ...p, matchedTerms: [...p.matchedTerms].sort() }));
  all.sort(byRank);
  return { peers: pickByEra(all, cap), found: all.length, capped: all.length > cap, dropped };
}
