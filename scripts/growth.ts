/**
 * Adds growth signals to a saved demo without re-running the dig (growth-signals G10):
 *   npm run growth -- <slug> [--keyed-only]
 * Review pace and ad tags (keyless) unless --keyed-only; then YouTube, Podcast Index and Google Ads if their keys are in .env.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { keyedGrowth } from '../src/analysis/keyed';
import { localSteps } from '../src/analysis/local';
import { growthTargets } from '../src/analysis/orchestrator';
import type { GrowthCoverage, MarketingSignal } from '../src/core/adtrail';
import { buildReport, type SavedAnalysis } from '../src/core/report';
import type { VelocitySample } from '../src/core/velocity';
import { makeUserAgent, type SourceContext } from '../src/sources/context';
import type { AppRecord } from '../src/sources/itunes';
import { lookupApps } from '../src/sources/itunes';
import { fileCache } from './file-cache';
import { loadGrowthKeys } from './growth-keys';

const env = existsSync('.env')
  ? Object.fromEntries(readFileSync('.env', 'utf8').split('\n').filter((l) => l.includes('=') && !l.trimStart().startsWith('#')).map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]))
  : {};
const slug = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!slug || !existsSync(`public/demo/${slug}.json`)) {
  console.error('Usage: npm run growth -- <slug> [--keyed-only]   (public/demo/<slug>.json must exist)');
  process.exit(1);
}
const path = `public/demo/${slug}.json`;
const saved = JSON.parse(readFileSync(path, 'utf8')) as SavedAnalysis & { schema: string };
const today = saved.coverage.analyzedAt;
const ctx: SourceContext = {
  fetch: (u, init) => fetch(u, { ...init, signal: AbortSignal.timeout(20_000) }),
  userAgent: makeUserAgent(env.CONTACT_EMAIL),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  clock: () => Date.now(),
  today: new Date().toISOString().slice(0, 10),
  cache: fileCache(),
};

// Saved analyses keep slim app records (no sellerUrl): look the developer sites up again, one call per 100 apps.
const slim = saved.apps ?? {};
const full = await lookupApps(Object.values(slim).map((a) => a.id), ctx).catch(() => new Map<number, AppRecord>());
const records = Object.fromEntries(Object.entries(slim).map(([id, a]) => [id, { ...a, sellerUrl: full.get(a.id)?.sellerUrl } as AppRecord]));
const targets = growthTargets(saved.peers, records, today);
console.log(`${targets.length} apps: ${targets.map((t) => `${t.name}${t.site ? '' : ' (no site)'}`).join(' · ')}`);

let velocity: VelocitySample[] = saved.velocity ?? [];
let marketing: MarketingSignal[] = (saved.marketing ?? []).filter((s) => ['ad_tag', 'campaign_page', 'utm'].includes(s.kind));
let coverage: GrowthCoverage[] = (saved.growthCoverage ?? []).filter((c) => ['review_pace', 'ad_tags', 'wayback_paths'].includes(c.source));
if (!process.argv.includes('--keyed-only')) {
  const steps = localSteps({ ctx, ai: null });
  const store = (saved.appSearch?.stores ?? ['us'])[0];
  velocity = [];
  marketing = [];
  coverage = [];
  for (const t of targets) {
    const v = await steps.velocity(t.appId, store);
    if (v.sample) velocity.push(v.sample);
    console.log(`  pace ${t.name}: ${v.sample ? `${v.sample.read} reviews since ${v.sample.visibleFrom}` : v.failures[0]?.reason}`);
  }
  coverage.push({ source: 'review_pace', state: velocity.length ? 'checked' : 'failed', apps: velocity.length });
  const seen = new Set<string>();
  let site = 0;
  let wb = 0;
  for (const t of targets) {
    if (!t.site || seen.has(new URL(t.site).host)) continue;
    seen.add(new URL(t.site).host);
    const r = await steps.adTrail({ appId: t.appId, site: t.site });
    marketing.push(...r.signals);
    site += Number(r.checked.site);
    wb += Number(r.checked.wayback);
    console.log(`  trail ${t.name}: ${r.signals.map((s) => s.tag ?? s.kind).join(', ') || 'nothing'}${r.failures.length ? ` (${r.failures.map((f) => `${f.source}: ${f.reason}`).join('; ')})` : ''}`);
  }
  coverage.push({ source: 'ad_tags', state: seen.size ? 'checked' : 'skipped', apps: site, reason: `${site} of ${seen.size} developer sites read` });
  coverage.push({ source: 'wayback_paths', state: wb ? 'checked' : seen.size ? 'failed' : 'skipped', apps: wb });
}

const keyed = await keyedGrowth(targets, await loadGrowthKeys(env), ctx, console.log);
saved.velocity = velocity;
saved.marketing = [...marketing, ...keyed.signals];
saved.growthCoverage = [...coverage, ...keyed.coverage];
writeFileSync(path, JSON.stringify(saved, null, 2));
const report = buildReport(saved);
writeFileSync(`public/demo/${slug}.report.json`, JSON.stringify(report, null, 2));
const g = report.growth;
console.log(`\n${g ? `${g.counts.rising} of ${g.counts.apps} rising · ad tags ${g.counts.withAdTags} · Google ads ${g.counts.withGoogleAds} · YouTube ${g.counts.withYoutube} · podcasts ${g.counts.withPodcast}` : 'no growth data'}`);
console.log(saved.growthCoverage.map((c) => `${c.source}: ${c.state}${c.reason ? ` (${c.reason})` : ''}`).join('\n'));
console.log(`Saved ${path} and .report.json`);
