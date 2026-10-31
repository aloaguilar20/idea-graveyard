---
inclusion: always
---

# Evidence Rules - Enforced by Code

## PBT Properties (Property-Based Testing)

These properties MUST hold for every analysis generated:

1. **Evidence Requirement:**
   - For all `StatusClaim` where status ≠ "unknown", there exists at least one `Evidence` with a date

2. **Sample Size:**
   - If known peers < 8, no percentages shown, only "too few cases to conclude"

3. **Idempotency:**
   - Removing a peer and re-adding it leaves the analysis unchanged

4. **Temporal Consistency:**
   - For all `Change`, capture_before.date < capture_after.date
   - Estimated death date never < last_sign_of_life date

5. **Terminology:**
   - No output text contains "copy" or "copied" when referring to a peer

6. **Speculative Marking:**
   - If `show_speculative_insights` = false, no 🔮 insights appear
   - If true, all AI-generated insights without direct evidence MUST have 🔮

## PreToolUse Hook: Blocked Domains

The system MUST NOT make requests to:
- devpost.com (violates ToS)
- producthunt.com web scraping (API only, with permission)
- reddit.com (API restricted)
- twitter.com / x.com (expensive API)

Hook will block with exit code 2 if attempted.

## PostToolUse Hook: Evidence Validation

After any tool that generates `StatusClaim`, `Change`, or `Channel`:
- Run `devils-advocate` agent to attempt refutation
- If refuted, downgrade to "unknown"
- Log coverage: what was checked, what wasn't

## Stop Hook: Full Validation

On analysis completion:
1. Run all PBT properties
2. Check cost < max_cost_per_analysis
3. Validate coverage report completeness
4. Generate evidence audit trail
