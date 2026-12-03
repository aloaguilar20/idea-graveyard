/**
 * Moves from "How they grow" (growth-signals G7): promotion habits the top apps show, turned into small
 * tests. Pure. Each move counts the apps that show the habit, links them, and says whether those apps are
 * rising in reviews, so a habit is never presented as the reason for growth.
 */
import type { Growth, MarketingSignal } from './adtrail';
import type { Move, Supporter } from './benchmark';
import { videoParts } from './creators';

const ownChannel = (s: MarketingSignal) => s.kind === 'youtube' && videoParts(s).own;
const adTag = (s: MarketingSignal) => s.kind === 'ad_tag' && s.tag !== 'gtm';
const podcast = (s: MarketingSignal) => s.kind === 'podcast';
const churches = (s: MarketingSignal) => s.kind === 'campaign_page' && /church|iglesia|ministr/i.test(s.label);

const fmtViews = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));
const month = (d?: string) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : '');

export interface GrowthMoveInput {
  growth: Growth;
  /** Your product's own words (page, deck), to say whether you already do it. */
  you?: { label: string; text: string };
}

export function growthMoves({ growth: g, you }: GrowthMoveInput): Move[] {
  const moves: Move[] = [];
  // Web products (no App Store): the bars count Hacker News links, and the only habit read is ad tags.
  const web = g.unit === 'hn_links';
  const of = `of the ${g.counts.apps} top ${web ? 'products' : 'apps'}`;
  const pace = (ids: string[]) => {
    const rising = g.apps.filter((a) => ids.includes(a.id) && a.rising).length;
    const what = web ? 'linked more often on Hacker News' : 'rising in reviews';
    return rising ? ` ${rising} of them ${rising === 1 ? 'is' : 'are'} ${what}.` : ` None of them is ${what} right now, so read it as a habit, not a result.`;
  };
  const supporters = (test: (s: MarketingSignal) => boolean, max = 4): Supporter[] =>
    g.apps.flatMap((a) =>
      a.signals
        .filter(test)
        .sort((x, y) => (y.count ?? 0) - (x.count ?? 0))
        .slice(0, 2)
        .map((s) => ({ peerId: a.id, url: s.url, note: `${s.label}${s.date ? `, ${month(s.date)}` : ''}${s.count && s.kind === 'youtube' ? `, ${fmtViews(s.count)} views` : ''}` })),
    ).slice(0, max);
  const said = (re: RegExp) => (you ? (re.test(you.text) ? { status: 'yes' as const, note: `${you.label} already mentions it.` } : { status: 'no' as const, note: `${you.label} doesn't mention it.` }) : undefined);

  const withChannel = web ? [] : g.apps.filter((a) => a.signals.some(ownChannel));
  if (withChannel.length) {
    const detail = withChannel
      .map((a) => {
        const vids = a.signals.filter(ownChannel);
        const top = Math.max(...vids.map((v) => v.count ?? 0));
        return `${a.name}: ${vids.length} ${vids.length === 1 ? 'video' : 'videos'} in 24 months${top ? `, up to ${fmtViews(top)} views` : ''}`;
      })
      .join('; ');
    moves.push({
      id: 'grow_own_channel',
      horizon: 'next',
      title: 'Publish stories on YouTube that lead to the app',
      why: `${withChannel.length} ${of} publish on their own YouTube channel (${detail}), and the descriptions point to the app.${pace(withChannel.map((a) => a.id))}`,
      howToTest: 'Post 4 narrated stories over 4 weeks, each with one tagged link to your store page in the first line of the description.',
      measure: 'Installs from that link (App Store campaign link) and your reviews per month, against the 4 weeks before.',
      effort: 'M',
      strength: 'growth_signal',
      you: said(/youtube/i),
      supporters: supporters(ownChannel),
    });
  }

  const indie = web ? [] : (g.creators ?? []).filter((c) => !c.ownOf);
  if (indie.length) {
    const ids = [...new Set(indie.flatMap((c) => c.apps.map((a) => a.id)))];
    const detail = indie
      .slice(0, 3)
      .map((c) => {
        const top = Math.max(...c.videos.map((v) => v.views ?? 0));
        return `${c.name} on ${c.apps.map((a) => a.name).join(' and ')}: ${c.videos.length} ${c.videos.length === 1 ? 'video' : 'videos'}${top ? `, up to ${fmtViews(top)} views` : ''}${c.paid ? `, ${c.paid} marked as paid` : ''}`;
      })
      .join('; ');
    moves.push({
      id: 'grow_creators',
      horizon: 'this_week',
      title: 'Write to the channels that already cover apps like yours',
      why: `${ids.length} ${of} ${ids.length === 1 ? 'is' : 'are'} covered by ${indie.length} independent YouTube ${indie.length === 1 ? 'channel' : 'channels'} in the last 2 years (${detail}).${pace(ids)}`,
      howToTest: 'Write to 5 of these channels with a free code and a tagged store link; offer each the same terms.',
      measure: 'Installs per channel link in the 2 weeks after each video, and what each one cost you.',
      effort: 'S',
      strength: 'growth_signal',
      supporters: indie.slice(0, 4).map((c) => ({ peerId: c.apps[0].id, url: c.videos[0].url, note: `${c.name}: ${c.videos[0].title}${c.videos[0].date ? `, ${month(c.videos[0].date)}` : ''}${c.videos[0].views ? `, ${fmtViews(c.videos[0].views)} views` : ''}` })),
    });
  }

  const withPodcast = web ? [] : g.apps.filter((a) => a.signals.some(podcast));
  if (withPodcast.length) {
    moves.push({
      id: 'grow_podcast_guest',
      horizon: 'this_week',
      title: 'Go on podcasts your parents already listen to',
      why: `${withPodcast.length} ${of} ${withPodcast.length === 1 ? 'is' : 'are'} named in podcast episodes of the last 2 years (${withPodcast.map((a) => `${a.name} ${a.signals.filter(podcast).length}`).join(', ')}), mostly as guests on family or faith shows.${pace(withPodcast.map((a) => a.id))}`,
      howToTest: 'Pitch 5 parenting or faith podcasts as a guest; give each show its own code or link.',
      measure: 'Installs per code or link in the 2 weeks after each episode airs.',
      effort: 'S',
      strength: 'growth_signal',
      supporters: supporters(podcast),
    });
  }

  const withChurches = web ? [] : g.apps.filter((a) => a.signals.some(churches));
  if (withChurches.length) {
    moves.push({
      id: 'grow_churches',
      horizon: 'this_week',
      title: 'Give churches a page and a way to share the app',
      why: `${withChurches.length} ${of} keep a page for churches or ministries on their site (${withChurches.map((a) => `${a.name}, first captured ${month(a.signals.find(churches)?.date)}`).join('; ')}).${pace(withChurches.map((a) => a.id))}`,
      howToTest: 'Offer one church a group code and a one-page guide for Sunday school; ask them to share it with parents.',
      measure: 'Installs and active families from that code after 4 weeks.',
      effort: 'S',
      strength: 'growth_signal',
      you: said(/church|iglesia|ministr/i),
      supporters: supporters(churches),
    });
  }

  const withAds = g.apps.filter((a) => a.signals.some(adTag));
  if (withAds.length) {
    const detail = withAds
      .map((a) => `${a.name}: ${a.signals.filter(adTag).map((s) => `${s.label.split(' (')[0]}${s.date ? ` (by ${month(s.date)})` : ''}`).join(', ')}`)
      .join('; ');
    moves.push({
      id: 'grow_paid_test',
      horizon: 'next',
      title: 'Run one small, capped ad test before scaling anything',
      why: `${withAds.length} ${of} have ad or install-tracking tags on their site (${detail}). A tag shows the channel is set up, not what they spend or what works.${pace(withAds.map((a) => a.id))}`,
      howToTest: 'Set a fixed budget on the channel they use, with an attribution link, for 2 weeks; change only the ad, not the price.',
      measure: web ? 'Cost per sign-up and how many paid sign-ups are still active after 7 days, against organic ones. Stop if fewer stay.' : 'Cost per install and day-7 retention of paid installs against organic ones. Stop if day-7 retention is lower.',
      effort: 'M',
      strength: 'growth_signal',
      supporters: supporters(adTag),
    });
  }
  return moves.slice(0, 3);
}
