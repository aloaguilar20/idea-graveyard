# MCP servers

Version 2.2 · November 13, 2026

These servers are for **developing with Kiro** (researching sources, auditing the UI, deploying). The deployed app does not depend on them: it has its own adapters in `src/sources/` (REQUIREMENTS §7).

There are two files, because **`.kiro/` is published on GitHub** (the rules require it):

| File | What goes in it | Secrets |
|---|---|---|
| `.kiro/settings/mcp.json` (workspace, public) | Servers without keys, or with OAuth | Never |
| `~/.kiro/settings/mcp.json` (user, private) | Servers that need a token | Yes |

Kiro merges both; if a name repeats, the workspace wins.

---

## 1. Workspace: `.kiro/settings/mcp.json`

Replace the current content with this:

```json
{
  "mcpServers": {
    "wayback": {
      "command": "npx",
      "args": ["-y", "mcp-wayback-machine"],
      "disabled": false
    },
    "hackernews": {
      "command": "npx",
      "args": ["-y", "@devabdultech/hn-mcp-server"],
      "disabled": false
    },
    "chrome-devtools": {
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@latest", "--headless", "--isolated"],
      "disabled": false
    },
    "puppeteer": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-puppeteer"],
      "disabled": false
    },
    "a11y": {
      "command": "npx",
      "args": ["-y", "a11y-mcp"],
      "disabled": false
    },
    "cloudflare-docs": {
      "url": "https://docs.mcp.cloudflare.com/mcp",
      "disabled": false
    },
    "cloudflare-bindings": {
      "url": "https://bindings.mcp.cloudflare.com/mcp",
      "disabled": false
    },
    "cloudflare-observability": {
      "url": "https://observability.mcp.cloudflare.com/mcp",
      "disabled": false
    },
    "app-store": {
      "command": "node",
      "args": ["mcp-servers/app-store/index.js"],
      "disabled": true
    }
  }
}
```

## 2. User: `~/.kiro/settings/mcp.json`

Add this. Replace `YOUR_GITHUB_PAT` with a read-only *fine-grained* token over public repositories, plus issues and pull request permission on our own repo.

```json
{
  "mcpServers": {
    "github": {
      "url": "https://api.githubcopilot.com/mcp/",
      "headers": {
        "Authorization": "Bearer YOUR_GITHUB_PAT"
      },
      "disabled": false
    }
  }
}
```

---

## 3. What each one is for, and status

Tested on November 7, 2026 with one real call per server.

| Server | Test | Result | Used for | Phase |
|---|---|---|---|---|
| `wayback` | `search_archives` on `storybooks.app` with `statuscode:200` and `collapse=digest` | ✅ 3 captures since Jun 1, 2023. ⚠️ `check_archive_status` fails with a schema error (`years.2023` arrives as a list); don't use it | Researching captures and building demos; cross-check with `src/sources/wayback` | P0–P2 |
| `hackernews` | `search` "Show HN bedtime stories" | ✅ fantasaur.com, bedtime-ai.nokk.io, hushwillow.com | Show HN while tuning terms (R1, R3) | P0–P2 |
| `github` (user) | `get_me` | ✅ authenticated as `aloaguilar20` | Issues, PRs and releases; peer repos | P0–P3 |
| `chrome-devtools` | `new_page` on example.com | ✅ | Screenshots, console, network and performance; `ux-critic` agent | P1–P3 |
| `puppeteer` | Screenshots of the previous UI | ✅ | Quick screenshots; fallback | P1–P3 |
| `a11y` | `audit_webpage` on example.com with `wcag2aa` | ✅ 0 violations, 3 rules pass | axe-core audit (UX_UI §7 and §9) | P1–P3 |
| `cloudflare-docs` | Search on SPA with static assets | ✅ | Workers, KV, D1, R2 docs | P0–P2 |
| `cloudflare-bindings` | — | ❌ Exposes no tools: OAuth sign-in missing | Creating KV, D1 and R2 from Kiro | P0–P2 |
| `cloudflare-observability` | — | ❌ Same: OAuth missing | Logs of the deployed Worker | P1–P3 |
| `app-store` | — | ⏸️ Still `"disabled": true` | iTunes Search API for mobile app peers (R20, R22) | P1 |
| `playwright` | — | Removed: Chromium was missing and it duplicates `chrome-devtools` | — | — |

**Pending for the user:**
- In Kiro's MCP panel, connect `cloudflare-bindings` and `cloudflare-observability` so the Cloudflare sign-in opens.
- Set `app-store` to `"disabled": false` when task 1.6a starts.

## 4. In later phases

| Server | Phase | Note |
|---|---|---|
| `graveyard` (ours, remote) | Later | A remote `/mcp` on the Worker (R16.1). For now the product MCP is the local stdio server in `mcp/` (annex below); a remote one needs auth and per-user limits first |
| Figma | Optional | Only if we design in Figma |

## 5. Check after pasting

1. Open Kiro's MCP panel and confirm every server shows as connected.
2. Ask: "list the tools of each MCP". One real call per server, reporting which fails.
3. If `a11y` or `hackernews` don't start, disable them and note it here; none blocks phase 1.

## Sources

- [Kiro: MCP configuration](https://kiro.dev/docs/mcp/configuration/) · [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) · [GitHub MCP Server](https://github.com/github/github-mcp-server) · [Cloudflare MCP](https://developers.cloudflare.com/agents/model-context-protocol/) · [hn-mcp](https://github.com/devabdultech/hn-mcp) · [a11y-mcp](https://github.com/priyankark/a11y-mcp)
- npm versions on November 7, 2026: `chrome-devtools-mcp` 1.12.0, `mcp-wayback-machine` 3.7.1, `@devabdultech/hn-mcp-server` 1.2.2, `a11y-mcp` 1.1.1

---

## Annex: Idea Graveyard's own MCP and its Kiro Power (Nov 9, 2026)

The servers above are the ones we use to **develop**. This is the MCP that Idea Graveyard **offers** to people building an app: the agent (Kiro, Claude Code, Claude Desktop) brings the model and the user's subscription, and the server brings dated, sourced market facts. It needs no model API key.

### Tools

| Tool | Returns | Network |
|---|---|---|
| `list_cases`, `get_case` | Saved cases: headline, niche, your product (site, deck), the competitors you named, suggested moves, gaps and edges, the playbook with its supporting products, YouTube creators | No |
| `get_peers` | Same-idea products with status, rule, dated evidence, closure range and last live capture; filter by status (`gone` = closed or inactive). A status without dated evidence is shown as unknown | No |
| `get_growth` | Review pace of the top apps and the dated promotion signals near it | No |
| `compare_apps`, `trait_quotes` | Table against your app, and exact quotes for each trait | No |
| `complaints`, `market_brief` | Review complaints with quotes; the brief as markdown | No |
| `search_app_store`, `get_app` | Search by phrase and store; listing with traits and stated prices | iTunes, cached 7 days |
| `get_reviews`, `get_chart` | Up to 250 recent reviews with a count per version; Apple rankings | iTunes, with pauses |
| `dig`, `dig_status` | Full analysis as a background job, with optional `url`, `deck_path`, `competitors` (up to 5, always counted), `stores` and `growth` (on by default; keyed sources run when their keys exist). 3 to 7 min, plus 3 to 6 for growth; the case is saved in `.cache/cases/` (gitignored) | All engine sources |

Every answer carries `facts` with `id`, `source`, `date` and `url`; the Power's skill requires citing them as `[id]`.

A case is any `<slug>.json` in `public/demo`, `.cache/cases` or the bundled `server/cases` **that has a `peers` array**. Other JSON in those folders (such as `public/demo/index.json`, the demo manifest) is ignored. If a case still fails to build, `list_cases` skips it and names it in `limits` instead of failing.

### Install

```bash
npm run power:build        # builds idea-graveyard-power/ (gitignored), portable; with -- --link it also reads this repo (private cases and .env)
```

- **Kiro:** Powers panel → Add Custom Power → Import power from a folder → `idea-graveyard-power` (visible folder at the repo root; Kiro names the Power after the folder). It activates on words like "competitors", "paywall", "pricing", "app store", "market brief", "closed startups", "growth", "youtube creators".
- **After a rebuild:** Kiro installs a **copy** of the folder in `~/.kiro/powers/installed/idea-graveyard-power/`, so reconnecting the server is not enough. Run `npm run power:build`, then uninstall the Power and import the folder again.
- **Claude Code:** the command `power:build` prints (`claude mcp add idea-graveyard -e IDEA_GRAVEYARD_HOME=… -- node …/idea-graveyard-mcp.mjs`).
- **Without the Power:** in the app repo's `.kiro/settings/mcp.json`, `"command": "node", "args": ["…/idea-graveyard-mcp.mjs"], "env": {"IDEA_GRAVEYARD_HOME": "…/idea-graveyard"}`.

It reads `CONTACT_EMAIL` and, if present, `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN` (to read decks and judge relevance) from Idea Graveyard's `.env`, plus the optional growth keys (`YOUTUBE_API_KEY`, `PODCASTINDEX_KEY`/`PODCASTINDEX_SECRET`, `GOOGLE_APPLICATION_CREDENTIALS`). Variables set by the MCP client win over the file. Without Cloudflare keys it works the same, with the rule fallbacks.

### Test

```bash
npx tsx scripts/mcp-smoke.ts          # real MCP client over stdio against the bundle; exits 1 on any unexpected result
npx tsx scripts/mcp-smoke.ts --dig    # also a full dig as a background job
```

**Result, Nov 13, 2026 (v0.2.0):** 14 tools; the portable power bundles 3 demo cases (`ai-bedtime-stories`, `biblicuentos`, `uptime-monitoring`) and its `list_cases` returns 3; `get_peers` on `ai-bedtime-stories` with `status: "gone"` returns 8 products with dated evidence; `get_growth` on `biblicuentos` returns 67 facts; every case tool answers in under 35 ms; exit code 0 in both linked and `--portable` runs.

**Result, Nov 9, 2026 (after the fix below):** 12 tools; `list_cases` returns 6 cases; case tools answer in under 15 ms; `get_reviews` 1.5 s; `get_case` on a missing slug fails as expected; exit code 0. An earlier `dig` without App Store finished and its case opened with `get_case`.

### Bug found when trying the Power in Kiro (Nov 9, 2026)

- **Symptom:** `list_cases`, the tool the Power says to start with, returned `Cannot read properties of undefined (reading 'map')`.
- **Cause:** in linked mode (`IDEA_GRAVEYARD_HOME` = this repo), `listCases` took every `*.json` in `public/demo`, including `index.json` (the demo manifest). `buildReport` threw on it, and one bad file failed the whole list. The portable build was not affected: it bundles only the demo cases.
- **Why the smoke test missed it:** it printed `ERROR list_cases` but exited 0.
- **Fix:** `mcp/runtime.ts` accepts only files with a `peers` array (in `listCases` and `loadCase`); `mcp/tools-case.ts` skips a case that fails and names it in `limits`; `scripts/mcp-smoke.ts` exits 1 on any unexpected error or unexpected success. Regression test: `mcp/runtime.test.ts` (fails on the old code).
- **Not a server bug:** errors like `Expected object, received string` come from Kiro's `kiro_powers` tool validating the call before it reaches the server (the agent sent `arguments` as text). They don't reach the MCP.

### What we learned installing it in Kiro (Nov 9, 2026)

Kiro's Agent Plugins loader (read in the `kiro.kiro-agent` extension) is strict about the Power's `mcp.json`:
- **Per server it accepts only `type`, `command`, `args`, `env` and `cwd`.** Any other field, such as `autoApprove`, makes it **drop the server silently**. That is why the Power first installed with its skills but no tools.
- `command` must be a plain name (`node`) or start with `./`. In `args` and `cwd` it expands `${PLUGIN_ROOT}`, the installed folder.
- It starts the server with `cwd` in the Power folder and passes `PLUGIN_ROOT` and `PLUGIN_DATA` (its own data folder). `env` cannot redefine them. There is no `${workspaceFolder}`.
- The Power's name is the name of the imported folder.

`scripts/build-power.mjs` fails if the server carries a field that is not allowed, so this doesn't happen again.
