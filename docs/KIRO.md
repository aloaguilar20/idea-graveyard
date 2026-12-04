# How Kiro was used

Idea Graveyard's product rule is **no evidence, no display**: a status, a price or a quote appears only with its dated source, and the AI may read pages but never decide anything. The strategy was to make that rule the *process's* rule too, so Kiro enforced while building what the app enforces while running. Every item below links to the file that does it.

| Kiro feature | Where | What it did for this project |
|---|---|---|
| Spec-driven development | [`.kiro/specs/`](../.kiro/specs/) | 4 specs, 42 of 43 tasks done; the engine was built spec first |
| Steering | [`.kiro/steering/`](../.kiro/steering/) | 6 files: product rules, evidence rules, tech, structure, UX (by file match), working agreement |
| Agent hooks | [`.kiro/hooks/`](../.kiro/hooks/), [docs/HOOKS.md](./HOOKS.md) | 3 hooks: block prohibited sources before any tool call; property tests on save; UI tone check on save |
| MCP, while building | [`.kiro/settings/mcp.json`](../.kiro/settings/mcp.json) | 9 servers: Wayback, Hacker News, App Store, Chrome DevTools, Puppeteer, a11y, Cloudflare docs, bindings, observability |
| MCP, as the product | [`mcp/`](../mcp/) | Our own MCP server: 14 tools that answer with citable facts (id, source, date) |
| Kiro Power | [`power/`](../power/) | Idea Graveyard packaged as a Power: the MCP server plus two skills, imported in Kiro from a folder |
| Property-based testing | [`tests/pbt/`](../tests/pbt/) | fast-check properties for the rules that must hold for any input |
| Custom agents | [`.kiro/agents/`](../.kiro/agents/) | 4 agent definitions for the roles of the analysis |

## Spec-driven development

Each spec went requirements → design → tasks, in EARS form ("WHEN … THE System SHALL …"), and Kiro implemented it task by task:

| Spec | What it built | Tasks |
|---|---|---|
| [`evidence-core`](../.kiro/specs/evidence-core/) | Types where a known status needs dated evidence; status rules; closure ranges; base rate (counts only below 8 cases); tone | 11/11 |
| [`peer-discovery`](../.kiro/specs/peer-discovery/) | Search terms, host rules, Show HN, GitHub, Wayback, site and DNS adapters, the dig CLI | 10/10 |
| [`app-niche`](../.kiro/specs/app-niche/) | App Store niche across storefronts, relevance before the cap, complaints by theme, stated prices | 12/12 |
| [`growth-signals`](../.kiro/specs/growth-signals/) | Review pace per month and dated promotion signals (ad tags, campaigns, creators) | 9/10 |

**Research first, no code until the idea was firm.** Before any code, I wrote the requirements document ([`docs/REQUIREMENTS.md`](./REQUIREMENTS.md), v0.1 on Oct 30; the first code commit is Oct 31). It covered which sources are allowed by their terms, the possible infrastructure, and the product's rules. AI helped with that first research, but nothing was built until the idea was decided and written down. Devpost, Product Hunt's website, Reddit, X and App Store web pages were ruled out by their terms. What was left were public APIs: Hacker News (Algolia), GitHub search, the Wayback Machine's CDX, DNS, and Apple's iTunes Search, lookup, reviews and top-charts feeds. Kiro started from that document, and each spec's requirements trace back to it. The document kept evolving with what the build taught us (v0.9: real-data validation, Workers AI instead of Bedrock, the Frankenstein framing).

**Compared with vibe coding**, the difference showed up in three places:

1. **The rules became types and properties before code.** `evidence-core` started from requirements such as "a known status needs at least one dated evidence item", and its design turned them into a TypeScript type and a property test. Code that breaks them does not compile or fails on save.
2. **Scope stayed honest.** Each spec's tasks list said what was in and what was cut, so the UI never shows a number the engine cannot back. For example, the app niche is not a death rate, because the App Store lists only live apps.
3. **Re-planning was cheap.** When a live dig on the founder's own niche showed the web sources did not fit a consumer app, the fix was a new spec (`app-niche`) with its own requirements, not patches across the codebase.

## Steering

All six files are in [`.kiro/steering/`](../.kiro/steering/):

- `product.md` and `evidence-rules.md` (always included) state the product rules: no evidence, no display; no predictions; the AI must quote its source; prohibited sources. `evidence-rules.md` also lists the hooks and property tests that enforce each rule, and says to update it whenever a hook changes.
- `tech.md` and `structure.md` (always included) set the constraints: Cloudflare Workers free plan, 50 outbound requests per invocation (which is why the analysis runs as small steps), a pure `src/core/` with no `fetch` and no clock, and injected fetch in `src/sources/`.
- `ux.md` uses `inclusion: fileMatch` on `src/{ui,pages}/**`, so the design rules load only when the UI is being edited.
- `workflow.md` is the working agreement: say the plan before each cycle, never wait on long runs, and write all docs in English.

**What made the biggest difference:** writing in steering only what the code actually enforces, and pointing each rule to its enforcer (a type, a property, a hook). When Kiro proposed a change, the steering told it *why* the rule exists and *where* it would fail. Its answers stopped suggesting things like "estimated downloads" or "likelihood of success".

## Agent hooks

Details and a command to test each one: [docs/HOOKS.md](./HOOKS.md).

1. **Block prohibited data sources** (`PreToolUse`). `.kiro/scripts/check-prohibited-domains.js` reads the tool call Kiro is about to make and exits 2 if any URL inside it, including URLs nested in Wayback links, points to devpost.com, producthunt.com, reddit.com, x.com, apps.apple.com or play.google.com. While researching sources, Kiro's agent cannot even fetch a page the product is not allowed to use. The Worker enforces the same list at runtime.
2. **Test evidence core on save** (`PostFileSave` on `src/core/**`, `src/sources/**`). Runs the unit and property tests on every save, so a rule broken by an edit fails before it reaches the app.
3. **UI tone check on save** (`PostFileSave` on `src/ui/**`, `src/pages/**`). Runs the engine's own tone rule over every UI string, so no screen says "will succeed" or "probability".

There is deliberately no `Stop` hook: the full suite (117 tests) runs on demand, so the agent is not slowed down after every reply.

## MCP

**While building.** [`.kiro/settings/mcp.json`](../.kiro/settings/mcp.json) gave Kiro the Wayback CDX and Hacker News, so it could check real responses before writing an adapter (the recorded fixtures in `tests/fixtures/` come from those). It also gave Kiro a small App Store server of our own (`mcp-servers/app-store/`), Chrome DevTools and Puppeteer to see the UI it was changing, an a11y checker, and the Cloudflare docs, bindings and observability servers for the Worker.

**As the product.** Idea Graveyard ships its own MCP server ([`mcp/`](../mcp/), stdio, 14 tools). Every answer is a list of facts with an `id`, a `source`, a `date` and often a `url`, plus a `how_to_cite` line, so the agent can cite instead of paraphrase. `dig` runs a new analysis as a background job and `dig_status` polls it, so the agent never blocks for minutes. The MCP lets a coding agent **review a real app's repository against its market**, which a web page cannot do.

## Kiro Power

[`power/`](../power/) packages the MCP server and two skills as a Kiro Power (`npm run power:build` writes the installable `idea-graveyard-power/`):

- `plugin.json` sets the name, license and **keywords** that activate it: *competitors, market, paywall, pricing, app store, store listing, reviews, closed startups, growth, marketing…*
- Skill **`dig-a-market`**: for any idea, from a sentence, a URL or a pitch deck. It runs a dig and reads the case.
- Skill **`review-against-market`**: reads your repository first, then compares its listing, onboarding, paywall and pricing with the case. It cites every market fact as `[id]`, proposes at most 5 small changes (files, a test, a metric, a decision date), marks its own readings with 🔮, and asks before touching prices.

In Kiro: **Powers → Add Custom Power → Import power from a repository URL** → `https://github.com/aloaguilar20/idea-graveyard/tree/main/idea-graveyard-power`, with no clone and no keys (or **Import power from a folder** for your own build). The first install taught us something: Kiro silently skipped the server when `mcp.json` carried fields other than `type`, `command`, `args`, `env` and `cwd` (an `autoApprove` field). The build now writes only those fields, and the server path uses `${PLUGIN_ROOT}`, so the folder is portable.

## Property-based testing

[`tests/pbt/`](../tests/pbt/) uses fast-check on the pure core. These are rules that unit tests with a few hand-picked examples would not cover:

- **P1** every known status has at least one evidence item with a valid date;
- **P2** with fewer than 8 known peers, the base-rate text has no percentage;
- **P3** removing a peer and adding it back leaves the analysis unchanged;
- **P5** closure ranges never start before the last sign of life;
- **P6, P10** every text the engine produces passes the tone check (no predictions);
- **P7** status does not depend on the order in which signals arrive;
- **P9, P9b** every recommendation is backed by exactly the counted peers, with links, and there are at most 3.

They run on save through the second hook.

## Custom agents

[`.kiro/agents/`](../.kiro/agents/) defines four agents for the roles in the analysis:

- `forensic`: finds dated proof of a product's status;
- `devils-advocate`: tries to refute every claim and downgrade weak ones to "unknown";
- `idea-amplifier`;
- `mvp-evaluator`: evaluates a page against historical peers.

The status decision itself was kept out of any agent: the product rule is that an AI never decides a status. So the forensic and devil's-advocate roles were implemented as deterministic code: written status rules in `src/core/status.ts`, and a quote check that throws away any AI quote not found on the page.

## Kiro surfaces

The project was built in the **Kiro IDE**: specs, steering, hooks, MCP servers and the Power. The Power was also tested from other MCP clients, which confirmed that the server is a plain stdio MCP server that works outside Kiro. Not done, and declared as next: a Kiro Crew app, and running the custom agents in batch through Kiro CLI.
