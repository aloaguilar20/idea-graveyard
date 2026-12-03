import { Hono, type Context } from 'hono';
import { bindingClient, type AiClient } from '../src/ai/client';
import { deckFacts, DECK_TYPES, MAX_DECK_BYTES } from '../src/ai/deck';
import { CostMeter } from '../src/ai/meter';
import { adTrailStep, appsStep, chartsStep, checkStep, countsStep, fieldStep, ghostStep, isSiteLike, linksStep, namedStep, readStep, relevanceStep, reviewsStep, searchStep, userStep, velocityStep, type StepDeps } from '../src/analysis/steps';
import type { PeerDraft } from '../src/core/discovery';
import { hostOf, isProhibited } from '../src/core/hosts';
import { makeUserAgent, type SourceCache, type SourceContext } from '../src/sources/context';
import type { AppRecord } from '../src/sources/itunes';

/**
 * Worker: static SPA (dist/) plus one small endpoint per analysis step. The browser runs the
 * orchestrator and calls these one by one, so no single invocation needs more than a few dozen
 * outbound requests (free plan: 50 external subrequests per invocation).
 */
export interface Env {
  ASSETS: Fetcher;
  CACHE?: KVNamespace;
  AI?: Ai;
  RATE_LIMITER?: RateLimit;
  GITHUB_TOKEN?: string;
  CONTACT_EMAIL?: string;
}

/** Global daily AI budget (R13.2a): Workers AI free allocation is 10,000 neurons per day. */
const DAILY_NEURONS = 9000;
const MAX_STEP_BUDGET_USD = 0.25;

const app = new Hono<{ Bindings: Env }>();

app.use('/api/*', async (c, next) => {
  if (c.env.RATE_LIMITER) {
    const ip = c.req.header('cf-connecting-ip') ?? 'unknown';
    const { success } = await c.env.RATE_LIMITER.limit({ key: ip });
    if (!success) return c.json({ error: 'rate_limited', message: 'Live digs are paused for a minute. Try a finished case meanwhile.' }, 429);
  }
  await next();
});

function kvCache(kv: KVNamespace | undefined): SourceCache | undefined {
  if (!kv) return undefined;
  return {
    get: (key) => kv.get(key.length > 480 ? `h:${key.slice(0, 200)}:${key.length}:${key.slice(-200)}` : key),
    put: (key, value, ttl) => kv.put(key.length > 480 ? `h:${key.slice(0, 200)}:${key.length}:${key.slice(-200)}` : key, value.slice(0, 20_000_000), { expirationTtl: Math.max(60, ttl) }),
  };
}

const today = () => new Date().toISOString().slice(0, 10);

function context(env: Env): SourceContext {
  return {
    fetch: (u, init) => fetch(u, { ...init, signal: AbortSignal.timeout(12_000) }),
    userAgent: makeUserAgent(env.CONTACT_EMAIL),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    clock: () => Date.now(),
    today: today(),
    githubToken: env.GITHUB_TOKEN,
    cache: kvCache(env.CACHE),
  };
}

async function aiForToday(env: Env): Promise<AiClient | null> {
  if (!env.AI) return null;
  const used = Number((await env.CACHE?.get(`ai:neurons:${today()}`)) ?? 0);
  return used >= DAILY_NEURONS ? null : bindingClient(env.AI as never);
}

async function chargeToday(env: Env, neurons: number) {
  if (!env.CACHE || !neurons) return;
  const key = `ai:neurons:${today()}`;
  const used = Number((await env.CACHE.get(key)) ?? 0);
  await env.CACHE.put(key, String(Math.round(used + neurons)), { expirationTtl: 3 * 86400 });
}

async function deps(env: Env): Promise<StepDeps> {
  return { ctx: context(env), ai: await aiForToday(env) };
}

// ---------------------------------------------------------------- input validation (trust boundary)

class BadInput extends Error {}
const str = (v: unknown, max: number, name: string): string => {
  if (typeof v !== 'string' || !v.trim() || v.length > max) throw new BadInput(`${name} must be a string of 1–${max} characters`);
  return v.trim();
};
const budget = (v: unknown): number => (typeof v === 'number' && v >= 0 ? Math.min(v, MAX_STEP_BUDGET_USD) : MAX_STEP_BUDGET_USD);

/** Only public http(s) hosts; no IP literals, no localhost, no prohibited sources (R3.1b, R22.1c). */
function publicHost(raw: unknown, name: string): string {
  const h = str(raw, 253, name).toLowerCase();
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h) || /^\d+(\.\d+){3}$/.test(h) || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) throw new BadInput(`${name} is not a public host`);
  if (isProhibited(h)) throw new BadInput(`${name} is a prohibited source`);
  return h;
}
function publicUrl(raw: unknown, name: string): string {
  const u = str(raw, 2048, name);
  if (!/^https?:\/\//i.test(u)) throw new BadInput(`${name} must start with http:// or https://`);
  publicHost(hostOf(u), `${name} host`);
  return u;
}

function draftFrom(v: unknown): PeerDraft {
  const d = v as PeerDraft;
  if (!d || typeof d !== 'object' || (d.kind !== 'site' && d.kind !== 'repo') || !Array.isArray(d.candidates) || d.candidates.length > 60) throw new BadInput('draft is invalid');
  str(d.id, 300, 'draft.id');
  if (d.kind === 'site') {
    d.host = publicHost(d.host, 'draft.host');
    d.url = publicUrl(d.url, 'draft.url');
  }
  return d;
}

function appFrom(v: unknown): AppRecord | undefined {
  if (v === undefined) return undefined;
  const a = v as AppRecord;
  if (!a || typeof a.id !== 'number' || typeof a.name !== 'string') throw new BadInput('app is invalid');
  // A developer site we may not read (a Facebook page, Google Play, a local address) is dropped, not refused:
  // the app is still read from its store text. Refusing it ended a 9-minute live dig (Nov 13).
  if (a.sellerUrl) {
    try {
      a.sellerUrl = publicUrl(a.sellerUrl, 'app.sellerUrl');
    } catch (e) {
      if (!(e instanceof BadInput)) throw e;
      a.sellerUrl = undefined;
    }
  }
  a.description = String(a.description ?? '').slice(0, 6000);
  return a;
}

async function body(c: Context<{ Bindings: Env }>): Promise<Record<string, unknown>> {
  const len = Number(c.req.header('content-length') ?? 0);
  if (len > 200_000) throw new BadInput('request too large');
  try {
    return (await c.req.json()) as Record<string, unknown>;
  } catch {
    throw new BadInput('body must be JSON');
  }
}

app.onError((err, c) => {
  if (err instanceof BadInput) return c.json({ error: 'bad_input', message: err.message }, 400);
  console.error(err);
  return c.json({ error: 'internal', message: 'Something broke on our side. The analysis keeps what it already has.' }, 500);
});

// ---------------------------------------------------------------- steps

app.post('/api/step/search', async (c) => {
  const b = await body(c);
  return c.json(await searchStep(str(b.term, 80, 'term'), b.apps === true, await deps(c.env)));
});

app.post('/api/step/check', async (c) => {
  const b = await body(c);
  return c.json(await checkStep(draftFrom(b.draft), await deps(c.env)));
});

app.post('/api/step/relevance', async (c) => {
  const b = await body(c);
  const items = b.items;
  if (!Array.isArray(items) || items.length > 80) throw new BadInput('items must be an array of up to 80');
  const clean = items.map((i) => ({ id: str((i as { id: unknown }).id, 300, 'item.id'), text: String((i as { text: unknown }).text ?? '').slice(0, 200), matchedTerms: Array.isArray((i as { matchedTerms: unknown }).matchedTerms) ? ((i as { matchedTerms: unknown[] }).matchedTerms.slice(0, 8).map(String)) : [] }));
  const d = await deps(c.env);
  const field = typeof b.field === 'string' ? b.field.slice(0, 800) : undefined;
  const r = await relevanceStep(str(b.idea, 300, 'idea'), clean, budget(b.budgetUsd), d, field);
  await chargeToday(c.env, r.cost.neurons);
  return c.json(r);
});

app.post('/api/step/read', async (c) => {
  const b = await body(c);
  const t = b.target as { id: unknown; kind: unknown; app?: unknown };
  const kind = t?.kind === 'app' ? 'app' : 'site';
  const target = kind === 'app' ? { id: str(t.id, 40, 'target.id'), kind, app: appFrom(t.app) } : { id: publicHost(t?.id, 'target.id'), kind };
  const d = await deps(c.env);
  const r = await readStep(target as never, budget(b.budgetUsd), d);
  await chargeToday(c.env, r.cost.neurons);
  return c.json(r);
});

app.post('/api/step/ghost', async (c) => {
  const b = await body(c);
  const t = b.target as { id: unknown; timestamp: unknown };
  const ts = str(t?.timestamp, 14, 'target.timestamp');
  if (!/^\d{8,14}$/.test(ts)) throw new BadInput('target.timestamp must be a Wayback timestamp');
  const d = await deps(c.env);
  const r = await ghostStep({ id: publicHost(t?.id, 'target.id'), timestamp: ts }, budget(b.budgetUsd), d);
  await chargeToday(c.env, r.cost.neurons);
  return c.json(r);
});

const storeCode = (v: unknown) => {
  const st = str(v, 2, 'store').toLowerCase();
  if (!/^[a-z]{2}$/.test(st)) throw new BadInput('store must be a 2-letter storefront code');
  return st;
};
const strList = (v: unknown, maxItems: number, maxLen: number, name: string) => {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > maxItems) throw new BadInput(`${name} must be an array of up to ${maxItems}`);
  return v.map((x) => str(x, maxLen, name));
};
// At most 8 phrases + 5 seeds = 13 requests per call (free plan: 50).
app.post('/api/step/apps', async (c) => {
  const b = await body(c);
  return c.json(await appsStep(strList(b.phrases, 8, 80, 'phrases'), storeCode(b.store), strList(b.seeds, 5, 60, 'seeds'), await deps(c.env)));
});
// At most 10 apps × 2 stores = 20 requests per call.
app.post('/api/step/reviews', async (c) => {
  const b = await body(c);
  const ids = b.appIds;
  if (!Array.isArray(ids) || ids.length > 10 || !ids.every((x) => Number.isInteger(x) && x > 0)) throw new BadInput('appIds must be up to 10 App Store ids');
  const stores = Array.isArray(b.stores) && b.stores.length <= 2 ? b.stores.map(storeCode) : ['us'];
  return c.json(await reviewsStep(ids as number[], stores, await deps(c.env)));
});
// At most 3 genres × 2 lists = 6 requests per call.
app.post('/api/step/charts', async (c) => {
  const b = await body(c);
  const genres = b.genreIds;
  if (!Array.isArray(genres) || genres.length > 3 || !genres.every((g) => typeof g === 'string' && /^\d{4,5}$/.test(g))) throw new BadInput('genreIds must be up to 3 App Store genre ids');
  return c.json(await chartsStep(storeCode(b.store), genres as string[], await deps(c.env)));
});
// Growth signals (growth-signals G1–G3), one app per call: at most 10 RSS pages, or about 6 page and Wayback requests.
app.post('/api/step/velocity', async (c) => {
  const b = await body(c);
  const id = Number(b.appId);
  if (!Number.isInteger(id) || id <= 0) throw new BadInput('appId must be an App Store id');
  return c.json(await velocityStep(id, storeCode(b.store), await deps(c.env)));
});
app.post('/api/step/adtrail', async (c) => {
  const b = await body(c);
  const t = b.target as { appId?: unknown; peerId?: unknown; site?: unknown } | undefined;
  const site = publicUrl(t?.site, 'target.site');
  // An app (App Store id) or a site peer (its host).
  if (t?.peerId !== undefined) return c.json(await adTrailStep({ peerId: publicHost(t.peerId, 'target.peerId'), site }, await deps(c.env)));
  const id = Number(t?.appId);
  if (!Number.isInteger(id) || id <= 0) throw new BadInput('target.appId must be an App Store id');
  return c.json(await adTrailStep({ appId: id, site }, await deps(c.env)));
});
// Competitors named for the web: up to 5, at most 2 requests each. A site must be a public host.
app.post('/api/step/named', async (c) => {
  const b = await body(c);
  const suggested = b.suggested === true;
  const seeds = strList(b.seeds, suggested ? 8 : 5, 120, 'seeds');
  for (const s of seeds) if (isSiteLike(s)) publicHost(hostOf(/^https?:\/\//i.test(s) ? s : `https://${s}`), 'seed host');
  return c.json(await namedStep(seeds, await deps(c.env), suggested ? 'suggested' : 'named'));
});
// The field card before a dig: one AI call, plus a Show HN count per proposed term.
app.post('/api/step/field', async (c) => {
  const b = await body(c);
  const d = await deps(c.env);
  const r = await fieldStep(str(b.idea, 300, 'idea'), typeof b.pageText === 'string' ? b.pageText.slice(0, 3000) : undefined, budget(b.budgetUsd), d);
  await chargeToday(c.env, r.cost.neurons);
  return c.json(r);
});
// Show HN counts for the dig form: up to 8 terms, one Algolia request each (cached 7 days).
app.post('/api/step/counts', async (c) => {
  const b = await body(c);
  return c.json(await countsStep(strList(b.terms, 8, 80, 'terms'), await deps(c.env)));
});
// Growth for a site: one Algolia request.
app.post('/api/step/links', async (c) => {
  const b = await body(c);
  const t = b.target as { peerId?: unknown; domain?: unknown } | undefined;
  const domain = publicHost(t?.domain, 'target.domain');
  return c.json(await linksStep({ peerId: publicHost(t?.peerId, 'target.peerId'), domain }, await deps(c.env)));
});
app.post('/api/step/user', async (c) => {
  const b = await body(c);
  const d = await deps(c.env);
  const r = await userStep(publicUrl(b.url, 'url'), budget(b.budgetUsd), d);
  await chargeToday(c.env, r.cost.neurons);
  return c.json(r);
});

/** R2.9: pitch deck (PDF, PPTX or DOCX, up to 10 MB). Converted, read, discarded. */
app.post('/api/deck', async (c) => {
  if (!c.env.AI) return c.json({ error: 'unavailable', message: 'Reading decks needs Workers AI, which is not configured here.' }, 503);
  const len = Number(c.req.header('content-length') ?? 0);
  if (len > MAX_DECK_BYTES + 100_000) throw new BadInput('The deck is larger than 10 MB.');
  const form = await c.req.formData().catch(() => null);
  const file = form?.get('deck');
  if (!file || typeof file === 'string') throw new BadInput('Send the deck as a "deck" file field.');
  const ext = (file.name.split('.').pop() ?? '').toLowerCase();
  if (!DECK_TYPES[ext]) throw new BadInput('Use a PDF, PPTX or DOCX file.');
  if (file.size > MAX_DECK_BYTES) throw new BadInput('The deck is larger than 10 MB.');
  const ai = c.env.AI as unknown as { toMarkdown: (docs: Array<{ name: string; blob: Blob }>) => Promise<Array<{ format: string; data?: string; error?: string }>> };
  const [converted] = await ai.toMarkdown([{ name: file.name, blob: new Blob([await file.arrayBuffer()], { type: DECK_TYPES[ext] }) }]);
  if (!converted || converted.format !== 'markdown' || !converted.data?.trim()) {
    return c.json({ error: 'unreadable', message: `We couldn't read text in that file${converted?.error ? ` (${converted.error})` : ''}. Is it made of images only?` }, 422);
  }
  const client = await aiForToday(c.env);
  const meter = new CostMeter(MAX_STEP_BUDGET_USD);
  const r = await deckFacts(file.name, converted.data, client ? { client, meter } : null);
  await chargeToday(c.env, meter.spentNeurons);
  return c.json({ ...r, cost: { neurons: meter.spentNeurons, usd: meter.spentUsd } });
});

app.get('/api/health', async (c) =>
  c.json({
    ok: true,
    service: 'idea-graveyard',
    bindings: { cache: Boolean(c.env.CACHE), ai: Boolean(c.env.AI), rateLimiter: Boolean(c.env.RATE_LIMITER), githubToken: Boolean(c.env.GITHUB_TOKEN) },
    aiNeuronsToday: Number((await c.env.CACHE?.get(`ai:neurons:${today()}`)) ?? 0),
  }),
);

app.all('/api/*', (c) => c.json({ error: 'not_found' }, 404));
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
