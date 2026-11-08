---
inclusion: always
---

# Tech Stack and Constraints

Source of truth: `docs/REQUIREMENTS.md` section 7. Plan and order of work: `docs/ROADMAP.md`.

## Stack

- **Frontend:** Vite + React 18 + TypeScript (strict) + Tailwind. Single-page app.
- **Backend:** one Cloudflare Worker (Hono) that serves the built SPA as static assets and the API under `/api/*`. Config in `wrangler.jsonc`. Deploy with `npx wrangler deploy`.
- **Storage:** KV for source-response cache (7-day TTL) and the daily AI counter. R2 for analyzed page HTML. D1 only in phase 2.
- **AI:** Claude on Amazon Bedrock, signed with `aws4fetch` from the Worker. Every call goes through the cost meter in `src/ai/`.
- **Tests:** Vitest + fast-check. Run once with `npx vitest run`, never in watch mode.

## Rules

- `src/core/` is pure: no `fetch`, no `Date.now()` without injection, no environment access. Pass time and data in.
- `src/sources/` adapters take an injected `fetch` so they can be tested with recorded responses. No live network in unit tests.
- Kiro MCP servers are development tools only. Deployed code must not import or call them.
- Every outbound request uses an identifiable `User-Agent` with a contact address, respects `robots.txt` for page reads, and stays under 1 request per second to Wayback.
- Secrets live in `.env` locally and `wrangler secret` in production. Never write a secret into `.kiro/`, which is public.
- Heavy UI (Three.js) is lazy-loaded and never in the initial bundle. Initial JS budget: 200 KB gzipped.
- Don't start long-running processes (`npm run dev`, `wrangler dev`) from the agent without the user's say-so; prefer `vite build` and one-shot checks.
