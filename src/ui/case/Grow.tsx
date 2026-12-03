import { useState } from 'react';
import type { Growth, MarketingSignal } from '../../core/adtrail';
import type { Creator } from '../../core/creators';
import type { Report } from '../../core/report';
import { fmtDate } from '../format';
import { ChapterSection, Detail, Ext, KeyStrip, More, PickRow, Reveal } from './bits';
import type { Chapter } from './story';

type Row = Growth['apps'][number];

const KIND: Record<MarketingSignal['kind'], { label: string; mark: string; cls: string }> = {
  ad_tag: { label: 'Ad or install-tracking tag', mark: 'A', cls: 'mk-ad' },
  google_ads: { label: 'Google Ads', mark: 'G', cls: 'mk-ad' },
  youtube: { label: 'YouTube video', mark: 'Y', cls: 'mk-yt' },
  podcast: { label: 'Podcast episode', mark: 'P', cls: 'mk-pod' },
  campaign_page: { label: 'Campaign page', mark: 'C', cls: 'mk-page' },
  utm: { label: 'Campaign link', mark: 'C', cls: 'mk-page' },
};
const SOURCE_LABEL: Record<Growth['coverage'][number]['source'], string> = {
  review_pace: 'Review pace (App Store RSS)',
  hn_links: 'Hacker News links (Algolia HN search)',
  ad_tags: 'Ad tags (developer sites)',
  wayback_paths: 'Campaign pages (Wayback)',
  google_ads: 'Google Ads (BigQuery, EEA)',
  youtube: 'YouTube',
  podcast_index: 'Podcast Index',
};

/** What the bars count: App Store reviews for apps, Hacker News stories linking to the site for web products. */
const WORDS = {
  reviews: { item: 'app', items: 'apps', one: 'written review', many: 'written reviews', short: 'reviews', rising: 'rising in written reviews', gaining: 'gaining reviews faster than before', head: (store: string) => `The top apps · ${store.toUpperCase()} store, 24 months`, choose: 'Choose an app to see when it gained reviews, and how it gets found.', lede: 'When each one gained written reviews, with every promotion signal we could date pinned to its month. Seen together is not cause: the moves that come from this are tests, not recipes.', na: 'older than the feed shows', none: 'No review data.', col: 'App', quiet: 'No written reviews and no promotion seen in these 24 months' },
  hn_links: { item: 'product', items: 'products', one: 'Hacker News story linking to it', many: 'Hacker News stories linking to it', short: 'stories', rising: 'linked more often on Hacker News', gaining: 'linked on Hacker News more often than before', head: () => 'The top products · Hacker News, 24 months', choose: 'Choose a product to see when Hacker News linked to it, and how it gets found.', lede: 'Hacker News stories that link to each site, per month, with every promotion signal we could date pinned to its month. Attention on HN is not users or revenue, and seen together is not cause.', na: 'not covered', none: 'No Hacker News data.', col: 'Product', quiet: 'No Hacker News links and no promotion seen in these 24 months' },
} as const;
type Words = (typeof WORDS)[keyof typeof WORDS];

/** Strongest first: what they pay for, what they run themselves, then what others say, by reach. */
const weight = (s: MarketingSignal) =>
  s.paid ? 0 : s.kind === 'ad_tag' && s.tag !== 'gtm' ? 1 : s.kind === 'google_ads' ? 1 : s.kind === 'youtube' && s.label.startsWith('Own channel') ? 2 : s.kind === 'campaign_page' || s.kind === 'utm' ? 3 : s.kind === 'ad_tag' ? 5 : 4;
const ordered = (xs: MarketingSignal[]) => [...xs].sort((a, b) => weight(a) - weight(b) || (b.count ?? 0) - (a.count ?? 0) || (b.date ?? '').localeCompare(a.date ?? ''));
const views = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}K` : String(n));

function when(s: MarketingSignal) {
  if (s.kind === 'ad_tag' && s.source === 'Wayback Machine') return `in the capture of ${fmtDate(s.date)}${s.notBefore ? `, not in ${fmtDate(s.notBefore)}` : ''}`;
  if (s.kind === 'ad_tag') return `on the site today (${fmtDate(s.date)})`;
  if (s.kind === 'google_ads') return `shown ${fmtDate(s.date)} – ${fmtDate(s.until)}`;
  return s.date ? `${s.kind === 'campaign_page' || s.kind === 'utm' ? 'first captured ' : ''}${fmtDate(s.date)}` : '';
}

function Signal({ s }: { s: MarketingSignal }) {
  const k = KIND[s.kind];
  return (
    <li className="small" style={{ borderTop: 0, padding: '4px 0', lineHeight: 1.45 }}>
      <span className={`mk ${k.cls}`} aria-hidden="true">{k.mark}</span>
      <span className="sr-only">{k.label}: </span>
      <Ext href={s.url}>{s.label}</Ext>
      {s.paid && <b className="candle"> · paid placement</b>}
      {s.count !== undefined && s.kind === 'youtube' && <span className="mono"> · {views(s.count)} views</span>}
      <span className="muted"> · {when(s)} · {s.source}</span>
    </li>
  );
}

/** 24 monthly bars with every dated signal pinned to its month: pace and promotion on one time axis. */
function Pace({ row, months, w }: { row: Row; months: string[]; w: Words }) {
  if (!row.counts.length) return <span className="muted small">{w.none}</span>;
  const max = Math.max(1, ...row.counts.map((c) => c ?? 0));
  const idx = (iso?: string) => (iso ? months.indexOf(iso.slice(0, 7)) : -1);
  const pinned = row.signals.map((s) => ({ s, i: idx(s.date) })).filter((x) => x.i >= 0);
  const earlier = row.signals.filter((s) => s.date && s.date.slice(0, 7) < months[0]).length;
  const byMonth = new Map<number, MarketingSignal[]>();
  for (const p of pinned) byMonth.set(p.i, [...(byMonth.get(p.i) ?? []), p.s]);
  const summary = `${row.name}: peak ${max} ${w.many} in a month${row.last3 !== null ? `, ${row.last3} in the last 3 full months` : ''}${row.prev6 !== null ? ` and ${row.prev6} in the 6 before` : ''}. ${pinned.length} dated promotion signals in this period.`;
  return (
    <div>
      <div className="pace" role="img" aria-label={summary}>
        <div className="pace-marks">
          {[...byMonth.entries()].map(([i, list]) => {
            const s = ordered(list)[0];
            return <a key={i} href={s.url} target="_blank" rel="noreferrer" className={KIND[s.kind].cls} style={{ left: `${((i + 0.5) / months.length) * 100}%` }} title={list.map((x) => `${x.label} (${fmtDate(x.date)})`).join('\n')} tabIndex={-1}>{list.length > 1 ? list.length : KIND[s.kind].mark}</a>;
          })}
        </div>
        <div className="pace-bars">
          {months.map((m, i) => {
            const c = row.counts[i];
            if (c === null || c === undefined) return <i key={m} className="na" title={`${m}: ${w.na}`} />;
            return <i key={m} className={`${row.rising ? 'rise' : ''}${i === months.length - 1 ? ' now' : ''}`} style={{ height: `${Math.max(c ? 4 : 1, (100 * c) / max)}%`, opacity: c ? undefined : 0.3 }} title={`${m}: ${c} ${c === 1 ? w.one : w.many}${i === months.length - 1 ? ' (month in progress)' : ''}`} />;
          })}
        </div>
      </div>
      <div className="mono muted" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginTop: 4 }}>
        <span>{earlier > 0 ? `◂ ${earlier} earlier · ` : ''}{months[0]}</span>
        <span>peak {max} / month</span>
        <span>{months[months.length - 1]}</span>
      </div>
    </div>
  );
}

function CreatorRow({ c, onOpen }: { c: Creator; onOpen: (id: string) => void }) {
  const top = c.videos[0];
  return (
    <li className="small" style={{ padding: '12px 0', lineHeight: 1.5 }}>
      <div>
        <span className="mk mk-yt" aria-hidden="true">Y</span>
        <Ext href={c.url} label={`${c.name} on YouTube`}><b style={{ color: 'var(--bone)' }}>{c.name}</b></Ext>
        <span className="muted"> · {c.ownOf ? 'own channel' : 'independent'}</span>
        <span className="mono"> · {c.videos.length} {c.videos.length === 1 ? 'video' : 'videos'}{c.views ? ` · ${views(c.views)} views` : ''}</span>
        {c.paid > 0 && <b className="candle"> · {c.paid} marked as paid</b>}
        <span className="muted"> · {c.first === c.last ? fmtDate(c.first) : `${fmtDate(c.first)} – ${fmtDate(c.last)}`}</span>
      </div>
      <div>
        <span className="muted">{c.ownOf ? 'Publishes for ' : 'Covers '}</span>
        {c.apps.map((a, i) => <span key={a.id}>{i > 0 && ', '}<button className="linklike" onClick={() => onOpen(a.id)}>{a.name}</button>{c.apps.length > 1 ? <span className="muted"> ({a.videos})</span> : null}</span>)}
      </div>
      <div className="muted">Most viewed: <Ext href={top.url}>{top.title}</Ext>{top.views ? ` · ${views(top.views)} views` : ''}</div>
    </li>
  );
}

/** Channels that published about the top apps: who a founder could write to, and what the apps run themselves. */
function Creators({ creators, onOpen }: { creators: Creator[]; onOpen: (id: string) => void }) {
  const indie = creators.filter((c) => !c.ownOf);
  const own = creators.filter((c) => c.ownOf);
  return (
    <div className="card">
      <h3>Who covers them on YouTube</h3>
      <p className="muted small" style={{ marginTop: 6 }}>Every video that names one of these apps in the last 2 years, grouped by channel. Views and the paid mark are what YouTube reports today; they don't say the video brought installs.</p>
      <div className="kicker" style={{ marginTop: 16 }}>Independent channels · {indie.length}</div>
      {indie.length ? (
        <ul className="list" style={{ margin: 0 }}>{indie.slice(0, 6).map((c) => <CreatorRow key={c.key} c={c} onOpen={onOpen} />)}</ul>
      ) : (
        <p className="small" style={{ marginTop: 6 }}>No channel outside the apps themselves named them in the videos YouTube returned (up to 25 per app).</p>
      )}
      {indie.length > 6 && <More label={`${indie.length - 6} more independent channels`}><ul className="list" style={{ margin: 0 }}>{indie.slice(6).map((c) => <CreatorRow key={c.key} c={c} onOpen={onOpen} />)}</ul></More>}
      {own.length > 0 && (
        <>
          <div className="kicker" style={{ marginTop: 16 }}>The apps' own channels · {own.length}</div>
          <ul className="list" style={{ margin: 0 }}>{own.map((c) => <CreatorRow key={c.key} c={c} onOpen={onOpen} />)}</ul>
        </>
      )}
    </div>
  );
}

const quiet = (r: Row) => r.signals.length === 0 && r.counts.every((c) => !c);

export function Grow({ c, report, hot, onHot, onOpen }: { c: Chapter; report: Report; hot?: string; onHot: (id?: string) => void; onOpen: (id: string) => void }) {
  const g = report.growth!;
  const w: Words = WORDS[g.unit ?? 'reviews'];
  const n = g.counts;
  const checked = (src: Growth['coverage'][number]['source']) => g.coverage.some((x) => x.source === src && x.state === 'checked');
  const tiles = [
    { n: n.rising, label: w.rising, show: true, tone: 'candle' },
    { n: n.withYoutube, label: 'on YouTube (own channel or mentions)', show: checked('youtube') },
    { n: n.withCreators ?? 0, label: 'covered by independent YouTube channels', show: checked('youtube') },
    { n: n.withPodcast, label: 'named in podcast episodes', show: checked('podcast_index') },
    { n: n.withAdTags, label: 'with ad or install-tracking tags', show: checked('ad_tags') },
    { n: n.withGoogleAds, label: 'with Google ads in Europe', show: checked('google_ads') },
  ].filter((t) => t.show);
  // Apps that show promotion lead; the rest follow by review pace.
  const loud = g.apps.filter((r) => !quiet(r)).sort((x, y) => y.signals.length - x.signals.length || (y.last3 ?? 0) - (x.last3 ?? 0));
  const [pick, setPick] = useState(loud[0]?.id);
  const sel = loud.find((r) => r.id === pick);
  const maxSignals = Math.max(1, ...loud.map((r) => r.signals.length));
  const selSignals = sel ? ordered(sel.signals) : [];
  const h1 = n.rising ? `${n.rising} of the ${n.apps} top ${w.items} ${n.rising === 1 ? 'is' : 'are'} ${w.gaining}.` : `None of the ${n.apps} top ${w.items} is ${w.gaining}.`;
  return (
    <ChapterSection c={c} tone="paper" title={h1} lede={w.lede}>
      <KeyStrip label={`How many of the top ${w.items} show each habit`} items={tiles.map((t) => ({ value: t.n, of: n.apps, label: t.label, tone: t.n ? ('candle' as const) : ('mist' as const) }))} />
      <div className="master">
        <Reveal>
          <div className="card">
            <div className="kicker">{w.head(g.store)}</div>
            <div className="h-card">{w.choose}</div>
            <div className="list-head" aria-hidden="true"><span /><span>{w.col}</span><span>Promotion seen</span><span>Last 3 mo</span></div>
            {loud.map((r, i) => (
              <PickRow
                key={r.id}
                n={i + 1}
                name={r.name}
                sub={[r.signals.length ? `${r.signals.length} promotion ${r.signals.length === 1 ? 'signal' : 'signals'}` : 'no promotion seen', r.rising ? 'rising' : null, r.launchedYear ? `since ${r.launchedYear}` : null].filter(Boolean).join(' · ')}
                bar={r.signals.length / maxSignals}
                tone={r.rising ? 'var(--candle)' : 'var(--stone)'}
                value={r.last3 ?? '—'}
                valueSub={r.prev6 !== null ? `vs ${r.prev6} before` : w.short}
                selected={r.id === pick}
                hot={r.id === hot}
                onHover={(on) => onHot(on ? r.id : undefined)}
                onClick={() => setPick(r.id)}
                label={`${r.name}: ${r.signals.length} promotion signals, ${r.last3 ?? 0} ${w.many} in the last 3 months. Show its pace.`}
              />
            ))}
            {g.apps.some(quiet) && <p className="small muted" style={{ marginTop: 12 }}>{w.quiet}: {g.apps.filter(quiet).map((r, i) => <span key={r.id}>{i > 0 && ', '}<button className="linklike" onClick={() => onOpen(r.id)}>{r.name}</button></span>)}.</p>}
          </div>
        </Reveal>
        <Reveal delay={60}>
          {sel && (
            <Detail kicker={sel.rising ? `↑ ${w.rising[0].toUpperCase()}${w.rising.slice(1)}` : `${w.many[0].toUpperCase()}${w.many.slice(1)}, per month`} title={<button className="linklike" style={{ color: 'inherit', textDecoration: 'none', fontFamily: 'inherit', fontSize: 'inherit' }} onClick={() => onOpen(sel.id)}>{sel.name} ▸</button>}>
              <p className="small muted" style={{ marginBottom: 10 }}>{[sel.ratings ? `${sel.ratings.toLocaleString('en-US')} ratings` : null, sel.last3 !== null ? `${sel.last3} ${w.short} in the last 3 months, ${sel.prev6 ?? 0} in the 6 before` : null].filter(Boolean).join(' · ')}</p>
              <Pace row={sel} months={g.months} w={w} />
              <div className="row small muted" style={{ gap: '6px 14px', margin: '10px 0 4px' }} aria-hidden="true">
                <span><span className="mk mk-yt">Y</span>YouTube</span>
                <span><span className="mk mk-pod">P</span>podcast</span>
                <span><span className="mk mk-ad">A</span>ad or tracking tag</span>
                <span><span className="mk mk-page">C</span>campaign page</span>
              </div>
              {selSignals.length === 0 ? (
                <p className="muted small" style={{ marginTop: 8 }}>No ad tags, campaign pages or mentions found in the sources checked.</p>
              ) : (
                <ul className="list" style={{ marginTop: 6 }}>
                  {selSignals.slice(0, 5).map((s, i) => <Signal key={i} s={s} />)}
                  {selSignals.length > 5 && (
                    <li style={{ borderTop: 0, padding: '2px 0' }}>
                      <details><summary className="small">{selSignals.length - 5} more signals</summary><ul className="list" style={{ margin: 0 }}>{selSignals.slice(5).map((s, i) => <Signal key={i} s={s} />)}</ul></details>
                    </li>
                  )}
                </ul>
              )}
            </Detail>
          )}
        </Reveal>
      </div>
      <Reveal className="gap-l">
        <div>
          <details className="more">
            <summary>Monthly counts as a table, and the sources behind this chapter</summary>
            <div style={{ overflowX: 'auto', marginTop: 8 }}>
              <table className="small mono" style={{ borderCollapse: 'collapse' }}>
                <caption className="sr-only">{`${w.many} per month, by ${w.item}`}</caption>
                <thead><tr><th scope="col" style={{ textAlign: 'left', padding: '2px 6px' }}>{w.col}</th>{g.months.map((m) => <th key={m} scope="col" style={{ padding: '2px 4px' }}>{m.slice(2)}</th>)}</tr></thead>
                <tbody>
                  {g.apps.filter((r) => r.counts.length).map((r) => (
                    <tr key={r.id}><th scope="row" style={{ textAlign: 'left', padding: '2px 6px', fontWeight: 400, whiteSpace: 'nowrap' }}>{r.name}</th>{r.counts.map((x, i) => <td key={i} style={{ padding: '2px 4px', textAlign: 'right' }}>{x === null ? '·' : x}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="list small" style={{ marginTop: 10 }}>
              {g.coverage.map((x) => (
                <li key={x.source} style={{ borderTop: 0, padding: '2px 0' }}>
                  <span aria-hidden="true" style={{ color: x.state === 'checked' ? 'var(--candle)' : x.state === 'failed' ? 'var(--ember)' : 'var(--mist)' }}>{x.state === 'checked' ? '✓' : x.state === 'failed' ? '✗' : '–'}</span> {SOURCE_LABEL[x.source]}: {x.state}{x.reason ? ` (${x.reason})` : ''}
                </li>
              ))}
            </ul>
          </details>
          <p className="muted small" style={{ marginTop: 14 }}>{g.notes.join(' ')}</p>
        </div>
      </Reveal>
      {checked('youtube') && (g.creators?.length ?? 0) > 0 && (
        <Reveal delay={90} style={{ marginTop: 28 }}>
          <Creators creators={g.creators} onOpen={onOpen} />
        </Reveal>
      )}
    </ChapterSection>
  );
}
