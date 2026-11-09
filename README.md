# Idea Graveyard

**Who tried your idea before, and what happened to them?**

Describe an idea (or upload your pitch deck). Idea Graveyard finds the products that tried it, decides from dated evidence which are still alive and which closed, compares the survivors with the dead, and puts your product next to the apps that already do it, with what they charge, what they say they offer and what their users complain about. Then it hands that evidence to the coding agent in your app's repository.

Every status, date, price and quote links to its source. No predictions: only what can be seen.

> Kiroween Hackathon 2026 · Category: **Frankenstein** · Built with Kiro

---

## Why Frankenstein

One product's record is stitched from sources that were never meant to work together:

| Source | What it gives | How |
|---|---|---|
| Hacker News (Show HN, Algolia API) | launches, dates, points | search |
| GitHub | repos, last commit, archived | search API |
| Wayback Machine | first and last live capture, changes, the "ghost" of a dead site | CDX API, paced at 1 request per 1.5 s |
| DNS + HTTP | whether the site is alive today | own checks |
| App Store (iTunes Search, lookup, reviews RSS, top charts RSS) | listed apps in several countries, ratings, versions, reviews, Apple's rankings | public endpoints on `itunes.apple.com` |
| Your pitch deck | your promise, prices, traits | Workers AI `toMarkdown`, not stored |
| Workers AI (Gemma 4) | reads pages and sorts look-alikes; never decides a status | every AI quote is checked against the page |

Statuses are decided by written rules (`src/core/status.ts`), and the comparison of survivors with the dead is a case-control reading, the method epidemiologists use.

---

## What you see

| Screen | What it answers |
|---|---|
| **Dig** | Your idea, editable search terms, optional pitch deck or URL; live progress per source |
| **Graveyard** | How many are gone and how fast; lifelines from launch to last sign of life; a death certificate per product (evidence rows, source seams, ghost capture); the App Store niche when it is the larger set |
| **Compare** | Your app first, then every listed app: ratings per store, prices with where they were seen, model, format, ages, unhappy reviews and top complaint, Apple charts; what the most-rated say they do vs the rest; the market (launches per year, charts, review pace); **download a market brief** for your coding agent |
| **What to do** | Up to 5 moves with their evidence, a cheap test (labeled "our suggestion") and a measure; what competitors' users complain about; what did not separate the living from the dead |
| **How we know** | Sources checked and failed, what was left out and why, what the AI was caught misquoting, the cost |

Finished cases open instantly: `AI bedtime stories` and `Bible stories for kids (apps)`.

---

## Quick start

Requirements: Node.js 20+, a Cloudflare account (free plan) for Workers AI and KV.

```bash
npm install
cp .env.example .env          # or create it: see "Environment" below
npm run build
npx wrangler dev --port 8787  # serves the SPA and the API on http://localhost:8787
```

Open http://localhost:8787 and pick a finished case, or dig a new idea (3 to 7 minutes; keep the tab in front).

### Environment

`.env` (never committed):

```
GITHUB_TOKEN=...              # read-only, raises GitHub search limits
CONTACT_EMAIL=you@example.com # sent in the User-Agent of every request
CLOUDFLARE_ACCOUNT_ID=...     # optional: Workers AI from the CLI and the MCP
CLOUDFLARE_AI_TOKEN=...       # optional: token with Workers AI permission
```

For `wrangler dev`, put `GITHUB_TOKEN` in `.dev.vars`. In production use `wrangler secret put`.

### From the command line

```bash
npm run dig -- "Bible stories for kids" --apps --slug my-case          # full analysis → public/demo/my-case.json
npm run dig -- "Bible stories for kids" --apps --slug my-app --deck path/to/deck.pdf
npm run brief -- my-case                                               # market brief → market-brief-my-case.md
npm run report -- my-case                                              # report JSON for the UI
```

Cases built from a private deck: name them `biblicuentos*` or add them to `.gitignore`; `npm run deploy` strips every gitignored demo from the build (`scripts/strip-private.mjs`).

---

## Use it from your coding agent (MCP + Kiro Power)

Idea Graveyard ships its own MCP server, so Kiro or Claude Code can review **your app's repository** against its market. The agent brings the model and your subscription; the server brings dated facts. No model API key is needed.

### 1. Build the power

```bash
npm run power:build
```

This writes `idea-graveyard-power/` (gitignored) with `plugin.json`, `mcp.json`, two skills, the bundled server and the public demo cases. It is **portable**: the server path is `${PLUGIN_ROOT}/server/…` and cases and cache go to the data folder Kiro gives the power, so the folder can be moved or shared.

Use `npm run power:build -- --link` instead to also read this repository: your private cases (built from a deck) and the `.env` with the optional Cloudflare keys for reading decks and judging relevance.

### 2. Install it in your client

It works **in any repository**, not only this one: the server is a separate program, and your cases, cache and `.env` stay in this repository (`IDEA_GRAVEYARD_HOME`). Run `npm run power:build` once; it prints every line below with your machine's paths.

**Kiro** (IDE): **Powers** panel → **Add Custom Power** → **Import power from a folder** → select `idea-graveyard-power` inside this repository → **Install**. Kiro names the power after the folder. Then open your app's repository. Kiro asks before each tool call; choose to trust the server if you don't want to approve every call.

**Claude Code** (terminal or IDE, with your Claude subscription; no API key):

```bash
# available in every repository on this machine
claude mcp add --scope user idea-graveyard -e IDEA_GRAVEYARD_HOME=<this repo> -- <node path> <this repo>/idea-graveyard-power/server/idea-graveyard-mcp.mjs
# or only in one repository: run it inside that repository with --scope local
claude mcp list            # check it shows "idea-graveyard: ✓ Connected"
```

Claude Code has no Power, so tell it how to work, once per repository, e.g. in `CLAUDE.md`: *"For market questions use the idea-graveyard MCP and follow `<this repo>/power/skills/review-against-market/SKILL.md`."*

**Claude Desktop** (macOS): add the block `power:build` prints to `~/Library/Application Support/Claude/claude_desktop_config.json`, merged with what is there, and restart the app. Use node's absolute path: desktop apps do not see your shell's `PATH`. Desktop has no access to your repository, so it is best for asking about the market; reviewing code needs Kiro or Claude Code.

**Any MCP client** (Cursor, etc.): command `node`, args `[<this repo>/idea-graveyard-power/server/idea-graveyard-mcp.mjs]`, env `IDEA_GRAVEYARD_HOME=<this repo>`.

The server is local and free to run: it calls public sources from your machine and uses your own optional Cloudflare keys. It is not published to npm yet (see the roadmap).

### 3. Ask, in your app's repository

> Review the paywall and the store listing against the competition, using the case bible-stories-kids.

The power activates on words like *competitors, market, paywall, pricing, app store, store listing, reviews, market brief*. Its skill `review-against-market` makes the agent read your repo first, cite every market fact as `[id]`, propose at most 5 small changes (files, test, metric, decision date), mark its own readings with 🔮, and ask before touching prices.

### Tools

| Tool | Returns | Network |
|---|---|---|
| `list_cases`, `get_case` | saved cases: headline, niche, your product, moves, gaps and edges | no |
| `compare_apps`, `trait_quotes` | the comparison table; the exact words behind a trait | no |
| `complaints`, `market_brief` | review themes with quotes; the brief in markdown | no |
| `search_app_store`, `get_app` | apps for a phrase in a country; one app's ratings, version, languages, traits and stated prices | iTunes, cached 7 days |
| `get_reviews`, `get_chart` | up to 250 recent reviews with a count per version; Apple's top charts | iTunes, paced |
| `dig`, `dig_status` | a new analysis as a background job (3–7 min), saved in `.cache/cases/` (never published) | all sources |

Test it like a client does: `npx tsx scripts/mcp-smoke.ts` (add `--dig` for a full background analysis).

### Privacy

- Requests go from your machine to the iTunes endpoints, the Wayback Machine, Hacker News and GitHub, with a User-Agent that carries your `CONTACT_EMAIL`.
- A pitch deck is read from disk and sent only to Workers AI (your own Cloudflare account) to convert it to text; it is not stored. Cases built from it stay in `.cache/cases/`, which git ignores.
- Nothing is sent to Idea Graveyard servers; the MCP does not use the deployed Worker.

---

## How it is built

```
Browser (React SPA)                 CLI / MCP server (Node)
   └─ runAnalysis(remoteSteps)         └─ runAnalysis(localSteps)
          │  one small step per call          │  same steps, in-process
          ▼                                   ▼
Cloudflare Worker (Hono) /api/step/{search,apps,check,relevance,read,ghost,reviews,charts,user}, /api/deck
          │  input validation, KV cache (7 days), daily AI cap, rate limit
          ▼
src/sources (injected fetch)  →  src/core (pure: status rules, base rate, report, compare, complaints, brief)
```

- The analysis runs as small steps so each Worker invocation stays under the free plan's 50 outbound requests.
- `src/core/` is pure: no `fetch`, no clock, no environment. The UI only reads the report (`src/core/report.ts`).
- Initial JS ~90 KB gzipped.

## Kiro in this repository

| Kiro feature | Where |
|---|---|
| Specs (requirements → design → tasks) | `.kiro/specs/evidence-core`, `peer-discovery`, `app-niche` |
| Steering | `.kiro/steering/` (product rules, evidence rules, tech, structure, UX, working agreement) |
| Hooks | `.kiro/hooks/` (block prohibited domains before any tool call; run tests on save) |
| Custom agents | `.kiro/agents/` (forensic, devils-advocate, idea-amplifier, mvp-evaluator) |
| MCP (development) | `.kiro/settings/mcp.json`: Wayback, Hacker News, Chrome DevTools, a11y, Cloudflare docs |
| MCP (product) + Power | `mcp/` and `power/` (see above) |
| Property-based tests | `tests/pbt/`, `src/core/*.test.ts` (fast-check) |

## Rules the code enforces

- A known status needs dated evidence (the type system rejects it otherwise); fewer than 8 known cases means counts only, no percentages.
- The AI must quote its source; the code checks the quote before using anything (rejected quotes are shown struck through).
- Prohibited sources are blocked by a hook and by the Worker: devpost.com, producthunt.com (web), reddit.com, twitter.com / x.com, apps.apple.com, play.google.com.
- Every request has an identifiable User-Agent; page reads respect `robots.txt`; Wayback is paced.

## Tests

```bash
npx vitest run src tests/pbt     # 66 tests: rules, properties, recorded real responses
npm run typecheck:worker && npm run typecheck:mcp
```

## Limits

- Google Play is not covered (no public API; its pages are off limits).
- No download or revenue figures: there is no public source. Apple's top-grossing rank is the only revenue signal shown.
- The App Store only lists live apps, so the app niche is not a death rate ("Fading" = listed, no update in 2 years).
- In-app prices are on App Store web pages, which Apple's terms do not let us read; we show prices the apps publish elsewhere.

## Docs

Internal docs are in Spanish: [requirements](./docs/REQUIREMENTS.md), [UX/UI](./docs/UX_UI.md), [roadmap](./docs/ROADMAP.md), [MCP setup](./docs/MCP_SETUP.md), [Biblicuentos review](./docs/ANALISIS_BIBLICUENTOS.md), [AppKittie research](./docs/INVESTIGACION_APPKITTIE.md), [agent plan](./docs/PLAN_AGENTE.md).

## Author

Built by **Alonso Aguilar** ([@aloaguilar20](https://github.com/aloaguilar20)) for Kiroween 2026.

## License

MIT, see [LICENSE](./LICENSE).
