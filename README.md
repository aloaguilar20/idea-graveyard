# Idea Graveyard

**Exhaustive market research for founders, in minutes: who tried your idea before, and what happened to them?**

Describe an idea, paste your product's URL or upload your pitch deck. Idea Graveyard finds the products that tried it, decides from dated evidence which are still alive and which closed, compares the survivors with the dead, and puts your product next to the apps that already do it: what they charge, what they say they offer, what their users complain about, and how the ones that grow promote themselves. Then it hands that evidence to the coding agent in your app's repository.

A founder gets, before launch, what the surviving apps do well, what their users complain about, and the market by date, so the product can be fixed before the budget is spent. Every status, date, price and quote links to its source. No predictions: only what can be seen.

It also ships as a **Kiro Power** (our own MCP server plus two skills), so Kiro can dig any idea from a sentence and review your app's repository against its market.

![The Biblicuentos case: 40 apps already do this, the top two hold 62% of all ratings, over a 3D field of every app placed by launch date](./docs/images/case-biblicuentos.jpg)

> Kiroween Hackathon 2026 · Category: **Frankenstein** · Built with Kiro

## For judges

- **Try it:** https://idea-graveyard.aiagencycr.workers.dev (no login). Open the **Biblicuentos** case first: it opens instantly. Then dig one of the "Try it live" examples (3 to 7 minutes).
- **Video (2:51):** https://youtu.be/DyevenU0wQY
- **Blog post:** [Is your idea worth building? How I researched my market in minutes with Kiro](https://aloaguilar20.medium.com/is-your-idea-worth-building-how-i-researched-my-market-in-minutes-with-kiro-d7fb3ff0a1a2)
- **How Kiro was used:** [docs/KIRO.md](./docs/KIRO.md): specs, steering, three hooks, MCP while building and as the product, the Kiro Power, property tests, custom agents. [docs/HOOKS.md](./docs/HOOKS.md) has a command to test each hook yourself.
- **Kiro Power, no clone needed:** in Kiro, **Powers → Add Custom Power → Import power from a repository URL** → `https://github.com/aloaguilar20/idea-graveyard/tree/main/idea-graveyard-power` (needs Node.js 20+). Ask *"Review the paywall against the competition, using the case biblicuentos"* or *"Dig the market for a habit tracker app"*.
- **Run it locally without keys:** `npm install && npm run build && npx wrangler dev`. The saved cases need no keys; a new dig needs a free Cloudflare account.

---

## Why Frankenstein

One product's record is stitched from sources that were never meant to work together:

| Source | What it gives | How |
|---|---|---|
| Hacker News (Show HN, Algolia API) | launches, dates, points | search |
| GitHub | repos, last commit, archived | search API |
| Wayback Machine | first and last live capture, changes, the "ghost" of a dead site | CDX API, paced at 1 request per 1.5 s |
| DNS + HTTP | whether the site is alive today | own checks |
| App Store (iTunes Search, lookup, reviews RSS, top charts RSS) | listed apps in several countries, ratings, versions, reviews, review pace per month, Apple's rankings | public endpoints on `itunes.apple.com` |
| Your site | what you offer: promise, features, plans, prices, platforms, languages; your App Store listing if you link to it | home, up to 3 product pages and the pricing page, `robots.txt` respected |
| Your pitch deck | your promise, prices, traits | Workers AI `toMarkdown`, not stored |
| Competitors' sites and their Wayback captures | ad and attribution tags (Meta, TikTok, Google Ads, AppsFlyer, Adjust, Branch…), dated; campaign pages; UTM sources | HTML and CDX, paced |
| YouTube Data API, Podcast Index | videos (own channel or mentions, paid placement) and podcast episodes that name each app | optional keys, CLI only |
| Workers AI (Gemma 4) | reads pages and sorts look-alikes; never decides a status | every AI quote is checked against the page |

Statuses are decided by written rules (`src/core/status.ts`), and the comparison of survivors with the dead is a case-control reading, the method epidemiologists use.

---

## What you see

The case reads as one page: a verdict over a 3D field of every product (candles still running, stones stopped, placed by launch date), then six chapters in a sticky bar, ending in a plan you can tick off.

| Screen | What it answers |
|---|---|
| **Dig** | Your idea or your URL in the same field, editable search terms, optional pitch deck; a URL is read first and shows what we took from your site (each fact with its quote and page) and a suggested search 🔮; live progress per source |
| **Graveyard** | How many are gone and how fast; lifelines from launch to last sign of life; a death certificate per product (evidence rows, source seams, ghost capture); the App Store niche when it is the larger set |
| **Compare** | Your app first (from your page, deck or your own App Store listing), then every listed app: ratings per store, prices with where they were seen, model, format, ages, languages, unhappy reviews and top complaint, Apple charts; what the most-rated say they do vs the rest, and where you differ; the market (launches per year, charts); **How they grow** (cases with growth signals): written reviews per month for the top apps with a "Rising" mark, next to dated promotion signals; **download a market brief** for your coding agent |
| **What to do** | Up to 5 moves with their evidence, a cheap test (labeled "our suggestion") and a measure; each says whether your product already covers it, quoting you; what competitors' users complain about; what did not separate the living from the dead; what your site says, page by page |
| **How we know** | Sources checked and failed, what was left out and why, what the AI was caught misquoting, the cost |

Finished cases open instantly from the landing page (`public/demo/`):

| Case | What it shows best |
|---|---|
| **Biblicuentos** | A founder's case: a Bible stories app for kids, analyzed from its public page (biblicuentos.com) with its App Store niche, complaints and growth signals |
| **AI bedtime stories for kids** | The graveyard: 8 of 19 same-idea products are gone, each with its dated evidence |
| **Read-it-later apps**, **Habit tracker apps** | Crowded App Store niches where a few apps hold most of the ratings |

---

## Quick start

Requirements: Node.js 20+, a Cloudflare account (free plan) for Workers AI and KV.

```bash
npm install
cp .env.example .env          # or create it: see "Environment" below
npm run build
npx wrangler dev --port 8787  # serves the SPA and the API on http://localhost:8787
```

Open http://localhost:8787 and pick a finished case, or dig a new idea (3 to 7 minutes; keep the tab in front). In the browser, growth signals are opt-in ("Also measure how they grow", 3 to 6 more minutes); YouTube, podcasts and Google Ads need keys, so they run from the CLI or the MCP (below).

### Environment

`.env` (never committed):

```
GITHUB_TOKEN=...              # read-only, raises GitHub search limits
CONTACT_EMAIL=you@example.com # sent in the User-Agent of every request
CLOUDFLARE_ACCOUNT_ID=...     # optional: Workers AI from the CLI and the MCP
CLOUDFLARE_AI_TOKEN=...       # optional: token with Workers AI permission
YOUTUBE_API_KEY=...           # optional: growth signals, CLI and MCP
PODCASTINDEX_KEY=...          # optional: growth signals, CLI and MCP
PODCASTINDEX_SECRET=...
GOOGLE_APPLICATION_CREDENTIALS=...  # optional, later: Google Ads (EEA and Turkey) via BigQuery
```

How to get the optional growth keys: [docs/GROWTH_SETUP.md](./docs/GROWTH_SETUP.md). Without them those sources show as "skipped".

For `wrangler dev`, put `GITHUB_TOKEN` in `.dev.vars`. In production use `wrangler secret put`.

### From the command line

```bash
npm run dig -- "Bible stories for kids" --apps --slug my-case          # full analysis → public/demo/my-case.json
npm run dig -- "Bible stories for kids" --apps --slug my-app --deck path/to/deck.pdf
npm run dig -- "Bible stories app for children" --apps --slug my-app --url https://your-product.com
npm run dig -- "AI code editor" --terms "AI code editor,AI coding assistant,AI pair programmer,code completion" --url https://kiro.dev --seeds "cursor.com,zed.dev,windsurf.com" --slug kiro   # a web product: named sites, HN-link growth
npm run growth -- my-case                                              # add review pace and promotion signals to a saved case
npm run growth -- my-case --keyed-only                                 # only YouTube, Podcast Index (and Google Ads)
npm run brief -- my-case                                               # market brief → market-brief-my-case.md
npm run report -- my-case                                              # report JSON for the UI
```

Cases built from a private deck: name them `<slug>-private` (gitignored) or add them to `.gitignore`; `npm run deploy` strips every gitignored demo from the build (`scripts/strip-private.mjs`).

---

## Use it from your coding agent (MCP + Kiro Power)

Idea Graveyard ships its own MCP server, so Kiro or Claude Code can review **your app's repository** against its market. The agent brings the model and your subscription; the server brings dated facts. No model API key is needed.

### 1. Build the power

```bash
npm run power:build
```

This writes `idea-graveyard-power/` (gitignored) with `plugin.json`, `mcp.json`, two skills, the bundled server and the demo cases committed in `public/demo/`. It is **portable**: the server path is `${PLUGIN_ROOT}/server/…` and cases and cache go to the data folder Kiro gives the power, so the folder can be moved or shared.

Use `npm run power:build -- --link` instead (it writes `idea-graveyard-power-dev/`, gitignored) to also read this repository: your private cases (built from a deck) and the `.env` with the optional Cloudflare keys for reading decks and judging relevance.

### 2. Install it in your client

It works **in any repository**, not only this one: the server is a separate program, and your cases, cache and `.env` stay in this repository (`IDEA_GRAVEYARD_HOME`). Run `npm run power:build` once; it prints every line below with your machine's paths.

**Kiro** (IDE), no clone needed: **Powers** panel → **Add Custom Power** → **Import power from a repository URL** → `https://github.com/aloaguilar20/idea-graveyard/tree/main/idea-graveyard-power` → **Install**. It needs Node.js 20+ on your machine and no API keys. To use your own build instead: **Import power from a folder** → `idea-graveyard-power` (or `idea-graveyard-power-dev` after `--link`). Kiro names the power after the folder. Then open your app's repository. Kiro asks before each tool call; choose to trust the server if you don't want to approve every call.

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

> Review the paywall and the store listing against the competition, using the case biblicuentos.

The power activates on words like *competitors, market, paywall, pricing, app store, store listing, reviews, market brief, closed startups, growth, marketing, YouTube creators*. Its skill `review-against-market` makes the agent read your repo first, cite every market fact as `[id]`, propose at most 5 small changes (files, test, metric, decision date), mark its own readings with 🔮, and ask before touching prices.

### Tools

| Tool | Returns | Network |
|---|---|---|
| `list_cases`, `get_case` | saved cases: headline, niche, your product (site, deck), the competitors you named, moves, gaps and edges, the playbook with the products behind it, YouTube creators | no |
| `get_peers` | the graveyard: each same-idea product with its status, the rule, the dated evidence, the closure range and the last live capture | no |
| `get_growth` | review pace of the top apps and the dated promotion signals near it (ad tags, campaign pages, Google Ads, YouTube, podcasts) | no |
| `compare_apps`, `trait_quotes` | the comparison table; the exact words behind a trait | no |
| `complaints`, `market_brief` | review themes with quotes; the brief in markdown | no |
| `search_app_store`, `get_app` | apps for a phrase in a country; one app's ratings, version, languages, traits and stated prices | iTunes, cached 7 days |
| `get_reviews`, `get_chart` | up to 250 recent reviews with a count per version; Apple's top charts | iTunes, paced |
| `dig`, `dig_status` | a new analysis as a background job, with optional site `url`, pitch deck and `competitors` (3–7 min, plus 3–6 for growth signals), saved in `.cache/cases/` (never published) | all sources |

Test it like a client does: `npx tsx scripts/mcp-smoke.ts` (add `--dig` for a full background analysis).

### Privacy

- Requests go from your machine to the iTunes endpoints, the Wayback Machine, Hacker News, GitHub, the product sites being read and, if you set their keys, YouTube and Podcast Index, with a User-Agent that carries your `CONTACT_EMAIL`. Keys travel in headers, never in URLs or caches.
- A pitch deck is read from disk and sent only to Workers AI (your own Cloudflare account) to convert it to text; it is not stored. Cases built from it stay in `.cache/cases/`, which git ignores.
- Nothing is sent to Idea Graveyard servers; the MCP does not use the deployed Worker.

---

## How it is built

```
Browser (React SPA)                 CLI / MCP server (Node)
   └─ runAnalysis(remoteSteps)         └─ runAnalysis(localSteps)
          │  one small step per call          │  same steps, in-process
          ▼                                   ▼
Cloudflare Worker (Hono) /api/step/{search,apps,check,relevance,read,ghost,reviews,charts,velocity,adtrail,user}, /api/deck
          │  input validation, KV cache (7 days), daily AI cap, rate limit
          ▼
src/sources (injected fetch)  →  src/core (pure: status rules, base rate, report, compare, complaints, velocity, ad trail, brief)

CLI only: src/analysis/keyed.ts (YouTube, Podcast Index, Google Ads) with keys from .env
```

- The analysis runs as small steps so each Worker invocation stays under the free plan's 50 outbound requests.
- `src/core/` is pure: no `fetch`, no clock, no environment. The UI only reads the report (`src/core/report.ts`).
- Initial JS ~134 KB gzipped (budget: 200 KB); the 3D field (three.js) is lazy-loaded.

## Kiro in this repository

The full write-up, with what each feature did for the project: [docs/KIRO.md](./docs/KIRO.md).

| Kiro feature | Where |
|---|---|
| Specs (requirements → design → tasks) | `.kiro/specs/evidence-core`, `peer-discovery`, `app-niche`, `growth-signals` |
| Steering | `.kiro/steering/` (product rules, evidence rules, tech, structure, UX, working agreement) |
| Hooks | `.kiro/hooks/` (block prohibited domains before any tool call; property tests on save; UI tone check on save), explained in [docs/HOOKS.md](./docs/HOOKS.md) |
| Custom agents | `.kiro/agents/` (forensic, devils-advocate, idea-amplifier, mvp-evaluator) |
| MCP (development) | `.kiro/settings/mcp.json`: Wayback, Hacker News, Chrome DevTools, a11y, Cloudflare docs |
| MCP (product) + Power | `mcp/` and `power/` (see above) |
| Property-based tests | `tests/pbt/`, `src/core/*.test.ts` (fast-check) |

## Rules the code enforces

- A known status needs dated evidence (the type system rejects it otherwise); fewer than 8 known cases means counts only, no percentages.
- The AI must quote its source; the code checks the quote before using anything (rejected quotes are shown struck through).
- Products the AI says it knows tried the idea are checked with the same status rules and shown with their evidence, but left out of the rate, because the AI chose them.
- Prices other apps are quoted at on a page ("other apps charge $40 to $70 a year") are not taken as the page's own.
- Growth signals are dated observations shown next to the review pace, never causes; a review history the feed cut can't be marked "Rising".
- Prohibited sources are blocked by a hook and by the Worker: devpost.com, producthunt.com (web), reddit.com, twitter.com / x.com, apps.apple.com, play.google.com.
- Every request has an identifiable User-Agent; page reads respect `robots.txt`; Wayback is paced.

## Tests

```bash
npx vitest run                   # 117 tests: rules, properties, recorded real responses
npm run typecheck:worker && npm run typecheck:mcp
```

## Limits

- Google Play is not covered (no public API; its pages are off limits).
- No download or revenue figures: there is no public source. Apple's top-grossing rank is the only revenue signal shown.
- The App Store only lists live apps, so the app niche is not a death rate ("Fading" = listed, no update in 2 years).
- In-app prices are on App Store web pages, which Apple's terms do not let us read; we show prices the apps publish elsewhere.
- Review pace counts written reviews in the App Store feed (at most 500 per app and store), not ratings or downloads.
- Ad tags show that a channel is set up, not how much is spent or what works; Google Tag Manager can load tags we can't see. No ad spend, creatives or Meta Ad Library.
- Google Ads data (when enabled) covers ads shown in the European Economic Area and Turkey only.
- Sites built entirely in JavaScript give little text to read.

## Docs

In English: [how Kiro was used](./docs/KIRO.md), [hooks](./docs/HOOKS.md), [roadmap](./docs/ROADMAP.md), [MCP setup](./docs/MCP_SETUP.md), [growth signals setup](./docs/GROWTH_SETUP.md), [video plan](./docs/VIDEO.md).

Partly in Spanish (written during the build): [requirements](./docs/REQUIREMENTS.md), [UX/UI](./docs/UX_UI.md).

## Author

Built by **Alonso Aguilar** ([@aloaguilar20](https://github.com/aloaguilar20)) for Kiroween 2026.

## License

MIT, see [LICENSE](./LICENSE).
