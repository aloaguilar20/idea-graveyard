# Idea Graveyard: roadmap

Version 2.0 · Nov 9, 2026 · Deadline: **Friday Dec 4, 2026, 2:00 PM PT** (submit by Thursday Dec 3 night).
Sources: [REQUIREMENTS.md](./REQUIREMENTS.md), [UX_UI.md](./UX_UI.md), [UI_REVIEW.md](./UI_REVIEW.md).

Status: ✅ done · ◐ partly done · ⬜ to do · ✂ cut (declared as "next" in the submission, never shown as done).

## Where we are

The engine, the founder flow and the Kiro pieces are built and run locally. What is missing is mostly **delivery**: a public URL, demo data that is current, the write-up and the video.

| Phase | Status |
|---|---|
| F0. Foundations | ✅ |
| F1a. Engine and sources | ✅ except the Séance diff (1.4) and the market map (1.6h) |
| F1b. UI and deploy | ◐ UI v2 done; **public deploy not done** |
| F2. Kiro and extras | ◐ MCP and Power done; Crew and remote MCP cut |
| Submission | ⬜ |

## Next session (start here)

Closed on Nov 9 with everything pushed to `main` (repo still private).

1. **Decide and run the public deploy (N.1).** Needs the author's OK (public app on the author's Cloudflare account) and a check that `wrangler login` is still valid, or a deploy-only API token. Then `npm run deploy`, one live dig on the public URL, Lighthouse mobile.
2. **Reinstall the Power** from `idea-graveyard-power/` (`npm run power:build -- --link`), uninstall the old `kiro-power`, reload Kiro, and try it in `biblicuentos-app` (N.2).
3. **Author runs** (agents don't wait on long runs):
   - sample-deck case: `npm run dig -- "Bible stories for kids" --apps --slug founder-sample --deck <sample deck>`, then add `founder-sample` to `src/ui/demos.ts`;
   - stale demos: `npm run dig -- "Uptime monitoring for developers" --slug uptime-monitoring --terms "uptime monitoring,status page,website monitoring,downtime alerts"`, or drop them from the list (N.4).
4. Then N.5 (moves tied to the deck), N.6 (Séance), N.7 (relevance speed), N.8 (docs cleanup and English).
5. Credits: about 1,500 left on Nov 9. Keep cycles large; no waiting loops; few screenshots.

## Next, in order

| # | Task | Done when | Effort |
|---|---|---|---|
| N.1 | **Public deploy** (`npm run deploy`, KV, demos, private cases stripped) | Public URL without login; a live dig completes; Lighthouse mobile Performance ≥ 85, Accessibility ≥ 95 | M |
| N.2 | Test the Power installed in `biblicuentos-app` (portable build, `idea-graveyard-power/`) and tune the skill on what the agent does | The agent lists cases, compares, and proposes changes citing `[id]` | S |
| N.3 | ✅ Nov 12: public founder case from **biblicuentos.com** (its public page, no deck) | On the landing as the only case card | S |
| N.4 | ✅ Nov 12: only Biblicuentos is listed; older demos stay as files, unlisted | Every listed demo comes from the current engine | S |
| N.5 | ◐ Nov 12: complaint and growth moves say where you stand, quoting your page; Compare's gaps are not moves yet | Each move says where the founder stands | M |
| N.6 | Séance: snapshot diff (`src/core/changes.ts`) and the before/after view | One survivor shows a dated, linked change | M |
| N.7 | Speed of the app-relevance step (sometimes several minutes) | A live dig with apps finishes in under 5 minutes | S |
| N.8 | Docs cleanup before going public: translate or remove Spanish docs (rule: all docs in English), remove internal notes | Repo public, nothing private or stale | M |
| N.9 | Final critique with a subagent on the public URL | Findings fixed or listed | S |

Feature freeze: **Monday Nov 30**. After that, fixes only.

## Submission · Nov 30 – Dec 4

| # | Task | Status |
|---|---|---|
| E.1 | Feature freeze on Nov 30 | ⬜ |
| E.2 | Video under 3 min on YouTube: problem, demo path (UI_REVIEW "90-second demo path"), Kiro and the MCP in a real repo, close. No third-party music or brands | ⬜ |
| E.3 | Description with one section per judging criterion, in English | ⬜ |
| E.4 | Kiro write-up: specs, steering, hooks, agents, MCP (dev and product), Power, PBT, each linked to a file in `.kiro/` or `power/` | ◐ README table |
| E.5 | Blog post mentioning Kiroween 2026 | ⬜ |
| E.6 | Post starting with `#KiroweenHackathon26` | ⬜ |
| E.7 | Check the rules list (REQUIREMENTS §13) | ⬜ |
| E.8 | Submit by Thursday Dec 3 at night | ⬜ |
| E.9 | After submission, only if worth it: publish the MCP to npm (`idea-graveyard-mcp`, free on Nov 9) and the MCP registry (`io.github.aloaguilar20/idea-graveyard`). Until then the MCP is local and free | ⬜ deferred |

## Author tasks

| Task | Status |
|---|---|
| Kiro credits requested (deadline Dec 1) | ✅ Nov 9 |
| Biblicuentos public page for analysis by URL | ✂ replaced by the pitch deck flow |
| Sample deck that can be public (N.3) | ⬜ |
| Run long digs when asked (agents don't wait on long runs) | ongoing |
| Record the video | ⬜ |

## Done

**Foundations (F0):** MIT license, hooks (prohibited domains before any tool call, tests on save), steering, build, Hono Worker, data validation (`docs/demo-validation.md`).

**Engine and sources (F1a)**, specs `evidence-core`, `peer-discovery`, `app-niche`:
- Types where a known status needs evidence; status rules and closure range; base rate (counts only below 8 cases); coverage; terms.
- Adapters with injected fetch: Show HN, GitHub, Wayback (paced), HTTP, DNS, pages with `robots.txt`, iTunes Search, lookup, reviews RSS, top charts RSS.
- Workers AI with cost meter, daily cap and quote checking; relevance (🔮); page facts; prices (patterns, then AI with a checked quote).
- Benchmark, case-control moves, table stakes, market note; last capture of the dead (R22.3).
- App niche: store phrases × 4 storefronts, relevance before the cap, audience guard, listed-app group with the survivorship note ("Fading").
- Review complaints by theme with quotes, rating trend, complaint moves.
- Compare: traits from store descriptions and the deck, prices with their source, model, ages, unhappy reviews, Apple charts, review pace.
- Pitch deck: Workers AI `toMarkdown`, facts, plans, competitors as seeds, suggested idea, market size not counted as proof.
- Market brief for coding agents (`npm run brief`).
- CLI: `npm run dig` (with `--apps`, `--deck`, `--seeds`), 66 tests including properties and recorded real responses.

**UI (F1b)**, UI v2 after `UI_REVIEW.md`:
- Landing with real case cards and a sample death certificate; Dig with editable terms, URL or deck, live progress per source.
- Case as three steps (What happened → Where you stand → What to try) with a next-step card.
- Graveyard: headline, lifelines, death certificate with source seams and ghost, "Not a peer" with undo, app niche view, stat cards.
- Compare: gaps first, side by side, all apps (collapsed), market, brief download.
- What to do: moves with test and measure, complaints scaled to the total, table stakes, method.
- "Stitched from" ribbon; How we know with rejected AI quotes. WCAG A/AA clean on the audited screens. Initial JS 95 KB gzip.
- Step API on the Worker (`/api/step/*`, `/api/deck`), KV cache, daily AI cap, rate limit, input validation.

**Kiro (F2):**
- Local MCP server (`mcp/`, 12 tools with citable facts, `dig` as a background job); smoke test with a real MCP client.
- Kiro Power (`power/`, skills `review-against-market` and `dig-a-market`; `npm run power:build` portable or `--link`). Fixed after the first install: Kiro skips servers with fields other than `type`, `command`, `args`, `env`, `cwd`.
- Works in any repository: Kiro, Claude Code (with the user's subscription), Claude Desktop.

## Cut (declare as "next")

| Item | Why |
|---|---|
| Market map (1.6h, 1.18b) | Not needed for the demo story |
| Kiro Crew app (2.3) and its separate repo | Cost in time and credits; the MCP covers the Kiro criterion |
| Remote MCP `/mcp` (2.1) | Needs auth and per-user limits |
| Chat with the data (OpenRouter BYOK or Workers AI) | Plan in `docs/PLAN_AGENTE.md` |
| Weekly store snapshots in D1 (dead apps with dates) | Plan in `docs/INVESTIGACION_APPKITTIE.md` |
| Self-reported form and "Ask your coding agent" (1.6g) | The deck flow covers the founder case |
| `forensic` / `devils-advocate` runs over the demos (1.10) | Nice to have for the write-up only |
| Product Hunt channels (2.6) | Needs API permission |
| F3: modes, verticals, 3D, Tauri, Spanish version | After the hackathon |

## Change log

- **Nov 12 (later):** creators per app (`src/core/creators.ts`): YouTube videos grouped by channel, with a card in How they grow, a `grow_creators` move and creator facts in the MCP `get_case`. YouTube search now keeps the channel id and returns up to 25 videos per app. Next: ad longevity from Google Ads Transparency (EEA and Turkey only).

- **Nov 12:** URL input reads your site (profile with checked quotes, own App Store listing); growth signals (review pace, ad tags dated with Wayback, campaign pages, YouTube, Podcast Index; Google Ads prepared, off); new step "How they grow"; growth moves in What to try. 77 tests.
- **Nov 9 (v2.0):** rewritten in English with real status. Added N.1–N.9; Crew, remote MCP, market map and chat cut.
- **Nov 9:** app niche, Compare, review complaints, brief, MCP and Power, UI v2 and analysis steps.
- **Nov 8:** Workers AI instead of Bedrock, prices chain for apps, apps.apple.com and play.google.com excluded.
- **Nov 7:** first roadmap from REQUIREMENTS v0.2; data validation; Frankenstein category.
