# Design: app-niche

## Flow (orchestrator)
```
search (HN, GitHub; no App Store here)            per term
apps   (iTunes Search: phrases × stores + seeds)  1 step, ≤ 40 requests
relevance (apps first, all candidates, batches of 60)
cap 40 apps: same_idea, then adjacent, by ratings
check sites/repos                                  per peer (unchanged)
relevance (sites/repos)                            1 call (unchanged)
read / ghost / user                                (unchanged; apps read via sellerUrl as today)
reviews (RSS: up to 10 same-idea apps × 2 stores)  1 step, ≤ 20 requests
```

## Modules
| File | Pure? | Role |
|---|---|---|
| `src/core/terms.ts` | yes | `proposeTerms` without single words when ≥ 2 phrases; `appPhrases(idea)` |
| `src/sources/itunes.ts` | adapter | `AppRecord` + `languages`, `contentRating`, `version`, `ratingsCurrentVersion`, `byStore`; `searchNiche(phrases, stores, ctx)` |
| `src/sources/reviews.ts` | adapter | iTunes RSS `customerreviews/page=1/id=<id>/sortby=mostrecent/json` → `Review[]` |
| `src/core/complaints.ts` | yes | themes, counts, quotes, rating trend, moves input |
| `src/core/appNiche.ts` | yes | listed-app group: statuses, concentration, launches per year, localized names |
| `src/core/benchmark.ts` | yes | complaint moves (Req 4.5) |
| `src/core/facts.ts`, `src/ai/facts.ts` | — | market-size filter (Req 5.1) |
| `src/ai/deck.ts` | — | competitor names with quote check (Req 5.2) |
| `src/analysis/steps.ts`, `local.ts`, `worker/index.ts`, `src/ui/api.ts` | — | `apps` and `reviews` steps |
| `src/core/report.ts` | yes | `report.appNiche`, `report.voice` |
| UI | — | `AppNiche.tsx` (graveyard), `UserComplaints.tsx` (what to do) |

## Data kept in the saved analysis
- `apps`: the capped app records (no descriptions beyond 1,500 chars).
- `reviews`: per app, `{ read, low: Review[] }`: only reviews of 3 stars or less are kept, text cut at 400 characters, so the saved analysis stays small enough for session storage.

## Evidence
- A review quote is evidence of what a user wrote, not of what the app does. The UI says "users write", never "the app does".
- The review link is the RSS URL for that app and store (the RSS has no per-review URL).
- Themes are counted by patterns; the UI calls them "reviews that mention", not a classification.

## Survivorship
The listed-app group can only show apps still listed. Fading means "listed, no update in 24 months", never "dead". The note from Req 3.3 is part of the report, not of the component.
