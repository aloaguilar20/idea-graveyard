/**
 * Growth sources that need a key (growth-signals G4–G6): YouTube, Podcast Index and Google Ads (BigQuery).
 * Used by the CLI only (`dig`, `growth`); the keys stay in .env. A source without its key is "skipped".
 */
import type { GrowthCoverage, MarketingSignal } from '../core/adtrail';
import type { IsoDate } from '../core/types';
import type { SourceContext } from '../sources/context';
import { advertiserAds, advertiserKey } from '../sources/googleads';
import { searchEpisodes } from '../sources/podcastindex';
import { brandWord, searchVideos } from '../sources/youtube';

export interface GrowthKeys {
  youtubeKey?: string;
  podcastIndex?: { key: string; secret: string };
  bigQuery?: { project: string; token: string; maxGb: number };
}

export interface GrowthTarget {
  appId: number;
  name: string;
  developer: string;
}

const msg = (e: unknown) => ((e as Error)?.message ?? 'error').slice(0, 160);

export async function keyedGrowth(targets: readonly GrowthTarget[], keys: GrowthKeys, ctx: SourceContext, log: (line: string) => void = () => undefined): Promise<{ signals: MarketingSignal[]; coverage: GrowthCoverage[] }> {
  const since = new Date(Date.parse(ctx.today) - 730 * 86_400_000).toISOString().slice(0, 10) as IsoDate;
  const signals: MarketingSignal[] = [];
  const coverage: GrowthCoverage[] = [];

  if (!keys.youtubeKey) coverage.push({ source: 'youtube', state: 'skipped', reason: 'no YOUTUBE_API_KEY' });
  else {
    let failed: string | undefined;
    for (const t of targets) {
      try {
        const vids = await searchVideos(t.name, since, keys.youtubeKey, ctx, 25, { developer: t.developer, appId: t.appId });
        log(`  youtube ${t.name}: ${vids.length} videos`);
        for (const v of vids) signals.push({ appId: t.appId, kind: 'youtube', label: `${v.own ? 'Own channel' : `Mention by ${v.channel}`}: ${v.title}`, date: v.publishedAt, url: v.url, quote: v.quote, count: v.views, paid: v.paid, channel: v.channel, channelId: v.channelId, own: v.own, source: 'YouTube Data API' });
      } catch (e) {
        failed = msg(e);
        if (/40[13]|quota/i.test(failed)) break;
      }
    }
    coverage.push(failed ? { source: 'youtube', state: 'failed', reason: failed } : { source: 'youtube', state: 'checked', apps: targets.length });
  }

  if (!keys.podcastIndex) coverage.push({ source: 'podcast_index', state: 'skipped', reason: 'no PODCASTINDEX_KEY / PODCASTINDEX_SECRET' });
  else {
    let failed: string | undefined;
    for (const t of targets) {
      try {
        const eps = await searchEpisodes(t.name, since, keys.podcastIndex, ctx, 20, { developer: t.developer, appId: t.appId });
        log(`  podcasts ${t.name}: ${eps.length} episodes`);
        for (const p of eps.slice(0, 8)) signals.push({ appId: t.appId, kind: 'podcast', label: `${p.feed}: ${p.title}`, date: p.publishedAt, url: p.url, quote: p.quote, source: 'Podcast Index' });
        await ctx.sleep(1000);
      } catch (e) {
        failed = msg(e);
        if (/40[13]/.test(failed)) break;
      }
    }
    coverage.push(failed ? { source: 'podcast_index', state: 'failed', reason: failed } : { source: 'podcast_index', state: 'checked', apps: targets.length });
  }

  if (!keys.bigQuery) coverage.push({ source: 'google_ads', state: 'skipped', reason: 'no GOOGLE_APPLICATION_CREDENTIALS' });
  else {
    try {
      const { results, scannedGb } = await advertiserAds(targets.map((t) => t.developer), keys.bigQuery, ctx);
      log(`  google ads: ${results.length} advertisers, ${scannedGb.toFixed(1)} GB scanned`);
      for (const r of results) {
        for (const t of targets.filter((x) => advertiserKey(x.developer) === r.matched)) {
          signals.push({ appId: t.appId, kind: 'google_ads', label: `${r.ads} Google ads by ${r.name}${r.formats.length ? ` (${r.formats.join(', ').toLowerCase()})` : ''}${r.regions.length ? ` · ${r.regions.slice(0, 6).join(', ')}` : ''}`, date: r.firstShown, until: r.lastShown, url: r.url, count: r.ads, source: 'Google Ads Transparency Center (BigQuery)' });
        }
      }
      coverage.push({ source: 'google_ads', state: 'checked', apps: targets.length, reason: `${scannedGb.toFixed(1)} GB scanned` });
    } catch (e) {
      coverage.push({ source: 'google_ads', state: 'failed', reason: msg(e) });
    }
  }
  // A generic name ("Bible App for Kids") also matches videos about another app ("CBN's Superbook launches new free
  // Bible app for kids", Nov 12): a mention that names another target's brand and not this app's goes to nobody.
  const brands = new Map(targets.map((t) => [t.appId, brandWord(t.name)]));
  const kept = signals.filter((s) => {
    if (s.kind !== 'youtube' && s.kind !== 'podcast') return true;
    const text = `${s.label} ${s.quote ?? ''}`.toLowerCase();
    const mine = brands.get(s.appId);
    if (mine && text.includes(mine)) return true;
    return ![...brands].some(([id, b]) => id !== s.appId && b && text.includes(b));
  });
  return { signals: kept, coverage };
}
