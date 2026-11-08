# Tasks: peer-discovery

- [x] 1. `proposeTerms` with unit tests (Req 1.1)
- [x] 2. Host helpers and filters (Req 2.2, 3.1)
- [x] 3. `groupCandidates` with cap and ordering (Req 3)
- [x] 4. Source context with injected fetch, sleep and User-Agent (Req 2.3, 4.5)
- [x] 5. Show HN adapter, tested on a recorded response (Req 2.1, 1.3)
- [x] 6. GitHub adapter, tested on a recorded response (Req 2.1)
- [x] 7. Wayback adapter with pacing and one retry, tested on recorded CDX (Req 4.1, 4.3)
- [x] 8. Site and DNS checks (Req 4.1, 4.2)
- [x] 9. `discover` orchestration with source failure reporting (Req 4.4)
- [x] 10. Live smoke run from the CLI on one term (manual, not in CI)

## Verification (2026-11-08)

- 8 unit tests in `src/core/discovery.test.ts`, 7 adapter tests in `src/sources/sources.test.ts` (recorded responses, no network).
- Live run `npm run dig -- "Uptime monitoring for developers" --terms "uptime monitoring,status page,website monitoring,downtime alerts"`: 214 peers found, 40 checked, 16 active, 5 inactive, 13 closed, 5 unknown, every known status with evidence, no source failures. The Python validation run of the same day gave 16 / 5 / 14 / 5.
- Single-term live run: 32 s for 40 peers.
