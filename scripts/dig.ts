/**
 * CLI: run a live analysis and save it as a demo (REQUIREMENTS R12.2, ROADMAP 1.9).
 *
 *   npm run dig -- "AI bedtime stories for kids"
 *   npm run dig -- "Uptime monitoring" --terms "uptime monitoring,status page" --slug uptime-monitoring
 *
 * Reads GITHUB_TOKEN and CONTACT_EMAIL from .env. Writes public/demo/<slug>.json.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { buildReport, proposeTerms } from '../src/core';
import { printBenchmark } from './bench-lib';
import { makeUserAgent, type SourceContext } from '../src/sources/context';
import { runAnalysis } from '../src/analysis/orchestrator';
import { localSteps } from '../src/analysis/local';
import { restClient } from '../src/ai/client';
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
const terms = arg('terms')?.split(',').map((t) => t.trim()).filter(Boolean) ?? proposeTerms(idea).slice(0, 4);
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
console.log(`Idea: ${idea}\nTerms: ${terms.join(' | ')}`);
const ai = !process.argv.includes('--no-ai') && env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_AI_TOKEN
  ? restClient({
      accountId: env.CLOUDFLARE_ACCOUNT_ID,
      apiToken: env.CLOUDFLARE_AI_TOKEN,
      // A model call that hangs must not hang the analysis (live run, Nov 8: stuck > 2 min on one page).
      fetch: (u, init) => fetch(u, { ...init, signal: AbortSignal.timeout(60_000) }),
    })
  : null;
let lastLine = '';
const saved = await runAnalysis(localSteps({ ctx, ai }), {
  idea,
  terms,
  apps: process.argv.includes('--apps'),
  stores: arg('stores')?.split(',').map((x) => x.trim()).filter(Boolean),
  seeds: arg('seeds')?.split(',').map((x) => x.trim()).filter(Boolean),
  userUrl: arg('url'),
  today,
  sleep: ctx.sleep,
  onUpdate: (_p, pr) => {
    const line = `  ${pr.stage} ${pr.done}/${pr.total}${pr.current ? ` ${pr.current}` : ''}`;
    if (line !== lastLine) console.log((lastLine = line));
  },
});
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
