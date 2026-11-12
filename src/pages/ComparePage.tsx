import { useEffect, useMemo, useState } from 'react';
import { buildBrief } from '../core/brief';
import { TRAIT_LABEL, type TraitKey } from '../core/appTraits';
import type { Compare, TraitRow } from '../core/marketCompare';
import type { Report } from '../core/report';
import { fmtDate, youLanguages, youNoun, youRatings, youSource } from '../ui/format';
import { AppsTable } from '../ui/components/AppsTable';
import { Stitched } from '../ui/components/Stitched';

const yes = (v?: boolean) => (v === undefined ? <span className="muted">?</span> : v ? <span style={{ color: 'var(--candle)' }} aria-label="yes">✓</span> : <span className="muted" aria-label="no">—</span>);
const list = (keys: TraitKey[]) => keys.map((k) => TRAIT_LABEL[k]).join(', ') || '—';

/** Two counts as small bars, never percentages (counts read as cases). */
function Count({ have, of, color }: { have: number; of: number; color: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span aria-hidden="true" style={{ width: 70, height: 6, borderRadius: 3, background: 'var(--line)', position: 'relative' }}>
        <span style={{ position: 'absolute', inset: 0, width: of ? `${(100 * have) / of}%` : 0, background: color, borderRadius: 3 }} />
      </span>
      <span className="mono small">{have} of {of}</span>
    </span>
  );
}

function headline(c: Compare): { h1: string; lede: string } {
  const top = c.rows.filter((r) => r.top).length;
  if (!c.you) return { h1: `What the ${top} most-rated apps say they do, next to the other ${c.rows.length - top}.`, lede: 'Add your pitch deck or your page on Dig to see yourself in every row.' };
  const gaps = c.gaps.map((g) => g.label.toLowerCase());
  const edges = c.edges.map((g) => g.label.toLowerCase());
  const g = c.gaps[0];
  const h1 = g ? `${g.top.have} of the ${top} most-rated apps offer ${g.label.toLowerCase()}. ${youNoun(c.you.label)} doesn't mention ${gaps.length > 1 ? 'them, or ' + gaps.slice(1, 2).join('') : 'them'}.` : `${youNoun(c.you.label)} covers what most of the ${top} most-rated apps say they offer.`;
  const lede = edges.length ? `Where you differ: ${edges.slice(0, 4).join(', ')}. A third or fewer of the most-rated say so.` : 'None of what you say is rare among the most-rated.';
  return { h1, lede };
}

/** Side by side: you, then the most-rated apps, then a few others. Scrolls sideways on small screens. */
function SideBySide({ c }: { c: Compare }) {
  const cols = [...c.rows.filter((r) => r.top).slice(0, 6), ...c.rows.filter((r) => !r.top).slice(0, 2)];
  const cell = { padding: '8px 10px', borderTop: '1px solid var(--line)', verticalAlign: 'top' as const, minWidth: 150 };
  const rows: Array<{ label: string; you: string; app: (r: Compare['rows'][number]) => string }> = [
    { label: `Ratings (${c.mainStore.toUpperCase()})`, you: c.you ? youRatings(c.you, c.mainStore) : '—', app: (r) => (r.ratings ? `${r.ratings.toLocaleString('en-US')}${r.rating ? ` · ${r.rating.toFixed(1)}★` : ''}` : 'no ratings yet') },
    { label: 'Last update', you: c.you?.app?.lastVersionAt ? fmtDate(c.you.app.lastVersionAt, 'month') : '—', app: (r) => `${fmtDate(r.lastVersionAt, 'month')}${r.status === 'inactive' ? ' · Fading' : ''}` },
    { label: 'Price', you: c.you?.price ?? '—', app: (r) => [...new Set(r.prices.filter((p) => p.from !== 'users in reviews').map((p) => p.text))].join(' · ') || (r.prices.length ? `users say ${r.prices[0].text}` : 'not public') },
    { label: 'Model', you: c.you?.modelText ?? '—', app: (r) => r.model },
    { label: 'Unhappy reviews', you: '—', app: (r) => (r.lowReviews ? `${r.lowReviews.low} of ${r.lowReviews.read}${r.topComplaint ? ` · most: ${r.topComplaint.label}` : ''}` : 'not read') },
    { label: 'Format', you: list(c.you?.formats ?? []), app: (r) => list(r.formats) },
    { label: 'Experience', you: list((c.you?.traits ?? []).filter((k) => ['no_ads', 'no_account', 'offline', 'parental', 'discussion', 'ai'].includes(k))), app: (r) => list(r.traits.filter((k) => ['no_ads', 'no_account', 'offline', 'parental', 'discussion', 'ai'].includes(k))) },
    { label: 'Languages', you: c.you ? youLanguages(c.you) : '—', app: (r) => (r.languages ? `${r.languages} declared` : '—') },
    { label: 'Ages', you: c.you?.ages ? `${c.you.ages.min}–${c.you.ages.max}` : '—', app: (r) => (r.ages ? `${r.ages.min}–${r.ages.max}` : '—') },
    { label: "In Apple's charts", you: '—', app: (r) => r.charts.map((h) => `#${h.rank} ${h.list} ${h.store.toUpperCase()}`).join(', ') || '—' },
    { label: 'Reviews per month', you: '—', app: (r) => (r.reviewsPerMonth !== undefined ? String(r.reviewsPerMonth) : '—') },
  ];
  return (
    <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: 14, width: '100%' }}>
        <caption className="sr-only">Your product next to the most-rated apps</caption>
        <thead>
          <tr>
            <th scope="col" style={{ ...cell, borderTop: 0, position: 'sticky', left: 0, background: 'var(--crypt)', textAlign: 'left' }}><span className="sr-only">Row</span></th>
            <th scope="col" style={{ ...cell, borderTop: 0, textAlign: 'left', color: 'var(--candle)' }}>You{c.you ? ` · ${youSource(c.you.label)}` : ''}</th>
            {cols.map((r) => (
              <th key={r.id} scope="col" style={{ ...cell, borderTop: 0, textAlign: 'left' }}>
                <a href={r.url} target="_blank" rel="noreferrer">{r.name}</a>
                <div className="muted small" style={{ fontWeight: 400 }}>{r.top ? 'most-rated' : 'other'}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" style={{ ...cell, position: 'sticky', left: 0, background: 'var(--crypt)', textAlign: 'left', color: 'var(--mist)', fontWeight: 500 }}>{row.label}</th>
              <td style={{ ...cell, background: 'rgba(242,176,74,.06)' }}>{c.you ? row.you : <a href="#/">Add your page or deck</a>}</td>
              {cols.map((r) => <td key={r.id} style={cell}>{row.app(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TraitRows({ c, rows }: { c: Compare; rows: TraitRow[] }) {
  const quoteFor = (t: TraitRow) => c.rows.filter((r) => r.top && r.quotes[t.key]).slice(0, 2);
  return (
    <ul className="list">
      {rows.map((t) => (
        <li key={t.key}>
          <details>
            <summary style={{ display: 'grid', gridTemplateColumns: 'minmax(150px, 1.2fr) 1fr 1fr 40px', gap: 10, alignItems: 'center', cursor: 'pointer', color: 'var(--bone)' }}>
              <span>{t.label}</span>
              <Count have={t.top.have} of={t.top.of} color="var(--candle)" />
              <Count have={t.rest.have} of={t.rest.of} color="var(--stone)" />
              <span>{yes(t.you)}</span>
            </summary>
            {quoteFor(t).map((r) => (
              <div key={r.id} className="small" style={{ margin: '6px 0 0 4px' }}>“{r.quotes[t.key]}” <span className="muted">· {r.name}, App Store description</span></div>
            ))}
            {t.you && c.you?.quotes[t.key] && <div className="small" style={{ margin: '6px 0 0 4px', color: 'var(--candle)' }}>You: “{c.you.quotes[t.key]}”</div>}
          </details>
        </li>
      ))}
    </ul>
  );
}

/** Gaps first: what the most-rated say they do and you don't, then what you share, then what only you say. */
function TraitTable({ c }: { c: Compare }) {
  const shown = c.traits.filter((t) => t.top.have + t.rest.have > 0 || t.you);
  const byTop = (a: TraitRow, b: TraitRow) => b.top.have - a.top.have || b.rest.have - a.rest.have;
  const groups = c.you
    ? [
        { id: 'gap', title: "They do it, you don't", rows: shown.filter((t) => t.you === false && t.top.have > 0).sort(byTop) },
        { id: 'both', title: 'You both do it', rows: shown.filter((t) => t.you && t.top.have > 0).sort(byTop) },
        { id: 'only', title: 'Only you, among the most-rated', rows: shown.filter((t) => t.you && t.top.have === 0).sort(byTop) },
        { id: 'rest', title: 'Only some of the others', rows: shown.filter((t) => !t.you && t.top.have === 0).sort(byTop) },
      ].filter((g) => g.rows.length)
    : [{ id: 'all', title: '', rows: [...shown].sort(byTop) }];
  return (
    <div className="card">
      <h2 style={{ fontSize: 24 }}>What the most-rated say they do{c.you ? `, next to ${youNoun(c.you.label).toLowerCase()}` : ', and what the rest do'}</h2>
      <p className="muted small" style={{ margin: '2px 0 4px' }}>Most-rated: {c.threshold}. From each app's store description; open a row for the words it uses.</p>
      <div className="row small muted" style={{ gap: 18 }}>
        <span><span style={{ color: 'var(--candle)' }}>■</span> most-rated</span><span><span style={{ color: 'var(--stone)' }}>■</span> the rest</span>{c.you && <span>✓ {youNoun(c.you.label).toLowerCase()} says it</span>}
      </div>
      {groups.map((g) => (
        <div key={g.id} className={`trait-group ${g.id}`}>
          {g.title && <div className="kicker" style={{ color: g.id === 'gap' ? 'var(--ember)' : g.id === 'only' ? 'var(--candle)' : undefined }}>{g.title} · {g.rows.length}</div>}
          <TraitRows c={c} rows={g.rows} />
        </div>
      ))}
    </div>
  );
}

function Market({ c }: { c: Compare }) {
  const m = c.market;
  const max = Math.max(1, ...m.launchesByYear.map((y) => y.launched));
  const lists = [...new Set(m.chartsChecked.map((x) => `${x.list}${x.genreName ? ` · ${x.genreName}` : ''}`))];
  return (
    <div className="card">
      <h2 style={{ fontSize: 24 }}>The market</h2>
      <p className="muted small" style={{ margin: '2px 0 10px' }}>We can't see downloads or revenue. New apps per year measure supply; Apple's charts and the review pace measure activity today.</p>
      <div className="kicker">New same-idea apps per year (still listed)</div>
      <div role="img" aria-label={m.launchesByYear.map((y) => `${y.year}: ${y.launched}`).join(', ')} style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 90, marginTop: 8 }}>
        {m.launchesByYear.map((y) => (
          <div key={y.year} style={{ flex: 1, textAlign: 'center' }}>
            <div className="mono small">{y.launched}</div>
            <div style={{ height: (60 * y.launched) / max, background: 'var(--stone)', borderRadius: 3 }} />
            <div className="mono" style={{ fontSize: 11, color: 'var(--mist)' }}>{y.year.slice(2)}</div>
          </div>
        ))}
      </div>
      {m.recent && <p className="small" style={{ marginTop: 8 }}>{m.recent.launched} launched in {m.recent.years}; {m.recent.reached100} of them {m.recent.reached100 === 1 ? 'has' : 'have'} 100 ratings or more.</p>}
      <div className="kicker" style={{ marginTop: 14 }}>In Apple's charts today</div>
      {m.inCharts.length ? (
        <ul className="list small" style={{ marginTop: 6 }}>
          {m.inCharts.slice(0, 6).map((h, i) => <li key={i}><b>#{h.rank}</b> {h.list}{h.genreName ? ` · ${h.genreName}` : ''} · {h.store.toUpperCase()} · {h.name} <a href={h.url} target="_blank" rel="noreferrer">chart ↗</a></li>)}
        </ul>
      ) : (
        <p className="small" style={{ marginTop: 6 }}>None of these apps is in the top 100 of {lists.join(', ') || 'the charts we checked'} ({[...new Set(m.chartsChecked.map((x) => x.store.toUpperCase()))].join(', ')}).</p>
      )}
      {m.pace.length > 0 && (
        <>
          <div className="kicker" style={{ marginTop: 14 }}>Reviews per month ({c.mainStore.toUpperCase()})</div>
          <p className="small" style={{ marginTop: 6 }}>{m.pace.slice(0, 6).map((p) => `${p.name} ${p.perMonth}`).join(' · ')}</p>
        </>
      )}
    </div>
  );
}

function Brief({ report, slug }: { report: Report; slug: string }) {
  const [copied, setCopied] = useState(false);
  const text = useMemo(() => buildBrief(report), [report]);
  const href = useMemo(() => URL.createObjectURL(new Blob([text], { type: 'text/markdown' })), [text]);
  useEffect(() => () => URL.revokeObjectURL(href), [href]);
  return (
    <div className="card hot">
      <div className="kicker" style={{ color: 'var(--candle)' }}>Take it to your code</div>
      <p style={{ fontSize: 16, lineHeight: 1.5, margin: '6px 0 10px' }}>
        A market brief for Claude Code, Kiro or any coding agent. Save it in your app's repository and ask the agent to review your store listing, onboarding and paywall against it. It cites every source and asks the agent to propose tests, not promises.
      </p>
      <div className="row">
        <a className="btn primary" href={href} download={`market-brief-${slug}.md`}>Download brief (.md)</a>
        <button className="btn" onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy to clipboard'}</button>
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>Then, in the agent: “Read market-brief-{slug}.md and follow its instructions for this repository.”</p>
    </div>
  );
}

export function ComparePage({ report, slug }: { report: Report; slug: string }) {
  const c = report.compare;
  if (!c) {
    return (
      <p className="warn" style={{ marginTop: 26 }}>
        This case has no App Store search, so there is nothing to compare. Run a dig with “Also search the App Store”. <a href={`#/?idea=${encodeURIComponent(report.idea)}`}>Dig again</a>
      </p>
    );
  }
  const h = headline(c);
  return (
    <>
      <div style={{ marginTop: 26 }} className="kicker">Compare · {report.idea} · you next to {c.rows.length} listed apps · {fmtDate(report.analyzedAt)}</div>
      <h1>{h.h1}</h1>
      <p className="lede">{h.lede}</p>
      <Stitched stitch={report.stitch} />
      <section className="grid2" style={{ marginTop: 18, alignItems: 'start' }}>
        <TraitTable c={c} />
        <div className="stack">
          <Brief report={report} slug={slug} />
          <Market c={c} />
        </div>
      </section>
      <section style={{ marginTop: 22 }}><SideBySide c={c} /></section>
      <section style={{ marginTop: 22 }}><AppsTable c={c} limit={c.rows.length} collapsed={10} /></section>
      <p className="muted small" style={{ marginTop: 14 }}>{c.notes.join(' ')}</p>
    </>
  );
}
