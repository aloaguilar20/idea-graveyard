/**
 * What users of the same-idea apps complain about (app-niche Req 4). Pure and deterministic:
 * themes are counted by fixed patterns among reviews with 3 stars or less. A quote is evidence of
 * what a user wrote, not of what the app does.
 */
import type { TraitKey, Traits } from './appTraits';
import type { Move, Supporter } from './benchmark';
import type { IsoDate } from './types';

export interface ReviewLite {
  appId: number;
  store: string;
  stars: number;
  date: IsoDate;
  title: string;
  text: string;
  url: string;
}

/** What the saved analysis keeps per app and store: how many were read, and only the low ones. */
export interface ReviewSample {
  appId: number;
  store: string;
  read: number;
  /** The feed page was full and all of it inside the window: the pace comes from the span, not the window. */
  feedFull?: boolean;
  oldest?: IsoDate;
  low: ReviewLite[];
}

export type ThemeId = 'paywall' | 'billing_after_cancel' | 'bugs' | 'login' | 'accuracy' | 'ai' | 'ads' | 'age_fit' | 'audio' | 'offline';

const THEMES: Array<{ id: ThemeId; label: string; test: (t: string) => boolean }> = [
  { id: 'paywall', label: 'paying or the paywall', test: (t) => /\b(?:pay|paid|paying|payment|paywall|subscri\w*|premium|unlock\w*|pric\w*|expensive|money|charg\w*|free trial|suscrip\w*|pagar|pago|caro|cobr\w*)\b/i.test(t) },
  { id: 'billing_after_cancel', label: 'being charged after canceling', test: (t) => /\bcancel\w*|\bcancel[ée]\w*/i.test(t) && /\b(?:charg\w*|bill\w*|pay\w*|money|cobr\w*)\b/i.test(t) },
  { id: 'bugs', label: 'crashes and bugs', test: (t) => /\b(?:crash\w*|bugs?|buggy|freez\w*|glitch\w*|black screen|won'?t (?:load|open|work|close)|doesn'?t (?:work|load|open)|not working|stopped working|(?:gets?|got|is|keeps? getting) stuck|stuck on|no funciona|se cierra|se traba)\b/i.test(t) },
  { id: 'login', label: 'logging in and accounts', test: (t) => /\b(?:log ?in|sign ?in|sign ?up|account|password|cuenta|contraseña)\b/i.test(t) },
  { id: 'accuracy', label: 'content that is not faithful or accurate', test: (t) => /\b(?:accura\w*|inaccura\w*|made up|misquot\w*|doctrin\w*|heres\w*|unbiblical|not biblical|not (?:in|from) the (?:real )?bible|not correct|incorrect|false teaching|fiel)\b/i.test(t) },
  // Case-sensitive "AI": "ai" is a common word in Portuguese and Spanish reviews.
  { id: 'ai', label: 'AI', test: (t) => /\bA\.?I\b|\bartificial intelligence\b|\binteligencia artificial\b/.test(t) },
  { id: 'ads', label: 'ads', test: (t) => /\b(?:ads?|advert\w*|commercials?|anuncios?|publicidad)\b/i.test(t) },
  { id: 'age_fit', label: 'age fit or scary content', test: (t) => /\b(?:graphic|scary|nightmares?|violent|too (?:young|old|babyish|hard|easy)|older (?:kids|children)|miedo)\b/i.test(t) },
  { id: 'audio', label: 'audio, voice or sound', test: (t) => /\b(?:voices?|narrat\w*|audio|sound|music|loud|voz|sonido)\b/i.test(t) },
  { id: 'offline', label: 'working offline or the connection', test: (t) => /\b(?:offline|wi-?fi|internet|connection|sin conexi[oó]n)\b/i.test(t) },
];

export interface ThemeCount {
  theme: ThemeId;
  label: string;
  /** Low reviews (≤ 3★) that mention the theme. Never more than `Voice.low`. */
  lowReviews: number;
  apps: Array<{ appId: number; name: string; count: number; low: number }>;
  quotes: Array<{ appId: number; appName: string; store: string; date: IsoDate; stars: number; text: string; url: string }>;
}

export interface AppVoice {
  appId: number;
  name: string;
  read: number;
  low: number;
  lifetimeRating?: number;
  lifetimeRatings?: number;
  /** Most recent reviews are mostly low while the lifetime average is high (Req 4.4). */
  trend: boolean;
}

export interface Voice {
  read: number;
  low: number;
  stores: string[];
  from?: IsoDate;
  to?: IsoDate;
  apps: AppVoice[];
  themes: ThemeCount[];
}

export const MIN_THEME_REVIEWS = 8;
const TREND_MIN_READ = 10;

/** A short quote around the first sentence that carries the theme, cut at a word. */
function quoteOf(r: ReviewLite, test: (t: string) => boolean, max = 200): string {
  const sentences = `${r.title}. ${r.text}`.split(/(?<=[.!?])\s+/);
  const hit = sentences.find((s) => test(s)) ?? r.text;
  const t = hit.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max).replace(/\s+\S*$/, '')}…` : t;
}

export function buildVoice(input: { apps: ReadonlyArray<{ id: number; name: string; rating?: number; ratings?: number }>; samples: readonly ReviewSample[] }): Voice {
  const names = new Map(input.apps.map((a) => [a.id, a]));
  const perApp = new Map<number, { read: number; low: ReviewLite[] }>();
  for (const s of input.samples) {
    const e = perApp.get(s.appId) ?? { read: 0, low: [] };
    e.read += s.read;
    // A sample can't claim more low reviews than it read.
    e.low.push(...s.low.filter((r) => r.stars <= 3).slice(0, s.read));
    perApp.set(s.appId, e);
  }
  const apps: AppVoice[] = [...perApp.entries()].map(([id, v]) => {
    const meta = names.get(id);
    const share = v.read ? v.low.length / v.read : 0;
    return {
      appId: id,
      name: meta?.name ?? String(id),
      read: v.read,
      low: v.low.length,
      lifetimeRating: meta?.rating,
      lifetimeRatings: meta?.ratings,
      trend: v.read >= TREND_MIN_READ && share >= 0.5 && (meta?.rating ?? 0) >= 4.5,
    };
  });
  const allLow = [...perApp.entries()].flatMap(([id, v]) => v.low.map((r) => ({ ...r, appId: id })));
  const dates = [...perApp.values()].flatMap((v) => v.low.map((r) => r.date)).sort();
  const themes: ThemeCount[] = [];
  for (const t of THEMES) {
    const hits = allLow.filter((r) => t.test(`${r.title} ${r.text}`));
    if (!hits.length) continue;
    const byApp = new Map<number, number>();
    for (const r of hits) byApp.set(r.appId, (byApp.get(r.appId) ?? 0) + 1);
    // Quotes: newest first, one per app before a second from the same app.
    const sorted = [...hits].sort((a, b) => b.date.localeCompare(a.date) || a.appId - b.appId);
    const quotes: ThemeCount['quotes'] = [];
    const used = new Set<number>();
    for (const pass of [0, 1]) {
      for (const r of sorted) {
        if (quotes.length >= 3) break;
        if (pass === 0 && used.has(r.appId)) continue;
        if (quotes.some((q) => q.text === quoteOf(r, t.test))) continue;
        used.add(r.appId);
        quotes.push({ appId: r.appId, appName: names.get(r.appId)?.name ?? String(r.appId), store: r.store, date: r.date, stars: r.stars, text: quoteOf(r, t.test), url: r.url });
      }
    }
    themes.push({
      theme: t.id,
      label: t.label,
      lowReviews: hits.length,
      apps: [...byApp.entries()]
        .map(([appId, count]) => ({ appId, name: names.get(appId)?.name ?? String(appId), count, low: perApp.get(appId)!.low.length }))
        .sort((a, b) => b.count - a.count || a.appId - b.appId),
      quotes,
    });
  }
  themes.sort((a, b) => b.lowReviews - a.lowReviews || a.theme.localeCompare(b.theme));
  return {
    read: apps.reduce((n, a) => n + a.read, 0),
    low: allLow.length,
    stores: [...new Set(input.samples.map((s) => s.store))].sort(),
    from: dates[0],
    to: dates[dates.length - 1],
    apps: apps.sort((a, b) => (b.lifetimeRatings ?? 0) - (a.lifetimeRatings ?? 0) || a.appId - b.appId),
    themes,
  };
}

/** Our suggestion per theme: a small test, labeled as advice in the UI. Generic on purpose: it applies to any app niche. */
const THEME_MOVES: Partial<Record<ThemeId, { title: string; how: string; measure: string; effort: Move['effort'] }>> = {
  paywall: {
    title: 'Give more away before the paywall',
    how: 'Let a new family use the first 3 pieces of content with no card, then show the price.',
    measure: 'How many come back on day 7, and how many of those pay, against your current paywall. Decide after 4 weeks.',
    effort: 'S',
  },
  billing_after_cancel: {
    title: 'Make canceling one tap, and say when the next charge is',
    how: 'Put "Cancel" in settings, send a receipt on every charge and an email the day the trial ends.',
    measure: 'Refund requests and 1-star reviews that mention charges, month over month.',
    effort: 'S',
  },
  bugs: {
    title: 'Fix crashes before adding content',
    how: 'Turn on crash reporting and hold new features until the crash-free rate is steady for two releases.',
    measure: 'Crash-free sessions and low reviews that mention crashes, per release.',
    effort: 'M',
  },
  login: {
    title: 'Let people start without an account',
    how: 'Open straight into the first piece of content; ask for an account only to sync or pay.',
    measure: 'Share of installs that finish the first piece of content, before and after.',
    effort: 'S',
  },
  accuracy: {
    title: 'Show the source behind every piece of content',
    how: 'Cite the source passage on each item and add a "report an error" button for parents.',
    measure: 'Error reports per 100 active families, and low reviews that mention accuracy.',
    effort: 'S',
  },
  ai: {
    title: 'Say where you use AI, and how you check it',
    how: 'Add one screen that explains what the AI makes and who reviews it before it ships.',
    measure: 'Low reviews that mention AI, and drop-off on that screen.',
    effort: 'S',
  },
  ads: {
    title: 'Keep ads out of the kids experience',
    how: 'Remove ads from the child-facing screens; if you need ads, keep them behind a parent gate.',
    measure: 'Low reviews that mention ads, and day-7 retention, before and after.',
    effort: 'M',
  },
  age_fit: {
    title: 'Label content by age and flag intense scenes',
    how: 'Tag each item with an age range and let parents hide intense scenes for young children.',
    measure: 'Low reviews about scary or graphic content, and use of the filter.',
    effort: 'S',
  },
  audio: {
    title: 'Give parents control of voice, music and volume',
    how: 'Separate music and narration volume, and offer a "read to me" voice that can be turned off.',
    measure: 'Low reviews about sound, and use of the controls.',
    effort: 'S',
  },
  offline: {
    title: 'Make content work offline',
    how: 'Let families download a few items for car rides and bedtime without a connection.',
    measure: 'Sessions started offline, and low reviews about the connection.',
    effort: 'M',
  },
};

/** The trait of yours that already answers a complaint ("Sin cuenta ni registro" answers "logging in and accounts"). */
const ANSWERED_BY: Partial<Record<ThemeId, TraitKey>> = { paywall: 'free_forever', login: 'no_account', ads: 'no_ads', offline: 'offline' };

function youOn(theme: ThemeId, you?: { label: string; traits?: Traits }): Pick<Move, 'you'> {
  const key = ANSWERED_BY[theme];
  if (!you?.traits || !key) return {};
  const q = you.traits.has[key];
  return q ? { you: { status: 'yes', note: `${you.label} already says it: “…${q.quote.replace(/^…\S*\s|\s\S*…$/g, '').trim()}…”` } } : { you: { status: 'no', note: `${you.label} doesn't say it.` } };
}

/**
 * Req 4.5: a theme with at least 8 low reviews in at least 2 apps becomes a move. With your product's
 * traits, a move you already cover says so, quoting you, and goes after the ones you don't.
 */
export function complaintMoves(v: Voice, you?: { label: string; traits?: Traits }): Move[] {
  const moves: Move[] = [];
  for (const t of v.themes) {
    const copy = THEME_MOVES[t.theme];
    if (!copy || t.lowReviews < MIN_THEME_REVIEWS || t.apps.length < 2) continue;
    const top = t.apps.slice(0, 3).map((a) => `${a.name} ${a.count} of ${a.low}`).join(', ');
    const quiet = v.apps.filter((a) => a.low >= 5 && !t.apps.some((x) => x.appId === a.appId)).map((a) => a.name);
    const supporters: Supporter[] = t.quotes.map((q) => ({ peerId: `app:${q.appId}`, url: q.url, note: `${q.stars}★, ${q.date}: ${q.text}` }));
    moves.push({
      id: `voice_${t.theme}`,
      horizon: copy.effort === 'S' ? 'this_week' : 'next',
      title: copy.title,
      why:
        `${t.lowReviews} of the ${v.low} recent reviews with 3 stars or less mention ${t.label} (${top}).` +
        (quiet.length ? ` In ${quiet.slice(0, 2).join(' and ')}, none of the low reviews do.` : '') +
        ' Users write this about competitors; it is not a measure of your product.',
      howToTest: copy.how,
      measure: copy.measure,
      effort: copy.effort,
      strength: 'user_complaints',
      supporters,
      ...youOn(t.theme, you),
    });
  }
  const covered = (m: Move) => Number(m.you?.status === 'yes');
  return moves.sort((a, b) => covered(a) - covered(b)).slice(0, 3);
}
