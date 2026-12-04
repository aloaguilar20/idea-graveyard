# Devpost submission (text to paste)

Fields of the Kiroween 2026 submission form, ready to paste. No placeholders left.

## Basics

- **Project name:** Idea Graveyard
- **Tagline:** Exhaustive market research for founders, in minutes: who tried your idea before, and what happened to them.
- **Category:** Frankenstein
- **Bonus prizes:** Best Startup Project (founder of Biblicuentos), Best Ghost of Kiroween Past (registered for Kiroween 2025), Bonus Blog Prize, Social Blitz
- **Try it:** https://idea-graveyard.aiagencycr.workers.dev (no login)
- **Code:** https://github.com/aloaguilar20/idea-graveyard (MIT)
- **Video:** https://youtu.be/DyevenU0wQY
- **Built with:** kiro, typescript, react, three.js, cloudflare-workers, workers-ai, hono, model-context-protocol, fast-check, remotion, hacker-news-api, github-api, wayback-machine, itunes-search-api

## Testing instructions (judges)

No login. Open https://idea-graveyard.aiagencycr.workers.dev, then:

1. Open the **Biblicuentos** case. It opens instantly and is a real founder's case: what the most-rated apps do well, what their users complain about, the market by date, and a plan.
2. Open **AI bedtime stories for kids**, the graveyard: 8 of 19 products are gone. Click a stone to see its death certificate, stitched from Hacker News, GitHub, the Wayback Machine and DNS.
3. Dig one of the **Try it live** examples. It takes 2 to 7 minutes; keep the tab in front.
4. Kiro Power, no clone needed: in Kiro, **Powers → Add Custom Power → Import power from a repository URL** → https://github.com/aloaguilar20/idea-graveyard/tree/main/idea-graveyard-power (needs Node.js 20+, no API keys). Ask: *"Dig the market for a habit tracker app"* or *"Review the paywall against the competition, using the case biblicuentos"*.

Run locally without keys: `npm install && npm run build && npx wrangler dev`.

## About the project

### Inspiration

I'm about to launch my own app, **Biblicuentos**: illustrated, narrated Bible stories for kids. Before spending the launch budget, I wanted the answer every founder asks too late: *who tried this before me, and what happened to them?* The evidence is public, but it is scattered: launches on Hacker News, repositories on GitHub, dead sites on the Wayback Machine, domains that no longer resolve, apps and reviews on the App Store. Nobody stitches it together, so founders guess, or pay for research that gives them opinions without sources.

### What it does

Describe an idea, paste your product's URL or upload your pitch deck. In minutes, Idea Graveyard:

- **Finds who tried it:** web products and App Store apps of the same idea.
- **Proves what happened to each one.** A written rule decides active, inactive or closed from dated evidence, and each product gets a *death certificate* with its sources.
- **Compares the living with the dead:** what the survivors do that the closed didn't, and what didn't separate them.
- **Puts your product next to the most-rated:** what they charge, what they say they offer, what *you* say that few of them do.
- **Reads their users:** unhappy reviews grouped by theme, with quotes. It checks whether your page already answers the loudest complaint.
- **Dates the market:** review pace per month for the top apps, next to dated promotion signals (ad tags, campaigns, YouTube creators).
- **Gives you a plan:** up to 5 moves, each with its evidence, a cheap test and a measure. Tests, not promises.

For my own launch it showed that 40 apps already do this, and the top two hold 62% of all ratings. It also showed that 30 of 91 unhappy reviews of my competitors are about paying or the paywall. So I lead with what's free, I say what few of them say (no ads: 2 of the 8 most-rated), and my next test gives parents control of voice, music and volume.

Then the evidence goes **where the product is built**. Idea Graveyard ships as a **Kiro Power**: our own MCP server (14 tools that answer with facts carrying an id, a source and a date) and two skills. `dig-a-market` digs any idea from a sentence. `review-against-market` reads your repository and reviews its paywall, store listing and pricing against the market, citing every fact and proposing at most five small changes, each with a test.

### Why Frankenstein

One product's record is stitched from sources never meant to work together: Hacker News (Algolia), GitHub, the Wayback Machine CDX, DNS and HTTP checks, the iTunes Search, lookup, reviews and top-charts feeds, your own site and pitch deck, competitors' pages and their archived captures (dated ad and attribution tags), YouTube and Podcast Index, and Workers AI. The AI only reads. Every AI quote is checked against the page; an invented one is thrown away, and the UI shows it struck through.

### How I built it with Kiro

Full write-up: [docs/KIRO.md](https://github.com/aloaguilar20/idea-graveyard/blob/main/docs/KIRO.md). In short:

- **Spec-driven:** 4 specs (`evidence-core`, `peer-discovery`, `app-niche`, `growth-signals`), requirements → design → tasks, 42 of 43 tasks done. No code until the idea was firm: the requirements document came first (allowed sources by their terms, infrastructure, product rules), and Kiro started from it. The product's rules became types and properties before code.
- **Steering:** 6 files. The product and evidence rules are always included, and each rule points to what enforces it. UX rules load only on UI files (`fileMatch`).
- **Hooks:** a `PreToolUse` hook blocks any agent tool call that touches a prohibited source (Devpost, Product Hunt web, Reddit, X, App Store and Google Play pages), including URLs nested in Wayback links. A `PostFileSave` hook runs the property tests on every save to the core. Another `PostFileSave` hook runs the engine's tone rule over every UI string, so no screen predicts success.
- **MCP while building:** Wayback, Hacker News, an App Store server of our own, Chrome DevTools, Puppeteer, a11y and Cloudflare servers.
- **MCP and Kiro Power as the product.** The first install taught us that Kiro skips a server whose `mcp.json` has extra fields, so the build writes only the accepted ones and uses `${PLUGIN_ROOT}` paths.
- **Property-based tests (fast-check):** every known status has dated evidence; no percentage below 8 known cases; status does not depend on signal order; closure ranges never precede the last sign of life; no engine text predicts outcomes.
- **Custom agents:** forensic, devil's advocate, idea amplifier, MVP evaluator. The status decision was kept out of any agent and written as deterministic rules.

### Challenges

- The Cloudflare free plan allows 50 outbound requests per invocation, so the analysis runs as many small steps that the browser (or the CLI and MCP) orchestrates.
- Telling "dead" from "quiet" honestly: a status needs dated evidence, and with fewer than 8 known cases the app shows counts, never percentages.
- The App Store lists only live apps, so the app niche is shown as "listed" and "fading", never as a death rate.
- Prices: other apps' in-app prices are on pages we may not read, so we only show prices the apps publish elsewhere, each with where it was seen.

### Accomplishments

- A real founder's launch changed by the evidence: mine.
- The AI is caught when it misquotes, and the user sees it.
- The same evidence works on a web page, in a CLI and inside Kiro, through a Power.

### What I learned

Writing the product's rules once, then making Kiro enforce them while building (steering, hooks, properties), kept an AI-heavy product honest. The rules I would have broken under deadline pressure failed on save instead.

### What's next

Google Play coverage once its terms allow it, weekly store snapshots to date app deaths, a remote MCP endpoint, a Kiro Crew app, and publishing the MCP server to npm.

## Startup bonus

- **I am the founder of:** Biblicuentos
- **Startup website:** https://biblicuentos.com
- **LinkedIn:** https://www.linkedin.com/in/alonso-aguilar-araya/
- **Relation to the project:** I built Idea Graveyard as a founder, to decide Biblicuentos' launch with evidence. The Biblicuentos case in the app is that analysis, and the video shows the decisions it changed.

## Bonus links

- **Blog post:** https://aloaguilar20.medium.com/is-your-idea-worth-building-how-i-researched-my-market-in-minutes-with-kiro-d7fb3ff0a1a2 (mentions it is written as part of the Kiroween 2026 hackathon)
- **Social post:** https://www.linkedin.com/posts/alonso-aguilar-araya_kiroweenhackathon26-share-7534654602797993984-Sujc/ (starts with #KiroweenHackathon26)
