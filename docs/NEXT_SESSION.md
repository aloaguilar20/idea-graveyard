# Next session: plan

Written Nov 23, 2026, after the third Kiro dig. Read with [ROADMAP.md](./ROADMAP.md). Deadline per the roadmap: submit by Thursday Dec 3; check against the real date first.

## Why the approach changes

Three Kiro digs in a row each exposed one gap, and each fix was made for that one case. One fix hurt the next dig (GitHub stars filled the 40 places with 2026 repos). Four problems sit under the patches:

1. **Two questions share one list.** "Who tried this before, and what happened?" needs an explicit, public sampling frame (Show HN, GitHub, App Store launches, failures included). "Who are my competitors today?" needs the market a buyer sees, including big-company products that never launch on Show HN (Claude Code, Codex, GitHub Copilot). Answering both from the same 40 peers leaves Kiro's main rivals out, and named or AI-suggested rivals bend the rate.
2. **Tuning to one case.** Kiro is a hard case for the core idea (young market, incumbents, few and recent closures). ai-bedtime-stories shows the graveyard far better.
3. **Judged by eye.** No fixed set of ideas with expected results, so no way to tell if a change helped or moved the problem.
4. **Shallow plan.** Moves come from five page traits (price, free plan, trial, main button, social proof); survivors and dead products look alike on them. The Séance (R6: what survivors changed over time, from Wayback captures) is still unbuilt and is where a deeper answer is.

## Plan, in order

1. **Freeze Kiro.** Leave `public/demo/kiro.json` as is (or one re-run with Claude Code, Codex and GitHub Copilot in step 3). Do not list it on the landing; do not change the engine for it.
2. **Evaluation set (2–3 days with step 1).** About 5 ideas of different kinds: a consumer app, a developer tool, a B2B SaaS, one in Spanish, one with well-known closures. For each, write from public sources (with links) a few closed products the dig should find and a few that should be "same idea". The author approves the list before anything is measured. Then a script that reports, per dig:
   - how many of the expected products were found, and with which status;
   - share of the 40 peers that are the same idea;
   - how many have a status proven by dated evidence.
   Every engine change is judged by these numbers across the whole set. This is ROADMAP N.11, made measurable.
3. **Separate the two questions in the report** (only if step 2 shows it matters). The rate and the graveyard come from the launch record. The competition comes from the market: competitors you name, AI suggestions checked by the code, and product pages inside big domains (`github.com/features/copilot`, `openai.com/codex`), whose status is read from that page and its own Wayback history, never from the company's domain.
4. **Séance (R6)**, only once the public deploy (N.1) and the video (E.2) are safe.

Before step 2, the deadline items still pending: public deploy (N.1), video (E.2), Kiro visibility in the write-up (K.1–K.6).

## Smaller items left open

- **Move order:** the plan leads with the weakest move ("price between $8 and $10", 3 products, small sample) because moves sort by horizon before strength. Sort by strength of evidence first; check Biblicuentos and ai-bedtime-stories don't get worse.
- **Count wording:** in the Kiro case the field says "1 of 12" while the verdict says "2 of 11" (the acquired product is in one count and not the other).
- **"Main button invites a free try"** was 0 of 8 for developer tools: a row with no information in that niche.
- **Optional AI key for the field card (judges bring their own, else free).** Key kept in the browser's `sessionStorage`, sent only with the field-card request, never stored or logged by the Worker, with a cost cap and fallback to Workers AI; How we know names the model used. Measure first: does a stronger model name Kite, Codota or Atom for the Kiro idea? Needs an OpenRouter key in `.env` and a chosen model (check prices first).
- **The "Measure how they grow" button** on a live case is still untested in a real dig.

## State at the end of this session

- Nothing is committed since the cleanup of Nov 13 (deleted Bible demos, MCP v0.2.0, web competitors, redirects, field card, Where you stand for the web, era quotas). 117 tests pass; app, Worker and MCP typecheck; the build passes. Commit in a few commits by topic before new work.
- `wrangler dev` was left running on port 8787.
- If a test run seems to hang, run it with a hard time limit (a stuck run blocked the shell on Nov 23; the code was fine).
