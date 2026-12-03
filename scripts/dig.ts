/**
 * CLI: run a live analysis and save it as a demo (REQUIREMENTS R12.2, ROADMAP 1.9).
 *
 *   npm run dig -- "AI bedtime stories for kids"
 *   npm run dig -- "Uptime monitoring" --terms "uptime monitoring,status page" --slug uptime-monitoring
 *
 * Reads GITHUB_TOKEN and CONTACT_EMAIL from .env. Writes public/demo/<slug>.json.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { buildReport } from '../src/core';
import { printBenchmark } from './bench-lib';
import { makeUserAgent, type SourceContext } from '../src/sources/context';
import { runAnalysis } from '../src/analysis/orchestrator';
import { localSteps } from '../src/analysis/local';
import { restClient } from '../src/ai/client';
import { keyedGrowth } from '../src/analysis/keyed';
import { fieldTerms, growthTargets } from '../src/analysis/orchestrator';
import type { AppRecord } from '../src/sources/itunes';
import { loadGrowthKeys } from './growth-keys';
import { deckFacts } from '../src/ai/deck';
import { CostMeter } from '../src/ai/meter';
import type { ProvidedProduct } from '../src/analysis/orchestrator';
import { basename } from 'node:path';
import { fileCache } from './file-cache';

function loadEnv(): Record<string, string> {
  if (!existsSync('.env')) return {};
  return Object.fromEntries(
    readFileSync('.env', 'utf8')
      .split('\n')
      .filter((l) => l.includes('=') && !l.trimStart().startsWith('#'))
      .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
  );
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
}

const idea = process.argv.slice(2).find((a, i, all) => !a.startsWith('--') && !all[i - 1]?.startsWith('--'));
if (!idea) {
  console.error('Usage: npm run dig -- "<idea>" [--terms "a,b,c"] [--slug name] [--apps] [--stores us,mx] [--seeds "Name A,Name B"]');
  process.exit(1);
}

const env = loadEnv();
let terms = arg('terms')?.split(',').map((t) => t.trim()).filter(Boolean) ?? [];
let field: ReturnType<typeof fieldTerms>['field'];
const slug = arg('slug') ?? idea.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const today = new Date().toISOString().slice(0, 10);

const ctx: SourceContext = {
  fetch: (u, init) => fetch(u, { ...init, signal: AbortSignal.timeout(15_000) }),
  userAgent: makeUserAgent(env.CONTACT_EMAIL),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  clock: () => Date.now(),
  today,
  githubToken: env.GITHUB_TOKEN,
  cache: process.argv.includes('--no-cache') ? undefined : fileCache(),
};

const t0 = Date.now();
const ai = !process.argv.includes('--no-ai') && env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_AI_TOKEN
  ? restClient({
      accountId: env.CLOUDFLARE_ACCOUNT_ID,
      apiToken: env.CLOUDFLARE_AI_TOKEN,
      // A model call that hangs must not hang the analysis (live run, Nov 8: stuck > 2 min on one page).
      fetch: (u, init) => fetch(u, { ...init, signal: AbortSignal.timeout(60_000) }),
    })
  : null;
// --deck <file>: the same reading as /api/deck (Workers AI toMarkdown through the REST API, then deckFacts).
let provided: ProvidedProduct | undefined;
let deckSeeds: string[] = [];
const deckPath = arg('deck');
if (deckPath) {
  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.CLOUDFLARE_AI_TOKEN) throw new Error('--deck needs CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_TOKEN in .env');
  const form = new FormData();
  form.append('files', new Blob([readFileSync(deckPath)]), basename(deckPath));
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/ai/tomarkdown`, { method: 'POST', headers: { Authorization: `Bearer ${env.CLOUDFLARE_AI_TOKEN}` }, body: form });
  const data = (await res.json()) as { result?: Array<{ format: string; data?: string }> };
  const md = data.result?.[0]?.format === 'markdown' ? data.result[0].data ?? '' : '';
  if (!md.trim()) throw new Error('Could not read text from the deck');
  const d = await deckFacts(basename(deckPath), md, ai ? { client: ai, meter: new CostMeter(0.05) } : null);
  provided = { label: 'your pitch deck', facts: d.facts, price: d.price, traits: d.traits };
  deckSeeds = d.competitors?.map((c) => c.name) ?? [];
  console.log(`Deck: ${d.idea?.text ?? '(no idea suggested)'} · price ${d.price?.entry?.amount ?? '-'} ${d.price?.entry?.period ?? ''} · traits ${Object.keys(d.traits.has).join(', ')} · competitors ${deckSeeds.join(', ') || 'none'}`);
}
let lastLine = '';
// No --terms: the field card (R1.2), each proposed term counted on Show HN; without AI, the words of the idea.
if (!terms.length) {
  const f = fieldTerms(idea, ai ? await localSteps({ ctx, ai }).field(idea, undefined, 0.05) : undefined);
  terms = f.terms;
  field = f.field;
  if (field) console.log(`Field 🔮: ${field.what ?? ''} · alternatives: ${field.alternatives.join('; ')}${field.dropped.length ? ` · dropped: ${field.dropped.map((d) => `${d.term} (${d.reason})`).join(', ')}` : ''}${field.known?.length ? ` · known attempts to check: ${field.known.map((k) => k.site ?? k.name).join(', ')}` : ''}`);
}
console.log(`Idea: ${idea}\nTerms: ${terms.join(' | ')}`);
const saved = await runAnalysis(localSteps({ ctx, ai }), {
  idea,
  terms,
  field,
  apps: process.argv.includes('--apps'),
  stores: arg('stores')?.split(',').map((x) => x.trim()).filter(Boolean),
  seeds: [...(arg('seeds')?.split(',').map((x) => x.trim()).filter(Boolean) ?? []), ...deckSeeds].filter((x, i, all) => all.indexOf(x) === i).slice(0, 5),
  provided,
  userUrl: arg('url'),
  today,
  sleep: ctx.sleep,
  onUpdate: (_p, pr) => {
    const line = `  ${pr.stage} ${pr.done}/${pr.total}${pr.current ? ` ${pr.current}` : ''}`;
    if (line !== lastLine) console.log((lastLine = line));
  },
});
// Keyed growth sources (YouTube, Podcast Index, Google Ads), CLI only; each is "skipped" without its key.
if (saved.apps && Object.keys(saved.apps).length) {
  const targets = growthTargets(saved.peers, saved.apps as unknown as Record<string, AppRecord>, today);
  const keyed = await keyedGrowth(targets, await loadGrowthKeys(env), ctx, console.log);
  saved.marketing = [...(saved.marketing ?? []), ...keyed.signals];
  saved.growthCoverage = [...(saved.growthCoverage ?? []), ...keyed.coverage];
}
const report = buildReport(saved);
console.log(`\n${report.headline.text}\nfunnel ${JSON.stringify(report.funnel)} · AI ${saved.ai?.neurons.toFixed(0)} neurons, $${saved.ai?.costUsd.toFixed(4)} · ${Math.round((Date.now() - t0) / 1000)} s`);
printBenchmark(report.benchmark);
if (report.appSearch) console.log(`APP SEARCH: ${JSON.stringify({ ...report.appSearch, totals: undefined })}`);
if (report.appNiche) console.log(`APP NICHE: ${report.appNiche.sentence}\n  top: ${report.appNiche.apps.slice(0, 8).map((a) => `${a.name} (${a.ratings}, ${a.status})`).join(' · ')}`);
if (report.voice) console.log(`VOICE: ${report.voice.read} read, ${report.voice.low} low · ${report.voice.themes.slice(0, 5).map((t) => `${t.theme} ${t.lowReviews}`).join(', ')} · trend: ${report.voice.apps.filter((a) => a.trend).map((a) => a.name).join(', ') || 'none'}`);
mkdirSync('public/demo', { recursive: true });
writeFileSync(`public/demo/${slug}.json`, JSON.stringify({ schema: 'idea-graveyard/analysis@1', ...saved }, null, 2));
writeFileSync(`public/demo/${slug}.report.json`, JSON.stringify(report, null, 2));
console.log(`Saved public/demo/${slug}.json and .report.json`);
