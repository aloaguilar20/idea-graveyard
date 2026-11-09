import { Hono } from 'hono';

/**
 * Cloudflare Worker entry. Serves the API under /api/*; every other path is
 * served from the built SPA (dist/) by the assets binding configured in
 * wrangler.jsonc.
 */
export interface Env {
  ASSETS: Fetcher;
  CACHE?: KVNamespace;
  AI?: Ai;
  RATE_LIMITER?: RateLimit;
  GITHUB_TOKEN?: string;
  CONTACT_EMAIL?: string;
}

const app = new Hono<{ Bindings: Env }>();

// Per-IP limit on the API (REQUIREMENTS §6, "Abuso").
app.use('/api/*', async (c, next) => {
  if (c.env.RATE_LIMITER) {
    const ip = c.req.header('cf-connecting-ip') ?? 'unknown';
    const { success } = await c.env.RATE_LIMITER.limit({ key: ip });
    if (!success) {
      return c.json({ error: 'rate_limited', message: 'Live digs are paused for now. Try a finished case.' }, 429);
    }
  }
  await next();
});

app.get('/api/health', (c) =>
  c.json({
    ok: true,
    service: 'idea-graveyard',
    bindings: {
      cache: Boolean(c.env.CACHE),
      rateLimiter: Boolean(c.env.RATE_LIMITER),
      ai: Boolean(c.env.AI),
      githubToken: Boolean(c.env.GITHUB_TOKEN),
    },
  }),
);

app.all('/api/*', (c) => c.json({ error: 'not_found' }, 404));

// Anything else falls through to the static SPA.
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
