/**
 * YouTube Data API v3 (growth-signals G5). Needs an API key, sent in the X-goog-api-key header so it never
 * enters a URL (responses are cached by URL). One search (100 quota units) and one videos call (1 unit) per app.
 */
import { toIsoDate } from '../core/dates';
import type { IsoDate } from '../core/types';
import { getJson, type SourceContext } from './context';

export interface VideoMention {
  id: string;
  title: string;
  channel: string;
  channelId?: string;
  publishedAt: IsoDate;
  views?: number;
  /** YouTube's own paid-placement flag, or "#ad", "sponsored", "patrocinado" in the description. */
  paid: boolean;
  /** Published by the app's own channel (content it makes), not a third-party mention. */
  own: boolean;
  url: string;
  /** Title and description, for the relevance checks; dropped before returning. */
  text?: string;
  quote: string;
}

const PAID_WORDS = /#ad\b|#sponsored|\bsponsored by\b|\bpaid partnership\b|#publicidad|\bpatrocinad[oa]\b|#patrocinado|\bcolaboraci[oó]n pagada\b/i;

/** The distinctive part of an app name: "Superbook Kids Bible" stays, "Bible App for Kids: Stories" → "bible app for kids". */
export const coreName = (name: string) => {
  const head = name.split(/\s[-–:|]\s|:\s/)[0].trim().toLowerCase();
  // "Sam: Bible Bedtime Stories" → "sam" alone finds "The Sam Acho Podcast" (Nov 12): keep the full name then.
  return head.length >= 5 ? head : name.toLowerCase().replace(/[:|–-]+/g, ' ').replace(/\s+/g, ' ').trim();
};

const GENERIC = new Set(['bible', 'kids', 'kid', 'children', 'stories', 'story', 'app', 'apps', 'the', 'my', 'for', 'biblia', 'niños', 'cuentos', 'family', 'christian', 'jesus', 'god']);

/** The brand word: "Superbook Kids Bible" → "superbook". Undefined when the first word is generic ("Bible App for Kids"). */
export const brandWord = (name: string) => {
  const w = coreName(name).split(/\s+/)[0]?.replace(/[^\p{L}\p{N}]/gu, '');
  return w && w.length >= 5 && !GENERIC.has(w) ? w : undefined;
};

/**
 * A brand-only match must also carry another word of the app's name ("kids", "bible"):
 * "superbook" alone also finds Las Vegas sportsbooks (Podcast Index, Nov 12).
 */
export function inContext(text: string, appName: string): boolean {
  const brand = brandWord(appName);
  const others = appName.toLowerCase().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter((w) => w.length >= 3 && w !== brand);
  const t = text.toLowerCase();
  return !others.length || others.some((w) => t.includes(w));
}

/**
 * Is this text about this app? (Nov 12 review of the Biblicuentos case.)
 * - One-word names ("WindowSeat") also need another word of the app's name: "windowseat" alone found DIY benches.
 * - Generic names ("Bible App for Kids") need the developer's name or a link to the app's id: the phrase alone
 *   found any kids' Bible video.
 */
export function aboutApp(text: string, app: { name: string; developer?: string; appId?: number }): boolean {
  const t = text.toLowerCase();
  if (!brandWord(app.name)) {
    const dev = app.developer?.toLowerCase().replace(/[,.]?\s+(inc|llc|ltd)\.?$/, '').trim();
    return Boolean((dev && dev.length >= 4 && t.includes(dev)) || (app.appId && t.includes(`id${app.appId}`)));
  }
  if (/\s/.test(coreName(app.name))) return true;
  // One word: at least two more words of the name ("kids" and "bible"), so "#windowseat … mini stories" is out.
  const brand = brandWord(app.name);
  const others = app.name.toLowerCase().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter((w) => w.length >= 3 && w !== brand);
  return others.filter((w) => t.includes(w)).length >= Math.min(2, others.length);
}

/** Full name first; if nothing names it, the brand word alone (Superbook's videos say "Superbook", Nov 11). */
export async function searchVideos(appName: string, since: IsoDate, key: string, ctx: SourceContext, max = 10, app: { developer?: string; appId?: number } = {}): Promise<VideoMention[]> {
  const keep = (vs: VideoMention[]) => vs.filter((v) => aboutApp(`${v.title}\n${v.text ?? v.quote}\n${v.channel}`, { name: appName, ...app })).map(({ text: _t, ...v }) => v);
  const full = keep(await searchVideosFor(coreName(appName), appName, since, key, ctx, max));
  const brand = brandWord(appName);
  if (full.length || !brand || brand === coreName(appName)) return full;
  return keep(await searchVideosFor(brand, appName, since, key, ctx, max)).filter((v) => inContext(`${v.title} ${v.quote}`, appName));
}

async function searchVideosFor(q: string, appName: string, since: IsoDate, key: string, ctx: SourceContext, max: number): Promise<VideoMention[]> {
  const headers = { 'X-goog-api-key': key };
  const search = await getJson<{ items?: Array<{ id?: { videoId?: string } }> }>(
    ctx,
    'youtube',
    `https://www.googleapis.com/youtube/v3/search?part=id&type=video&maxResults=${max}&publishedAfter=${since}T00:00:00Z&q=${encodeURIComponent(`"${q}"`)}`,
    headers,
  );
  const ids = (search.items ?? []).map((i) => i.id?.videoId).filter((x): x is string => Boolean(x));
  if (!ids.length) return [];
  const videos = await getJson<{ items?: Array<{ id: string; snippet?: { title?: string; description?: string; channelTitle?: string; channelId?: string; publishedAt?: string }; statistics?: { viewCount?: string }; paidProductPlacementDetails?: { hasPaidProductPlacement?: boolean } }> }>(
    ctx,
    'youtube',
    `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,paidProductPlacementDetails&id=${ids.join(',')}`,
    headers,
  );
  const out: VideoMention[] = [];
  for (const v of videos.items ?? []) {
    const title = v.snippet?.title ?? '';
    const desc = v.snippet?.description ?? '';
    // Only videos that name the app: a search for "bible app for kids" also returns any kids' Bible video.
    const at = `${title}\n${desc}`.toLowerCase().indexOf(q);
    const publishedAt = v.snippet?.publishedAt ? toIsoDate(v.snippet.publishedAt) : undefined;
    if (at < 0 || !publishedAt) continue;
    const text = `${title}\n${desc}`;
    out.push({
      id: v.id,
      title: title.slice(0, 160),
      channel: (v.snippet?.channelTitle ?? '').slice(0, 80),
      channelId: v.snippet?.channelId,
      publishedAt,
      views: v.statistics?.viewCount ? Number(v.statistics.viewCount) : undefined,
      paid: Boolean(v.paidProductPlacementDetails?.hasPaidProductPlacement) || PAID_WORDS.test(desc),
      own: (brandWord(appName) ?? q).split(/\s+/).every((w) => (v.snippet?.channelTitle ?? '').toLowerCase().includes(w)),
      url: `https://www.youtube.com/watch?v=${v.id}`,
      quote: text.slice(Math.max(0, at - 40), at + q.length + 60).replace(/\s+/g, ' ').trim(),
      text: text.slice(0, 5000),
    });
  }
  return out;
}
