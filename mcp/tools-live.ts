/** Live research tools: allowed sources only (itunes.apple.com), cached for 7 days, paced. */
import { detectTraits, TRAIT_LABEL, type TraitKey } from '../src/core/appTraits';
import { buildVoice } from '../src/core/complaints';
import { extractPrices } from '../src/core/prices';
import { fetchChart, CHART_LABEL, type ChartList } from '../src/sources/charts';
import { lookupApps, searchApps } from '../src/sources/itunes';
import { fetchReviews } from '../src/sources/reviews';
import type { SourceContext } from '../src/sources/context';
import type { Fact, ToolAnswer } from './facts';

export async function searchStoreTool(ctx: SourceContext, phrase: string, store: string, limit: number): Promise<ToolAnswer> {
  const r = await searchApps(phrase, ctx, Math.min(50, Math.max(1, limit)), store);
  const facts: Fact[] = r.apps.map((a, i) => ({
    id: `app:${a.id}@${store}`,
    source: 'iTunes Search API',
    date: ctx.today,
    url: a.url,
    position: i + 1,
    name: a.name,
    developer: a.developer,
    ratings: a.reviews ?? 0,
    rating: a.rating,
    released: a.releasedAt,
    lastVersion: a.lastVersionAt,
    price: a.downloadPrice ? `${a.downloadPrice} ${a.currency}` : 'free download',
    genre: a.genre,
  }));
  return { summary: `"${phrase}" in the ${store.toUpperCase()} store: ${r.total} results, showing ${facts.length} in the API's order.`, facts, limits: ['The Search API order is not guaranteed to match the App Store app.'] };
}

export async function getAppTool(ctx: SourceContext, appId: number, stores: string[]): Promise<ToolAnswer> {
  const facts: Fact[] = [];
  for (const store of stores.slice(0, 4)) {
    const a = (await lookupApps([appId], ctx, store)).get(appId);
    if (!a) {
      facts.push({ id: `app:${appId}@${store}`, source: 'iTunes lookup', date: ctx.today, listed: false });
      continue;
    }
    const t = detectTraits(`${a.name}. ${a.description}`, a.languages ?? []);
    facts.push({
      id: `app:${appId}@${store}`,
      source: 'iTunes lookup',
      date: ctx.today,
      url: a.url,
      listed: true,
      name: a.name,
      developer: a.developer,
      ratings: a.reviews ?? 0,
      rating: a.rating,
      version: a.version,
      lastVersion: a.lastVersionAt,
      released: a.releasedAt,
      languages: a.languages,
      contentRating: a.contentRating,
      genre: a.genre,
      says: (Object.keys(t.has) as TraitKey[]).map((k) => ({ trait: TRAIT_LABEL[k], quote: t.has[k]!.quote })),
      ages: t.ages,
      pricesInDescription: extractPrices(a.description, 4).filter((m) => m.period).map((m) => ({ amount: m.amount, currency: m.currency, period: m.period, quote: m.quote })),
      sellerUrl: a.sellerUrl,
    });
  }
  return { summary: `App ${appId} in ${stores.map((s) => s.toUpperCase()).join(', ')}.`, facts, limits: ['In-app purchase prices are only on App Store web pages, which we do not read (Apple site terms).'] };
}

export async function getReviewsTool(
  ctx: SourceContext,
  o: { appId: number; store: string; pages: number; maxStars: number; contains?: string },
): Promise<ToolAnswer> {
  const pages = Math.min(5, Math.max(1, o.pages));
  const all = [];
  for (let p = 1; p <= pages; p++) {
    if (p > 1) await ctx.sleep(1500);
    const r = await fetchReviews(o.appId, o.store, ctx, p);
    all.push(...r);
    if (r.length < 50) break;
  }
  const needle = o.contains?.toLowerCase();
  const picked = all.filter((r) => r.stars <= o.maxStars && (!needle || `${r.title} ${r.text}`.toLowerCase().includes(needle)));
  const low = all.filter((r) => r.stars <= 3);
  const voice = buildVoice({ apps: [{ id: o.appId, name: String(o.appId) }], samples: [{ appId: o.appId, store: o.store, read: all.length, low }] });
  const byVersion = new Map<string, { read: number; low: number }>();
  for (const r of all) {
    const v = r.version ?? '?';
    const e = byVersion.get(v) ?? { read: 0, low: 0 };
    e.read++;
    if (r.stars <= 3) e.low++;
    byVersion.set(v, e);
  }
  const facts: Fact[] = [
    { id: `reviews:${o.appId}@${o.store}`, source: 'iTunes customer-reviews RSS', date: ctx.today, read: all.length, from: all.map((r) => r.date).sort()[0], to: all.map((r) => r.date).sort().pop(), lowReviews: low.length, themes: voice.themes.map((t) => `${t.label}: ${t.lowReviews}`), byVersion: Object.fromEntries([...byVersion.entries()].slice(0, 12)) },
    ...picked.slice(0, 25).map((r, i) => ({ id: `review:${o.appId}@${o.store}:${r.date}:${i + 1}`, source: 'iTunes customer-reviews RSS', date: r.date, url: r.url, stars: r.stars, version: r.version, title: r.title, text: r.text.slice(0, 400) })),
  ];
  return { summary: `${all.length} most recent reviews of app ${o.appId} (${o.store.toUpperCase()}); ${low.length} with 3 stars or less; showing ${Math.min(25, picked.length)} that match.`, facts, limits: ['The feed serves at most the 500 most recent reviews per store.'] };
}

export async function getChartTool(ctx: SourceContext, store: string, genreId: string, list: ChartList, findIds: number[]): Promise<ToolAnswer> {
  const c = await fetchChart(store, list, genreId, ctx);
  const facts: Fact[] = c.ids.slice(0, 100).map((id, i) => ({ id: `chart:${store}:${genreId}:${list}:${c.date}#${i + 1}`, source: `Apple ${CHART_LABEL[list]} RSS`, date: c.date, url: c.url, rank: i + 1, appId: id, name: c.names?.[i] }));
  const found = findIds.map((id) => ({ id, rank: c.ids.indexOf(id) + 1 || null }));
  return {
    summary: `${CHART_LABEL[list]} in ${c.genreName ?? genreId}, ${store.toUpperCase()}, ${c.date}: ${c.ids.length} apps.${found.length ? ` Asked: ${found.map((f) => `${f.id} ${f.rank ? `#${f.rank}` : 'not in the list'}`).join(', ')}.` : ''}`,
    facts: findIds.length ? facts.filter((f) => findIds.includes(f.appId as number)).concat(facts.slice(0, 10)) : facts.slice(0, 50),
    limits: ['Top grossing is Apple\'s ranking of what earns most in that genre today; it gives no revenue figure.'],
  };
}
