/** Tools over saved cases: instant, no network. The report is the only shape they read (as the web does). */
import { buildBrief } from '../src/core/brief';
import { buildReport, type Report } from '../src/core/report';
import { TRAIT_LABEL, type TraitKey } from '../src/core/appTraits';
import type { Fact, ToolAnswer } from './facts';
import { listCases, loadCase } from './runtime';

const reportOf = (slug: string): Report => buildReport(loadCase(slug));

export function listCasesTool(): ToolAnswer {
  // One unreadable case is skipped and named in limits; it must not hide the others.
  const skipped: string[] = [];
  const facts: Fact[] = listCases().flatMap(({ slug, dir }): Fact[] => {
    let r: Report;
    try {
      r = reportOf(slug);
    } catch (e) {
      skipped.push(`Skipped case "${slug}" in ${dir}: ${(e as Error).message}`);
      return [];
    }
    return [{
      id: `case:${slug}`,
      source: dir.endsWith('demo') || dir.endsWith('cases') && dir.includes('server') ? 'Idea Graveyard demo' : 'Idea Graveyard local case',
      date: r.analyzedAt,
      idea: r.idea,
      hasYourProduct: Boolean(r.userProduct),
      listedApps: r.appNiche?.count ?? 0,
      knownFate: r.cohort.active + r.cohort.gone,
    }];
  });
  return { summary: `${facts.length} saved cases. Open one with get_case.`, facts, ...(skipped.length ? { limits: skipped } : {}) };
}

export function getCaseTool(slug: string): ToolAnswer {
  const r = reportOf(slug);
  const facts: Fact[] = [{ id: `case:${slug}:headline`, source: 'Idea Graveyard report', date: r.analyzedAt, text: r.headline.text, enough: r.headline.enough }];
  if (r.appNiche) facts.push({ id: `case:${slug}:niche`, source: 'iTunes Search API', date: r.analyzedAt, text: r.appNiche.sentence, note: r.appNiche.note, launchesByYear: r.appNiche.launchesByYear });
  if (r.userProduct) facts.push({ id: `case:${slug}:you`, source: r.userProduct.label ?? 'your page', date: r.analyzedAt, promise: r.userProduct.facts?.promise?.quote, price: r.userProduct.price?.entry, says: Object.keys(r.userProduct.traits?.has ?? {}) });
  for (const m of r.benchmark.moves) facts.push({ id: `case:${slug}:move:${m.id}`, source: 'Idea Graveyard suggested move', date: r.analyzedAt, title: m.title, evidence: m.why, test: m.howToTest, measure: m.measure, effort: m.effort, supporters: m.supporters.map((s) => s.url) });
  if (r.compare) {
    for (const g of r.compare.gaps) facts.push({ id: `case:${slug}:gap:${g.key}`, source: 'store descriptions', date: r.analyzedAt, text: `${g.label}: ${g.top.have} of ${g.top.of} most-rated apps say it; your product does not` });
    for (const e of r.compare.edges) facts.push({ id: `case:${slug}:edge:${e.key}`, source: 'store descriptions', date: r.analyzedAt, text: `${e.label}: you say it; ${e.top.have} of ${e.top.of} most-rated do` });
  }
  for (const c of (r.growth?.creators ?? []).slice(0, 12)) {
    facts.push({ id: `case:${slug}:creator:${c.key}`, source: 'YouTube Data API', date: c.last ?? r.analyzedAt, url: c.url, channel: c.name, independent: !c.ownOf, covers: c.apps.map((a) => a.name), videos: c.videos.length, views: c.views, paidVideos: c.paid, from: c.first, to: c.last, topVideo: c.videos[0]?.url });
  }
  if (r.benchmark.marketNote) facts.push({ id: `case:${slug}:market-note`, source: 'Idea Graveyard (opinion 🔮)', date: r.analyzedAt, text: r.benchmark.marketNote.text, opinion: true });
  return {
    summary: `${r.idea}: ${r.appNiche?.sentence ?? r.headline.text}`,
    facts,
    limits: [
      ...r.coverage.sources.filter((s) => s.state !== 'checked').map((s) => `${s.source}: ${s.reason ?? s.state}`),
      'Google Play, downloads and revenue figures are not covered.',
    ],
  };
}

export function compareTool(slug: string, limit = 15): ToolAnswer {
  const r = reportOf(slug);
  const c = r.compare;
  if (!c) return { summary: 'This case has no App Store search; run dig with apps.', facts: [] };
  const facts: Fact[] = c.rows.slice(0, limit).map((x) => ({
    id: `case:${slug}:${x.id}`,
    source: 'iTunes Search API + store description',
    date: r.analyzedAt,
    url: x.url,
    name: x.name,
    mostRated: x.top,
    ratings: x.byStore,
    rating: x.rating,
    lastVersion: x.lastVersionAt,
    status: x.status,
    model: x.model,
    prices: x.prices.map((p) => ({ text: p.text, from: p.from, url: p.url })),
    says: x.traits.map((k) => TRAIT_LABEL[k]),
    ages: x.ages,
    languages: x.languages,
    unhappyReviews: x.lowReviews,
    topComplaint: x.topComplaint?.label,
    reviewsPerMonth: x.reviewsPerMonth,
    charts: x.charts.map((h) => `#${h.rank} ${h.list} ${h.store.toUpperCase()}${h.genreName ? ` (${h.genreName})` : ''}`),
  }));
  if (c.you) facts.unshift({ id: `case:${slug}:you`, source: c.you.label, date: r.analyzedAt, price: c.you.price, model: c.you.modelText, says: c.you.traits.map((k) => TRAIT_LABEL[k]), ages: c.you.ages });
  const traits = c.traits
    .filter((t) => t.top.have + t.rest.have > 0 || t.you)
    .map((t) => ({ id: `case:${slug}:trait:${t.key}`, source: 'store descriptions', date: r.analyzedAt, trait: t.label, mostRated: `${t.top.have} of ${t.top.of}`, rest: `${t.rest.have} of ${t.rest.of}`, you: t.you }));
  return { summary: `Most-rated = ${c.threshold}. ${c.rows.length} apps; showing ${Math.min(limit, c.rows.length)}.`, facts: [...facts, ...traits], limits: c.notes };
}

export function traitQuotesTool(slug: string, trait: string): ToolAnswer {
  const r = reportOf(slug);
  const c = r.compare;
  if (!c) return { summary: 'No App Store comparison in this case.', facts: [] };
  const key = (Object.keys(TRAIT_LABEL) as TraitKey[]).find((k) => k === trait || TRAIT_LABEL[k].toLowerCase().includes(trait.toLowerCase()));
  if (!key) return { summary: `Unknown trait. Use one of: ${Object.keys(TRAIT_LABEL).join(', ')}.`, facts: [] };
  const facts: Fact[] = c.rows.filter((x) => x.quotes[key]).map((x) => ({ id: `case:${slug}:${x.id}:${key}`, source: 'App Store description', date: r.analyzedAt, url: x.url, app: x.name, quote: x.quotes[key] }));
  if (c.you?.quotes[key]) facts.unshift({ id: `case:${slug}:you:${key}`, source: c.you.label, date: r.analyzedAt, quote: c.you.quotes[key] });
  return { summary: `${TRAIT_LABEL[key]}: ${facts.length} quotes.`, facts };
}

export function complaintsTool(slug: string, theme?: string): ToolAnswer {
  const r = reportOf(slug);
  const v = r.voice;
  if (!v) return { summary: 'No reviews in this case.', facts: [] };
  const themes = v.themes.filter((t) => !theme || t.theme === theme || t.label.includes(theme.toLowerCase()));
  const facts: Fact[] = themes.flatMap((t) => [
    { id: `case:${slug}:voice:${t.theme}`, source: 'iTunes customer-reviews RSS', date: r.analyzedAt, theme: t.label, lowReviews: `${t.lowReviews} of ${v.low}`, apps: t.apps.map((a) => `${a.name} ${a.count} of ${a.low}`) },
    ...t.quotes.map((q, i) => ({ id: `case:${slug}:voice:${t.theme}:${i + 1}`, source: 'iTunes customer-reviews RSS', date: q.date, url: q.url, app: q.appName, stars: q.stars, store: q.store, quote: q.text })),
  ]);
  return { summary: `${v.read} reviews from the last 2 years of ${v.apps.length} apps; ${v.low} with 3 stars or less. Counted by keywords.`, facts, limits: ['About competitors, not a measure of your product.'] };
}

export const briefTool = (slug: string) => buildBrief(reportOf(slug));
