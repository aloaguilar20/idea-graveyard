import { daysBetween } from './dates';
import type { Peer } from './types';

/** R5.1: minimum number of peers with a known status before showing rates. */
export const MIN_KNOWN_FOR_RATE = 8;
/** A median of 1 or 2 lifespans is an anecdote, not a pattern (live run: "14.9 years (1 case)"). */
export const MIN_LIFESPAN_SAMPLE = 3;

export type ExclusionReason = 'unknown_status' | 'user_product' | 'not_same_idea' | 'app_search_only' | 'ai_suggested';

export interface BaseRate {
  /** Peers with a known status included in the rate. */
  known: number;
  active: number;
  inactive: number;
  closed: number;
  acquired: number;
  /** Median lifespan in years of closed or inactive peers with launch and last-alive dates; null if none. */
  medianLifespanYears: number | null;
  lifespanSample: number;
  enough: boolean;
  excluded: Record<ExclusionReason, number>;
}

export function exclusionReason(p: Peer): ExclusionReason | null {
  if (p.isUserProduct) return 'user_product';
  if (p.appSearchOnly) return 'app_search_only';
  if (p.relevance && p.relevance !== 'same_idea') return 'not_same_idea';
  // A product the AI chose to name could tilt the rate (it may know the dead better than the living).
  if (p.suggestedByAi) return 'ai_suggested';
  if (p.claim.status === 'unknown') return 'unknown_status';
  return null;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export function computeBaseRate(peers: readonly Peer[]): BaseRate {
  const excluded: Record<ExclusionReason, number> = { unknown_status: 0, user_product: 0, not_same_idea: 0, app_search_only: 0, ai_suggested: 0 };
  const counts = { active: 0, inactive: 0, closed: 0, acquired: 0 };
  const lifespans: number[] = [];
  for (const p of peers) {
    const reason = exclusionReason(p);
    if (reason) {
      excluded[reason] += 1;
      continue;
    }
    const claim = p.claim;
    if (claim.status === 'unknown') continue;
    counts[claim.status] += 1;
    // Repo-only peers are left out of lifespans: a repo created and abandoned the same day was never a launch
    // (live run 2026-11-08: 23 cases with a median of 0 years).
    if ((claim.status === 'closed' || claim.status === 'inactive') && claim.closure && p.launchedAt && p.kind !== 'repo') {
      const days = daysBetween(p.launchedAt, claim.closure.lastAlive);
      if (days >= 0) lifespans.push(days / 365.25);
    }
  }
  const known = counts.active + counts.inactive + counts.closed + counts.acquired;
  const m = median(lifespans);
  return {
    known,
    ...counts,
    medianLifespanYears: m === null ? null : Math.round(m * 10) / 10,
    lifespanSample: lifespans.length,
    enough: known >= MIN_KNOWN_FOR_RATE,
    excluded,
  };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Observation language only (R5.3). No percentage below the threshold (P2). */
export function describeBaseRate(r: BaseRate): string {
  if (!r.enough) {
    return `Too few cases to conclude: ${plural(r.known, 'attempt', 'attempts')} with a known status, ${r.active} still active.`;
  }
  const pct = Math.round((r.active / r.known) * 100);
  const head = `Of ${r.known} attempts with a known status, ${r.active} ${r.active === 1 ? 'is' : 'are'} still active (${pct}%).`;
  const life =
    r.medianLifespanYears !== null && r.lifespanSample >= MIN_LIFESPAN_SAMPLE
      ? ` Median lifespan of closed or inactive attempts: ${r.medianLifespanYears >= 1 ? plural(r.medianLifespanYears, 'year', 'years') : plural(Math.round(r.medianLifespanYears * 12), 'month', 'months')} (${plural(r.lifespanSample, 'case', 'cases')}).`
      : '';
  return head + life;
}

export function describeExclusions(r: BaseRate): string | null {
  const parts: string[] = [];
  if (r.excluded.unknown_status) parts.push(`${r.excluded.unknown_status} with unknown status`);
  if (r.excluded.not_same_idea) parts.push(`${r.excluded.not_same_idea} not the same idea`);
  if (r.excluded.ai_suggested) parts.push(`${r.excluded.ai_suggested} named by the AI as known attempts (shown, not counted)`);
  if (r.excluded.app_search_only) parts.push(`${r.excluded.app_search_only} found only through App Store search, which lists live apps only`);
  if (r.excluded.user_product) parts.push('your product');
  return parts.length ? `Not counted: ${parts.join(', ')}.` : null;
}
