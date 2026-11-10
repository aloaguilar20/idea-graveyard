import type { Voice } from '../../core/complaints';
import { fmtDate } from '../format';

/** What users of the most-rated same-idea apps write in low reviews (app-niche Req 4, 6.3). */
export function UserComplaints({ voice }: { voice: Voice }) {
  const themes = voice.themes.filter((t) => t.lowReviews >= 2).slice(0, 6);
  const trends = voice.apps.filter((a) => a.trend);
  // Bars are scaled to all unhappy reviews read, so 17 of 70 looks like a quarter, not a full bar.
  const max = Math.max(1, voice.low);
  return (
    <section className="card" aria-labelledby="complaints" style={{ marginTop: 22 }}>
      <h2 id="complaints" style={{ fontSize: 26 }}>What their users complain about</h2>
      <p className="muted small" style={{ margin: '2px 0 12px' }}>
        {voice.read} reviews from the last 2 years of {voice.apps.length} same-idea apps ({voice.stores.map((s) => s.toUpperCase()).join(', ')} stores, {fmtDate(voice.from)} to {fmtDate(voice.to)}); {voice.low} have 3 stars or less.
        Counted by keywords, so a review can count in several rows. This is what users write about competitors, not a measure of your product.
      </p>
      {themes.length === 0 ? (
        <p className="muted">No theme comes up more than once in the low reviews.</p>
      ) : (
        <ul className="list">
          {themes.map((t) => (
            <li key={t.theme} style={{ padding: '12px 0' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(160px, 260px) 1fr auto', gap: 12, alignItems: 'center' }}>
                <span style={{ fontSize: 16 }}>Mention {t.label}</span>
                <span aria-hidden="true" style={{ height: 8, borderRadius: 4, background: 'var(--line)', position: 'relative' }}>
                  <span style={{ position: 'absolute', inset: 0, width: `${(100 * t.lowReviews) / max}%`, background: 'var(--ember)', borderRadius: 4 }} />
                </span>
                <span className="mono small">{t.lowReviews} of {voice.low}</span>
              </div>
              <div className="small muted" style={{ marginTop: 4 }}>
                {t.apps.slice(0, 4).map((a) => `${a.name} ${a.count}`).join(' · ')} <span className="muted">(unhappy reviews that mention it)</span>
              </div>
              {t.quotes.slice(0, 2).map((q, i) => (
                <div key={i} className="small" style={{ marginTop: 4 }}>
                  “{q.text}” <span className="muted">· {q.appName}, {q.stars}★, {q.store.toUpperCase()}, {fmtDate(q.date)}</span>{' '}
                  <a href={q.url} target="_blank" rel="noreferrer" aria-label={`Review feed of ${q.appName}, opens in a new tab`}>feed ↗</a>
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
      {trends.map((a) => (
        <p key={a.appId} className="warn" style={{ marginTop: 10 }}>
          Rating trend: {a.name} averages {a.lifetimeRating?.toFixed(2)}★ over {a.lifetimeRatings?.toLocaleString('en-US')} ratings, but {a.low} of its {a.read} most recent reviews have 3 stars or less.
        </p>
      ))}
    </section>
  );
}
