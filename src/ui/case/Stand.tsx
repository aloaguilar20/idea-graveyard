import { useState } from 'react';
import type { Compare, CompareRow, TraitRow } from '../../core/marketCompare';
import type { Report } from '../../core/report';
import { fmtDate, youNoun, youSource } from '../format';
import { ChapterSection, Count, Ext, More, Reveal } from './bits';
import { priceLadder, standHeadline, type Chapter, type PricePoint } from './story';

const FROM: Record<CompareRow['prices'][number]['from'], string> = { 'seller page': 'its site', 'store description': 'store text', 'store listing': 'store', 'users in reviews': 'users say' };

function TraitMatrix({ c }: { c: Compare }) {
  const shown = c.traits.filter((t) => t.top.have + t.rest.have > 0 || t.you);
  const byTop = (a: TraitRow, b: TraitRow) => b.top.have - a.top.have || b.rest.have - a.rest.have;
  const gapKeys = new Set(c.gaps.map((g) => g.key));
  const edgeKeys = new Set(c.edges.map((g) => g.key));
  const groups = c.you
    ? [
        { id: 'gap', title: "Most of them say it, you don't", color: 'var(--ember)', rows: shown.filter((t) => gapKeys.has(t.key)) },
        { id: 'only', title: 'You say it, few of them do', color: 'var(--candle)', rows: shown.filter((t) => edgeKeys.has(t.key)) },
        { id: 'both', title: 'You both say it', color: undefined, rows: shown.filter((t) => t.you && !edgeKeys.has(t.key)) },
        { id: 'rest', title: "Some of them say it, you don't", color: undefined, rows: shown.filter((t) => !t.you && !gapKeys.has(t.key)) },
      ].filter((g) => g.rows.length)
    : [{ id: 'all', title: '', color: undefined, rows: shown }];
  const quotes = (t: TraitRow) => c.rows.filter((r) => r.quotes[t.key]).sort((a, b) => Number(b.top) - Number(a.top)).slice(0, 2);
  type G = (typeof groups)[number];
  const group = (g: G) => (
        <div key={g.id} className="trait-group">
          {g.title && <div className="kicker" style={{ color: g.color }}>{g.title} · {g.rows.length}</div>}
          {g.rows.sort(byTop).map((t) => (
            <details key={t.key} className={`trait-item ${g.id}`}>
              <summary className="trait">
                <span>{t.label}</span>
                <span>{c.you && <span className={`you-mark ${t.you ? 'yes' : 'no'}`} role="img" aria-label={t.you ? 'you say it' : "you don't mention it"}>{t.you ? '✓' : '–'}</span>}</span>
                <Count have={t.top.have} of={t.top.of} />
                <Count have={t.rest.have} of={t.rest.of} color="var(--stone)" width={70} />
              </summary>
              <div className="trait-quotes">
                {t.you && c.you?.quotes[t.key] && <div><b className="candle">You</b> “{c.you.quotes[t.key]}”</div>}
                {quotes(t).map((r) => <div key={r.id}><b>{r.name}</b> “{r.quotes[t.key]}” <span className="muted">· store description</span></div>)}
                {!quotes(t).length && !(t.you && c.you?.quotes[t.key]) && <span className="muted">No app in this set says it.</span>}
              </div>
            </details>
          ))}
        </div>
  );
  // With your product, the differences lead and the rest opens on demand; without it, everything is shown.
  const lead = c.you ? groups.filter((g) => g.id === 'gap' || g.id === 'only') : groups;
  const rest = groups.filter((g) => !lead.includes(g));
  return (
    <div className="card">
      <div className="h-card">Claim by claim</div>
      <p className="muted small" style={{ marginBottom: 14 }}>From each app's store description{c.you ? ` and ${youNoun(c.you.label).toLowerCase()}` : ''}. Most-rated: {c.threshold}. “Says so” is not “does it well”. Open a row for the exact words.</p>
      <div className="trait-head" aria-hidden="true"><span>What is offered</span><span>{c.you ? 'You' : ''}</span><span>Most-rated</span><span>The rest</span></div>
      {lead.map(group)}
      {rest.length > 0 && <More label={`${rest.reduce((n, g) => n + g.rows.length, 0)} more claims: ${rest.map((g) => g.title.toLowerCase()).join('; ')}`}>{rest.map(group)}</More>}
    </div>
  );
}

function Ladder({ points, unit }: { points: PricePoint[]; unit: string }) {
  if (points.length < 2) return null;
  const max = Math.max(...points.map((p) => p.amount)) * 1.12;
  return (
    <div>
      <div className="kicker" style={{ marginTop: 14 }}>Per {unit}</div>
      <div className="ladder" role="img" aria-label={points.map((p) => `${p.who}: ${p.symbol}${p.amount} per ${unit}${p.said ? ', as users wrote in reviews' : ''}`).join('; ')}>
        {points.map((p, i) => (
          <span key={p.who + p.amount} className={`pt${p.you ? ' you' : ''}${p.said ? ' said' : ''}${p.amount / max < 0.2 ? ' l' : p.amount / max > 0.8 ? ' r' : ''}`} style={{ left: `${(100 * p.amount) / max}%` }}>
            <span>{p.you ? 'You' : p.who.split(/[:\-–]/)[0].trim().slice(0, 22)} <span className="amt">{p.symbol}{p.amount}</span></span>
            <span className="stem" style={{ height: (i % 3) * 22 }} />
            <i />
          </span>
        ))}
      </div>
    </div>
  );
}

function Prices({ c }: { c: Compare }) {
  const l = priceLadder(c);
  const withPrice = c.rows.filter((r) => r.prices.some((p) => p.from !== 'users in reviews')).length;
  const models = new Map<string, number>();
  for (const r of c.rows) {
    const k = /subscription/i.test(r.model) ? 'Subscription' : /^free( |$)/i.test(r.model) && !/download/i.test(r.model) ? 'Free' : /paid/i.test(r.model) ? 'Paid download' : 'Free download, model not stated';
    models.set(k, (models.get(k) ?? 0) + 1);
  }
  const first = l.month.find((p) => !p.you);
  const you = l.month.find((p) => p.you);
  return (
    <div className="card">
      <div className="kicker">Price, where it is public</div>
      <div className="h-card">
        {you && first ? `You ask ${you.symbol}${you.amount} a month; the prices we could see start at ${first.symbol}${first.amount}.` : c.you?.price ? `Your price: ${c.you.price}.` : 'What they charge.'}
      </div>
      <Ladder points={l.month} unit="month" />
      <Ladder points={l.year} unit="year" />
      <p className="small" style={{ marginTop: 14, lineHeight: 1.55 }}>
        How the {c.rows.length} charge: {[...models.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ')}.
      </p>
      <p className="muted small" style={{ marginTop: 6 }}>
        {withPrice} of {c.rows.length} publish a price outside the App Store. <span style={{ whiteSpace: 'nowrap' }}>◌ dashed</span> = what reviewers wrote, not verified. In-app prices sit on store pages we don't read.
      </p>
    </div>
  );
}

/** Who each app says it is for: the age ranges stated in store descriptions, on one axis, with yours. */
function Ages({ c }: { c: Compare }) {
  const stated = c.rows.filter((r) => r.ages);
  if (!stated.length && !c.you?.ages) return null;
  const list = [...(c.you?.ages ? [{ id: 'you', name: 'You', ages: c.you.ages, you: true }] : []), ...stated.slice(0, 7).map((r) => ({ id: r.id, name: r.name, ages: r.ages!, you: false }))];
  const ratings = new Map<string, number>();
  for (const r of c.rows) if (r.contentRating) ratings.set(r.contentRating.replace(/^\+(\d+)$/, '$1+'), (ratings.get(r.contentRating.replace(/^\+(\d+)$/, '$1+')) ?? 0) + 1);
  const MAX = 18;
  return (
    <div className="card">
      <div className="kicker">Who they say it is for</div>
      <div className="h-card">{stated.length} of {c.rows.length} state an age range in their description.</div>
      <div style={{ display: 'grid', gap: 9, marginTop: 8 }}>
        {list.map((a) => (
          <div key={a.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(90px, 150px) 1fr 46px', gap: 10, alignItems: 'center' }} className="small">
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: a.you ? 'var(--candle)' : undefined, fontWeight: a.you ? 600 : 400 }}>{a.name}</span>
            <span aria-hidden="true" style={{ position: 'relative', height: 8, borderRadius: 4, background: 'var(--line)' }}>
              <span style={{ position: 'absolute', top: 0, bottom: 0, left: `${(100 * a.ages.min) / MAX}%`, width: `${(100 * (Math.min(MAX, a.ages.max) - a.ages.min)) / MAX}%`, borderRadius: 4, background: a.you ? 'var(--candle)' : 'var(--stone)' }} />
            </span>
            <span className="mono">{a.ages.min}–{a.ages.max}</span>
          </div>
        ))}
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>Axis: ages 0 to {MAX}. Apple's content rating: {[...ratings.entries()].sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(' · ')}.</p>
    </div>
  );
}

function Leaderboard({ c, onOpen }: { c: Compare; onOpen: (id: string) => void }) {
  const [all, setAll] = useState(false);
  const rows = all ? c.rows : c.rows.slice(0, 8);
  const max = Math.max(1, ...c.rows.map((r) => r.ratings));
  return (
    <div className="card" style={{ padding: '20px 14px 16px' }}>
      <div style={{ padding: '0 8px' }}>
        <div className="h-card">The {c.rows.length} apps, one line each{c.you ? ', with you on top' : ''}</div>
        <p className="muted small" style={{ marginBottom: 8 }}>Click an app for its full record. Unhappy = recent reviews with 3 stars or less, of those read.</p>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table className="data" style={{ minWidth: 880 }}>
          <thead>
            <tr><th scope="col">App</th><th scope="col">Ratings ({c.mainStore.toUpperCase()})</th><th scope="col">How it charges</th><th scope="col">Unhappy reviews</th><th scope="col">Reviews / mo</th><th scope="col">Ages</th><th scope="col">Langs</th><th scope="col">Updated</th></tr>
          </thead>
          <tbody>
            {c.you && (
              <tr style={{ background: 'var(--candle-soft)' }}>
                <th scope="row" style={{ color: 'var(--candle)' }}>You<div className="small muted" style={{ fontWeight: 400 }}>{youSource(c.you.label)}</div></th>
                <td className="muted">{c.you.app ? (c.you.app.ratings ? `${c.you.app.ratings.toLocaleString('en-US')}${c.you.app.rating ? ` · ${c.you.app.rating.toFixed(1)}★` : ''}` : 'no ratings yet') : 'not listed yet'}</td>
                <td>{c.you.modelText}{c.you.price && <div className="small mono muted">{c.you.price}</div>}</td>
                <td className="muted">—</td>
                <td className="muted">—</td>
                <td>{c.you.ages ? `${c.you.ages.min}–${c.you.ages.max}` : '—'}</td>
                <td>{c.you.app?.languages || c.you.siteLanguages?.length || '—'}</td>
                <td className="muted">—</td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="lead-row" tabIndex={0} onClick={() => onOpen(r.id)} onKeyDown={(e) => e.key === 'Enter' && onOpen(r.id)} aria-label={`${r.name}, open its record`}>
                <th scope="row" style={{ fontWeight: 500, minWidth: 190 }}>{r.name}<div className="small muted" style={{ fontWeight: 400 }}>{[r.top ? 'most-rated' : null, r.launchedYear ? `since ${r.launchedYear}` : null, ...r.charts.slice(0, 1).map((h) => `#${h.rank} ${h.list}`)].filter(Boolean).join(' · ')}</div></th>
                <td style={{ minWidth: 150 }}>
                  {r.ratings ? <><span className="mono">{r.ratings.toLocaleString('en-US')}</span>{r.rating ? <span className="muted"> · {r.rating.toFixed(1)}★</span> : ''}</> : <span className="muted">no ratings yet</span>}
                  <div><span className="meter" style={{ width: 110, color: r.top ? 'var(--candle)' : 'var(--stone)' }}><b style={{ width: `${Math.max(1, (100 * r.ratings) / max)}%` }} /></span></div>
                </td>
                <td style={{ minWidth: 170 }}>
                  {r.model}
                  {r.prices.slice(0, 2).map((p, i) => <div key={i} className="small mono muted">{p.text} · {p.url ? <Ext href={p.url}>{FROM[p.from]} ↗</Ext> : FROM[p.from]}</div>)}
                </td>
                <td>{r.lowReviews ? <><Count have={r.lowReviews.low} of={r.lowReviews.read} color="var(--ember)" width={56} />{r.topComplaint && <div className="small muted">most: {r.topComplaint.label}</div>}</> : <span className="muted">not read</span>}</td>
                <td className="mono">{r.reviewsPerMonth ?? '—'}</td>
                <td>{r.ages ? `${r.ages.min}–${r.ages.max}` : r.contentRating ?? '—'}</td>
                <td>{r.languages || '—'}</td>
                <td style={{ whiteSpace: 'nowrap', color: r.status === 'inactive' ? 'var(--mist)' : undefined }}>{fmtDate(r.lastVersionAt, 'month')}{r.status === 'inactive' && <div className="small">Fading</div>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {c.rows.length > 8 && <button className="btn sm" style={{ margin: '12px 8px 0' }} aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? 'Show the top 8' : `Show all ${c.rows.length}`}</button>}
    </div>
  );
}

export function Stand({ c: ch, report, onOpen }: { c: Chapter; report: Report; onOpen: (id: string) => void }) {
  const c = report.compare!;
  const h = standHeadline(c);
  const both = c.traits.filter((t) => t.you && !c.edges.some((e) => e.key === t.key)).length;
  const top = c.rows.filter((r) => r.top).length;
  return (
    <ChapterSection c={ch} tone="paper" title={h.h1} lede={h.lede}>
      {c.you && (
        <Reveal className="score" style={{ marginBottom: 28 }}>
          <div className="card"><div className="num ember">{c.gaps.length}</div><div style={{ marginTop: 6 }}>{c.gaps.length === 1 ? 'gap' : 'gaps'}: most of the {top} most-rated say it, you don't</div><div className="muted small">{c.gaps.map((g) => g.label).join(', ') || 'None found in what the pages say.'}</div></div>
          <div className="card"><div className="num">{both}</div><div style={{ marginTop: 6 }}>shared: you and the field both say it</div><div className="muted small">Expected by buyers; not a reason to choose you.</div></div>
          <div className="card hot"><div className="num candle">{c.edges.length}</div><div style={{ marginTop: 6 }}>only you: a third or fewer of the most-rated say it</div><div className="muted small">{c.edges.slice(0, 4).map((g) => g.label).join(', ')}{c.edges.length > 4 ? '…' : ''}</div></div>
        </Reveal>
      )}
      <div className="split">
        <Reveal><TraitMatrix c={c} /></Reveal>
        <Reveal delay={80} className="stack"><Prices c={c} /><Ages c={c} /></Reveal>
      </div>
      <Reveal className="gap-l">
        <More label={`All ${c.rows.length} apps, one line each: ratings, how they charge, unhappy reviews, ages`}>
          <Leaderboard c={c} onOpen={onOpen} />
          <p className="muted small" style={{ marginTop: 12 }}>{c.notes.join(' ')}</p>
        </More>
      </Reveal>
    </ChapterSection>
  );
}
