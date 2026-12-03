import type { BaseRate } from './baseRate';
import type { IsoDate, Peer } from './types';

export type SourceId = 'show_hn' | 'github' | 'itunes' | 'wayback' | 'http' | 'dns' | 'rdap' | 'pages' | 'ai';

export interface SourceReport {
  source: SourceId;
  state: 'checked' | 'failed' | 'skipped';
  /** Why it failed or was skipped, in plain English. */
  reason?: string;
  /** Peers that could not be checked with this source. */
  peersAffected?: number;
}

export interface Coverage {
  analyzedAt: IsoDate;
  sources: SourceReport[];
  peersFound: number;
  peersWithProvenStatus: number;
  peersUnknown: number;
  excludedFromBaseRate: number;
  aiCostUsd: number;
  aiCapUsd: number;
}

export function buildCoverage(input: {
  analyzedAt: IsoDate;
  peers: readonly Peer[];
  sources: readonly SourceReport[];
  baseRate: BaseRate;
  aiCostUsd?: number;
  aiCapUsd?: number;
}): Coverage {
  const proven = input.peers.filter((p) => p.claim.status !== 'unknown').length;
  const ex = input.baseRate.excluded;
  return {
    analyzedAt: input.analyzedAt,
    sources: [...input.sources].sort((a, b) => a.source.localeCompare(b.source)),
    peersFound: input.peers.length,
    peersWithProvenStatus: proven,
    peersUnknown: input.peers.length - proven,
    excludedFromBaseRate: ex.unknown_status + ex.not_same_idea + ex.app_search_only + ex.user_product + ex.ai_suggested,
    aiCostUsd: input.aiCostUsd ?? 0,
    aiCapUsd: input.aiCapUsd ?? 0.25,
  };
}

export function describeCoverage(c: Coverage): string {
  const failed = c.sources.filter((s) => s.state !== 'checked');
  const failedText = failed.length
    ? ` Not fully checked: ${failed.map((s) => `${s.source} (${s.reason ?? s.state}${s.peersAffected ? `, ${s.peersAffected} peers` : ''})`).join('; ')}.`
    : '';
  return (
    `${c.peersFound} attempts found, ${c.peersWithProvenStatus} with a proven status, ${c.peersUnknown} unknown.` +
    failedText +
    ` AI cost $${c.aiCostUsd.toFixed(2)} of $${c.aiCapUsd.toFixed(2)}.`
  );
}
