/**
 * CLI: run a live analysis and save it as a demo (REQUIREMENTS R12.2, ROADMAP 1.9).
 *
 *   npm run dig -- "AI bedtime stories for kids"
 *   npm run dig -- "Uptime monitoring" --terms "uptime monitoring,status page" --slug uptime-monitoring
 *
 * Reads GITHUB_TOKEN and CONTACT_EMAIL from .env. Writes public/demo/<slug>.json.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { buildAnalysis, describeCoverage, proposeTerms } from '../src/core';
import { benchmarkFromAnalysis, printBenchmark } from './bench-lib';
import { makeUserAgent, type SourceContext } from '../src/sources/context';
import { discover } from '../src/sources/discover';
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
  console.error('Usage: npm run dig -- "<idea>" [--terms "a,b,c"] [--slug name] [--apps]');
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
const result = await discover(terms, ctx, (p) => {
  if (p.stage === 'search') console.log(`  searching "${p.term}"`);
  if (p.stage === 'grouped') console.log(`  ${p.found} peers found, checking ${p.peers}`);
  if (p.stage === 'checking') process.stdout.write(`  [${p.index + 1}/${p.total}] ${p.id} … `);
  if (p.stage === 'checked') console.log(`${p.status} (${p.ms} ms)`);
  if (p.stage === 'pricing') console.log(`  pricing [${p.index + 1}/${p.total}] ${p.id}`);
  if (p.stage === 'facts') console.log(`  facts [${p.index + 1}/${p.total}] ${p.id}`);
  if (p.stage === 'ghost') console.log(`  ghost [${p.index + 1}/${p.total}] ${p.id}`);
}, {
  apps: process.argv.includes('--apps'),
  idea,
  userUrl: arg('url'),
  ai: !process.argv.includes('--no-ai') && env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_AI_TOKEN
    ? restClient({
        accountId: env.CLOUDFLARE_ACCOUNT_ID,
        apiToken: env.CLOUDFLARE_AI_TOKEN,
        // A model call that hangs must not hang the analysis (live run, Nov 8: stuck > 2 min on one page).
        fetch: (u, init) => fetch(u, { ...init, signal: AbortSignal.timeout(60_000) }),
      })
    : null,
});
const analysis = buildAnalysis({ peers: result.peers, analyzedAt: today, sources: result.sources, aiCostUsd: result.ai.costUsd, aiCapUsd: result.ai.capUsd });

for (const p of analysis.peers) console.log(`  ${p.claim.status.padEnd(8)} ${p.id.slice(0, 42).padEnd(42)} ${p.claim.rule}`);
for (const p of analysis.peers) if (p.relevance && p.relevance !== 'same_idea') console.log(`  ~ ${p.relevance.padEnd(9)} ${p.id.slice(0, 40).padEnd(40)} ${p.relevanceBy}: ${p.relevanceReason ?? ''}`);
console.log(`AI: used for [${result.ai.usedFor.join(', ')}], ${result.ai.neurons.toFixed(0)} neurons, $${result.ai.costUsd.toFixed(4)}${result.ai.errors.length ? `, ${result.ai.errors.join('; ')}` : ''}`);
for (const t of result.terms) if (t.tooBroad) console.log(`  ! "${t.term}" is broad: ${t.showHnTotal} Show HN results`);
console.log(`\n${analysis.baseRateText}\n${analysis.exclusionsText ?? ''}\n${describeCoverage(analysis.coverage)}`);
for (const [id, f] of Object.entries(result.prices)) console.log(`  $ ${id.slice(0, 40).padEnd(40)} ${f.status.padEnd(10)} ${f.model.padEnd(16)} ${f.entry ? `${f.entry.currency} ${f.entry.amount}${f.entry.period ? '/' + f.entry.period : ''} via ${f.source?.step}${f.source?.by === 'ai' ? ' (AI, quote checked)' : ''}` : ''}`);
for (const [id, f] of Object.entries(result.facts)) console.log(`  » ${id.slice(0, 30).padEnd(30)} promise: ${(f.promise?.value ?? '—').slice(0, 50).padEnd(50)} | for: ${(f.audience?.value ?? '—').slice(0, 25).padEnd(25)} | cta: ${f.primaryCta?.value ?? '—'} | proof: ${f.socialProof.map((s) => s.value).join(',') || '—'}`);
if (result.userProduct) console.log(`  YOUR PRODUCT ${result.userProduct.url}: ${result.userProduct.error ?? JSON.stringify(result.userProduct.facts)}`);
console.log(`Found ${result.found} (capped: ${result.capped}), dropped ${JSON.stringify(result.dropped)}, ${Math.round((Date.now() - t0) / 1000)} s`);

const bench = benchmarkFromAnalysis({ peers: analysis.peers, prices: result.prices, facts: result.facts, userProduct: result.userProduct });
printBenchmark(bench);

mkdirSync('public/demo', { recursive: true });
const out = { schema: 'idea-graveyard/analysis@1', idea, terms: result.terms, prices: result.prices, apps: result.apps, facts: result.facts, userProduct: result.userProduct, ai: result.ai, benchmark: bench, generatedAt: new Date().toISOString(), found: result.found, capped: result.capped, dropped: result.dropped, ...analysis };
writeFileSync(`public/demo/${slug}.json`, JSON.stringify(out, null, 2));
console.log(`Saved public/demo/${slug}.json`);
