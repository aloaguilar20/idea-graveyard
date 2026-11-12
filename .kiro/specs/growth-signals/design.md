# Design

## Core (pure)
- `src/core/velocity.ts`: `VelocitySample` (months histogram per app and store, `visibleFrom`), `buildVelocity()`
  → 24-month series per app, `rising` (G1.2), fastest new apps.
- `src/core/adtrail.ts`: `detectAdTags(html)`, `campaignPaths(cdxRows)`, `MarketingSignal`, `buildGrowth()` →
  the report section (series + signals per app + counts + coverage + notes).

## Sources (injected fetch)
- `reviews.ts`: `fetchReviewHistory()` paginates the RSS until the window is covered or page 10.
- `wayback.ts`: `paths(host)` (CDX `host/*`, collapse=urlkey) and `yearly(host)` (one capture per year).
- `youtube.ts`, `podcastindex.ts`, `googleads.ts`: keyed adapters. Keys go in headers, never in URLs
  (the response cache is keyed by URL). Podcast Index auth uses `crypto.subtle` SHA-1.
- The Google service-account token is made in `scripts/google-token.ts` (Node crypto), outside `src/`.

## Analysis
- Steps `velocity(appId, store)` and `adTrail({ appId, site })`, one app per call (≤ 10 requests, fits a Worker call).
- Orchestrator stage `growth` after reviews: picks the apps, runs both steps, stores `velocity`, `marketing`
  and `growthCoverage` in the saved analysis.
- `src/analysis/keyed.ts`: YouTube, Podcast Index and Google Ads for the same apps; used by `dig` and `growth` scripts.

## Report and UI
- `report.growth` built by `buildGrowth()`.
- `GrowthPanel` on the Compare page: one row of 24 monthly bars per app (SVG, hatched where not visible),
  "Rising" badge, signal chips with date and link, counts line, notes, coverage. Table alternative for screen readers.
- Brief: a "How they grow" section.
