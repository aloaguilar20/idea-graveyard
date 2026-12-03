/**
 * dig takes 3 to 7 minutes (growth signals add 3 to 6), longer than MCP clients wait for one tool call. It runs as a job in
 * this process; the agent checks it with dig_status. The finished case is saved under .cache/cases.
 */
import { localSteps } from '../src/analysis/local';
import { runAnalysis, type Progress, type ProvidedProduct } from '../src/analysis/orchestrator';
import { buildReport } from '../src/core/report';
import { fieldTerms, growthTargets } from '../src/analysis/orchestrator';
import { keyedGrowth } from '../src/analysis/keyed';
import type { AppRecord } from '../src/sources/itunes';
import { loadGrowthKeys } from '../scripts/growth-keys';
import { makeAi, makeContext, loadEnv, readDeck, saveCase } from './runtime';
// stdout carries the MCP protocol: anything logged goes to stderr.
const log = (line: string) => process.stderr.write(`${line}\n`);

interface Job {
  slug: string;
  idea: string;
  startedAt: number;
  progress?: Progress;
  /** Set after the main analysis, while the keyed growth sources run. */
  phase?: string;
  done?: { path: string; headline: string; niche?: string };
  error?: string;
}

const jobs = new Map<string, Job>();

export function startDig(o: { idea: string; slug: string; deckPath?: string; url?: string; competitors?: string[]; stores?: string[]; apps: boolean; growth: boolean; terms?: string[] }): string {
  const id = `dig-${o.slug}-${Date.now().toString(36)}`;
  const job: Job = { slug: o.slug, idea: o.idea, startedAt: Date.now() };
  jobs.set(id, job);
  void (async () => {
    try {
      const env = loadEnv();
      const ctx = makeContext(env);
      const ai = makeAi(env);
      let provided: ProvidedProduct | undefined;
      let seeds: string[] = [];
      if (o.deckPath) {
        const d = await readDeck(o.deckPath, env, ai);
        provided = { label: 'your pitch deck', facts: d.facts, price: d.price, traits: d.traits };
        seeds = d.competitors?.map((c) => c.name) ?? [];
      }
      // Names the user gave first, then the deck's; same cap as the CLI (scripts/dig.ts).
      seeds = [...(o.competitors ?? []), ...seeds].map((s) => s.trim()).filter((s, i, all) => s && all.indexOf(s) === i).slice(0, 5);
      // No terms given: the field card, as on the web form (each proposed term counted on Show HN).
      const f = o.terms?.length ? { terms: o.terms, field: undefined } : fieldTerms(o.idea, ai ? await localSteps({ ctx, ai }).field(o.idea, undefined, 0.05) : undefined);
      const saved = await runAnalysis(localSteps({ ctx, ai }), {
        idea: o.idea,
        terms: f.terms,
        field: f.field,
        apps: o.apps,
        growth: o.growth,
        stores: o.stores?.length ? o.stores : undefined,
        seeds,
        provided,
        userUrl: o.url,
        today: ctx.today,
        sleep: ctx.sleep,
        onUpdate: (_a, p) => (job.progress = p),
      });
      // Keyed growth (YouTube, Podcast Index, Google Ads), as the CLI does; each source is skipped without its key.
      if (o.growth && saved.apps && Object.keys(saved.apps).length) {
        job.phase = 'growth sources with keys (YouTube, podcasts, Google Ads)';
        const targets = growthTargets(saved.peers, saved.apps as unknown as Record<string, AppRecord>, ctx.today);
        const keyed = await keyedGrowth(targets, await loadGrowthKeys(env, log), ctx, log);
        saved.marketing = [...(saved.marketing ?? []), ...keyed.signals];
        saved.growthCoverage = [...(saved.growthCoverage ?? []), ...keyed.coverage];
      }
      const r = buildReport(saved);
      job.done = { path: saveCase(o.slug, saved), headline: r.headline.text, niche: r.appNiche?.sentence };
    } catch (e) {
      job.error = (e as Error).message;
    }
  })();
  return id;
}

export function digStatus(id: string) {
  const j = jobs.get(id);
  if (!j) return undefined;
  const p = j.progress;
  return {
    job: id,
    case: j.slug,
    seconds: Math.round((Date.now() - j.startedAt) / 1000),
    state: j.error ? 'failed' : j.done ? 'done' : 'running',
    stage: j.phase && !j.done ? j.phase : p ? `${p.stage} ${p.done}/${p.total}${p.current ? ` ${p.current}` : ''}` : 'starting',
    ...(j.done ? { saved: j.done.path, headline: j.done.headline, niche: j.done.niche, next: `get_case("${j.slug}")` } : {}),
    ...(j.error ? { error: j.error } : {}),
  };
}
