import { hostOf, isNotAProduct, isProhibited, productHost } from './hosts';
import type { IsoDate, PeerKind } from './types';

/** One search hit, before grouping (peer-discovery design.md). */
export interface Candidate {
  source: 'show_hn' | 'github';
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

/** R3.2–R3.4: group by product, cap at 40, order by matched terms, candidates, earliest date. */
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
  all.sort(
    (a, b) =>
      b.matchedTerms.length - a.matchedTerms.length ||
      b.candidates.length - a.candidates.length ||
      (a.launchedAt ?? '9999').localeCompare(b.launchedAt ?? '9999') ||
      a.id.localeCompare(b.id),
  );
  return { peers: all.slice(0, cap), found: all.length, capped: all.length > cap, dropped };
}
