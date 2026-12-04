---
inclusion: always
---

# Evidence Rules - Enforced by Code

Source of truth: `docs/REQUIREMENTS.md` sections 5 (R4, R5, R22) and 9. This file only describes rules and automation that actually exist; if you add or remove a hook, update this file in the same change.

## Status rules (R4.3)

Status is decided by deterministic code in `src/core/status.ts`, never by an LLM.

| Status | Rule |
|---|---|
| `closed` | Linked shutdown announcement (including a redirect to a page that names the product and announces its end, e.g. atom.io → github.blog "Sunsetting Atom"), OR domain does not resolve / refuses connections today AND last 200 capture in Wayback is older than 90 days |
| `inactive` | Site responds today BUT repo archived, OR last commit > 24 months, OR no Wayback content change in > 24 months, OR parked domain |
| `active` | Site responds today (same-domain redirects followed) AND a commit or Wayback content change in the last 12 months |
| `acquired` | Linked acquisition announcement: only for a site that redirects to another domain today, with the first Hacker News headline that says the product was bought by the company it now redirects to (`src/core/announcements.ts`) |
| `unknown` | Anything else, including other cross-domain redirects (the explanation names the target domain) |

A 403 or bot challenge counts as "responds". Our own HTTP/DNS checks are evidence, dated, with source "Idea Graveyard check".

## Properties that MUST hold (PBT over the real `src/core/`)

1. Every `StatusClaim` with status ≠ `unknown` has at least one dated `Evidence`.
2. Fewer than 8 peers with known status → no percentage anywhere in the output; show "Too few cases to conclude" or plain counts.
3. Removing a peer and re-adding it leaves the analysis unchanged.
4. For every `Change`, `before.date < after.date`.
5. A closure range never starts before the last sign of life.
6. No generated text uses "copy" or "copied" for a peer; use "similar idea".
7. Status does not depend on the order in which evidence arrives.
8. `show_speculative_insights = false` → no 🔮 output; `true` → every AI insight without direct evidence carries 🔮.
9. Every `Recommendation` and `Gap` links to at least one peer with evidence, and its count matches the benchmark it comes from.
10. No playbook text uses predictive language ("will succeed", "will fail", "guarantee", "chance of").
11. Recorded AI cost of an analysis never exceeds the configured cap.

Tests must import production code from `src/core/`. A test that only exercises helpers defined inside the test file does not count.

## Active hooks (`.kiro/hooks/`)

- **Block prohibited data sources** (`PreToolUse`): `.kiro/scripts/check-prohibited-domains.js` exits 2 for any URL on devpost.com, producthunt.com (except `api.producthunt.com`), reddit.com, redd.it, twitter.com, x.com, apps.apple.com or play.google.com, including URLs nested in Wayback links. If it blocks a call, do not retry it.
- **Test evidence core on save** (`PostFileSave` on `src/core/**` and `src/sources/**`): runs `vitest` on `src/core` and `tests/pbt`.

- **UI tone check on save** (`PostFileSave` on `src/ui/**` and `src/pages/**`): `.kiro/scripts/check-ui-tone.ts` runs the engine's tone rule (`src/core/tone.ts`) over UI text and fails on predictive language ("will succeed", "probability", "guaranteed"). If it fails, rewrite the sentence as what happened, with its source.

There is intentionally no `Stop` hook.

## AI output

- **Field card (R1.2)** (`src/ai/field.ts`): before a dig the AI proposes what the product is, the kinds of alternatives and up to 6 search terms; the code counts each term on Show HN and drops terms with no posts. Applied without asking the user, shown as 🔮, saved in the case.
- **Known attempts** (`src/ai/field.ts`, `src/core/fieldTerms.ts`): the AI may name products it knows tried the idea, living or closed. The code checks each one with the same status rules; they are shown with their evidence and excluded from the rate (`ai_suggested`), because the AI chose them (`tests/pbt/alternative.pbt.test.ts`).
- **Terms** (`src/core/fieldTerms.ts`): a proposed term with no Show HN posts is dropped; one with more than 1,000 is dropped when 3 useful ones remain; out-of-range terms get one more AI call for replacements.
- **Two readings per product** (`src/ai/relevance.ts`): same idea (base rate, cohort, graveyard) and alternative a buyer weighs (Where you stand only). The alternative label never changes the rate, the cohort or the plan (`tests/pbt/alternative.pbt.test.ts`).

The LLM may extract (message, audience) and phrase text. It never decides status, dates, counts, gaps or playbook order. Its output goes through the same evidence types; anything without direct evidence is an `Opinion` marked 🔮.
