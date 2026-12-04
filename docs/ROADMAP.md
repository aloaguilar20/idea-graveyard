# Idea Graveyard: roadmap

Version 2.3 · Dec 4, 2026 · Deadline: **Friday Dec 4, 2026, 2:00 PM PT**.
Sources: [REQUIREMENTS.md](./REQUIREMENTS.md), [UX_UI.md](./UX_UI.md), [UI_REVIEW.md](./UI_REVIEW.md).

Status: ✅ done · ◐ partly done · ⬜ to do · ✂ cut (declared as "next" in the submission, never shown as done).

## Done on Dec 4 (submission day)

- **Public deploy (N.1 ✅):** https://idea-graveyard.aiagencycr.workers.dev. A live dig ("Bible stories app for kids, with Theo") finished in 111 s on the public Worker.
- **Repo ready to go public:** internal Spanish notes (some with private deck figures) moved to `docs/private/`, which is gitignored (N.8 ✅); stricter secret patterns in `.gitignore`; unused Tauri dependencies removed.
- **Kiro (K.2, K.3 ✅):** third hook, a UI tone check on save (`.kiro/hooks/ui-tone-on-save.json`) that reuses the engine's tone rule; [KIRO.md](./KIRO.md), the full write-up (E.4 ✅).
- **Video v2 (E.2):** AI voice per beat, captions that follow the voice, five chapters, real screen recordings of the deployed app, a new Kiro Power slide, thumbnail. 2:48.
- **Judging period:** Dec 16, 2026 – Jan 29, 2027 (not Nov 30 – Dec 18 as N.13 said). The Worker must stay up and within its daily AI cap until then.

## Where we are (Dec 3)

The product is built and the video is assembled. What is left is **delivery, and it needs the author**: the public deploy, the voice-over, the YouTube upload, making the repo public and the Devpost form.

| Phase | Status |
|---|---|
| F0. Foundations | ✅ |
| F1a. Engine and sources | ✅ except the Séance diff (1.4) and the market map (1.6h) |
| F1b. UI and deploy | ◐ UI v3 done; four cases on the landing; **public deploy not done** |
| F2. Kiro and extras | ◐ MCP and Power done; Crew and remote MCP cut |
| Submission | ◐ README for judges and video built; voice, upload, deploy and form pending |

### Done on Dec 3

- All pending engine work committed: AI field card and known attempts checked by the status rules, acquisitions from HN headlines, web comparison, nudges, new cases (`habit-tracker`, `read-later`; `kiro` kept unlisted). 117 tests pass, the build passes, initial JS 134 KB gzipped.
- Repo checked for going public: no secrets in tracked files or history (`.env` and `.dev.vars` were never committed; token patterns scanned); private deck cases never committed.
- README: a "For judges" section at the top, the case screenshot, the case table, current numbers, docs list (N.14 ✅). `<PUBLIC_URL>` and `<VIDEO_URL>` are placeholders.
- `docs/HOOKS.md`: a short public version for judges replaces `HOOKS_EXPLAINED.md` (which was stale: a Stop hook that does not exist, a local path, mixed Spanish).
- **Video (E.2 ◐):** Remotion project in `video/`, 2:48, 1920×1080, English captions burned in, no music. Text slides built in Remotion alternate with 2× screenshots of the app, and each slide names the judging question it answers. Every number said is checked against the saved cases by `npm run snapshot`, which also reads the real `.kiro` files and calls the real MCP server. Voice-over script: [VOICE_SCRIPT.md](./VOICE_SCRIPT.md). How to build: [VIDEO.md](./VIDEO.md) "Built".
- N.10 ◐: `ai-bedtime-stories` (8 of 19 gone) is listed on the landing next to Biblicuentos; it is the analysis of Nov 9, not re-dug with the current engine.

### Left, in order (author)

1. **Public deploy (N.1):** `wrangler login`, `npm run deploy`, one live dig on the public URL. Then put the URL in the README and the video's end card (`--props` `publicUrl`).
2. **Voice-over:** record `video/public/voice.wav` following [VOICE_SCRIPT.md](./VOICE_SCRIPT.md), then render (command in VIDEO.md) and upload to YouTube (under 3:00, public or unlisted). Put the link in the README.
3. **Optional, stronger Kiro beat (N.2 = K.6):** a screen recording of Kiro with the Power in the `biblicuentos-app` repo proposing a change. Today the video shows the real MCP call and answer, not the Kiro window.
4. **Make the repo public** on GitHub and check the license shows in About (rules: REQUIREMENTS §13).
5. **Spanish docs (N.8):** decide delete or translate: `NEXT_SESSION`, `ASSESSMENT_2026-11-07`, `PLAN_AGENTE`, `UI_REVIEW`, `ANALISIS_BIBLICUENTOS`, `INVESTIGACION_APPKITTIE`; `REQUIREMENTS` and `UX_UI` are partly Spanish. They are no longer linked from the README.
6. **Devpost form (E.3, E.4, E.7, E.8):** description by judging criterion, Kiro write-up (the README table and `docs/HOOKS.md` are the base), check the rules list against the official page (the agent cannot read devpost.com: the hook blocks it), submit.
7. Check before upload: competitor app names appear in the video as data, without logos (REQUIREMENTS §12 decision 0d); Remotion's license is free for individuals.

## Next, in order

| # | Task | Done when | Effort |
|---|---|---|---|
| N.1 | **Public deploy** (`npm run deploy`, KV, demos, private cases stripped) | Public URL without login; a live dig completes; Lighthouse mobile Performance ≥ 85, Accessibility ≥ 95 | M |
| N.2 | Test the Power installed in `biblicuentos-app` (portable build, `idea-graveyard-power/`) and tune the skill on what the agent does | The agent lists cases, compares, and proposes changes citing `[id]` | S |
| N.3 | ✅ Nov 12: public founder case from **biblicuentos.com** (its public page, no deck) | On the landing as the only case card | S |
| N.4 | ✅ Nov 12: only Biblicuentos is listed; older demos stay as files, unlisted | Every listed demo comes from the current engine | S |
| N.5 | ◐ Nov 12: complaint and growth moves say where you stand, quoting your page; Compare's gaps are not moves yet. Nov 13: findings your page already answers lead the verdict as "your edge" | Each move says where the founder stands; gaps become moves (engine, `src/core`) | M |
| N.6 | ✂ proposed: Séance (snapshot diff and before/after). Not needed for the story; declare as "next" | — | M |
| N.7 | ◐ Nov 13: relevance batches run 2 at a time (a live dig took about 5 min, part of it cache) | A cold live dig with apps finishes in under 5 minutes on the public URL | S |
| N.8 | Docs cleanup before going public: translate or remove Spanish docs (rule: all docs in English), remove internal notes | Repo public, nothing private or stale | M |
| N.9 | Final critique with a subagent on the public URL | Findings fixed or listed | S |
| N.10 | ◐ Dec 3: listed on the landing, but it is the analysis of Nov 9 (not re-dug with the current engine, no growth). Second complete case with closures: `ai-bedtime-stories` re-dug with the current engine, plus growth; listed on the landing | Two complete cases on the landing, one with a real graveyard | S (author run) |
| N.11 | Live-dig quality on 5 varied ideas: suggested idea uses the words people type ("Bible", not "biblical"); audience detected in Spanish and Portuguese; synonyms for other audiences (teens, students, parents) | Each of the 5 reads right without hand edits | M |
| N.12 | Show apps left out by the 40-app cap (judged adjacent) with their reason and a way to add them back (Bible Bff, Brilliant Bible on Nov 13) | Nothing found is silently dropped | S |
| N.13 | Judging week limits: raise the daily AI cap and the rate limit for Nov 30 – Dec 18, and say on the landing what happens when they are hit | Five judges digging at once do not see "paused" | S |
| N.14 | ✅ Dec 3: "For judges" path: one paragraph in the README and the submission (open Biblicuentos, try one live example, see the MCP in the video) | A judge knows what to open first in 10 seconds | S |
| N.15 | Lighthouse and axe on the v3 UI (desktop and 390 px), including the paper bands and the drawer | Performance ≥ 85 mobile, Accessibility ≥ 95, no serious axe issues | S |

Feature freeze: **Monday Nov 30**. After that, fixes only.

## Submission · Nov 30 – Dec 4

| # | Task | Status |
|---|---|---|
| E.1 | Feature freeze on Nov 30 | ⬜ |
| E.2 | Video under 3 min on YouTube, built with **Remotion** from the saved cases: storyboard, voice-over, project layout and checklist in [VIDEO.md](./VIDEO.md). No third-party music or brands | ◐ Dec 3: built (2:48, captions); voice, render and upload pending |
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
| Record the voice-over for the video ([VOICE_SCRIPT.md](./VOICE_SCRIPT.md)) | ⬜ |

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

## Making Kiro visible

The Kiro story for the submission: *the product's rule is the process's rule* (REQUIREMENTS §9). What the app demands (no evidence, no display), Kiro enforces while it is built. Today that story is true but thin on screen. Gaps against the plan in REQUIREMENTS §9, and what closes each:

| # | Gap | Do | Shows in |
|---|---|---|---|
| K.1 | The UI v3 and named competitors (Nov 12–13) were built outside a spec. Only 4 of the planned specs exist (`evidence-core`, `peer-discovery`, `app-niche`, `growth-signals`) | Write `.kiro/specs/case-ui/` and `.kiro/specs/named-competitors/` from UX_UI 2.0–2.2 and the code, and say plainly in the write-up that they were specified after the fact. Do N.11 and N.12 **in Kiro, spec first**: requirements → design → tasks, executed task by task | Write-up; 3 s of the tasks view in the video |
| K.2 | 2 of the 4 planned hooks exist (prohibited domains, core tests on save). Missing: tone check on `src/ui/**` (no "copy", "will succeed", "probability"…) and property tests when the agent stops | Add both hooks in `.kiro/hooks/`, same format as `test-core-on-save.json`. Show the tone hook catching a forbidden word once | Video Kiro beat; write-up |
| K.3 | Steering `tone.md` (planned) is missing | Add it with the vocabulary of UX_UI §2 and the forbidden words; `fileMatch` on UI files | Write-up |
| K.4 | Custom agents exist but were never run over the cases (1.10 was cut) | Un-cut it: run `devils-advocate` over the two listed cases and record what it tried to refute and what was downgraded; add the planned `ux-critic` agent and run it on the public URL (N.9) | Write-up with the agent's own output; 3 s in the video |
| K.5 | Kiro CLI not used yet (planned for batch agent runs and demo scripts) | Run K.4's agents through Kiro CLI; put the command in the README | Write-up |
| K.6 | The Power has not been shown proposing a change in a real repo (N.2) | Install it in the Biblicuentos app repo, ask "review the paywall against the market using the case biblicuentos", keep the session | Video 2:20–2:42 |

Crew stays cut (it needs its own repo); say so in the write-up as "next".

## Hackathon readiness review (Nov 13)

An opinion, written after a full day on the UI and a live dig. What a winning entry needs, in order of how much each one moves the judges:

1. **Something the judges can open (blocking).** No public URL yet. A judge who cannot try it judges the video only. N.1 first, then N.13 so a busy afternoon does not show "paused".
2. **The video carries most of the score.** Three minutes, one story: an idea → the 3D field and "8 of 19 are gone" → one death certificate with its stitched sources → your product next to the most-rated (Theo) → the complaints you already answer → one move with its test → the agent in the repo citing `[id]`s. Record it on the public URL, not localhost.
3. **The graveyard moment needs deaths.** Biblicuentos is the best founder story, but its niche is almost all alive. Open the video and the landing with a case that has real closures (N.10), then switch to Biblicuentos for "where you stand".
4. **Live digs must read right for ideas we did not test.** Today they are good for kids' apps in English. A judge will type their own idea; N.11 is the difference between "it works" and "it found nothing useful".
5. **Kiro has to be visible, not just used.** Specs, steering, hooks, the custom agents, property tests, the MCP and the Power are all real; the write-up (E.4) and 30 seconds of video should show each with its file, and the Power proposing a change in a real repo (N.2).
6. **Frankenstein is the category: say it in the first screen.** The "Stitched from" ribbon and the certificate's seams are the proof; name the stitched sources in the title card of the video and the first line of the description.
7. **Trust is the differentiator; keep it loud.** Every number links to its source, the AI is caught misquoting on screen, no predictions. Do not add anything that weakens this before the freeze.
8. **Cut, do not polish.** Séance (N.6) and the market map stay cut. Feature freeze on Nov 30 holds; after it, only N.15 findings and copy.

What is already strong: the evidence engine and its rules, the case UI (verdict first, six chapters on one system, every row opens its record), named competitors in the dig, the market brief and the MCP for coding agents.

## After the submission

The engine plan of Nov 23 ([NEXT_SESSION.md](./NEXT_SESSION.md)): a measured evaluation set before more engine changes, then separate "who tried" from "who competes". For what is left before the deadline, see "Where we are (Dec 3)" at the top.

## Change log

- **Dec 3:** Repo prepared for going public (secret scan, README for judges, short `docs/HOOKS.md`); pending engine work committed (117 tests); submission video built in Remotion (`video/`, 2:48) with text slides per judging criterion, screenshots, captions and a voice-over script checked against the cases.

- **Nov 23:** Third Kiro dig: 12 with a known fate (first base rate), 3 closed or acquired, launches from 2013 to 2026. Fixes: a known attempt's domain is used only when it is the product's whole name (amazon.com had been checked as "Amazon CodeWhisperer"); a Where-you-stand gap becomes a move with its count and supporters ("Test a free trial", 4 of 7); a redirect to another company's page that names the product says so in the record (deepcode.ai → snyk.io), still unknown without a dated announcement. Checked on Nov 23: no HN headline exists for DeepCode → Snyk, Tabnine → Tricentis or Codeium (renamed Windsurf). Open: a stronger model for the field card only, to be measured first.

- **Nov 16:** After the second Kiro dig (40 peers, 0 closed: 33 places went to 2025–26 agent-tooling repos). The 40 places are taken one launch era at a time (≤2015, 2016–19, 2020–22, 2023–24, 2025+), GitHub-only repos at most half. Terms: dropped with no Show HN posts, or over 1,000 when 3 useful ones remain; one more AI call replaces out-of-range terms. The field card names known attempts (a second question asks for the closed ones); they are checked like named competitors, shown, and kept out of the rate. Open: the model's list of closed products is uneven (it named Sublime Text and missed Kite). 115 tests.

- **Nov 14:** After the weak Kiro dig (6 same-idea products of 40, 5 with a known fate, one move). Notability counts GitHub stars as well as HN points (my ordering of Nov 13 had pushed every repo out). A 3–4 word idea is kept as one term ("ai code editor", not "ai code" and "code editor"), and every term shows its Show HN count before the dig. A listed $0 plan makes the model freemium (kiro.dev had been read as a free trial). The AI's field card proposes the terms from every era and the kinds of alternatives, applied without asking; relevance adds "alternative a buyer weighs". Where you stand works for web products. The live case can measure how they grow after the dig. 109 tests.

- **Nov 13 (later):** Products that are not apps (the Kiro case). Competitors named for the web search (a site, or a name found as its own Show HN post or GitHub repository) are always counted and never cut by the 40-peer cap. Peers past the cap are chosen by HN points before age. A redirect to a page that names the product and announces its end is a linked shutdown announcement (`site_shutdown_notice`: atom.io → "Sunsetting Atom"); a redirect to another company plus the first HN headline saying that company bought it is `acquired` (windsurf.com → devin.ai, "Cognition (Devin AI) to Acquire Windsurf"). How they grow for sites: HN stories linking to each site per month, plus ad tags and campaign pages. The MCP `dig` growth works without `apps`; `get_growth` and `get_case` speak of products and HN links for web cases. 96 tests.

- **Nov 13:** Case UI v3: one story page with a 3D field (three.js, lazy), verdict and key numbers first, six chapters on one system (key strip, list with a detail panel, named rows with linked highlight), night and paper bands, plan with status, notes and print. Engine: App Store phrases use the words parents type ("bible stories for kids"); competitors you name on the dig form are searched by name and always kept (whole-word match); a page, review feed or ad trail that fails for one product is a coverage gap, not the end of the dig; relevance batches run 2 at a time. Dig form: "Try it live" examples, optional growth on live digs. The public Biblicuentos case is now the live dig of Nov 13 with Theo, enriched with growth. 80 tests.

- **Nov 12 (later):** creators per app (`src/core/creators.ts`): YouTube videos grouped by channel, with a card in How they grow, a `grow_creators` move and creator facts in the MCP `get_case`. YouTube search now keeps the channel id and returns up to 25 videos per app. Next: ad longevity from Google Ads Transparency (EEA and Turkey only).

- **Nov 12:** URL input reads your site (profile with checked quotes, own App Store listing); growth signals (review pace, ad tags dated with Wayback, campaign pages, YouTube, Podcast Index; Google Ads prepared, off); new step "How they grow"; growth moves in What to try. 77 tests.
- **Nov 9 (v2.0):** rewritten in English with real status. Added N.1–N.9; Crew, remote MCP, market map and chat cut.
- **Nov 9:** app niche, Compare, review complaints, brief, MCP and Power, UI v2 and analysis steps.
- **Nov 8:** Workers AI instead of Bedrock, prices chain for apps, apps.apple.com and play.google.com excluded.
- **Nov 7:** first roadmap from REQUIREMENTS v0.2; data validation; Frankenstein category.
