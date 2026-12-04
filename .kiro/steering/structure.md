---
inclusion: always
---

# Project Structure

```
.kiro/
  agents/        custom agents (forensic, devils-advocate, ux-critic, ...)
  hooks/         hook JSON files (create them with the createHook tool)
  scripts/       scripts the hooks run
  settings/      mcp.json (public: no secrets)
  specs/         one folder per spec: requirements.md, design.md, tasks.md
  steering/      this folder
docs/            REQUIREMENTS, UX_UI, ROADMAP, MCP_SETUP, KIRO, HOOKS, VIDEO; docs/private/ is gitignored
worker/          Cloudflare Worker entry (Hono app, API routes)
src/
  core/          pure evidence engine: types, status rules, closure range,
                 base rate, changes, benchmark, gaps, playbook, coverage, tone
  sources/       adapters with injected fetch: hn, github, wayback, http,
                 dns, rdap, page, itunes
  ai/            Bedrock client, cost meter, extraction prompts
  ui/components/ React components (names from docs/UX_UI.md section 8)
  pages/         top-level screens
  verticals/     vertical packs (phase 3)
  tools/         legacy analyzers being migrated into core/sources
scripts/         CLI scripts (e.g. dig: generate demo JSON)
public/demo/     precomputed analyses served as static files
tests/pbt/       property-based tests over src/core
mcp-servers/     local MCP servers used during development (app-store)
mcp/             Idea Graveyard's own MCP server (stdio) for coding agents: tools over cases and live sources
power/           Kiro Power templates (plugin.json, skills); `npm run power:build` makes the installable power
```

Conventions:
- One concept per file in `src/core/`, each with a sibling `*.test.ts`.
- Component files are PascalCase; everything else is kebab-case or camelCase matching existing files.
- User-facing text is English. **All docs are always written in English** (`docs/`, specs, steering, README, code comments). Conversation with the user stays in Spanish. Older Spanish docs are translated or removed in the cleanup before the repo goes public.
