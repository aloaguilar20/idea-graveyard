# Design: evidence-core

## Files

| File | Responsibility |
|---|---|
| `src/core/types.ts` | Domain types. `KnownStatusClaim` requires a non-empty evidence tuple |
| `src/core/dates.ts` | Date helpers on ISO strings with an injected `now` |
| `src/core/status.ts` | `decideStatus(signals, now)` and the rule table |
| `src/core/baseRate.ts` | `computeBaseRate(peers)` and `describeBaseRate(result)` |
| `src/core/coverage.ts` | `buildCoverage(input)` |
| `src/core/tone.ts` | `checkTone(text)` |
| `src/core/analysis.ts` | `buildAnalysis(peers, options)`: canonical ordering, base rate, coverage |
| `src/core/index.ts` | Public exports |
| `tests/pbt/evidence-core.pbt.test.ts` | Properties P1, P2, P3, P5, P6, P7 over the real modules |

## Types (summary)

```ts
type Status = 'active' | 'inactive' | 'closed' | 'acquired' | 'unknown';
type KnownStatus = Exclude<Status, 'unknown'>;
type NonEmpty<T> = readonly [T, ...T[]];

interface Evidence {
  kind: 'snapshot' | 'commit' | 'post' | 'announcement' | 'http_check' | 'dns_check' | 'rdap' | 'app_store';
  date: IsoDate;            // YYYY-MM-DD
  url: string;              // link, or 'idea-graveyard:check' for own checks
  source: string;           // 'Wayback Machine', 'GitHub', 'Idea Graveyard check', ...
  note?: string;
}

type StatusClaim =
  | { status: 'unknown'; rule: RuleId; explanation: string; evidence: readonly Evidence[] }
  | { status: KnownStatus; rule: RuleId; explanation: string; evidence: NonEmpty<Evidence>; closure?: ClosureRange };

interface ClosureRange { lastAlive: IsoDate; start: IsoDate; end: IsoDate }
```

`PeerSignals` is a plain record with optional parts: `http`, `dns`, `wayback`, `repo`, `app`, `announcements`, `posts`. Sources fill it; the engine never fetches.

## Status rules

Rules are evaluated in a fixed order; the first match wins. The order is part of the contract and listed in `RULES` so the UI can show it.

| Order | RuleId | Status |
|---|---|---|
| 1 | `announcement_acquired` | acquired |
| 2 | `announcement_shutdown` | closed |
| 3 | `app_*` (only for kind `app`) | active / inactive / closed / unknown |
| 4 | `repo_*` (only for kind `repo`) | active / inactive / unknown |
| 5 | `site_down_stale` | closed |
| 6 | `site_for_sale_stale` | closed |
| 7 | `site_down_recent`, `site_for_sale_recent` | unknown |
| 8 | `site_cross_domain_redirect` | unknown |
| 9 | `site_parked` | inactive |
| 10 | `site_repo_archived` | inactive |
| 11 | `site_recent_change` | active |
| 12 | `site_stale` | inactive |
| 13 | `no_rule` | unknown |

"Recent change" = latest of (last commit, last Wayback content change) within 12 months. "Stale" = that latest date older than 24 months. Between 12 and 24 months with a live site → `no_rule` (unknown), matching the validation run.

Order independence (P7): signals are records, and list-valued signals (`announcements`, `posts`) are sorted by date then URL before use. Evidence is sorted by date, kind, URL.

## Closure range

- `lastAlive` = latest of: last live Wayback capture, last commit, last App Store version.
- `end` = the check time for down/for-sale sites; the announcement date for shutdowns; for `inactive`, the check time.
- `start` = `lastAlive`. If `end < start` (clock skew in data), `end = start`.

## Base rate

Included peers: known status, not the user's product, relevance `same_idea` or relevance missing (AI unavailable → fallback decided upstream), and not `appSearchOnly`.

Lifespan of a closed/inactive peer = `closure.lastAlive − launchedAt` in years, only if both exist. Median over those.

Text (English, observation language):
- n ≥ 8: `Of {n} attempts with a known status, {a} are still active ({p}%).` plus `Median lifespan of closed or inactive attempts: {y} years.` when available.
- n < 8: `Too few cases to conclude: {n} attempts with a known status, {a} still active.`

## Analysis and idempotency

`buildAnalysis` sorts peers by id before computing anything, so the result is a pure function of the peer set (P3).
