# Hooks

Idea Graveyard has three Kiro hooks in [`.kiro/hooks/`](../.kiro/hooks/). Each one enforces, while the app is being built, a rule the app itself follows when it runs.

| Hook | Trigger | What it does | Product rule it enforces |
|---|---|---|---|
| [Block prohibited data sources](../.kiro/hooks/block-prohibited-sources.json) | `PreToolUse` | Stops any agent tool call whose input contains a URL on a prohibited source | Only sources whose terms permit it |
| [Test evidence core on save](../.kiro/hooks/test-core-on-save.json) | `PostFileSave` on `src/core/**` and `src/sources/**` | Runs the evidence-core unit tests and the property-based tests | No evidence, no display |
| [UI tone check on save](../.kiro/hooks/ui-tone-on-save.json) | `PostFileSave` on `src/ui/**` and `src/pages/**` | Runs the engine's own tone rule (`src/core/tone.ts`) over every UI string; fails on "will succeed", "probability", "guaranteed" | No predictions |

## 1. Block prohibited data sources

Before Kiro runs a tool that can reach the network (`web_fetch`, `execute_bash`, MCP calls, browser navigation, Wayback lookups), it pipes the call to [`.kiro/scripts/check-prohibited-domains.js`](../.kiro/scripts/check-prohibited-domains.js) on stdin. The script:

1. finds every `http(s)` URL in the tool input, including URLs nested inside another one, such as a Wayback link (`web.archive.org/web/2024/https://…`);
2. compares each hostname with the list below, matching the exact domain or any subdomain;
3. exits with code `2` to block the call and tells the agent why and not to retry, or exits with `0` to allow it. If the script itself fails, it allows the call, so a bug in the hook cannot lock the agent out.

| Blocked | Why |
|---|---|
| `devpost.com` | Devpost's terms forbid data extraction |
| `producthunt.com` (but not `api.producthunt.com`) | Scraping the website is not allowed; only the official API |
| `reddit.com`, `redd.it` | Restrictive API terms |
| `twitter.com`, `x.com` | Restricted, paid API |
| `apps.apple.com` | Apple's site terms forbid scraping its pages; the app uses the iTunes Search API (`itunes.apple.com`) instead |
| `play.google.com` | Excluded until its terms are reviewed |

The deployed app applies the same list a second time: the Worker rejects any of these hosts as input (`isProhibited` in [`src/core/hosts.ts`](../src/core/hosts.ts), used by `worker/index.ts`).

**Try it yourself** (from the repository root, outside Kiro):

```bash
echo '{"tool_input":{"url":"https://web.archive.org/web/2024/https://www.reddit.com/r/startups"}}' \
  | node .kiro/scripts/check-prohibited-domains.js; echo "exit=$?"
# Blocked: www.reddit.com is a prohibited data source. ... Do not retry this call.
# exit=2

echo '{"tool_input":{"url":"https://api.producthunt.com/v2/api/graphql"}}' \
  | node .kiro/scripts/check-prohibited-domains.js; echo "exit=$?"
# exit=0
```

If Kiro's agent tries to run the first command, the hook blocks it before it runs, because the command text contains a prohibited URL.

## 2. Test evidence core on save

When a file under `src/core/` or `src/sources/` is saved, Kiro runs:

```bash
npx vitest run src/core tests/pbt --passWithNoTests --reporter=dot
```

`src/core/` is the pure code that decides each status, date range, base rate and plan move. The property-based tests in [`tests/pbt/`](../tests/pbt/) (fast-check) check rules that must hold for any input, for example:

- every status other than `unknown` has at least one dated piece of evidence;
- with fewer than 8 products of known status, no percentage appears anywhere;
- a status does not depend on the order in which evidence arrives;
- a closure range never starts before the last sign of life;
- products the AI suggested never change the rate.

The full list is in [`.kiro/steering/evidence-rules.md`](../.kiro/steering/evidence-rules.md). A change that breaks one of these rules fails on save, before it reaches the app.

## 3. UI tone check on save

When a file under `src/ui/` or `src/pages/` is saved, Kiro runs:

```bash
npx tsx .kiro/scripts/check-ui-tone.ts
```

It applies the same tone rule the engine's property tests use (`src/core/tone.ts`, P6 and P10) to every line of UI text and fails on predictive language. Try it:

```bash
echo 'const x = "Your idea will succeed";' > src/ui/__probe.ts
npx tsx .kiro/scripts/check-ui-tone.ts   # src/ui/__probe.ts:1  "will succeed" … exit 1
rm src/ui/__probe.ts
```

Only predictive language is checked in the UI: buttons such as "Copy brief" are legitimate, so the copy-language rule stays in the engine tests.

## What is intentionally not a hook

There is no `Stop` hook. The full test suite (`npx vitest run`) runs on demand, so the agent does not run it after every reply.
