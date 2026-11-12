import { hostOf, registrableDomain } from '../core/hosts';
import { summarizePrices, type PriceMention, type PricingModel } from '../core/prices';
import type { AiClient } from '../ai/client';
import type { CostMeter } from '../ai/meter';
import { extractPricesWithAi } from '../ai/prices';
import type { AppRecord } from './itunes';
import { isPageRead, type createPageReader, type PageRead } from './page';

/** Result of the price-discovery chain for one peer (REQUIREMENTS R22.1b). */
export interface PriceFinding {
  model: PricingModel;
  entry?: PriceMention;
  mentions: PriceMention[];
  /** Where the entry price was found. */
  source?: { url: string; via: 'live' | 'wayback' | 'app_store_description'; step: string; by?: 'patterns' | 'ai' };
  /** Every place we looked, in order, with the outcome. For Coverage (R22.8). */
  tried: Array<{ step: string; url: string; outcome: string }>;
  status: 'found' | 'free_only' | 'not_public';
}

type Reader = ReturnType<typeof createPageReader>;
export type AiDeps = { client: AiClient; meter: CostMeter } | null;

/** R22.1b step 4: when patterns found no plan, let the model locate one in the text we already read. */
async function aiStep(texts: Array<{ text: string; url: string; via: 'live' | 'wayback' | 'app_store_description' }>, ai: AiDeps, tried: PriceFinding['tried']): Promise<Pick<PriceFinding, 'entry' | 'mentions' | 'source' | 'model'> | null> {
  if (!ai || texts.length === 0) return null;
  try {
    const joined = texts.map((t) => t.text).join(' \n ');
    const { mentions, rejected } = await extractPricesWithAi(joined, ai.client, ai.meter);
    tried.push({ step: 'ai', url: texts[0].url, outcome: mentions.length ? `${mentions.length} plans (${rejected} rejected)` : `no plans (${rejected} rejected)` });
    if (!mentions.length) return null;
    const recurring = mentions.filter((m) => m.period && m.period !== 'one_time');
    const entry = [...(recurring.length ? recurring : mentions)].sort((a, b) => a.amount - b.amount)[0];
    const where = texts.find((t) => t.text.toLowerCase().includes(entry.quote.toLowerCase().slice(0, 20))) ?? texts[0];
    return { entry, mentions, model: recurring.length ? 'subscription' : 'paid', source: { url: where.url, via: where.via, step: 'ai', by: 'ai' } };
  } catch (e) {
    tried.push({ step: 'ai', url: texts[0].url, outcome: (e as Error).message.slice(0, 80) });
    return null;
  }
}

const PRICING_LINK = /(pric|plans?\b|premium|subscri|upgrade|membership)/i;

/** Same-site links that look like a pricing or plans page, at most 2. */
export function pricingLinks(page: Pick<PageRead, 'url' | 'links'>): string[] {
  const home = hostOf(page.url);
  const out: string[] = [];
  for (const l of page.links) {
    const h = hostOf(l.href);
    if (!h || !home || registrableDomain(h) !== registrableDomain(home)) continue;
    if (PRICING_LINK.test(l.href) || PRICING_LINK.test(l.label)) {
      const clean = l.href.split('#')[0];
      if (clean !== page.url.split('#')[0] && !out.includes(clean)) out.push(clean);
    }
  }
  return out.slice(0, 2);
}

function finding(base: Omit<PriceFinding, 'status'>): PriceFinding {
  const status = base.entry ? 'found' : base.model === 'free' ? 'free_only' : 'not_public';
  return { ...base, status };
}

/** Site peers: home page, then its pricing link(s), then /pricing. Live first, Wayback as fallback. */
export async function findSitePrice(
  homeUrl: string,
  reader: Reader,
  opts: { appDownloadPrice?: number; inAppMentioned?: boolean } = {},
  ai: AiDeps = null,
  extraTexts: Array<{ text: string; url: string; via: 'live' | 'wayback' | 'app_store_description' }> = [],
): Promise<PriceFinding> {
  const tried: PriceFinding['tried'] = [];
  const texts = [...extraTexts];
  let lastModel: PricingModel = 'unknown';
  let lastMentions: PriceMention[] = [];

  const attempt = async (step: string, url: string): Promise<PriceFinding | PageRead | null> => {
    const r = await reader.read(url);
    if (!isPageRead(r)) {
      tried.push({ step, url, outcome: r.reason + (r.status ? ` ${r.status}` : '') });
      return null;
    }
    texts.push({ text: r.text, url: r.url, via: r.via });
    const s = summarizePrices(r.text, opts);
    tried.push({ step, url, outcome: s.entry ? `price ${s.entry.amount} ${s.entry.currency}` : `no price (${r.via})` });
    if (s.model !== 'unknown') lastModel = s.model;
    if (s.mentions.length) lastMentions = s.mentions;
    if (s.entry) {
      return finding({ model: s.model, entry: s.entry, mentions: s.mentions.slice(0, 6), source: { url: r.url, via: r.via, step, by: 'patterns' }, tried });
    }
    return r;
  };

  const home = await attempt('home', homeUrl);
  if (home && 'tried' in home) return home;
  const steps = (home ? pricingLinks(home) : []).map((url) => ({ step: 'pricing_link', url }));
  const fallback = new URL('/pricing', homeUrl).toString();
  if (!steps.some((s) => s.url === fallback)) steps.push({ step: 'pricing_path', url: fallback });
  for (const { step, url } of steps) {
    const r = await attempt(step, url);
    if (r && 'tried' in r) return r;
  }
  const viaAi = await aiStep(texts, ai, tried);
  if (viaAi) {
    // lastModel is assigned inside attempt(); TypeScript can't see that, so widen it explicitly.
    const seen = lastModel as PricingModel;
    const model = opts.appDownloadPrice === 0 ? 'in_app_purchases' : seen === 'freemium' || seen === 'free' ? 'freemium' : viaAi.model;
    return finding({ ...viaAi, model, mentions: viaAi.mentions.slice(0, 6), tried });
  }
  return finding({ model: lastModel, mentions: lastMentions.slice(0, 6), tried });
}

/** App peers: App Store description first, then the developer site (sellerUrl). */
export async function findAppPrice(app: AppRecord, reader: Reader, ai: AiDeps = null): Promise<PriceFinding> {
  const inAppMentioned = /\bin-app\b|\bsubscription\b|\bpremium\b/i.test(app.description);
  const d = summarizePrices(app.description, { appDownloadPrice: app.downloadPrice, inAppMentioned });
  const tried: PriceFinding['tried'] = [{ step: 'app_description', url: app.url, outcome: d.entry ? `price ${d.entry.amount} ${d.entry.currency}` : 'no price' }];
  if (d.entry) {
    return finding({ model: d.model === 'paid' && app.downloadPrice === 0 ? 'in_app_purchases' : d.model, entry: d.entry, mentions: d.mentions.slice(0, 6), source: { url: app.url, via: 'app_store_description', step: 'app_description', by: 'patterns' }, tried });
  }
  const seller = app.sellerUrl;
  const sellerHost = seller ? hostOf(seller) : null;
  if (!seller || !sellerHost || sellerHost.endsWith('apple.com')) {
    tried.push({ step: 'developer_site', url: seller ?? '', outcome: 'no developer site' });
    const viaAi = await aiStep([{ text: app.description, url: app.url, via: 'app_store_description' }], ai, tried);
    if (viaAi) return finding({ ...viaAi, model: app.downloadPrice === 0 ? 'in_app_purchases' : viaAi.model, tried });
    return finding({ model: d.model, mentions: d.mentions, tried });
  }
  const site = await findSitePrice(seller, reader, { appDownloadPrice: app.downloadPrice, inAppMentioned }, ai, [{ text: app.description, url: app.url, via: 'app_store_description' }]);
  return { ...site, tried: [...tried, ...site.tried], model: site.entry && app.downloadPrice === 0 && site.model === 'paid' ? 'in_app_purchases' : site.entry ? site.model : d.model };
}
