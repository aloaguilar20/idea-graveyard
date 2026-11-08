---
inclusion: always
---

# Tech Stack and Constraints

Source of truth: `docs/REQUIREMENTS.md` section 7. Plan and order of work: `docs/ROADMAP.md`.

## Stack

- **Frontend:** Vite + React 18 + TypeScript (strict) + Tailwind. Single-page app.
- **Backend:** one Cloudflare Worker (Hono) that serves the built SPA as static assets and the API under `/api/*`. Config in `wrangler.jsonc`. Deploy with `npx wrangler deploy`.
- **Storage:** KV for source-response cache (7-day TTL) and the daily AI counter. R2 for analyzed page HTML. D1 only in phase 2.
- **AI:** Cloudflare Workers AI (`@cf/google/gemma-4-26b-a4b-it` by default, free plan), through the `AI` binding in the Worker and the REST API from the CLI. Provider sits behind the `AiClient` interface in `src/ai/`. Every call goes through the cost meter. The model must quote its source text; code checks the quote exists before using anything it returns.
- **Tests:** Vitest + fast-check. Run once with `npx vitest run`, never in watch mode.

## Testing policy (user decision, Nov 8)

Keep tests few and meaningful. Write a test only when it can catch a real mistake:
- business rules and invariants (status rules, evidence, base rate, playbook), preferably as properties;
- parsing of messy real-world input (prices, CDX, robots.txt), using recorded real snippets;
- a bug that already happened once (regression).

Don't write tests that restate the implementation, check plumbing (that a function calls fetch, that a field is copied), or exist only to raise counts. Prefer one live run with a written result over many mocked adapter tests. If a test never failed and can't plausibly fail, delete it.

## Rules

- `src/core/` is pure: no `fetch`, no `Date.now()` without injection, no environment access. Pass time and data in.
- `src/sources/` adapters take an injected `fetch` so they can be tested with recorded responses. No live network in unit tests.
- Kiro MCP servers are development tools only. Deployed code must not import or call them.
- Every outbound request uses an identifiable `User-Agent` with a contact address, respects `robots.txt` for page reads, and stays under 1 request per second to Wayback.
- Secrets live in `.env` locally and `wrangler secret` in production. Never write a secret into `.kiro/`, which is public.
- Heavy UI (Three.js) is lazy-loaded and never in the initial bundle. Initial JS budget: 200 KB gzipped.
- Don't start long-running processes (`npm run dev`, `wrangler dev`) from the agent without the user's say-so; prefer `vite build` and one-shot checks.
