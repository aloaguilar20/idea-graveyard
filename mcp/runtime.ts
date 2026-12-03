/**
 * Local runtime shared by the CLI (scripts/dig.ts) and the MCP server: environment, source context
 * with the file cache, the optional Workers AI client, deck reading, and saved cases.
 * Everything resolves from the Idea Graveyard folder, not from the caller's working directory,
 * because the MCP server is launched from the user's app repository.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { restClient, type AiClient } from '../src/ai/client';
import { deckFacts, type DeckFacts } from '../src/ai/deck';
import { CostMeter } from '../src/ai/meter';
import type { SavedAnalysis } from '../src/core/report';
import { makeUserAgent, type SourceContext } from '../src/sources/context';
import { fileCache } from '../scripts/file-cache';

/**
 * Where cases, cache and .env live:
 *  1. IDEA_GRAVEYARD_HOME: a clone of the repo (dev, or to use private cases built from a deck);
 *  2. PLUGIN_DATA: the data folder Kiro gives each installed power (portable install);
 *  3. the repo above this file (running from source with tsx).
 */
export function home(): string {
  if (process.env.IDEA_GRAVEYARD_HOME) return resolve(process.env.IDEA_GRAVEYARD_HOME);
  if (process.env.PLUGIN_DATA) return resolve(process.env.PLUGIN_DATA);
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 4 && !existsSync(join(dir, 'package.json')); i++) dir = dirname(dir);
  return dir;
}

/** Public demo cases shipped next to the bundle (server/cases), so a portable install has cases to open. */
export const bundledCases = () => join(dirname(fileURLToPath(import.meta.url)), 'cases');

export function loadEnv(root = home()): Record<string, string> {
  const file = join(root, '.env');
  const fromFile = existsSync(file)
    ? Object.fromEntries(
        readFileSync(file, 'utf8')
          .split('\n')
          .filter((l) => l.includes('=') && !l.trimStart().startsWith('#'))
          .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
      )
    : {};
  // Variables set by the MCP client (Kiro, Claude Code) win over the file.
  const keys = ['GITHUB_TOKEN', 'CONTACT_EMAIL', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_AI_TOKEN', 'YOUTUBE_API_KEY', 'PODCASTINDEX_KEY', 'PODCASTINDEX_SECRET', 'GOOGLE_APPLICATION_CREDENTIALS', 'GOOGLE_CLOUD_PROJECT', 'BQ_MAX_GB'];
  return { ...fromFile, ...Object.fromEntries(keys.filter((k) => process.env[k]).map((k) => [k, process.env[k]!])) };
}

export const today = () => new Date().toISOString().slice(0, 10);

export function makeContext(env: Record<string, string>, root = home(), cache = true): SourceContext {
  return {
    fetch: (u, init) => fetch(u, { ...init, signal: AbortSignal.timeout(15_000) }),
    userAgent: makeUserAgent(env.CONTACT_EMAIL),
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    clock: () => Date.now(),
    today: today(),
    githubToken: env.GITHUB_TOKEN,
    cache: cache ? fileCache(join(root, '.cache/sources')) : undefined,
  };
}

/** Workers AI over REST, when the Cloudflare keys exist. Without them the engine uses its rule fallbacks. */
export function makeAi(env: Record<string, string>): AiClient | null {
  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_AI_TOKEN) return null;
  return restClient({
    accountId: env.CLOUDFLARE_ACCOUNT_ID,
    apiToken: env.CLOUDFLARE_AI_TOKEN,
    // A model call that hangs must not hang the analysis (live run, Nov 8).
    fetch: (u, init) => fetch(u, { ...init, signal: AbortSignal.timeout(60_000) }),
  });
}

/** The same reading as /api/deck: Workers AI toMarkdown (REST), then deckFacts. The file never leaves this machine except to Workers AI. */
export async function readDeck(path: string, env: Record<string, string>, ai: AiClient | null): Promise<DeckFacts> {
  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_AI_TOKEN) throw new Error('Reading a deck needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_TOKEN');
  const form = new FormData();
  form.append('files', new Blob([readFileSync(path)]), basename(path));
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/ai/tomarkdown`, { method: 'POST', headers: { Authorization: `Bearer ${env.CLOUDFLARE_AI_TOKEN}` }, body: form });
  const data = (await res.json()) as { result?: Array<{ format: string; data?: string }> };
  const md = data.result?.[0]?.format === 'markdown' ? (data.result[0].data ?? '') : '';
  if (!md.trim()) throw new Error('Could not read text from the deck');
  return deckFacts(basename(path), md, ai ? { client: ai, meter: new CostMeter(0.05) } : null);
}

// ---------------------------------------------------------------- saved cases
/** Public demos (committed) and private cases (gitignored: built from a deck, or from the MCP). */
export const caseDirs = (root = home()) => [join(root, 'public/demo'), join(root, '.cache/cases'), bundledCases()];

/** A saved analysis, not another JSON in the same folder (public/demo/index.json is the demo manifest: Nov 9 bug). */
function isSavedAnalysis(path: string): boolean {
  try {
    return Array.isArray((JSON.parse(readFileSync(path, 'utf8')) as { peers?: unknown }).peers);
  } catch {
    return false;
  }
}

export function listCases(root = home()): Array<{ slug: string; dir: string }> {
  const seen = new Set<string>();
  const out: Array<{ slug: string; dir: string }> = [];
  for (const dir of caseDirs(root)) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) {
      const m = /^([a-z0-9-]+)\.json$/.exec(f);
      if (!m || f.endsWith('.report.json') || seen.has(m[1]) || !isSavedAnalysis(join(dir, f))) continue;
      seen.add(m[1]);
      out.push({ slug: m[1], dir });
    }
  }
  return out;
}

export function loadCase(slug: string, root = home()): SavedAnalysis {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) throw new Error('case must be a slug like "biblicuentos"');
  for (const dir of caseDirs(root)) {
    const p = join(dir, `${slug}.json`);
    if (existsSync(p) && isSavedAnalysis(p)) return JSON.parse(readFileSync(p, 'utf8')) as SavedAnalysis;
  }
  throw new Error(`No case "${slug}". Use list_cases, or dig to make one.`);
}

export function saveCase(slug: string, a: SavedAnalysis, root = home()): string {
  const dir = join(root, '.cache/cases');
  mkdirSync(dir, { recursive: true });
  const p = join(dir, `${slug}.json`);
  writeFileSync(p, JSON.stringify({ schema: 'idea-graveyard/analysis@1', ...a }, null, 2));
  return p;
}
