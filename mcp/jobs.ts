/**
 * dig takes 3 to 7 minutes, longer than MCP clients wait for one tool call. It runs as a job in
 * this process; the agent checks it with dig_status. The finished case is saved under .cache/cases.
 */
import { localSteps } from '../src/analysis/local';
import { runAnalysis, type Progress, type ProvidedProduct } from '../src/analysis/orchestrator';
import { buildReport } from '../src/core/report';
import { proposeTerms } from '../src/core/terms';
import { makeAi, makeContext, loadEnv, readDeck, saveCase } from './runtime';

interface Job {
  slug: string;
  idea: string;
  startedAt: number;
  progress?: Progress;
  done?: { path: string; headline: string; niche?: string };
  error?: string;
}

const jobs = new Map<string, Job>();

export function startDig(o: { idea: string; slug: string; deckPath?: string; apps: boolean; terms?: string[] }): string {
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
        seeds = d.competitors?.map((c) => c.name).slice(0, 5) ?? [];
      }
      const saved = await runAnalysis(localSteps({ ctx, ai }), {
        idea: o.idea,
        terms: o.terms?.length ? o.terms : proposeTerms(o.idea).slice(0, 4),
        apps: o.apps,
        seeds,
        provided,
        today: ctx.today,
        sleep: ctx.sleep,
        onUpdate: (_a, p) => (job.progress = p),
      });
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
    stage: p ? `${p.stage} ${p.done}/${p.total}${p.current ? ` ${p.current}` : ''}` : 'starting',
    ...(j.done ? { saved: j.done.path, headline: j.done.headline, niche: j.done.niche, next: `get_case("${j.slug}")` } : {}),
    ...(j.error ? { error: j.error } : {}),
  };
}
