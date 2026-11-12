# Tasks

- [x] 1. Spec (requirements, design, tasks)
- [x] 2. Core: `velocity.ts`, `adtrail.ts` with one test each (truncated history never "rising"; tag patterns on real snippets)
- [x] 3. Sources: review history, Wayback paths and yearly captures, YouTube, Podcast Index, Google Ads (BigQuery)
- [x] 4. Steps and orchestrator stage `growth`; Worker routes for the two keyless steps
- [x] 5. Keyed runner `src/analysis/keyed.ts`; `dig` uses it; new `npm run growth -- <slug>`
- [x] 6. Report section, `GrowthPanel` on Compare, brief section
- [x] 7. Docs: REQUIREMENTS sources table and R24, `docs/GROWTH_SETUP.md`, `.env.example`
- [x] 8. Checks: typecheck (app, worker), tests, build, short live run on 2–3 Biblicuentos peers
- [ ] 9. Manual (user): create keys, run `npm run growth -- biblicuentos`
- [x] 10. Own step "How they grow" and growth moves in What to try (`src/core/growthMoves.ts`, test)
