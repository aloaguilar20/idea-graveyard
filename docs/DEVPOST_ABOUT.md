## Inspiration

Over the last three years I've been learning ML, AI, Python, APIs and AI coding tools, on top of my background as a project manager. A few years ago I never thought I'd enter a hackathon. This is my second.

I'm about to launch my own app, **Biblicuentos**: illustrated, narrated Bible stories for kids. Before spending a cent on the launch, I wanted to answer the question every founder asks too late: **who tried this before me, and what happened to them?**

And the timing matters. AI made building cheap: new App Store apps roughly doubled in the first half of 2026, while downloads grew 2% ([Sensor Tower, via The New York Times](https://9to5mac.com/2026/07/20/report-app-store-added-nearly-as-many-new-apps-in-h1-2026-as-in-all-of-2025/)). Twice the apps, the same pie. And the top reason startups die is still _"no market need."_

The answer was public, just scattered across Hacker News, GitHub, the Wayback Machine, DNS and the App Store. Nobody puts it together. So I built something that does.

## What it does

Describe an idea, or paste your site or pitch deck. In minutes you get:

- **Who tried it**, and **what happened to each one**: active, inactive or closed, decided by written rules, never by the AI, with a _death certificate_ of dated sources.
- **The living next to the dead**: what the survivors did, and what didn't separate them.
- **Your product next to the most-rated**: prices, features, and what you say that few of them do.
- **What their users complain about**, with real quotes.
- **A short plan**: each move with its evidence, a cheap test and a measure. _Tests, not promises._

**On a hot idea**, AI bedtime stories for kids: **8 of 19 products are already gone**, most within about 13 months.

**On my own launch**: **40 apps** already do what Biblicuentos does, and **30 of 91** unhappy reviews of my competitors are about the paywall. So I lead with what's free, and I changed my launch before spending on it.

**Then the evidence goes where the product is built.** Idea Graveyard ships as a **Kiro Power**: our own MCP server plus two skills. In my app's repo, Kiro reviews my paywall against the market, cites every fact and proposes small changes, each with a test. [Install it from its GitHub link](https://github.com/aloaguilar20/idea-graveyard/tree/main/idea-graveyard-power), no clone needed.

## How we built it

**No code until the idea was firm.** I started with research: which sources are we allowed to use? I wanted past hackathon projects in the analysis, but Devpost's terms don't allow it, and the same went for Product Hunt's site, Reddit and X. The allowed public APIs, the infrastructure and the product's rules went into a [requirements document](https://github.com/aloaguilar20/idea-graveyard/blob/main/docs/REQUIREMENTS.md), and Kiro started from there.

**Why Frankenstein:** each product's record is stitched from sources never meant to work together: Hacker News, GitHub, Wayback Machine captures, DNS checks, the App Store's public feeds and Workers AI. **The AI only reads.** Every quote it returns is checked against the page, and an invented one is thrown away and shown struck through.

**How Kiro was used** ([full write-up](https://github.com/aloaguilar20/idea-graveyard/blob/main/docs/KIRO.md)):

- **Specs**: 4 specs, requirements → design → tasks, 42 of 43 tasks done. _"A known status needs dated evidence"_ became a type and a property test before any code.
- **Steering**: the product rules are always loaded, and each one points to what enforces it.
- **Hooks**, my favorite. You don't depend on the AI acting correctly 100% of the time: a hook is a deterministic stop. One blocks prohibited sources before any tool call, one runs property tests on every save, and one keeps the UI from predicting success.
- **Kiro Power + MCP**, my other favorite: our own server (14 tools that return facts with ids, sources and dates), bundled with skills that tell Kiro when and how to use it.
- **Property-based tests** (fast-check) for the rules that must hold for any input.

_Stack: TypeScript, React, three.js, Hono on Cloudflare Workers, Workers AI._

## Challenges we ran into

- **Only free, allowed sources.** Every source had to be public and its terms had to permit our use. That ruled out a lot of signal: Google Play has no public API, App Store web pages (where in-app prices live) are off-limits, Reddit and X are restricted, and Product Hunt's API needs permission. There are no public download or revenue figures either. With licensed data such as Sensor Tower, Appfigures, Crunchbase or Meta's Ad Library, the same engine would get much more powerful, and every fact would still carry its date and source.
- **Free plan limits:** 50 outbound requests per call, so each dig runs as many small steps.
- **Telling "dead" from "quiet" honestly:** fewer than 8 known cases means counts, never percentages.
- **The first Power install:** Kiro silently skipped my server over one extra field in `mcp.json`. Now the build writes only what Kiro accepts.

## Accomplishments that we're proud of

- **A real launch changed by the evidence: mine.**
- The AI gets caught when it misquotes, and you see it.
- One engine, three ways to use it: the web, a CLI, and a Kiro Power anyone can install from a link.

## What we learned

- **Don't rely on the AI to remember the rules.** Steering and specs guide it, but a hook is a deterministic stop. The rules that mattered most (allowed sources, no predictions) became hooks and tests, not reminders.
- **Research before code pays off.** Checking which sources I was allowed to use, before writing anything, shaped the whole architecture and saved me from building on data I couldn't keep.
- **Honest beats impressive.** Showing counts instead of percentages, and the AI's rejected quotes instead of hiding them, made the results easier to trust.
- **AI made building cheap; knowing what to build is now the expensive part.**

## What's next for Idea Graveyard: Who Tried Your Idea Before You?

- **Licensed data sources:** downloads, revenue and ad spend, each fact still with its date and source.
- **Google Play coverage**, once its terms allow it.
- **Weekly App Store snapshots**, to date when apps die.
- **A remote MCP**, so the Power needs nothing installed.
- **Launching Biblicuentos** with the plan Idea Graveyard gave me.
