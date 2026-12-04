# Tasks: app-niche

- [x] 1. `proposeTerms` drops single words when there are ≥ 2 phrases; `appPhrases` (Req 1.1, 1.5)
- [x] 2. `AppRecord` keeps languages, content rating, version, per-store ratings and names; `searchNiche` (Req 1.2, 2.1)
- [x] 3. `apps` step with seeds; orchestrator: app relevance before the cap (Req 1.3, 1.4)
- [x] 4. `src/core/appNiche.ts` and `report.appNiche` with the survivorship note (Req 3)
- [x] 5. Reviews adapter (recorded RSS test) and `reviews` step (Req 4.1)
- [x] 6. `src/core/complaints.ts` with the count property; rating trend (Req 4.2–4.4)
- [x] 7. Complaint moves in the benchmark (Req 4.5)
- [x] 8. Deck: market-size filter, competitor names (Req 5)
- [x] 9. Worker routes, `remoteSteps`, `localSteps` (Req 6.1)
- [x] 10. UI: app niche on Graveyard, complaints card on What to do, coverage (Req 6.2–6.4)
- [x] 11. Live run "Bible stories for kids" with the deck; compare with the manual review of Nov 9 (internal)
- [x] 12. Research: an AppKittie-like layer with free, allowed sources (`docs/`)

Next (not in this spec): market map R23 (task 1.6h) on top of `byStore`.

## Verification (2026-11-09)
- 64 tests pass (new: phrase regression, market-size regression, reviews RSS on a recorded response, complaint-count property, move threshold).
- Live CLI run "Bible stories for kids" (`--apps --seeds Hallow`): 264 app candidates in US, MX, ES, BR; 28 off topic, 4 unrelated, 40 kept. Superbook, Bible App for Kids, Minno, God for Kids, SunScool and Bible for kids Bedtime stories are in. 31 active, 7 Fading; the two most-rated hold 68% of US ratings. 340 reviews from the last 24 months, 70 low; 1 move (paywall, 17 of 70 in 3 apps). 218 s, 516 neurons.
- Worker routes `/api/step/apps` and `/api/step/reviews` answer through `wrangler dev`; bad ids are rejected with 400.
- axe (WCAG A/AA): no violations on Graveyard and What to do for this case. Initial JS 82 KB gzip.
- Difference with the manual review: reviews are now limited to the last 24 months, so the accuracy complaints (mostly 2022–2023) no longer make a move.
