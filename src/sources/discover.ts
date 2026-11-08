import { groupCandidates, type Candidate, type PeerDraft } from '../core/discovery';
import type { SourceReport } from '../core/coverage';
import { decideStatus } from '../core/status';
import type { Peer, PeerSignals } from '../core/types';
import { SourceError, type SourceContext } from './context';
import { searchGithubRepos } from './github';
import { searchShowHn } from './hn';
import { checkDns, checkSite } from './site';
import { createWaybackClient } from './wayback';

export interface TermReport {
  term: string;
  showHnTotal?: number;
  githubTotal?: number;
  tooBroad: boolean;
}

export interface DiscoveryResult {
  peers: Peer[];
  terms: TermReport[];
  sources: SourceReport[];
  found: number;
  capped: boolean;
  dropped: { prohibited: number; notAProduct: number; invalidUrl: number };
}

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
  | { stage: 'checked'; index: number; total: number; id: string; status: string; ms: number };

export async function discover(
  terms: readonly string[],
  ctx: SourceContext,
  onProgress: (p: DiscoveryProgress) => void = () => undefined,
): Promise<DiscoveryResult> {
  const failures: Failures = new Map();
  const termReports: TermReport[] = [];
  const candidates: Candidate[] = [];

  for (const term of terms) {
    onProgress({ stage: 'search', term });
    const report: TermReport = { term, tooBroad: false };
    const [hn, gh] = await Promise.allSettled([searchShowHn(term, ctx), searchGithubRepos(term, ctx)]);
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

  const used: SourceReport['source'][] = ['show_hn', 'github', 'wayback', 'http', 'dns'];
  const sources: SourceReport[] = used.map((source) => {
    const f = failures.get(source);
    return f ? { source, state: 'failed', reason: f.reason, peersAffected: f.peers || undefined } : { source, state: 'checked' };
  });

  return { peers, terms: termReports, sources, found: grouped.found, capped: grouped.capped, dropped: grouped.dropped };
}
