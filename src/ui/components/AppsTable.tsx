import { useState } from 'react';
import type { Compare, CompareRow } from '../../core/marketCompare';
import { TRAIT_LABEL } from '../../core/appTraits';
import { fmtDate, youLanguages, youNoun, youRatings, youSource } from '../format';

const SHORT: Record<string, string> = { stories: 'Stories', video: 'Video', audio: 'Audio', games: 'Games', coloring: 'Coloring', devotional: 'Prayers' };
const FROM: Record<CompareRow['prices'][number]['from'], string> = { 'seller page': 'site', 'store description': 'store text', 'store listing': 'store', 'users in reviews': 'users say' };

function Prices({ r }: { r: CompareRow }) {
  if (!r.prices.length) return <span className="muted">not public</span>;
  // One line per amount, with every place we saw it ("$10.99 / month · site, store text").
  const byText = new Map<string, CompareRow['prices']>();
  for (const p of r.prices) byText.set(p.text, [...(byText.get(p.text) ?? []), p]);
  return (
    <>
      {[...byText.entries()].map(([text, ps]) => {
        const users = ps.every((p) => p.from === 'users in reviews');
        return (
          <div key={text} title={ps.map((p) => p.quote).filter(Boolean).join(' | ')} style={{ whiteSpace: 'nowrap' }}>
            <span className={users ? 'muted' : undefined}>{text}</span>{' '}
            {ps.map((p, i) => (
              <span key={i} className="small">
                {i > 0 && ', '}
                {p.url ? <a href={p.url} target="_blank" rel="noreferrer">{FROM[p.from]} ↗</a> : <span className="muted">{FROM[p.from]}</span>}
              </span>
            ))}
          </div>
        );
      })}
    </>
  );
}

const cell = { padding: '9px 8px', borderTop: '1px solid var(--line)', verticalAlign: 'top' as const, fontSize: 14 };
const head = { ...cell, borderTop: 0, color: 'var(--mist)', fontWeight: 500, textAlign: 'left' as const, whiteSpace: 'nowrap' as const };

/**
 * Every listed app of the idea at a glance, with your product as the first row: visibility, how it
 * charges (each price with where we saw it), what it is, who it is for, how users feel, and Apple's charts.
 */
export function AppsTable({ c, onFocus, focusId, limit = 15, collapsed }: { c: Compare; onFocus?: (id: string) => void; focusId?: string; limit?: number; collapsed?: number }) {
  const [all, setAll] = useState(false);
  const rows = c.rows.slice(0, collapsed && !all ? collapsed : limit);
  const others = Object.keys(rows[0]?.byStore ?? {}).filter((s) => s !== c.mainStore);
  return (
    <div className="card" style={{ padding: '16px 18px' }}>
      <h2 style={{ fontSize: 24 }}>All {c.rows.length} apps{c.you ? ', with yours first' : ''}</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%', minWidth: 1260 }}>
          <caption className="sr-only">Same-idea apps with price, model, format, audience, reviews and charts</caption>
          <thead>
            <tr>
              {['App', `Ratings (${c.mainStore.toUpperCase()})`, 'Price', 'Model', 'Format', 'Ages · rating', 'Languages', 'Updated', 'Unhappy reviews', 'Reviews / mo', "Apple's charts"].map((h) => (
                <th key={h} scope="col" style={head}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {c.you && (
              <tr style={{ background: 'rgba(242,176,74,.07)' }}>
                <th scope="row" style={{ ...cell, textAlign: 'left', color: 'var(--candle)' }}>You<div className="small muted" style={{ fontWeight: 400 }}>{youSource(c.you.label)}</div></th>
                <td style={cell} className={c.you.app ? undefined : 'muted'}>{c.you.app ? <a href={c.you.app.url} target="_blank" rel="noreferrer">{youRatings(c.you, c.mainStore)}</a> : 'not launched'}</td>
                <td style={{ ...cell, minWidth: 190 }}>{c.you.price ? c.you.price.split(' · ').map((x) => <div key={x} style={{ whiteSpace: 'nowrap' }}>{x}</div>) : <span className="muted">—</span>}</td>
                <td style={cell}>{c.you.modelText}</td>
                <td style={cell}>{c.you.formats.map((k) => SHORT[k] ?? TRAIT_LABEL[k]).join(', ') || '—'}</td>
                <td style={cell}>{[c.you.ages ? `${c.you.ages.min}–${c.you.ages.max}` : null, c.you.app?.contentRating].filter(Boolean).join(' · ') || '—'}</td>
                <td style={cell}>{youLanguages(c.you)}</td>
                <td style={cell} className="muted" colSpan={4}>{youNoun(c.you.label)} says: {c.you.traits.filter((k) => !['stories', 'video', 'audio', 'games', 'coloring', 'devotional', 'subscription', 'free_trial', 'lifetime'].includes(k)).map((k) => TRAIT_LABEL[k].toLowerCase()).join(', ') || '—'}</td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} style={focusId === r.id ? { background: 'rgba(236,230,214,.06)' } : undefined}>
                <th scope="row" style={{ ...cell, textAlign: 'left', fontWeight: 400, minWidth: 180 }}>
                  {onFocus ? <button className="linklike" style={{ fontFamily: 'var(--sans)', textAlign: 'left' }} onClick={() => onFocus(r.id)}>{r.name}</button> : <a href={r.url} target="_blank" rel="noreferrer">{r.name}</a>}
                  <div className="small muted">{[r.top ? 'most-rated' : null, r.launchedYear ? `since ${r.launchedYear}` : null].filter(Boolean).join(' · ')}</div>
                </th>
                <td style={{ ...cell, minWidth: 150, whiteSpace: 'nowrap' }}>
                  {r.ratings ? <><span className="mono">{r.ratings.toLocaleString('en-US')}</span>{r.rating ? ` · ${r.rating.toFixed(1)}★` : ''}</> : <span className="muted">no ratings yet</span>}
                  <div className="small muted mono">{others.map((s) => <div key={s}>{s.toUpperCase()} {(r.byStore[s] ?? 0).toLocaleString('en-US')}</div>)}</div>
                </td>
                <td style={{ ...cell, minWidth: 190 }}><Prices r={r} /></td>
                <td style={{ ...cell, minWidth: 150 }}>{r.model}</td>
                <td style={cell}>{r.formats.map((k) => SHORT[k] ?? k).join(', ') || '—'}</td>
                <td style={cell}>{[r.ages ? `${r.ages.min}–${r.ages.max}` : null, r.contentRating].filter(Boolean).join(' · ') || '—'}</td>
                <td style={cell}>{r.languages || '—'}</td>
                <td style={{ ...cell, color: r.status === 'inactive' ? 'var(--mist)' : 'var(--bone)', whiteSpace: 'nowrap' }}>{fmtDate(r.lastVersionAt, 'month')}{r.status === 'inactive' ? ' · Fading' : ''}</td>
                <td style={cell}>{r.lowReviews ? <>{r.lowReviews.low} of {r.lowReviews.read}{r.topComplaint && <div className="small muted">most: {r.topComplaint.label} ({r.topComplaint.count})</div>}</> : <span className="muted">not read</span>}</td>
                <td style={cell} className="mono">{r.reviewsPerMonth ?? '—'}</td>
                <td style={cell}>{r.charts.length ? r.charts.map((h, i) => <div key={i}>#{h.rank} {h.list} {h.store.toUpperCase()}</div>) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {collapsed && c.rows.length > collapsed && (
        <button className="btn" style={{ marginTop: 10 }} onClick={() => setAll((v) => !v)} aria-expanded={all}>{all ? `Show the top ${collapsed}` : `Show all ${c.rows.length}`}</button>
      )}
      <p className="muted small" style={{ marginTop: 8 }}>
        Prices: “site” and “store text” are what the app itself publishes; “users say” is what reviewers wrote, not verified; “not public” means the App Store keeps in-app prices on pages we don't read.
        Unhappy reviews: recent reviews with 3 stars or less, of those read (last 2 years). Format and ages come from each store description. Ratings measure visibility, not downloads.
      </p>
    </div>
  );
}
