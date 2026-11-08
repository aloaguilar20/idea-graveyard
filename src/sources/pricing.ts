import { hostOf, registrableDomain } from '../core/hosts';
import { summarizePrices, type PriceMention, type PricingModel } from '../core/prices';
import type { AppRecord } from './itunes';
import { isPageRead, type createPageReader, type PageRead } from './page';

/** Result of the price-discovery chain for one peer (REQUIREMENTS R22.1b). */
export interface PriceFinding {
  model: PricingModel;
  entry?: PriceMention;
  mentions: PriceMention[];
  /** Where the entry price was found. */
  source?: { url: string; via: 'live' | 'wayback' | 'app_store_description'; step: string };
  /** Every place we looked, in order, with the outcome. For Coverage (R22.8). */
  tried: Array<{ step: string; url: string; outcome: string }>;
  status: 'found' | 'free_only' | 'not_public';
}

type Reader = ReturnType<typeof createPageReader>;

const PRICING_LINK = /(pric|plans?\b|premium|subscri|upgrade|membership)/i;

function pricingLinks(page: PageRead): string[] {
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
export async function findSitePrice(homeUrl: string, reader: Reader, opts: { appDownloadPrice?: number; inAppMentioned?: boolean } = {}): Promise<PriceFinding> {
  const tried: PriceFinding['tried'] = [];
  let lastModel: PricingModel = 'unknown';
  let lastMentions: PriceMention[] = [];

  const attempt = async (step: string, url: string): Promise<PriceFinding | PageRead | null> => {
    const r = await reader.read(url);
    if (!isPageRead(r)) {
      tried.push({ step, url, outcome: r.reason + (r.status ? ` ${r.status}` : '') });
      return null;
    }
    const s = summarizePrices(r.text, opts);
    tried.push({ step, url, outcome: s.entry ? `price ${s.entry.amount} ${s.entry.currency}` : `no price (${r.via})` });
    if (s.model !== 'unknown') lastModel = s.model;
    if (s.mentions.length) lastMentions = s.mentions;
    if (s.entry) {
      return finding({ model: s.model, entry: s.entry, mentions: s.mentions.slice(0, 6), source: { url: r.url, via: r.via, step }, tried });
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
  return finding({ model: lastModel, mentions: lastMentions.slice(0, 6), tried });
}

/** App peers: App Store description first, then the developer site (sellerUrl). */
export async function findAppPrice(app: AppRecord, reader: Reader): Promise<PriceFinding> {
  const inAppMentioned = /\bin-app\b|\bsubscription\b|\bpremium\b/i.test(app.description);
  const d = summarizePrices(app.description, { appDownloadPrice: app.downloadPrice, inAppMentioned });
  const tried: PriceFinding['tried'] = [{ step: 'app_description', url: app.url, outcome: d.entry ? `price ${d.entry.amount} ${d.entry.currency}` : 'no price' }];
  if (d.entry) {
    return finding({ model: d.model === 'paid' && app.downloadPrice === 0 ? 'in_app_purchases' : d.model, entry: d.entry, mentions: d.mentions.slice(0, 6), source: { url: app.url, via: 'app_store_description', step: 'app_description' }, tried });
  }
  const seller = app.sellerUrl;
  const sellerHost = seller ? hostOf(seller) : null;
  if (!seller || !sellerHost || sellerHost.endsWith('apple.com')) {
    tried.push({ step: 'developer_site', url: seller ?? '', outcome: 'no developer site' });
    return finding({ model: d.model, mentions: d.mentions, tried });
  }
  const site = await findSitePrice(seller, reader, { appDownloadPrice: app.downloadPrice, inAppMentioned });
  return { ...site, tried: [...tried, ...site.tried], model: site.entry && app.downloadPrice === 0 && site.model === 'paid' ? 'in_app_purchases' : site.entry ? site.model : d.model };
}
