# Tasks: evidence-core

- [x] 1. Types in `src/core/types.ts` with non-empty evidence for known statuses (Req 2.1)
- [x] 2. Date helpers with injected `now` (Req 1.13)
- [x] 3. `decideStatus` with the ordered rule table (Req 1, 2.3)
  - [x] 3.1 Unit tests reproducing the validation cases: `bedtime-ai.nokk.io` closed, `storybooks.app` active, `fyipe.com` closed via domain marketplace, repo-only and app rules
- [x] 4. Closure range (Req 3)
- [x] 5. Base rate and its English text (Req 4)
- [x] 6. Coverage report (Req 5)
- [x] 7. Tone check (Req 6)
- [x] 8. `buildAnalysis` with canonical ordering (Req 4.5)
- [x] 9. PBT: P1, P2, P3, P5, P6, P7 in `tests/pbt/evidence-core.pbt.test.ts`
- [x] 10. Remove `tests/pbt/evidence-business-rules.test.ts` (tests helpers defined inside the test, not production code)

## Verification (2026-11-08)

- 12 unit tests in `src/core/status.test.ts`, using signals recorded in the validation run.
- 6 properties in `tests/pbt/evidence-core.pbt.test.ts` (up to 2 000 runs each), about 0.6 s.
- Mutation check: making the low-sample text include a percentage fails P2; letting a closure start after its end fails P5.
