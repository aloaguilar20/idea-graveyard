/**
 * Who covers the top apps on YouTube: the videos we already have, grouped by channel. Pure.
 * One channel can mention several apps; that is the useful part for a founder looking for collaborators.
 * Views and paid flags are what YouTube reports; nothing here says a video drove installs.
 */
import type { MarketingSignal } from './adtrail';
import type { IsoDate } from './types';

export interface CreatorVideo {
  title: string;
  url: string;
  date?: IsoDate;
  views?: number;
  paid: boolean;
  appId: string;
}

export interface Creator {
  key: string;
  name: string;
  /** The channel page when we have its id; else its most-viewed video. */
  url: string;
  /** Set when this is an app's own channel: that app's id. */
  ownOf?: string;
  apps: Array<{ id: string; name: string; videos: number }>;
  videos: CreatorVideo[];
  views: number;
  paid: number;
  first?: IsoDate;
  last?: IsoDate;
}

interface AppSignals {
  id: string;
  name: string;
  signals: readonly MarketingSignal[];
}

const OWN = /^Own channel: /;
const MENTION = /^Mention by (.+?): /;

/** Channel, ownership and title, from the fields or (older saved cases) from the label. */
export function videoParts(s: MarketingSignal): { channel?: string; own: boolean; title: string } {
  const own = s.own ?? OWN.test(s.label);
  const fromLabel = s.label.match(MENTION)?.[1];
  const title = s.label.replace(OWN, '').replace(s.channel && !own ? `Mention by ${s.channel}: ` : MENTION, '');
  return { channel: s.channel || fromLabel, own, title };
}

export function buildCreators(apps: readonly AppSignals[]): Creator[] {
  const by = new Map<string, Creator>();
  for (const a of apps) {
    for (const s of a.signals) {
      if (s.kind !== 'youtube') continue;
      const p = videoParts(s);
      // An own channel without a stored name (older cases) is still one creator per app.
      const name = p.channel ?? `${a.name} (own channel)`;
      const key = s.channelId ? `yt:${s.channelId}` : p.channel ? `name:${p.channel.toLowerCase().trim()}` : `own:${a.id}`;
      const c = by.get(key) ?? { key, name, url: s.channelId ? `https://www.youtube.com/channel/${s.channelId}` : '', apps: [], videos: [], views: 0, paid: 0 };
      if (p.own && !c.ownOf) c.ownOf = a.id;
      const row = c.apps.find((x) => x.id === a.id);
      if (row) row.videos++;
      else c.apps.push({ id: a.id, name: a.name, videos: 1 });
      by.set(key, c);
      // One video about two apps counts once for the channel (views, paid), and once for each app.
      if (c.videos.some((v) => v.url === s.url)) continue;
      c.videos.push({ title: p.title, url: s.url, date: s.date, views: s.count, paid: Boolean(s.paid), appId: a.id });
      c.views += s.count ?? 0;
      c.paid += Number(Boolean(s.paid));
      if (s.date && (!c.first || s.date < c.first)) c.first = s.date;
      if (s.date && (!c.last || s.date > c.last)) c.last = s.date;
    }
  }
  const out = [...by.values()].map((c) => {
    const videos = [...c.videos].sort((x, y) => (y.views ?? 0) - (x.views ?? 0) || (y.date ?? '').localeCompare(x.date ?? ''));
    return { ...c, videos, url: c.url || videos[0].url, apps: [...c.apps].sort((x, y) => y.videos - x.videos) };
  });
  // Independent channels first (the ones a founder can reach), then by how many apps they cover and their reach.
  return out.sort((x, y) => Number(Boolean(x.ownOf)) - Number(Boolean(y.ownOf)) || y.apps.length - x.apps.length || y.views - x.views || x.name.localeCompare(y.name));
}
