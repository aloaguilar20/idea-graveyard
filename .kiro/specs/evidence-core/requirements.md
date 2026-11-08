# Requirements: evidence-core

Pure engine that turns dated signals about each peer into a status claim, a closure range, a base rate and a coverage report. No I/O. Everything user-facing in later specs (benchmark, playbook, UI) reads from this.

Source: `docs/REQUIREMENTS.md` v0.7, R4, R5, R9, R11 and §9 (properties 1, 2, 3, 5, 6, 7). Validation data: `docs/demo-validation.md`.

## Glossary

- **Peer (Attempt):** a product that tried the same idea. Kinds: `site`, `repo`, `app`.
- **Signals:** dated observations about a peer, gathered by `src/sources/` (HTTP check, DNS check, Wayback captures, repo metadata, App Store metadata, announcements).
- **Evidence:** one dated, linkable observation shown to the user.
- **Known status:** any status other than `unknown`.

## Requirement 1: Status from signals (R4.1–R4.3, R4.6)

**User story:** As a founder, I want each peer's status decided by explicit rules so that I can trust why it is shown as active or closed.

1.1 THE engine SHALL assign exactly one status per peer: `active`, `inactive`, `closed`, `acquired` or `unknown`.
1.2 THE engine SHALL return, with every status, the identifier of the rule that produced it and a one-sentence English explanation.
1.3 WHEN a linked shutdown announcement exists, THE engine SHALL return `closed`.
1.4 WHEN the domain does not resolve, refuses connections, or redirects to a domain marketplace, AND the last live (HTTP 200) Wayback capture is older than 90 days, THE engine SHALL return `closed`. With no live capture at all, or one from the last 90 days, the status is `unknown` (our own check alone is not enough to call a product closed).
1.5 WHEN the site responds today but the repo is archived, or the last commit is older than 24 months, or the last Wayback content change is older than 24 months, or the page is a parked-domain page, THE engine SHALL return `inactive`.
1.6 WHEN the site responds today (same-site redirects allowed) AND there is a commit or a Wayback content change within the last 12 months, THE engine SHALL return `active`.
1.7 WHEN a peer is a repo without a site, THE engine SHALL decide from the repo only: archived or last commit > 24 months → `inactive`; commit ≤ 12 months → `active`; otherwise `unknown`.
1.8 WHEN a peer is an app, THE engine SHALL decide from App Store metadata: version ≤ 12 months → `active`; > 24 months → `inactive`; no longer listed AND known from another source → `closed`; otherwise `unknown`.
1.9 WHEN a linked acquisition announcement exists, THE engine SHALL return `acquired`.
1.10 IF no rule applies, including a redirect to another domain, THEN THE engine SHALL return `unknown`.
1.11 A 403 response or a bot challenge SHALL count as "responds".
1.12 THE engine SHALL record its own HTTP and DNS checks as evidence dated with the check time and source "Idea Graveyard check".
1.13 THE engine SHALL take the current time as an input and never read the clock.

## Requirement 2: Evidence invariant (R4.2, R4.4)

2.1 Every status other than `unknown` SHALL carry at least one dated evidence item. The type system SHALL make a known status without evidence impossible to construct.
2.2 Every evidence item SHALL have a kind, an ISO date, a URL or the check source, and a source label.
2.3 THE result SHALL NOT depend on the order in which signals or evidence arrive.

## Requirement 3: Closure range (R4.5)

3.1 WHEN the status is `closed` or `inactive`, THE engine SHALL compute a closure range from the last sign of life to the first sign of closure.
3.2 The range start SHALL NEVER be earlier than the last sign of life, and the range end SHALL NEVER be earlier than the start.
3.3 THE engine SHALL NEVER present the closure as a single exact day unless both ends are equal.

## Requirement 4: Base rate (R5)

4.1 WHEN at least 8 peers have a known status, THE engine SHALL report how many are still active and the median lifespan of closed and inactive peers.
4.2 IF fewer than 8 peers have a known status, THEN THE engine SHALL report "Too few cases to conclude" and the output SHALL contain no percentage.
4.3 THE engine SHALL phrase the base rate as a description of the past ("Of 23 attempts, 4 are still active"), never as a probability for the user.
4.4 THE engine SHALL exclude from the base rate: `unknown` peers, the user's own product, peers not classified as `same idea` (R3.7), and apps found only by App Store search (R5.5). It SHALL report how many were excluded and why.
4.5 Removing a peer and adding it back SHALL leave the base rate and every derived number unchanged.

## Requirement 5: Coverage (R9)

5.1 THE engine SHALL build a coverage report with: sources checked, sources that failed or were skipped with the reason, peers found, peers with proven status, unknown peers, peers excluded from the base rate, and AI cost (including 0).
5.2 WHEN a source failed for some peers, THE coverage report SHALL say how many peers were affected.

## Requirement 6: Tone (R11)

6.1 THE engine SHALL provide a tone check that flags "copy" and "copied" when used about a peer, and predictive phrases ("will succeed", "will fail", "chance of success", "probability", "guarantee").
6.2 Every text produced by this module SHALL pass the tone check.

## Correctness properties (PBT)

- P1 For every claim with a known status, `evidence.length ≥ 1` and every evidence item has a valid date.
- P2 With fewer than 8 known peers, the base-rate text contains no `%`.
- P3 Removing and re-adding any peer leaves the analysis deeply equal.
- P5 For every closure range, `lastAlive ≤ start ≤ end`.
- P6 No text produced by this module fails the tone check.
- P7 `decideStatus` returns the same claim for any permutation of its evidence-producing signals.
