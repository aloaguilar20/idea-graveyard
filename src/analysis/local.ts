import type { Steps } from './orchestrator';
import { adTrailStep, appsStep, chartsStep, checkStep, countsStep, fieldStep, ghostStep, linksStep, namedStep, readStep, relevanceStep, reviewsStep, searchStep, userStep, velocityStep, type StepDeps } from './steps';

/** Steps called directly, in-process (CLI, tests). The browser uses the same interface over HTTP. */
export function localSteps(deps: StepDeps): Steps {
  return {
    search: (term, apps) => searchStep(term, apps, deps),
    check: (draft) => checkStep(draft, deps),
    relevance: (idea, items, budget, field) => relevanceStep(idea, items, budget, deps, field),
    field: (idea, pageText, budget) => fieldStep(idea, pageText, budget, deps),
    read: (target, budget) => readStep(target, budget, deps),
    ghost: (target, budget) => ghostStep(target, budget, deps),
    user: (url, budget) => userStep(url, budget, deps),
    apps: (phrases, store, seeds) => appsStep(phrases, store, seeds, deps),
    reviews: (appIds, stores) => reviewsStep(appIds, stores, deps),
    charts: (store, genreIds) => chartsStep(store, genreIds, deps),
    velocity: (appId, store) => velocityStep(appId, store, deps),
    adTrail: (target) => adTrailStep(target, deps),
    named: (seeds, suggested) => namedStep(seeds, deps, suggested ? 'suggested' : 'named'),
    links: (target) => linksStep(target, deps),
    counts: (terms) => countsStep(terms, deps),
  };
}
