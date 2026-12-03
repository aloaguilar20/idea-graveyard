/**
 * The case as a story: every sentence and number the screens lead with, derived from the report in one
 * place so no two sections count differently. Pure; observation language only (product.md).
 */
import type { Move } from '../../core/benchmark';
import type { Compare } from '../../core/marketCompare';
import type { Report, ReportPeer } from '../../core/report';
import type { Plot } from '../scene/GraveyardScene';
import { PARKING_PHRASES } from '../../core/hosts';
import { displayName, youNoun } from '../format';

export type View = 'apps' | 'web';
export type ChapterId = 'verdict' | 'field' | 'stand' | 'voice' | 'grow' | 'plan' | 'proof';
export interface Chapter { id: ChapterId; n: string; short: string; title: string; question: string }

const n = (x: number) => x.toLocaleString('en-US');
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The app niche leads when it is the larger set or the web set is too small (app-niche Req 6.2). */
/** A comparison needs a field to compare with: below 5 listed apps there are no "most-rated" to speak of. */
export const MIN_COMPARE = 5;
export const hasCompare = (r: Report) => Boolean(r.compare && (r.compare.rows.length >= MIN_COMPARE || r.compare.you));
/** Web products: your page and at least 3 living products with something read from their pages. */
export const hasWebCompare = (r: Report) => Boolean(!r.compare && r.webCompare?.you && r.webCompare.rows.length >= 3);

export const defaultView = (r: Report): View => (r.appNiche && (!r.headline.enough || r.appNiche.count >= r.cohort.ids.length) ? 'apps' : 'web');

export function chapters(r: Report): Chapter[] {
  const you = Boolean(r.userProduct);
  const list: Array<Chapter | false | undefined> = [
    { id: 'field', n: '', short: 'The field', title: 'Who tried it, and who is still running', question: 'Every product of the same idea, from launch to its last sign of life.' },
    (hasCompare(r) || hasWebCompare(r)) && { id: 'stand', n: '', short: you ? 'Where you stand' : 'The competition', title: you ? 'Where you stand next to them' : 'What the apps that do it offer and charge', question: you ? 'What the most-rated say they do, what you say, and where the two differ.' : 'What the most-rated say they do, and what the rest do.' },
    r.voice && { id: 'voice', n: '', short: 'Their users', title: 'What their users complain about', question: 'Recent reviews with 3 stars or less: the openings competitors leave.' },
    r.growth && (r.growth.unit === 'hn_links'
      ? { id: 'grow', n: '', short: 'How they grow', title: 'How the top products get found', question: 'Hacker News stories linking to each site per month, next to every promotion signal we could date.' }
      : { id: 'grow', n: '', short: 'How they grow', title: 'How the top apps get found', question: 'Written reviews per month, next to every promotion signal we could date.' }),
    { id: 'plan', n: '', short: you ? 'Your plan' : 'The plan', title: 'What to try, in order', question: 'Each move with its evidence, a cheap test and a measure. Tests, not promises.' },
    { id: 'proof', n: '', short: 'How we know', title: 'How we know', question: 'What was checked, what was left out, and what the AI was caught doing.' },
  ];
  return (list.filter(Boolean) as Chapter[]).map((c, i) => ({ ...c, n: String(i + 1).padStart(2, '0') }));
}

/** Old step links keep working: /compare, /moves. */
export const chapterOf = (path?: string): ChapterId | undefined =>
  path === 'compare' ? 'stand' : path === 'moves' ? 'plan' : (['field', 'stand', 'voice', 'grow', 'plan', 'proof'] as const).find((c) => c === path);

export function headline(r: Report, view: View): { h1: string; lede: string } {
  const niche = r.appNiche;
  if (view === 'apps' && niche) {
    const c = niche.concentration;
    const h1 = `${niche.count} ${niche.count === 1 ? 'app does' : 'apps do'} this already.${c ? (c.share !== undefined ? ` The top two hold ${c.share}% of all ratings.` : ` The top two hold ${n(c.topRatings)} of ${n(c.totalRatings)} ratings.`) : ''}`;
    const recent = r.compare?.market.recent;
    const lede = [
      `${niche.active} shipped an update in the last 12 months; ${niche.fading} ${niche.fading === 1 ? 'has' : 'have'} not in more than 2 years.`,
      recent && recent.launched >= 3 ? `${recent.launched} launched in ${recent.years}; ${recent.reached100} of them ${recent.reached100 === 1 ? 'has' : 'have'} 100 ratings or more.` : '',
    ].filter(Boolean).join(' ');
    return { h1, lede };
  }
  const { active, gone } = r.cohort;
  const known = active + gone;
  const l = r.lifelines;
  if (!r.headline.enough) {
    return { h1: 'Too few cases to conclude.', lede: `${known} ${known === 1 ? 'product has' : 'products have'} a known fate: ${active} still running, ${gone} closed or inactive. We need at least ${r.headline.minForRate} before we describe a pattern.` };
  }
  const busiest = [...l.byLaunchYear].sort((a, b) => b.launched - a.launched || a.year.localeCompare(b.year))[0];
  return {
    h1: `${gone} of ${known} are gone.${l.goneMonths.length >= 3 && l.medianGoneMonths !== undefined ? ` Half of the closed sites were last seen alive within about ${Math.round(l.medianGoneMonths)} months of launch.` : ''}`,
    lede: [
      `${active} ${active === 1 ? 'is' : 'are'} still running.`,
      l.goneMonths.length >= 2 ? `The shortest life we saw was ${l.goneMonths[0]} months, the longest ${l.goneMonths[l.goneMonths.length - 1]}.` : '',
      busiest && busiest.launched >= 3 ? `Of the ${busiest.launched} launched in ${busiest.year}, ${busiest.stillRunning} ${busiest.stillRunning === 1 ? 'is' : 'are'} still here.` : '',
    ].filter(Boolean).join(' '),
  };
}

export interface Vital { value: string; of?: string; label: string; sub?: string; tone?: 'candle' | 'ember'; to: ChapterId }

/** The numbers a reader should leave with. Each one is a count from the report, with the chapter that proves it. */
export function vitals(r: Report): Vital[] {
  const out: Vital[] = [];
  const niche = defaultView(r) === 'apps' ? r.appNiche : undefined;
  const { active, gone } = r.cohort;
  if (niche) {
    out.push({ value: n(niche.count), label: 'apps already listed for this idea', sub: `${niche.active} updated in the last 12 months · ${niche.fading} fading`, to: 'field' });
    const c = niche.concentration;
    if (c?.share !== undefined) out.push({ value: `${c.share}%`, label: 'of all ratings held by the top two', sub: c.top.map((x) => x.name).join(' and '), to: 'field' });
  }
  const cohortPeers = r.peers.filter((p) => p.inBaseRate);
  const mostlyRepos = cohortPeers.filter((p) => p.kind === 'repo').length * 2 > cohortPeers.length;
  if ((r.headline.enough && !(niche && mostlyRepos)) || !niche) out.push({ value: String(gone), of: String(active + gone), label: niche ? 'web products and repos are gone' : 'products we could verify are gone', sub: `${active} still running`, tone: 'ember', to: 'field' });
  const l = r.lifelines;
  if (!niche && l.medianGoneMonths !== undefined && l.goneMonths.length >= 3) {
    out.push({ value: `${Math.round(l.medianGoneMonths)} mo`, label: 'median time a closed site was seen alive', sub: `shortest ${l.goneMonths[0]}, longest ${l.goneMonths[l.goneMonths.length - 1]} months`, tone: 'ember', to: 'field' });
    const busiest = [...l.byLaunchYear].sort((x, y) => y.launched - x.launched)[0];
    if (busiest && busiest.launched >= 3) out.push({ value: String(busiest.stillRunning), of: String(busiest.launched), label: `launched in ${busiest.year} are still running`, sub: 'the busiest launch year', to: 'field' });
  }
  const recent = hasCompare(r) ? r.compare?.market.recent : undefined;
  if (recent && recent.launched >= 3) out.push({ value: String(recent.reached100), of: String(recent.launched), label: `apps launched in ${recent.years} reached 100 ratings`, sub: 'New entrants are many; few get seen', to: 'field' });
  const theme = r.voice?.themes[0];
  if (r.voice && theme) out.push({ value: String(theme.lowReviews), of: String(r.voice.low), label: `unhappy reviews mention ${theme.label}`, sub: `from ${r.voice.read} recent reviews of ${r.voice.apps.length} apps`, tone: 'ember', to: 'voice' });
  if (r.growth) {
    const web = r.growth.unit === 'hn_links';
    out.push({ value: String(r.growth.counts.rising), of: String(r.growth.counts.apps), label: web ? 'top products linked on Hacker News more than before' : 'top apps gaining reviews faster than before', sub: web ? 'HN stories linking to them, last 3 months vs the 6 before' : 'written reviews, last 3 months vs the 6 before', to: 'grow' });
  }
  return out.slice(0, 5);
}

export function standHeadline(c: Compare): { h1: string; lede: string } {
  const top = c.rows.filter((r) => r.top).length;
  if (!c.you) return { h1: `What the ${top} most-rated apps say they do, next to the other ${c.rows.length - top}.`, lede: 'Add your page or pitch deck on a new dig to see yourself in every row.' };
  const you = youNoun(c.you.label);
  const g = c.gaps[0];
  const edges = c.edges.map((e) => lower(e.label));
  const h1 = g
    ? `${g.top.have} of the ${top} most-rated apps offer ${lower(g.label)}. ${you} doesn't mention ${c.gaps.length > 1 ? `it, or ${lower(c.gaps[1].label)}` : 'it'}.`
    : `${you} covers what most of the ${top} most-rated apps say they offer${edges.length ? `, and says ${edges.length} things few of them do` : ''}.`;
  const lede = edges.length ? `Where you differ: ${edges.slice(0, 4).join(', ')}${edges.length > 4 ? ` and ${edges.length - 4} more` : ''}. A third or fewer of the most-rated say so.` : 'None of what you say is rare among the most-rated.';
  return { h1, lede };
}

/** Moves the reader has not covered yet come first; the ones their page already answers are confirmations. */
export const openMoves = (r: Report): Move[] => r.benchmark.moves.filter((m) => m.you?.status !== 'yes');
export const coveredMoves = (r: Report): Move[] => r.benchmark.moves.filter((m) => m.you?.status === 'yes');

export function planHeadline(r: Report): string {
  const b = r.benchmark;
  const first = openMoves(r)[0];
  const v = r.voice;
  const theme = first?.strength === 'user_complaints' ? v?.themes.find((t) => `voice_${t.theme}` === first.id) : undefined;
  const covered = coveredMoves(r).length;
  if (covered && first) return `You already answer ${covered === 1 ? 'one' : covered} of the loudest complaints. Next test: ${lower(first.title)}.`;
  if (first && theme && v) return `First test: ${lower(first.title)}. ${theme.lowReviews} of ${v.low} unhappy competitor reviews mention ${theme.label}.`;
  if (first?.strength === 'growth_signal') return `First test: ${lower(first.title)}. ${first.why.split('. ')[0].replace(/ \(.*$/, '')}.`;
  if (first) return `First test: ${lower(first.title)}.`;
  if (b.moves.length) return 'Your page already answers what we found. Keep the confirmations below in view.';
  if (b.marketNote) return 'Little on these pages separates the survivors from the closed.';
  return 'Not enough evidence for a move yet.';
}

/** "27 of the 84 recent reviews…" → the counted fraction a move stands on, when its evidence starts with one. */
export function moveFraction(m: Move): { have: number; of: number; rest: string } | undefined {
  const x = /^(\d+) of (?:the )?(\d+) (.+?)(?: \(|\. |$)/.exec(m.why);
  return x ? { have: Number(x[1]), of: Number(x[2]), rest: x[3] } : undefined;
}

/** The three sentences of the verdict: what happened, where you stand, what to try first. */
export function beats(r: Report, view: View): Array<{ to: ChapterId; kicker: string; text: string; hot?: boolean }> {
  const out: Array<{ to: ChapterId; kicker: string; text: string; hot?: boolean }> = [];
  const niche = r.appNiche;
  const recent = r.compare?.market.recent;
  out.push({
    to: 'field',
    kicker: 'What happened',
    text:
      view === 'apps' && niche
        ? recent && recent.launched >= 3
          ? `A crowded, top-heavy field: ${recent.launched} new apps in ${recent.years}, and ${recent.reached100} reached 100 ratings.`
          : `${niche.count} live apps; ${niche.fading} stopped updating more than 2 years ago.`
        : r.headline.enough
          ? `${r.cohort.gone} of ${r.cohort.active + r.cohort.gone} products we could verify are gone.`
          : 'Too few verified cases for a pattern; read each record.',
  });
  const c = hasCompare(r) ? r.compare : undefined;
  if (c?.you) {
    const answered = coveredMoves(r).filter((m) => m.strength === 'user_complaints');
    const counts = answered.map((m) => moveFraction(m)).filter((f): f is NonNullable<typeof f> => Boolean(f));
    if (answered.length && counts.length) out.push({ to: 'voice', kicker: 'Where you stand', text: `Your page already answers the ${answered.length === 1 ? 'loudest complaint' : `${answered.length} loudest complaints`} about competitors (${counts.map((f) => f.have).join(' and ')} of ${counts[0].of} unhappy reviews)${c.gaps.length ? '' : ', with no gap against the most-rated'}.` });
    else out.push({ to: 'stand', kicker: 'Where you stand', text: c.gaps.length ? `${c.gaps.length} ${c.gaps.length === 1 ? 'thing' : 'things'} most of the most-rated offer that ${lower(youNoun(c.you.label))} doesn't mention; ${c.edges.length} you say that few of them do.` : `No gap against the most-rated; ${c.edges.length} ${c.edges.length === 1 ? 'thing' : 'things'} you say that a third or fewer of them do.` });
  } else if (c) {
    out.push({ to: 'stand', kicker: 'The competition', text: `${c.rows.filter((x) => x.top).length} apps have ${c.threshold}; see what they say they do, and what they charge.` });
  }
  const first = openMoves(r)[0];
  const covered = coveredMoves(r).length;
  const ff = first ? moveFraction(first) : undefined;
  out.push({ to: 'plan', kicker: 'What to try first', hot: true, text: first ? `${first.title}.${ff && first.strength === 'growth_signal' ? ` ${ff.have} of ${ff.of} ${ff.rest.split(' ').slice(0, 2).join(' ')} do it${first.strength === 'growth_signal' && /None of them is rising/.test(first.why) ? ': a habit, not a proven result' : ''}.` : ''}` : r.benchmark.moves.length ? `Your page already answers the ${covered} findings; hold them.` : 'No move is backed well enough yet.' });
  return out;
}

const months = (a: string, b: string) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / (30.44 * 86_400_000)));

/** The products drawn in the field, for the 3D scene and the lifelines chart alike. */
export interface FieldRow extends Plot { peer?: ReportPeer; ratings?: number; months: number; kindLabel?: string }

export function fieldRows(r: Report, view: View): FieldRow[] {
  const today = r.analyzedAt;
  const byId = new Map(r.peers.map((p) => [p.id, p]));
  if (view === 'apps' && r.appNiche) {
    const max = Math.log10(Math.max(10, ...r.appNiche.apps.map((a) => a.ratings)) + 1);
    return r.appNiche.apps
      .filter((a) => a.launchedAt && byId.has(a.id))
      .map((a) => {
        const state = a.status === 'active' ? 'alive' : a.status === 'inactive' ? 'gone' : 'fog';
        const to = state === 'alive' ? today : (a.lastVersionAt ?? today);
        return { id: a.id, name: a.name, state, from: a.launchedAt!, to, weight: Math.log10(a.ratings + 1) / max, ratings: a.ratings, months: months(a.launchedAt!, to), peer: byId.get(a.id) } as FieldRow;
      });
  }
  return r.peers
    // Known attempts the AI named are drawn too, labeled, with the same evidence; the rate leaves them out.
    .filter((p) => (p.inBaseRate || p.excludedBecause === 'ai_suggested') && (p.launchedAt || p.closure?.lastAlive))
    .map((p) => {
      const state = p.status === 'active' ? 'alive' : p.status === 'unknown' ? 'fog' : 'gone';
      const from = p.launchedAt ?? p.closure!.lastAlive;
      const to = state === 'alive' ? today : (p.closure?.lastAlive ?? today);
      return { id: p.id, name: displayName(p), state, from, to, weight: 0.3, months: months(from, to), peer: p, kindLabel: p.suggestedByAi ? 'named by AI 🔮' : p.kind === 'repo' ? 'repo' : undefined } as FieldRow;
    });
}

/** Ratings per store, from each app's own listing: where the idea is visible, and where few have gone. */
export function storeReach(r: Report): Array<{ store: string; apps: number; ratings: number; top?: string; topRatings: number }> {
  const niche = r.appNiche;
  if (!niche) return [];
  const by = new Map<string, { store: string; apps: number; ratings: number; top?: string; topRatings: number }>();
  for (const s of niche.stores) by.set(s, { store: s, apps: 0, ratings: 0, topRatings: 0 });
  for (const a of niche.apps) {
    for (const [s, v] of Object.entries(a.byStore)) {
      const e = by.get(s);
      if (!e) continue;
      e.apps++;
      e.ratings += v.ratings ?? 0;
      if ((v.ratings ?? 0) > e.topRatings) (e.topRatings = v.ratings ?? 0), (e.top = v.name);
    }
  }
  return [...by.values()].sort((a, b) => b.ratings - a.ratings);
}

/** "$10.99 / month" → a point on the price ladder. */
export function parsePrice(text: string): { amount: number; period: 'month' | 'year' | 'once'; symbol: string } | undefined {
  const m = /([$€£])\s?(\d+(?:\.\d+)?)\s*(?:\/\s*(month|year)|(once))?/.exec(text);
  if (!m || !(m[3] || m[4])) return undefined;
  return { symbol: m[1], amount: Number(m[2]), period: (m[3] as 'month' | 'year' | undefined) ?? 'once' };
}

export interface PricePoint { who: string; amount: number; symbol: string; you?: boolean; said?: boolean; url?: string }

export function priceLadder(c: Compare): Record<'month' | 'year', PricePoint[]> {
  const out: Record<'month' | 'year', PricePoint[]> = { month: [], year: [] };
  const add = (who: string, text: string, extra: Partial<PricePoint>) => {
    const p = parsePrice(text);
    if (!p || p.period === 'once') return;
    const list = out[p.period];
    const same = list.find((x) => x.who === who && Math.abs(x.amount - p.amount) < 1.5);
    // The same amount seen on the site and in reviews is one point; the app's own words win.
    if (same) return void (same.said && !extra.said && Object.assign(same, { amount: p.amount, said: false, url: extra.url }));
    list.push({ who, amount: p.amount, symbol: p.symbol, ...extra });
  };
  for (const t of c.you?.price?.split(' · ') ?? []) add('You', t, { you: true });
  for (const r of c.rows) {
    for (const p of [...r.prices].sort((a, b) => Number(a.from === 'users in reviews') - Number(b.from === 'users in reviews'))) add(r.name, p.text, { said: p.from === 'users in reviews', url: p.url });
  }
  for (const k of ['month', 'year'] as const) out[k].sort((a, b) => a.amount - b.amount);
  return out;
}

/** The plan as a checklist a founder can paste anywhere. */
export function planMarkdown(r: Report, plan: Record<string, { s: string; note?: string; at?: string }>): string {
  const lines = [`# Plan · ${r.idea}`, `From Idea Graveyard, analyzed ${r.analyzedAt}. Tests are suggestions; every count links to its source in the case.`, ''];
  for (const m of r.benchmark.moves) {
    const log = plan[m.id];
    const s = log?.s;
    lines.push(`- [${s === 'kept' || s === 'dropped' ? 'x' : ' '}] **${m.title}**${s && s !== 'todo' ? ` (${s}${log?.at ? ` ${log.at}` : ''})` : ''}${m.you?.status === 'yes' ? ' (already on your page)' : ''}`, ...(log?.note ? [`  - Notes: ${log.note}`] : []), `  - Why: ${m.why}`, `  - Test: ${m.howToTest}`, `  - Measure: ${m.measure}`);
  }
  return lines.join('\n');
}

/**
 * A closed or inactive site's tombstone: the years from launch to last sign of life, and its last words, the
 * promise quoted from its last readable Wayback capture (the quote is checked against the page by the engine).
 */
export function epitaph(p: ReportPeer): { years?: string; words?: string; url?: string; date?: string } | undefined {
  if (p.status !== 'closed' && p.status !== 'inactive') return undefined;
  if (p.kind === 'app') return undefined;
  const last = p.closure?.lastAlive;
  const years = p.launchedAt && last ? (p.launchedAt.slice(0, 4) === last.slice(0, 4) ? p.launchedAt.slice(0, 4) : `${p.launchedAt.slice(0, 4)} – ${last.slice(0, 4)}`) : undefined;
  const f = p.facts?.via === 'wayback' ? p.facts : undefined;
  const ts = f && /\/web\/(\d{4})(\d{2})(\d{2})/.exec(f.url);
  // Not last words: a for-sale page captured after the product left, or a bare name ("Helix").
  const raw = f?.promise?.quote?.trim();
  const words = raw && raw.split(/\s+/).length >= 4 && !PARKING_PHRASES.some((x) => raw.toLowerCase().includes(x)) && !/premium domain/i.test(raw) ? raw : undefined;
  if (!years && !words) return undefined;
  return { years, words: words || undefined, url: words ? f!.url : undefined, date: words && ts ? `${ts[1]}-${ts[2]}-${ts[3]}` : undefined };
}

/**
 * Still listed, gone quiet: a Fading app's stone says when it last shipped an update and how long the store has
 * heard nothing (the App Store listing is the evidence; it is not a death).
 */
export function silence(p: ReportPeer, today: string): { since: string; years: number } | undefined {
  if (p.kind !== 'app' || p.status !== 'inactive' || !p.closure?.lastAlive) return undefined;
  const years = Math.floor((Date.parse(today) - Date.parse(p.closure.lastAlive)) / (365.25 * 864e5));
  return years >= 2 ? { since: p.closure.lastAlive, years } : undefined;
}

/**
 * The loudest thing competitors' users say, for the verdict: from the complaint theme with the most unhappy
 * reviews, its lowest-rated quote that is short enough to read at a glance. A real review, with its link.
 */
export function loudestQuote(r: Report) {
  const v = r.voice;
  const theme = v?.themes[0];
  if (!v || !theme) return undefined;
  const q = [...theme.quotes].filter((x) => x.text.length >= 25 && x.text.length <= 140).sort((a, b) => a.stars - b.stars || a.text.length - b.text.length)[0];
  return q ? { quote: q, theme: theme.label, count: theme.lowReviews, of: v.low } : undefined;
}

/** One line under each chapter that says what the next one holds, with its own number when there is one. */
export function teaser(r: Report, id: ChapterId, question: string): string {
  if (id === 'voice' && r.voice?.themes[0]) return `${r.voice.themes[0].lowReviews} of ${r.voice.low} unhappy reviews are about ${r.voice.themes[0].label}.`;
  if (id === 'plan' && openMoves(r)[0]) return `First test: ${lower(openMoves(r)[0].title)}.`;
  if (id === 'proof') return `Where all ${r.funnel.found} products we found went, and what we could not check.`;
  return question;
}
