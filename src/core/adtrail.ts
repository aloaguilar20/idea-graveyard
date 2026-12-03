/**
 * How competitors promote themselves (growth-signals G2–G7): ad and attribution tags in their site's HTML,
 * campaign pages and UTM sources in the Wayback index, and keyed sources (Google Ads, YouTube, Podcast Index).
 * Pure. Every signal is an observation with its source and date; nothing here says a channel caused growth.
 */
import { MIN_KNOWN_FOR_RATE } from './baseRate';
import { buildCreators, type Creator } from './creators';
import type { SlimApp } from './appNiche';
import { buildSeries, monthsEnding, type VelocitySample, type VelocitySeries } from './velocity';
import type { IsoDate } from './types';

export type AdTag = 'meta_pixel' | 'tiktok_pixel' | 'google_ads' | 'snap_pixel' | 'pinterest_tag' | 'appsflyer' | 'adjust' | 'branch' | 'gtm';

export const AD_TAG_LABEL: Record<AdTag, string> = {
  meta_pixel: 'Meta pixel (Facebook and Instagram ads)',
  tiktok_pixel: 'TikTok pixel',
  google_ads: 'Google Ads tag',
  snap_pixel: 'Snap pixel',
  pinterest_tag: 'Pinterest tag',
  appsflyer: 'AppsFlyer (install attribution)',
  adjust: 'Adjust (install attribution)',
  branch: 'Branch links (install attribution)',
  gtm: 'Google Tag Manager (can load other tags we cannot see)',
};

// Matched against raw HTML, scripts included. Snippets seen on real sites; see adtrail.test.ts.
const TAGS: Array<[AdTag, RegExp]> = [
  ['meta_pixel', /connect\.facebook\.net\/[\w_-]+\/fbevents\.js|fbq\(\s*['"]init['"]/i],
  ['tiktok_pixel', /analytics\.tiktok\.com\/i18n\/pixel|ttq\.load\(/i],
  ['google_ads', /['"]AW-\d{6,}['"/]|googleadservices\.com\/pagead\/conversion/i],
  ['snap_pixel', /sc-static\.net\/scevent\.min\.js|snaptr\(\s*['"]init/i],
  ['pinterest_tag', /s\.pinimg\.com\/ct\/core\.js|pintrk\(\s*['"]load/i],
  ['appsflyer', /[\w-]+\.onelink\.me\/|websdk\.appsflyer\.com|appsflyer\.com\/(?:smart-script|onelink)/i],
  ['adjust', /\bapp\.adjust\.(?:com|net\.in|io)\/|\/\/adj\.st\//i],
  ['branch', /\/\/[\w-]+\.app\.link\/|\/\/bnc\.lt\/|cdn\.branch\.io\/branch-latest/i],
  ['gtm', /googletagmanager\.com\/gtm\.js|['"]GTM-[A-Z0-9]{4,}['"]/i],
];

export function detectAdTags(html: string): Array<{ tag: AdTag; quote: string }> {
  const out: Array<{ tag: AdTag; quote: string }> = [];
  for (const [tag, re] of TAGS) {
    const m = re.exec(html);
    if (!m) continue;
    const start = Math.max(0, m.index - 30);
    out.push({ tag, quote: html.slice(start, m.index + m[0].length + 30).replace(/\s+/g, ' ').trim() });
  }
  return out;
}

const CAMPAIGN = /^(?:promo|promos|lp|landing|go|offer|offers|deal|deals|ref|referral|refer|invite|ambassadors?|affiliates?|partners?|influencers?|creators?|church|churches|iglesias?|ministry|ministries|podcasts?|gift|gifts|redeem|code|sponsors?|campaign|start|free|trial|special)$/i;

/**
 * Campaign-looking paths and UTM sources from CDX rows [original, timestamp] (G3).
 * First seen = the earliest capture of that path or source.
 */
export function campaignPaths(rows: ReadonlyArray<readonly [string, string]>, host: string): Array<{ kind: 'campaign_page' | 'utm'; label: string; firstSeen: IsoDate; url: string }> {
  const pages = new Map<string, { ts: string; original: string }>();
  const utm = new Map<string, { ts: string; original: string }>();
  for (const [original, ts] of rows) {
    let u: URL;
    try {
      u = new URL(/^https?:/i.test(original) ? original : `https://${original}`);
    } catch {
      continue;
    }
    const seg = u.pathname.split('/').filter(Boolean)[0]?.toLowerCase();
    if (seg && CAMPAIGN.test(seg)) {
      const key = `/${seg}${u.pathname.split('/').filter(Boolean).length > 1 ? '/…' : ''}`;
      const prev = pages.get(key);
      if (!prev || ts < prev.ts) pages.set(key, { ts, original });
    }
    const src = u.searchParams.get('utm_source')?.toLowerCase().slice(0, 40);
    if (src) {
      const medium = u.searchParams.get('utm_medium')?.toLowerCase().slice(0, 30);
      const key = medium ? `${src} / ${medium}` : src;
      const prev = utm.get(key);
      if (!prev || ts < prev.ts) utm.set(key, { ts, original });
    }
  }
  const date = (ts: string) => `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}` as IsoDate;
  const link = (v: { ts: string; original: string }) => `https://web.archive.org/web/${v.ts}/${v.original}`;
  return [
    ...[...pages].sort((a, b) => a[1].ts.localeCompare(b[1].ts)).slice(0, 8).map(([label, v]) => ({ kind: 'campaign_page' as const, label: `${host}${label}`, firstSeen: date(v.ts), url: link(v) })),
    ...[...utm].sort((a, b) => a[1].ts.localeCompare(b[1].ts)).slice(0, 8).map(([label, v]) => ({ kind: 'utm' as const, label: `utm_source ${label}`, firstSeen: date(v.ts), url: link(v) })),
  ];
}

export type SignalSource = 'Idea Graveyard check' | 'Wayback Machine' | 'Google Ads Transparency Center (BigQuery)' | 'YouTube Data API' | 'Podcast Index';

export interface MarketingSignal {
  /** 0 for a site. */
  appId: number;
  /** Set for a site peer; apps are keyed by `app:<appId>`. */
  peerId?: string;
  kind: 'ad_tag' | 'campaign_page' | 'utm' | 'google_ads' | 'youtube' | 'podcast';
  tag?: AdTag;
  label: string;
  /** When it was seen: the check date, the first capture with it, the first time an ad was shown, the publish date. */
  date?: IsoDate;
  /** For tags dated through Wayback: the last yearly capture without it ("not in the capture of …"). */
  notBefore?: IsoDate;
  until?: IsoDate;
  url: string;
  quote?: string;
  source: SignalSource;
  /** Views of a video, ads of an advertiser. */
  count?: number;
  /** Paid placement flagged by YouTube, or "#ad"/"sponsored" in the description. */
  paid?: boolean;
  /** YouTube only: who published it. Older saved cases carry it only in the label ("Mention by X: …"). */
  channel?: string;
  channelId?: string;
  /** YouTube only: published by the app's own channel. */
  own?: boolean;
}

export type GrowthSourceId = 'review_pace' | 'hn_links' | 'ad_tags' | 'wayback_paths' | 'google_ads' | 'youtube' | 'podcast_index';
export interface GrowthCoverage {
  source: GrowthSourceId;
  state: 'checked' | 'failed' | 'skipped';
  reason?: string;
  apps?: number;
}

export interface Growth {
  months: string[];
  store: string;
  /** What the monthly bars count: written App Store reviews, or Hacker News stories linking to the site. */
  unit: 'reviews' | 'hn_links';
  apps: Array<VelocitySeries & { id: string; name: string; url: string; launchedYear?: string; ratings: number; signals: MarketingSignal[] }>;
  counts: { apps: number; rising: number; withAdTags: number; withGoogleAds: number; withYoutube: number; withPodcast: number; withCreators: number };
  /** YouTube channels that published about these apps, independent ones first. */
  creators: Creator[];
  coverage: GrowthCoverage[];
  notes: string[];
}

const keyOf = (x: { appId: number; peerId?: string }) => x.peerId ?? `app:${x.appId}`;

export function buildGrowth(input: { velocity: readonly VelocitySample[]; signals: readonly MarketingSignal[]; apps: Readonly<Record<string, SlimApp>>; sites?: Readonly<Record<string, { name: string; url: string; launchedAt?: IsoDate }>>; coverage: readonly GrowthCoverage[]; today: IsoDate }): Growth | undefined {
  if (!input.velocity.length && !input.signals.length) return undefined;
  const ids = [...new Set([...input.velocity.map(keyOf), ...input.signals.map(keyOf)])];
  const unit = input.velocity.some((v) => v.unit === 'hn_links') && !input.velocity.some((v) => (v.unit ?? 'reviews') === 'reviews') ? 'hn_links' : 'reviews';
  const apps = ids
    .map((id) => {
      const slim = input.apps[id];
      const site = input.sites?.[id];
      const v = input.velocity.find((x) => keyOf(x) === id);
      const appId = v?.appId ?? input.signals.find((s) => keyOf(s) === id)?.appId ?? 0;
      const series: VelocitySeries = v ? buildSeries(v, input.today) : { appId, store: '', counts: [], last3: null, prev6: null, rising: false, url: '' };
      const signals = input.signals.filter((s) => keyOf(s) === id).sort((a, b) => (a.date ?? '9').localeCompare(b.date ?? '9'));
      return { ...series, id, name: slim?.name ?? site?.name ?? (appId ? `App ${appId}` : id), url: slim?.url ?? site?.url ?? series.url, launchedYear: (slim?.releasedAt ?? site?.launchedAt)?.slice(0, 4), ratings: Math.max(slim?.reviews ?? 0, ...Object.values(slim?.byStore ?? {}).map((x) => x.ratings ?? 0)), signals };
    })
    .sort((a, b) => Number(b.rising) - Number(a.rising) || (b.last3 ?? -1) - (a.last3 ?? -1) || a.appId - b.appId || a.id.localeCompare(b.id));
  const has = (k: MarketingSignal['kind']) => apps.filter((a) => a.signals.some((s) => s.kind === k)).length;
  const notes = [
    unit === 'hn_links'
      ? 'Pace counts Hacker News stories that link to each site, per month (Algolia HN search). It measures attention among HN readers, not users, downloads or revenue.'
      : 'Review pace counts written reviews in the App Store feed of the main store (at most 500 per app); ratings without text and downloads are not in it. Hatched months are older than what the feed returns.',
    `Signals are what we saw, with their dates. Seeing a tag or a campaign near a rise in ${unit === 'hn_links' ? 'stories' : 'reviews'} does not mean it caused the rise.`,
  ];
  if (input.coverage.some((c) => c.source === 'google_ads' && c.state === 'checked')) notes.push('Google Ads data covers ads shown in the European Economic Area and Turkey only.');
  if (apps.length < MIN_KNOWN_FOR_RATE) notes.push(`Fewer than 8 ${unit === 'hn_links' ? 'products' : 'apps'}: read the counts as cases, not as a pattern.`);
  const creators = buildCreators(apps);
  const covered = new Set(creators.filter((c) => !c.ownOf).flatMap((c) => c.apps.map((a) => a.id)));
  return {
    months: monthsEnding(input.today),
    store: input.velocity[0]?.store ?? 'us',
    unit,
    apps,
    counts: { apps: apps.length, rising: apps.filter((a) => a.rising).length, withAdTags: apps.filter((a) => a.signals.some((s) => s.kind === 'ad_tag' && s.tag !== 'gtm')).length, withGoogleAds: has('google_ads'), withYoutube: has('youtube'), withPodcast: has('podcast'), withCreators: covered.size },
    creators,
    coverage: [...input.coverage],
    notes,
  };
}
