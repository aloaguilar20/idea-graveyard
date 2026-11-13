import { useState } from 'react';
import type { Report } from '../../core/report';
import { fmtDate } from '../format';
import { ChapterSection, Detail, Ext, KeyStrip, More, PickRow, Reveal } from './bits';
import type { Chapter } from './story';

/** A short quote without closing punctuation was cut at the source; it is not shown as a quote. */
const whole = (q: { text: string }) => q.text.length > 45 || /[.!?…]$/.test(q.text.trim());
const short = (name: string) => name.split(/[:\-–|]/)[0].trim();

/**
 * What users of the same-idea apps write in low reviews: themes on the left, the chosen theme's words and
 * apps on the right, then the apps ranked by how unhappy their recent reviews are.
 */
export function Voice({ c, report, slug, hot, onHot, onOpen }: { c: Chapter; report: Report; slug: string; hot?: string; onHot: (id?: string) => void; onOpen: (id: string) => void }) {
  const v = report.voice!;
  const themes = v.themes.filter((t) => t.lowReviews >= 2).slice(0, 8);
  const minor = v.themes.filter((t) => t.lowReviews < 2);
  const moveFor = (theme: string) => report.benchmark.moves.find((m) => m.id === `voice_${theme}`);
  const rowOf = (appId: number) => report.compare?.rows.find((r) => r.id === `app:${appId}`);
  const idOf = (name: string) => v.apps.find((a) => a.name === name)?.appId;
  const [pick, setPick] = useState(themes[0]?.theme);
  const t = themes.find((x) => x.theme === pick);
  const m = t ? moveFor(t.theme) : undefined;
  const answered = themes.filter((x) => moveFor(x.theme)?.you?.status === 'yes').length;
  const apps = [...v.apps].filter((a) => a.read >= 5).sort((a, b) => b.low / b.read - a.low / a.read);
  const dropped = v.apps.filter((a) => a.trend);
  const top = themes[0];
  const pointAt = (appId?: number) => (appId ? { onMouseEnter: () => onHot(`app:${appId}`), onMouseLeave: () => onHot(undefined) } : {});

  return (
    <ChapterSection
      c={c}
      tone="dusk"
      title={top ? `${top.lowReviews} of ${v.low} unhappy reviews mention ${top.label}.` : c.title}
      lede={`${v.read} reviews from the last 2 years of ${v.apps.length} same-idea apps (${v.stores.map((s) => s.toUpperCase()).join(', ')} stores, ${fmtDate(v.from)} to ${fmtDate(v.to)}). What users write about competitors, not a measure of your product.`}
    >
      <KeyStrip
        label="Their users, in numbers"
        items={[
          { value: v.low, of: v.read, label: 'recent reviews have 3 stars or less', sub: `${v.apps.length} apps read` },
          ...(top ? [{ value: top.lowReviews, of: v.low, label: `mention ${top.label}`, sub: 'the loudest complaint', tone: 'ember' as const }] : []),
          ...(report.userProduct ? [{ value: answered, of: themes.length, label: 'of these themes your page already answers', tone: answered ? ('candle' as const) : undefined }] : []),
          ...(dropped.length ? [{ value: dropped.length, label: `${dropped.length === 1 ? 'app whose' : 'apps whose'} recent reviews fell far below its lifetime average`, sub: dropped.map((a) => short(a.name)).join(', '), tone: 'ember' as const }] : []),
        ]}
      />
      <div className="master">
        <Reveal>
          <div className="card">
            <div className="kicker">What the {v.low} unhappy reviews are about</div>
            <div className="h-card">Choose a theme to read what they wrote.</div>
            <div className="list-head" aria-hidden="true"><span /><span>Theme</span><span>Share of unhappy reviews</span><span>Count</span></div>
            {themes.length === 0 && <p className="muted">No theme comes up more than once in the low reviews.</p>}
            {themes.map((x) => {
              const mv = moveFor(x.theme);
              return (
                <PickRow
                  key={x.theme}
                  n={mv?.you?.status === 'yes' ? '✓' : undefined}
                  name={x.label[0].toUpperCase() + x.label.slice(1)}
                  sub={mv?.you?.status === 'yes' ? 'your page already answers it' : mv ? 'a move in your plan' : x.apps.slice(0, 2).map((a) => short(a.name)).join(', ')}
                  bar={x.lowReviews / Math.max(1, v.low)}
                  tone="var(--ember)"
                  value={`${x.lowReviews} of ${v.low}`}
                  valueSub={`${x.apps.length} ${x.apps.length === 1 ? 'app' : 'apps'}`}
                  selected={x.theme === pick}
                  onClick={() => setPick(x.theme)}
                  label={`${x.label}: ${x.lowReviews} of ${v.low} unhappy reviews, in ${x.apps.length} apps. Read them.`}
                />
              );
            })}
            {minor.length > 0 && <p className="muted small" style={{ marginTop: 10 }}>Mentioned once: {minor.map((x) => x.label).join(', ')}.</p>}
            <p className="muted small" style={{ marginTop: 6 }}>Counted by keywords, so one review can count in several themes.</p>
          </div>
        </Reveal>
        <Reveal delay={60}>
          {t && (
            <Detail kicker="In their words" title={<>{t.label[0].toUpperCase() + t.label.slice(1)}: <span className="ember">{t.lowReviews} of {v.low}</span></>}>
              {m?.you?.status === 'yes' ? (
                <div className="you-line" style={{ margin: '0 0 10px' }}><span className="you-mark yes" aria-hidden="true">✓</span><span><b className="candle">Your page already answers this.</b> {m.you.note.replace(/^Your page already says it: /, '')}</span></div>
              ) : m ? (
                <div className="you-line" style={{ margin: '0 0 10px' }}><span className="you-mark no" aria-hidden="true">→</span><span><a href={`#/case/${slug}/plan`}>A move in your plan: {m.title} ▸</a></span></div>
              ) : null}
              {t.quotes.filter(whole).slice(0, 3).map((q, i) => (
                <figure key={i}>
                  <blockquote className="quote" style={{ margin: 0 }}>{q.text}</blockquote>
                  <figcaption className="small muted" style={{ marginTop: 6 }}>
                    <span className="stars" aria-label={`${q.stars} stars`}>{'★'.repeat(q.stars)}<span style={{ opacity: 0.3 }}>{'★'.repeat(5 - q.stars)}</span></span>{' '}
                    <button className="linklike" onClick={() => onOpen(`app:${q.appId}`)} {...pointAt(q.appId)}>{q.appName}</button> · {q.store.toUpperCase()} · {fmtDate(q.date)} · <Ext href={q.url}>feed ↗</Ext>
                  </figcaption>
                </figure>
              ))}
              <div className="kicker" style={{ marginTop: 10 }}>Apps whose users mention it</div>
              <div className="row" style={{ gap: 6, marginTop: 8 }}>
                {t.apps.map((a) => {
                  const id = idOf(a.name);
                  return (
                    <button key={a.name} className={`pill${id && `app:${id}` === hot ? ' hot' : ''}`} style={{ cursor: id ? 'pointer' : 'default' }} onClick={() => id && onOpen(`app:${id}`)} {...pointAt(id)}>
                      {short(a.name)} <b className="mono">{a.count}</b>
                    </button>
                  );
                })}
              </div>
            </Detail>
          )}
        </Reveal>
      </div>
      <Reveal className="gap-l">
        <div className="card">
          <div className="kicker">Who is losing their users' patience</div>
          <div className="h-card">Share of recent reviews with 3 stars or less, app by app.</div>
          <div className="list-head" aria-hidden="true"><span /><span>App</span><span>Unhappy share</span><span>Unhappy</span></div>
          {apps.slice(0, 6).map((a, i) => {
            const row = rowOf(a.appId);
            return (
              <PickRow
                key={a.appId}
                n={i + 1}
                name={a.name}
                sub={[row?.topComplaint ? `most about ${row.topComplaint.label}` : 'no repeated theme', a.lifetimeRating ? `lifetime ${a.lifetimeRating.toFixed(1)}★` : null, a.trend ? 'mood dropped recently' : null].filter(Boolean).join(' · ')}
                bar={a.low / a.read}
                tone={a.trend ? 'var(--ember)' : 'var(--stone)'}
                value={`${a.low} of ${a.read}`}
                valueSub="reviews read"
                hot={`app:${a.appId}` === hot}
                onHover={(on) => onHot(on ? `app:${a.appId}` : undefined)}
                onClick={() => onOpen(`app:${a.appId}`)}
                label={`${a.name}: ${a.low} of ${a.read} recent reviews have 3 stars or less. Open its record.`}
              />
            );
          })}
          {apps.length > 6 && (
            <More label={`${apps.length - 6} more apps`}>
              {apps.slice(6).map((a, i) => (
                <PickRow key={a.appId} n={i + 7} name={a.name} bar={a.low / a.read} value={`${a.low} of ${a.read}`} hot={`app:${a.appId}` === hot} onHover={(on) => onHot(on ? `app:${a.appId}` : undefined)} onClick={() => onOpen(`app:${a.appId}`)} label={`${a.name}: ${a.low} of ${a.read} unhappy. Open its record.`} />
              ))}
            </More>
          )}
          <p className="muted small" style={{ marginTop: 12 }}>Apps with at least 5 reviews read. A high share next to a high lifetime average means the mood changed recently.</p>
        </div>
      </Reveal>
    </ChapterSection>
  );
}
