import type { Report } from '../../core/report';
import { fmtDate } from '../format';
import { ChapterSection, Count, Ext, More, Reveal } from './bits';
import type { Chapter } from './story';

const whole = (q: { text: string }) => q.text.length > 45 || /[.!?…]$/.test(q.text.trim());

/** What users of the same-idea apps write in low reviews, and whether your page already answers each theme. */
export function Voice({ c, report, slug, onOpen }: { c: Chapter; report: Report; slug: string; onOpen: (id: string) => void }) {
  const v = report.voice!;
  const themes = v.themes.filter((t) => t.lowReviews >= 2).slice(0, 7);
  const minor = v.themes.filter((t) => t.lowReviews < 2);
  const moveFor = (theme: string) => report.benchmark.moves.find((m) => m.id === `voice_${theme}`);
  const rowOf = (appId: number) => report.compare?.rows.find((r) => r.id === `app:${appId}`);
  const apps = [...v.apps].filter((a) => a.read >= 5).sort((a, b) => b.low / b.read - a.low / a.read).slice(0, 5);
  const wall = themes.flatMap((t) => t.quotes.slice(0, 1).map((q) => ({ ...q, label: t.label }))).filter((q) => q.text.length > 40).slice(0, 3);
  const top = themes[0];
  const theme = (t: (typeof themes)[number]) => {
              const m = moveFor(t.theme);
              return (
                <div key={t.theme} className="theme">
                  <div className="theme-top">
                    <span style={{ fontSize: 17, fontWeight: 500 }}>{t.label[0].toUpperCase() + t.label.slice(1)}</span>
                    <span className="theme-bar" aria-hidden="true"><b style={{ width: `${(100 * t.lowReviews) / Math.max(1, v.low)}%` }} /></span>
                    <span className="mono small">{t.lowReviews} of {v.low}</span>
                  </div>
                  <div className="row small" style={{ marginTop: 8, gap: 6 }}>
                    {t.apps.slice(0, 4).map((a) => <span key={a.name} className="pill">{a.name} <b className="mono">{a.count}</b></span>)}
                    {t.apps.length > 4 && <span className="muted">+{t.apps.length - 4} more</span>}
                  </div>
                  {t.quotes.filter(whole).slice(0, 1).map((q, i) => (
                    <div key={i} className="small" style={{ marginTop: 8, lineHeight: 1.5 }}>
                      “{q.text}” <span className="muted">· {q.appName}, {q.stars}★, {q.store.toUpperCase()}, {fmtDate(q.date)}</span> <Ext href={q.url} label={`Review feed of ${q.appName}, opens in a new tab`}>feed ↗</Ext>
                    </div>
                  ))}
                  {m?.you?.status === 'yes' ? (
                    <div className="you-line small"><span className="you-mark yes" aria-hidden="true">✓</span><span><b className="candle">You already answer this.</b> {m.you.note.replace(/^Your page already says it: /, '')}</span></div>
                  ) : m ? (
                    <div className="you-line small"><span className="you-mark no" aria-hidden="true">→</span><span><a href={`#/case/${slug}/plan`}>It is a move in the plan: {m.title} ▸</a>{m.you ? ` ${m.you.note}` : ''}</span></div>
                  ) : null}
                </div>
              );
  };
  return (
    <ChapterSection c={c} tone="dusk" title={top ? `${top.lowReviews} of ${v.low} unhappy reviews mention ${top.label}.` : c.title} lede={`${v.read} reviews from the last 2 years of ${v.apps.length} same-idea apps (${v.stores.map((s) => s.toUpperCase()).join(', ')} stores, ${fmtDate(v.from)} to ${fmtDate(v.to)}); ${v.low} have 3 stars or less. This is what users write about competitors, not a measure of your product.`}>
      <div className="split">
        <Reveal>
          <div className="card">
            <div className="h-card">What the {v.low} unhappy reviews are about</div>
            <p className="muted small" style={{ marginBottom: 6 }}>Bars are scaled to all {v.low}. Counted by keywords, so one review can count in several rows.</p>
            {themes.length === 0 && <p className="muted">No theme comes up more than once in the low reviews.</p>}
            {themes.slice(0, 3).map(theme)}
            {themes.length > 3 && <More label={`${themes.length - 3} more themes: ${themes.slice(3).map((t) => t.label).join(', ')}`}>{themes.slice(3).map(theme)}</More>}
            {minor.length > 0 && <p className="muted small" style={{ marginTop: 6 }}>Mentioned once: {minor.map((t) => t.label).join(', ')}.</p>}
          </div>
        </Reveal>
        <div className="stack">
          {wall.length > 0 && (
            <Reveal>
              <div className="card">
                <div className="kicker">In their words</div>
                <div className="stack" style={{ marginTop: 12, gap: 20 }}>
                  {wall.map((q, i) => (
                    <figure key={i} style={{ margin: 0 }}>
                      <blockquote className="quote" style={{ margin: 0 }}>{q.text}</blockquote>
                      <figcaption className="small muted" style={{ marginTop: 6 }}>
                        <span className="stars" aria-label={`${q.stars} stars`}>{'★'.repeat(q.stars)}<span style={{ opacity: 0.3 }}>{'★'.repeat(5 - q.stars)}</span></span> · {q.appName} · {fmtDate(q.date)} · <Ext href={q.url}>feed ↗</Ext>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            </Reveal>
          )}
          <Reveal delay={80}>
            <div className="card">
              <div className="kicker">Who is losing their users' patience</div>
              <div className="h-card">Unhappy share of recent reviews, app by app.</div>
              <ul className="list">
                {apps.map((a) => {
                  const row = rowOf(a.appId);
                  return (
                    <li key={a.appId} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '2px 12px', alignItems: 'center' }}>
                      <button className="linklike" style={{ color: 'var(--bone)', textDecoration: 'none', fontWeight: 500 }} onClick={() => onOpen(`app:${a.appId}`)}>{a.name}</button>
                      <Count have={a.low} of={a.read} color="var(--ember)" width={90} />
                      <span className="small muted" style={{ gridColumn: '1 / -1' }}>
                        {row?.topComplaint ? `Most about ${row.topComplaint.label} (${row.topComplaint.count})` : 'No repeated theme'}
                        {a.lifetimeRating ? ` · lifetime ${a.lifetimeRating.toFixed(2)}★ over ${a.lifetimeRatings?.toLocaleString('en-US')} ratings` : ''}
                        {a.trend && <b className="ember"> · recent reviews are far below its lifetime average</b>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="muted small" style={{ marginTop: 8 }}>Apps with at least 5 reviews read. A high share next to a high lifetime average means the mood changed recently.</p>
            </div>
          </Reveal>
        </div>
      </div>
    </ChapterSection>
  );
}
