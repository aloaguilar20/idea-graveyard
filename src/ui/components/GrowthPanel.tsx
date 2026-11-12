import type { Growth, MarketingSignal } from '../../core/adtrail';
import { fmtDate } from '../format';

type Row = Growth['apps'][number];

const KIND: Record<MarketingSignal['kind'], string> = {
  ad_tag: 'Ad tag',
  campaign_page: 'Campaign page',
  utm: 'Campaign link',
  google_ads: 'Google Ads',
  youtube: 'YouTube',
  podcast: 'Podcast',
};

const SOURCE_LABEL: Record<Growth['coverage'][number]['source'], string> = {
  review_pace: 'Review pace (App Store RSS)',
  ad_tags: 'Ad tags (developer sites)',
  wayback_paths: 'Campaign pages (Wayback)',
  google_ads: 'Google Ads (BigQuery, EEA)',
  youtube: 'YouTube',
  podcast_index: 'Podcast Index',
};

/** 24 monthly bars. Hatched = older than what the feed returns; the last bar is the current, partial month. */
function Bars({ row, months }: { row: Row; months: string[] }) {
  const w = 10;
  const h = 40;
  const max = Math.max(1, ...row.counts.map((c) => c ?? 0));
  const label = `${row.name}: ${row.counts.filter((c) => c !== null).length} visible months, peak ${max} reviews in a month${row.last3 !== null ? `, ${row.last3} in the last 3 full months` : ''}${row.prev6 !== null ? ` and ${row.prev6} in the 6 before` : ''}.`;
  return (
    <svg width={months.length * w} height={h + 2} role="img" aria-label={label} style={{ display: 'block' }}>
      <defs>
        <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4" stroke="var(--dim)" strokeWidth="1" />
        </pattern>
      </defs>
      {months.map((m, i) => {
        const c = row.counts[i];
        if (c === null || c === undefined) return <rect key={m} x={i * w + 1} y={0} width={w - 2} height={h} fill="url(#hatch)" opacity={0.6}><title>{m}: not visible in the feed</title></rect>;
        const bh = Math.max(c ? 2 : 1, Math.round((c / max) * h));
        const last = i === months.length - 1;
        return (
          <rect key={m} x={i * w + 1} y={h - bh} width={w - 2} height={bh} fill={row.rising ? 'var(--candle)' : 'var(--mist)'} opacity={last ? 0.45 : c ? 0.9 : 0.3}>
            <title>{`${m}: ${c} written ${c === 1 ? 'review' : 'reviews'}${last ? ' (month in progress)' : ''}`}</title>
          </rect>
        );
      })}
    </svg>
  );
}

function SignalLine({ s }: { s: MarketingSignal }) {
  const when =
    s.kind === 'ad_tag' && s.source === 'Wayback Machine'
      ? `in the capture of ${fmtDate(s.date)}${s.notBefore ? `, not in ${fmtDate(s.notBefore)}` : ''}`
      : s.kind === 'ad_tag'
        ? `on the site today (${fmtDate(s.date)})`
        : s.kind === 'google_ads'
          ? `shown ${fmtDate(s.date)} – ${fmtDate(s.until)}`
          : s.date
            ? `${s.kind === 'campaign_page' || s.kind === 'utm' ? 'first captured ' : ''}${fmtDate(s.date)}`
            : '';
  return (
    <li style={{ borderTop: 0, padding: '3px 0' }} className="small">
      <span className="badge" style={{ marginRight: 6 }}>{KIND[s.kind]}</span>
      <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a>
      {s.paid && <span style={{ color: 'var(--candle)' }}> · paid placement</span>}
      {s.count !== undefined && s.kind === 'youtube' && <span className="muted"> · {s.count.toLocaleString('en-US')} views</span>}
      <span className="muted"> · {when} · {s.source}</span>
    </li>
  );
}

/** Strongest first: what they pay for, what they run themselves, then what others say, by reach. */
const weight = (s: MarketingSignal) =>
  s.paid ? 0 : s.kind === 'ad_tag' && s.tag !== 'gtm' ? 1 : s.kind === 'google_ads' ? 1 : s.kind === 'youtube' && s.label.startsWith('Own channel') ? 2 : s.kind === 'campaign_page' || s.kind === 'utm' ? 3 : s.kind === 'ad_tag' ? 5 : 4;
const ordered = (xs: MarketingSignal[]) => [...xs].sort((a, b) => weight(a) - weight(b) || (b.count ?? 0) - (a.count ?? 0) || (b.date ?? '').localeCompare(a.date ?? ''));

function AppRow({ row, months, first }: { row: Row; months: string[]; first: boolean }) {
  const all = ordered(row.signals);
  const shown = all.slice(0, 4);
  const more = all.slice(4);
  const peak = Math.max(0, ...row.counts.map((c) => c ?? 0));
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(170px, 1fr) 250px minmax(220px, 2fr)', gap: 14, padding: '12px 0', borderTop: '1px solid var(--line)', alignItems: 'start' }}>
      <div>
        <a href={row.url} target="_blank" rel="noreferrer">{row.name}</a>
        <div className="muted small">{[row.launchedYear ? `since ${row.launchedYear}` : null, row.ratings ? `${row.ratings.toLocaleString('en-US')} ratings` : null].filter(Boolean).join(' · ')}</div>
        {row.rising && <div className="small" style={{ color: 'var(--candle)', marginTop: 4 }}>↑ Rising: {row.last3} reviews in 3 months vs {row.prev6} in the 6 before</div>}
      </div>
      <div>
        {row.counts.length ? <Bars row={row} months={months} /> : <span className="muted small">no review data</span>}
        {first && row.counts.length > 0 && (
          <div className="mono small muted" style={{ display: 'flex', justifyContent: 'space-between', width: months.length * 10 }}>
            <span>{months[0]}</span>
            <span>{months[months.length - 1]}</span>
          </div>
        )}
        {row.counts.length > 0 && <div className="mono small muted">peak {peak} / month</div>}
        {!row.rising && row.last3 !== null && <div className="small">{row.last3} in the last 3 months{row.prev6 !== null ? ` · ${row.prev6} in the 6 before` : ''}</div>}
      </div>
      <div>
        {row.signals.length === 0 ? (
          <span className="muted small">No ad tags, campaign pages or mentions found in the sources checked.</span>
        ) : (
          <ul className="list" style={{ margin: 0 }}>
            {shown.map((s, i) => <SignalLine key={i} s={s} />)}
            {more.length > 0 && (
              <li style={{ borderTop: 0 }}>
                <details>
                  <summary className="small">{more.length} more</summary>
                  <ul className="list" style={{ margin: 0 }}>{more.map((s, i) => <SignalLine key={i} s={s} />)}</ul>
                </details>
              </li>
            )}
          </ul>
        )}
      </div>
    </div>
  );
}

/** How the top apps grow: review pace per month next to what they show about promotion (growth-signals). */
export function GrowthPanel({ g, standalone }: { g: Growth; standalone?: boolean }) {
  const c = g.counts;
  const parts = [
    `${c.rising} of ${c.apps} ${c.rising === 1 ? 'is' : 'are'} rising in written reviews`,
    `${c.withAdTags} ${c.withAdTags === 1 ? 'has' : 'have'} ad or attribution tags on their site`,
    ...(g.coverage.some((x) => x.source === 'google_ads' && x.state === 'checked') ? [`${c.withGoogleAds} with Google ads in Europe`] : []),
    ...(g.coverage.some((x) => x.source === 'youtube' && x.state === 'checked') ? [`${c.withYoutube} on YouTube (own channel or mentions)`] : []),
    ...(g.coverage.some((x) => x.source === 'podcast_index' && x.state === 'checked') ? [`${c.withPodcast} named in podcasts`] : []),
  ];
  const checked = (src: Growth['coverage'][number]['source']) => g.coverage.some((x) => x.source === src && x.state === 'checked');
  const tiles: Array<{ n: number; label: string; show: boolean }> = [
    { n: c.rising, label: 'rising in written reviews', show: true },
    { n: c.withAdTags, label: 'with ad or install-tracking tags', show: checked('ad_tags') },
    { n: c.withGoogleAds, label: 'with Google ads in Europe', show: checked('google_ads') },
    { n: c.withYoutube, label: 'on YouTube', show: checked('youtube') },
    { n: c.withPodcast, label: 'named in podcasts', show: checked('podcast_index') },
  ];
  return (
    <div className="card">
      {standalone ? (
        <div className="kicker" style={{ marginBottom: 10 }}>Review pace and promotion · {g.store.toUpperCase()} store</div>
      ) : (
        <>
          <div className="kicker">How they grow · review pace and promotion · {g.store.toUpperCase()} store</div>
          <h2 style={{ fontSize: 26, marginTop: 4 }}>When the top apps gained reviews, and what they do to be found.</h2>
          <p className="muted" style={{ margin: '4px 0 12px' }}>{parts.join('; ')}.</p>
        </>
      )}
      <div className="row" role="list" aria-label="Counts" style={{ gap: 10, flexWrap: 'wrap' }}>
        {tiles.filter((t) => t.show).map((t) => (
          <div key={t.label} role="listitem" style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '8px 12px', minWidth: 150 }}>
            <div style={{ fontSize: 26, fontFamily: 'var(--serif)', color: t.n ? 'var(--candle)' : 'var(--mist)' }}>{t.n} <span className="small muted" style={{ fontFamily: 'var(--sans)' }}>of {c.apps}</span></div>
            <div className="small">{t.label}</div>
          </div>
        ))}
      </div>
      <div className="small muted" style={{ display: 'flex', gap: 18, flexWrap: 'wrap', margin: '14px 0 4px' }} aria-label="How to read the bars">
        <span><svg width="10" height="12" aria-hidden="true"><rect width="8" height="12" fill="var(--mist)" /></svg> one bar = written reviews in one month (24 months, oldest left)</span>
        <span><svg width="10" height="12" aria-hidden="true"><rect width="8" height="12" fill="var(--candle)" /></svg> rising: last 3 months ≥ the 6 before</span>
        <span><span aria-hidden="true" style={{ display: 'inline-block', width: 8, height: 12, verticalAlign: '-1px', background: 'repeating-linear-gradient(45deg, var(--dim) 0 1px, transparent 1px 4px)' }} /> older than the feed shows</span>
        <span>each row has its own scale: compare shapes, read the numbers</span>
      </div>
      <div className="small muted" style={{ display: 'grid', gridTemplateColumns: 'minmax(170px, 1fr) 250px minmax(220px, 2fr)', gap: 14, paddingTop: 10, textTransform: 'uppercase', letterSpacing: '.08em', fontSize: 12 }} aria-hidden="true">
        <span>App</span>
        <span style={{ width: g.months.length * 10 }}>Written reviews per month</span>
        <span>Promotion seen, strongest first</span>
      </div>
      {g.apps.map((row, i) => <AppRow key={row.id} row={row} months={g.months} first={i === 0} />)}
      <details style={{ marginTop: 10 }}>
        <summary className="small">Monthly counts as a table</summary>
        <div style={{ overflowX: 'auto' }}>
          <table className="small mono" style={{ borderCollapse: 'collapse' }}>
            <caption className="sr-only">Written reviews per month, by app</caption>
            <thead><tr><th scope="col" style={{ textAlign: 'left', padding: '2px 6px' }}>App</th>{g.months.map((m) => <th key={m} scope="col" style={{ padding: '2px 4px' }}>{m.slice(2)}</th>)}</tr></thead>
            <tbody>
              {g.apps.filter((r) => r.counts.length).map((r) => (
                <tr key={r.id}><th scope="row" style={{ textAlign: 'left', padding: '2px 6px', fontWeight: 400 }}>{r.name}</th>{r.counts.map((x, i) => <td key={i} style={{ padding: '2px 4px', textAlign: 'right' }}>{x === null ? '·' : x}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <ul className="list small" style={{ marginTop: 10 }} aria-label="Sources for this section">
        {g.coverage.map((x) => (
          <li key={x.source} style={{ borderTop: 0, padding: '2px 0' }}>
            <span aria-hidden="true" style={{ color: x.state === 'checked' ? 'var(--candle)' : x.state === 'failed' ? 'var(--ember)' : 'var(--mist)' }}>{x.state === 'checked' ? '✓' : x.state === 'failed' ? '✗' : '–'}</span>{' '}
            {SOURCE_LABEL[x.source]}: {x.state}{x.reason ? ` (${x.reason})` : ''}
          </li>
        ))}
      </ul>
      <p className="muted small" style={{ marginTop: 8 }}>{g.notes.join(' ')}</p>
    </div>
  );
}
