import { computeBaseRate, describeBaseRate, describeExclusions, type BaseRate } from './baseRate';
import { buildCoverage, type Coverage, type SourceReport } from './coverage';
import type { IsoDate, Peer } from './types';

export interface Analysis {
  peers: Peer[];
  baseRate: BaseRate;
  baseRateText: string;
  exclusionsText: string | null;
  coverage: Coverage;
}

/**
 * Pure function of the peer *set*: peers are put in canonical order first,
 * so removing a peer and adding it back yields an identical analysis (P3).
 */
export function buildAnalysis(input: {
  peers: readonly Peer[];
  analyzedAt: IsoDate;
  sources: readonly SourceReport[];
  aiCostUsd?: number;
  aiCapUsd?: number;
}): Analysis {
  const peers = [...input.peers].sort((a, b) => a.id.localeCompare(b.id));
  const baseRate = computeBaseRate(peers);
  return {
    peers,
    baseRate,
    baseRateText: describeBaseRate(baseRate),
    exclusionsText: describeExclusions(baseRate),
    coverage: buildCoverage({ ...input, peers, baseRate }),
  };
}

export function withoutPeer(peers: readonly Peer[], id: string): Peer[] {
  return peers.filter((p) => p.id !== id);
}
