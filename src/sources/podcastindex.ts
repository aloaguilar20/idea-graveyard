/**
 * Podcast Index API (growth-signals G6). Free key and secret; every request is signed with
 * SHA-1(key + secret + unix time). The headers carry the credentials, never the URL.
 */
import type { IsoDate } from '../core/types';
import { getJson, type SourceContext } from './context';
import { aboutApp, brandWord, coreName, inContext } from './youtube';

export interface PodcastMention {
  id: number;
  /** Title and description, for the context check; dropped before returning. */
  text?: string;
  title: string;
  feed: string;
  publishedAt: IsoDate;
  url: string;
  quote: string;
}

async function sha1Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function podcastHeaders(key: string, secret: string, nowMs: number): Promise<Record<string, string>> {
  const date = String(Math.floor(nowMs / 1000));
  return { 'X-Auth-Key': key, 'X-Auth-Date': date, Authorization: await sha1Hex(key + secret + date) };
}

/** Episodes whose title or description names the app (search/byperson searches episode text with fulltext). */
export async function searchEpisodes(appName: string, since: IsoDate, auth: { key: string; secret: string }, ctx: SourceContext, max = 20, app: { developer?: string; appId?: number } = {}): Promise<PodcastMention[]> {
  const full = (await searchFor(coreName(appName), since, auth, ctx, max)).filter((e) => aboutApp(`${e.title} ${e.text ?? ''}`, { name: appName, ...app }));
  const brand = brandWord(appName);
  const found = full.length || !brand || brand === coreName(appName) ? full : (await searchFor(brand, since, auth, ctx, max)).filter((e) => inContext(`${e.title} ${e.text}`, appName));
  // The same episode is often syndicated on a network feed too ("LifeAudio: Praying Christian Women - 504 …").
  const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return found
    .filter((e, i) => !found.some((x, j) => j !== i && norm(x.title).length < norm(e.title).length && norm(e.title).endsWith(norm(x.title))))
    .map(({ text: _text, ...e }) => e);
}

async function searchFor(q: string, since: IsoDate, auth: { key: string; secret: string }, ctx: SourceContext, max: number): Promise<PodcastMention[]> {
  const data = await getJson<{ items?: Array<{ id: number; title?: string; description?: string; feedTitle?: string; feedId?: number; datePublished?: number }> }>(
    ctx,
    'podcast_index',
    `https://api.podcastindex.org/api/1.0/search/byperson?q=${encodeURIComponent(q)}&fulltext&max=${max}`,
    await podcastHeaders(auth.key, auth.secret, Date.now()),
  );
  const out: PodcastMention[] = [];
  for (const e of data.items ?? []) {
    const text = `${e.title ?? ''}\n${(e.description ?? '').replace(/<[^>]+>/g, ' ')}`;
    const at = text.toLowerCase().indexOf(q);
    if (at < 0 || !e.datePublished) continue;
    const publishedAt = new Date(e.datePublished * 1000).toISOString().slice(0, 10) as IsoDate;
    if (publishedAt < since) continue;
    out.push({
      id: e.id,
      title: (e.title ?? '').slice(0, 160),
      feed: (e.feedTitle ?? '').slice(0, 80),
      publishedAt,
      url: `https://podcastindex.org/podcast/${e.feedId}?episode=${e.id}`,
      quote: text.slice(Math.max(0, at - 50), at + q.length + 70).replace(/\s+/g, ' ').trim(),
      text: text.slice(0, 3000),
    });
  }
  return out;
}
