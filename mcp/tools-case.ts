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
  if (r.userProduct) {
    const u = r.userProduct;
    facts.push({ id: `case:${slug}:you`, source: u.label ?? 'your page', date: r.analyzedAt, url: u.url || undefined, promise: u.facts?.promise?.quote, audience: u.facts?.audience?.quote, price: u.price?.entry, says: Object.keys(u.traits?.has ?? {}), profile: u.profile, listedApp: u.app, googlePlay: u.googlePlay, readError: u.error });
  }
  const named = [...new Set([...(r.appSearch?.seeds ?? []), ...(r.named ?? []).map((n) => n.name)])];
  if (named.length) facts.push({ id: `case:${slug}:named`, source: 'you (dig input or pitch deck)', date: r.analyzedAt, competitors: named, matched: namedPeers(r).map((p) => ({ id: `case:${slug}:peer:${p.id}`, name: p.name, url: p.url, reason: p.relevance?.reason })), notFound: (r.named ?? []).filter((n) => !n.peerId).map((n) => `${n.name}: ${n.note ?? 'not added'}`) });
  for (const m of r.benchmark.moves) facts.push({ id: `case:${slug}:move:${m.id}`, source: 'Idea Graveyard suggested move', date: r.analyzedAt, title: m.title, evidence: m.why, test: m.howToTest, measure: m.measure, effort: m.effort, supporters: m.supporters.map((s) => s.url) });
  if (r.compare) {
    for (const g of r.compare.gaps) facts.push({ id: `case:${slug}:gap:${g.key}`, source: 'store descriptions', date: r.analyzedAt, text: `${g.label}: ${g.top.have} of ${g.top.of} most-rated apps say it; your product does not` });
    for (const e of r.compare.edges) facts.push({ id: `case:${slug}:edge:${e.key}`, source: 'store descriptions', date: r.analyzedAt, text: `${e.label}: you say it; ${e.top.have} of ${e.top.of} most-rated do` });
  }
  facts.push(...creatorFacts(slug, r));
  // Traits of the living and the dead products (site pages, Show HN), each with the peers behind it (rule 9).
  const supporters = (s: Array<{ peerId: string; url: string }>) => s.map((x) => ({ peer: `case:${slug}:peer:${x.peerId}`, url: x.url }));
  for (const g of r.benchmark.gaps) facts.push({ id: `case:${slug}:peer-gap:${g.trait}`, source: 'Idea Graveyard benchmark', date: r.analyzedAt, text: g.text, have: `${g.activeHave} of ${g.activeWithData} active products with data`, supporters: supporters(g.supporters) });
  for (const p of r.benchmark.playbook) facts.push({ id: `case:${slug}:playbook:${p.trait}`, source: 'Idea Graveyard benchmark', date: r.analyzedAt, kind: p.kind, observation: p.observation, contrast: p.contrast, gap: p.gap, action: p.action, have: `${p.activeHave} of ${p.activeWithData} active products with data`, supporters: supporters(p.supporters) });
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

type ReportPeer = Report['peers'][number];
const sameIdea = (p: ReportPeer) => !p.relevance || p.relevance.value === 'same_idea';
// A named app the AI already read as same idea keeps the AI's reason, so match the names too (whole words).
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const namedPeers = (r: Report) => {
  const names = (r.appSearch?.seeds ?? []).map((n) => new RegExp(`(^|[^\\p{L}\\p{N}])${escape(n)}($|[^\\p{L}\\p{N}])`, 'iu'));
  const webIds = new Set((r.named ?? []).flatMap((n) => (n.peerId ? [n.peerId] : [])));
  return r.peers.filter((p) => webIds.has(p.id) || p.relevance?.reason?.startsWith('You named') || (p.kind === 'app' && names.some((re) => re.test(p.name))));
};
const GONE: readonly string[] = ['closed', 'inactive'];
const ORDER: Record<string, number> = { closed: 0, inactive: 1, acquired: 2, active: 3, unknown: 4 };
const isDate = (d: string) => /^\d{4}-\d{2}-\d{2}/.test(d);

export type PeerFilter = { status?: 'active' | 'inactive' | 'closed' | 'acquired' | 'unknown' | 'gone'; all?: boolean; limit?: number };

/**
 * The graveyard as facts: each product with its status, the rule that decided it and the dated evidence.
 * Pure over the report, so it is tested on real saved cases. No evidence, no status: a peer whose status
 * is not unknown but has no dated evidence is shown as unknown (product rule 1).
 */
export function peerFacts(slug: string, r: Report, f: PeerFilter = {}): ToolAnswer {
  const limit = f.limit ?? 25;
  const named = new Set(namedPeers(r).map((p) => p.id));
  const shown = r.peers
    .map((p) => {
      const evidence = p.evidence.filter((e) => isDate(e.date));
      const status = p.status !== 'unknown' && !evidence.length ? 'unknown' : p.status;
      return { p, evidence, status };
    })
    .filter(({ p }) => f.all || sameIdea(p))
    .filter(({ status }) => !f.status || (f.status === 'gone' ? GONE.includes(status) : status === f.status))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.p.evidenceStrength - a.p.evidenceStrength || a.p.id.localeCompare(b.p.id));
  const downgraded = shown.filter(({ p, status }) => status !== p.status).map(({ p }) => p.id);
  const facts: Fact[] = shown.slice(0, limit).map(({ p, evidence, status }) => {
    const last = evidence.map((e) => e.date).sort().pop();
    const proven = status === p.status;
    return {
      id: `case:${slug}:peer:${p.id}`,
      source: 'Idea Graveyard status rules',
      date: last ?? r.analyzedAt,
      url: p.url,
      name: p.name,
      kind: p.kind,
      status: proven ? p.statusLabel : 'Unknown',
      rule: proven ? p.rule : undefined,
      why: proven ? p.explanation : 'No dated evidence for a status.',
      strength: '💎'.repeat(Math.min(3, new Set(evidence.map((e) => e.source)).size)) || undefined,
      evidence: evidence.map((e) => ({ date: e.date, source: e.source, url: e.url.startsWith('http') ? e.url : undefined, note: e.note })),
      launched: p.launchedAt,
      lifespanYears: p.lifespanYears,
      closure: proven && p.closure && status === 'closed' ? { lastAlive: p.closure.lastAlive, closedBetween: [p.closure.start, p.closure.end] } : undefined,
      lastLiveCapture: proven ? p.ghost?.url : undefined,
      relevance: p.relevance?.value,
      relevanceReason: p.relevance?.reason,
      alternativeForBuyer: p.alternative ? 'yes (AI opinion 🔮)' : undefined,
      namedByAi: p.suggestedByAi ? 'a known attempt the AI named 🔮; its status is from the same rules, but it is not in the rate' : undefined,
      namedByYou: named.has(p.id) || undefined,
      inBaseRate: p.inBaseRate,
      excludedBecause: p.excludedBecause,
      similarIdeasLaunchedLater: p.laterPeers.length ? p.laterPeers.map((id) => `case:${slug}:peer:${id}`) : undefined,
    };
  });
  const c = r.counts;
  const facts0: Fact = { id: `case:${slug}:cohort`, source: 'Idea Graveyard report', date: r.analyzedAt, headline: r.headline.text, enoughForRate: r.headline.enough, active: c.active, inactive: c.inactive, closed: c.closed, acquired: c.acquired, unknown: c.unknown, peersFound: r.coverage.peersFound, excludedFromBaseRate: r.coverage.peersUnknown + r.coverage.excludedFromBaseRate };
  const limits = [
    ...(r.exclusionsText ? [r.exclusionsText] : []),
    ...r.notes,
    ...(downgraded.length ? [`Shown as unknown for lack of dated evidence: ${downgraded.join(', ')}.`] : []),
    ...(shown.length > limit ? [`Showing ${limit} of ${shown.length}; raise limit or filter by status.`] : []),
    'A closure is a date range between the last sign of life and the first sign it was gone, never an exact date.',
  ];
  return { summary: `${r.headline.text} ${shown.length} ${f.all ? '' : 'same-idea '}products${f.status ? ` (${f.status})` : ''}.`, facts: [facts0, ...facts], limits };
}

export const peersTool = (slug: string, f: PeerFilter) => peerFacts(slug, reportOf(slug), f);

function creatorFacts(slug: string, r: Report, max = 12): Fact[] {
  return (r.growth?.creators ?? []).slice(0, max).map((c) => ({ id: `case:${slug}:creator:${c.key}`, source: 'YouTube Data API', date: c.last ?? r.analyzedAt, url: c.url, channel: c.name, independent: !c.ownOf, covers: c.apps.map((a) => a.name), videos: c.videos.length, views: c.views, paidVideos: c.paid, from: c.first, to: c.last, topVideo: c.videos[0]?.url }));
}

/** How the top apps grow: review pace per app and the dated promotion signals seen near it. Habits, not causes. */
export function growthTool(slug: string): ToolAnswer {
  const r = reportOf(slug);
  const g = r.growth;
  if (!g) return { summary: 'No growth signals in this case; run dig with apps (growth is on by default).', facts: [] };
  const web = g.unit === 'hn_links';
  const facts: Fact[] = [{ id: `case:${slug}:growth`, source: 'Idea Graveyard report', date: r.analyzedAt, counted: web ? 'Hacker News stories linking to each site, per month' : 'written App Store reviews per month', store: web ? undefined : g.store, ...g.counts }];
  for (const a of g.apps) {
    facts.push(
      web
        ? { id: `case:${slug}:growth:${a.id}`, source: 'Hacker News (Algolia HN search)', date: r.analyzedAt, url: a.url, product: a.name, launched: a.launchedYear, hnLinksLast3Months: a.last3, hnLinksPrevious6Months: a.prev6, rising: a.rising }
        : { id: `case:${slug}:growth:${a.id}`, source: 'iTunes customer-reviews RSS', date: r.analyzedAt, url: a.url, app: a.name, launched: a.launchedYear, ratings: a.ratings, reviewsLast3Months: a.last3, reviewsPrevious6Months: a.prev6, rising: a.rising },
    );
    a.signals.forEach((s, i) => facts.push({ id: `case:${slug}:growth:${a.id}:signal:${i + 1}`, source: s.source, date: s.date ?? r.analyzedAt, url: s.url, app: a.name, kind: s.kind, label: s.label, notBefore: s.notBefore, until: s.until, quote: s.quote, count: s.count, paid: s.paid }));
  }
  facts.push(...creatorFacts(slug, r, 20));
  return {
    summary: web
      ? `${g.counts.apps} top products: ${g.counts.rising} linked more often on Hacker News than before, ${g.counts.withAdTags} with ad tags on their site.`
      : `${g.counts.apps} top apps: ${g.counts.rising} with rising review pace, ${g.counts.withAdTags} with ad tags, ${g.counts.withGoogleAds} with Google Ads, ${g.counts.withYoutube} on YouTube, ${g.counts.withPodcast} in podcasts.`,
    facts,
    limits: [...g.notes, ...g.coverage.filter((c) => c.state !== 'checked').map((c) => `${c.source}: ${c.reason ?? c.state}`)],
  };
}
