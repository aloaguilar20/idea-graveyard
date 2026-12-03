import { useMemo, useState } from 'react';
import type { ExclusionReason } from '../../core/baseRate';
import type { Report } from '../../core/report';
import { displayName, fmtDate } from '../format';
import { Graveyard3D } from '../components/Graveyard3D';
import { Nudge } from '../components/Nudge';
import { emptyFieldLine } from '../nudges';
import { ChapterSection, Ext, KeyStrip, More, Reveal, Stitched } from './bits';
import { beats, headline, loudestQuote, storeReach, vitals, type Chapter, type FieldRow, type View } from './story';

const EXCLUDED: Record<ExclusionReason, string> = {
  not_same_idea: 'Judged a different idea 🔮',
  unknown_status: 'Fate unknown',
  app_search_only: 'Found only by App Store search',
  user_product: 'Your product',
  ai_suggested: 'Known attempts the AI named 🔮 (checked like any product, not counted)',
};

export function ViewToggle({ report, view, setView }: { report: Report; view: View; setView: (v: View) => void }) {
  if (!report.appNiche) return null;
  return (
    <div className="seg" role="group" aria-label="Which products">
      <button aria-pressed={view === 'apps'} onClick={() => setView('apps')}>App Store · {report.appNiche.count}</button>
      <button aria-pressed={view === 'web'} onClick={() => setView('web')}>Web and code · {report.cohort.ids.length}</button>
    </div>
  );
}

/** The opening: the field in 3D behind the one sentence that answers the question, then the numbers to leave with. */
export function Verdict({ report, slug, view, setView, rows, focusId, onOpen }: { report: Report; slug: string; view: View; setView: (v: View) => void; rows: FieldRow[]; focusId?: string; onOpen: (id: string) => void }) {
  const h = headline(report, view);
  const alive = rows.filter((r) => r.state === 'alive').length;
  const you = report.userProduct && !report.userProduct.error ? (report.userProduct.app ? undefined : 'your plot') : undefined;
  const loud = loudestQuote(report);
  const empty = view === 'apps' ? undefined : emptyFieldLine(report.cohort.active + report.cohort.gone);
  const summary = `A 3D field of ${rows.length} products placed by launch date: ${alive} still running, shown as candles, and ${rows.length - alive} that stopped, shown as stones. The same products are listed in the chart below.`;
  return (
    <>
      <section id="verdict" className="hero3d" aria-labelledby="verdict-h">
        <Graveyard3D plots={rows} today={report.analyzedAt} you={you} focusId={focusId} onPick={onOpen} shift={0.15} summary={summary} />
        <div className="veil" />
        <div className="over wrap">
          <div className="hero-copy">
            <div className="kicker">{report.idea} · analyzed {fmtDate(report.analyzedAt)}</div>
            <h1 id="verdict-h">{h.h1}</h1>
            <p className="lede">{h.lede}</p>
            {loud && (
              <figure className="howl">
                <blockquote>“{loud.quote.text}”</blockquote>
                <figcaption>
                  <span className="ember" aria-label={`${loud.quote.stars} of 5 stars`}>{'★'.repeat(loud.quote.stars)}<span className="muted">{'★'.repeat(5 - loud.quote.stars)}</span></span>{' '}
                  a user of {loud.quote.appName}, {fmtDate(loud.quote.date)} · <Ext href={loud.quote.url}>review feed ↗</Ext>
                  <br />
                  <a href={`#/case/${slug}/voice`}>{loud.count} of {loud.of} unhappy reviews are about {loud.theme} ▸</a>
                </figcaption>
              </figure>
            )}
            <div className="row" style={{ marginTop: 4 }}>
              <a className="btn primary" href={`#/case/${slug}/plan`}>See what to try ▸</a>
              <a className="btn" href={`#/case/${slug}/field`}>Walk the evidence</a>
              <ViewToggle report={report} view={view} setView={setView} />
            </div>
            {empty && <Nudge line={empty}><a className="btn primary sm" href={`#/?idea=${encodeURIComponent(report.idea)}`}>Dig again with other words ▸</a></Nudge>}
          </div>
          <div className="scene-legend" aria-hidden="true">
            <span><i className="lg-candle" />{view === 'apps' ? 'updated in the last 12 months · taller = more ratings' : 'still running'}</span>
            <span><i className="lg-stone" />{view === 'apps' ? 'fading: no update in 2+ years' : 'closed or inactive'}</span>
            <span><i className="lg-trail" />launch to last sign of life</span>
            {you && <span><i className="lg-you" />you, not listed yet</span>}
            <span className="only-desktop">Drag to look around · click one to open its record</span>
          </div>
        </div>
      </section>
      <div className="band first" style={{ paddingBottom: 110 }}><div className="wrap">
        <Reveal>
          <div className="vitals" role="list" aria-label="The numbers to leave with">
            {vitals(report).map((v) => (
              <a key={v.label} role="listitem" className="vital" href={`#/case/${slug}/${v.to}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <span className="v" style={{ color: v.tone ? `var(--${v.tone})` : undefined }}>{v.value}{v.of && <small> of {v.of}</small>}</span>
                <span className="l">{v.label}</span>
                {v.sub && <span className="s">{v.sub}</span>}
              </a>
            ))}
          </div>
        </Reveal>
        <Reveal delay={80} style={{ marginTop: 24 }}>
          <div className="three" style={{ gridTemplateColumns: `repeat(${beats(report, view).length}, minmax(0, 1fr))` }}>
            {beats(report, view).map((b, i) => (
              <a key={b.to} className={`card beat${b.hot ? ' hot' : ''}`} href={`#/case/${slug}/${b.to}`}>
                <span className="n">0{i + 1} · <span className="kicker" style={{ color: b.hot ? 'var(--candle)' : undefined }}>{b.kicker}</span></span>
                <span className="t">{b.text}</span>
                <span className="go">{b.hot ? 'Open the plan' : 'See the evidence'} ▸</span>
              </a>
            ))}
          </div>
        </Reveal>
        <Reveal delay={120} style={{ marginTop: 26 }}><Stitched stitch={report.stitch} /></Reveal>
      </div></div>
    </>
  );
}

function Lifelines({ report, rows, view, focusId, onOpen }: { report: Report; rows: FieldRow[]; view: View; focusId?: string; onOpen: (id: string) => void }) {
  const [sort, setSort] = useState<'launch' | 'ratings'>('launch');
  const [all, setAll] = useState(false);
  const today = Date.parse(report.analyzedAt);
  const y0 = Number(rows.reduce((m, r) => (r.from < m ? r.from : m), report.analyzedAt).slice(0, 4));
  const t0 = Date.UTC(y0, 0, 1);
  const pct = (iso: string | number) => `${Math.max(0, Math.min(100, (100 * ((typeof iso === 'number' ? iso : Date.parse(iso)) - t0)) / (today - t0 || 1))) * 0.97}%`;
  const y1 = Number(report.analyzedAt.slice(0, 4));
  const every = Math.ceil((y1 - y0 + 1) / 8);
  const years = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i).filter((y) => (y - y0) % every === 0 && y1 - y >= every * 0.6);
  const sorted = useMemo(() => [...rows].sort((a, b) => (sort === 'ratings' && view === 'apps' ? (b.ratings ?? 0) - (a.ratings ?? 0) : a.from.localeCompare(b.from))), [rows, sort, view]);
  const LIMIT = 8;
  const shown = all ? sorted : sorted.slice(0, LIMIT);
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <div>
          <div className="h-card">{view === 'apps' ? 'From launch to latest version' : 'From launch to last sign of life'}</div>
          <div className="muted small">Each row opens the record behind it: dated evidence, source by source.</div>
        </div>
        {view === 'apps' && (
          <div className="seg" role="group" aria-label="Order">
            <button aria-pressed={sort === 'launch'} onClick={() => setSort('launch')}>Oldest first</button>
            <button aria-pressed={sort === 'ratings'} onClick={() => setSort('ratings')}>Most-rated first</button>
          </div>
        )}
      </div>
      <div className="life">
        <div className="life-grid" aria-hidden="true">
          <span />
          <span className="track">{years.map((y) => <i key={y} style={{ left: pct(Date.UTC(y, 0, 1)) }} />)}<i className="today" style={{ left: pct(today) }} /></span>
        </div>
        <div className="life-axis" aria-hidden="true">
          <span />
          <span className="track">{years.map((y) => <span key={y} style={{ left: pct(Date.UTC(y, 0, 1)) }}>{y}</span>)}<span className="candle" style={{ left: pct(today) }}>today</span></span>
          <span className="life-val">{view === 'apps' ? 'ratings' : 'seen alive'}</span>
        </div>
        {shown.map((r) => {
          const state = r.state === 'alive' ? (view === 'apps' ? 'updated in the last 12 months' : 'still running') : r.state === 'gone' ? `${r.peer?.statusLabel.toLowerCase() ?? 'stopped'}, last sign of life ${fmtDate(r.to, 'month')}` : 'fate not proven';
          return (
            <button key={r.id} className={`life-row ${r.state}`} aria-pressed={r.id === focusId} aria-label={`${r.name}, ${state}, since ${fmtDate(r.from, 'month')}. Open its record.`} onClick={() => onOpen(r.id)}>
              <span className="life-name">{r.name}{r.kindLabel && <span className="muted"> ({r.kindLabel})</span>}</span>
              <span className="track">
                <span className="life-bar" style={{ left: pct(r.from), width: `calc(${pct(r.to)} - ${pct(r.from)})`, minWidth: 3 }} />
                {r.state !== 'alive' && <span className="life-rest" style={{ left: pct(r.to), width: `calc(${pct(today)} - ${pct(r.to)})` }} />}
                <span className={`life-end ${r.state === 'alive' ? 'life-flame' : 'life-tomb'}`} style={{ left: pct(r.to) }} />
              </span>
              <span className="life-val">{view === 'apps' ? (r.ratings ?? 0).toLocaleString('en-US') : `${r.months} mo`}</span>
            </button>
          );
        })}
      </div>
      <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
        {sorted.length > LIMIT ? <button className="btn sm" aria-expanded={all} onClick={() => setAll((v) => !v)}>{all ? `Show the first ${LIMIT}` : `Show all ${sorted.length}`}</button> : <span />}
        <span className="muted small"><span className="candle">●</span> {view === 'apps' ? 'updated in the last 12 months' : 'still running'} · <span style={{ color: 'var(--stone)' }}>▮</span> {view === 'apps' ? 'still listed, no update in 2+ years (Fading)' : 'last seen alive here; closed some time after'}</span>
      </div>
    </div>
  );
}

const fmt = (n: number) => n.toLocaleString('en-US');
const short = (name: string, max = 30) => (name.length > max ? `${name.slice(0, max - 1)}…` : name);

/** Who holds the attention: every leading app named on its own row, its share drawn and written. Each row opens its record. */
function Attention({ report, hot, onHot, onOpen }: { report: Report; hot?: string; onHot: (id?: string) => void; onOpen: (id: string) => void }) {
  const niche = report.appNiche!;
  const c = niche.concentration;
  const ranked = niche.apps.filter((a) => a.ratings > 0).sort((x, y) => y.ratings - x.ratings);
  const total = c?.totalRatings ?? ranked.reduce((n, a) => n + a.ratings, 0);
  const SHOW = 8;
  const top = ranked.slice(0, SHOW);
  const rest = ranked.slice(SHOW);
  const restSum = rest.reduce((n, a) => n + a.ratings, 0);
  const max = top[0]?.ratings ?? 1;
  const pct = (n: number) => (100 * n) / Math.max(1, total);
  const label = (v: number) => (v >= 1 ? `${Math.round(v)}%` : '<1%');
  return (
    <div className="card attention">
      <div className="kicker">Who holds the attention · ratings in the {niche.mainStore.toUpperCase()} store</div>
      <div className="h-card">{c?.share !== undefined ? <>Two apps hold <span className="candle">{c.share}%</span> of all ratings. The other {ranked.length - 2} rated there share the rest.</> : 'Ratings, app by app.'}</div>
      <ol className="rank" aria-label="Apps by ratings">
        {top.map((a, i) => (
          <li key={a.id}>
            <button className={`rank-row${a.id === hot ? ' hot' : ''}${i < 2 && c ? ' lead' : ''}`} onMouseEnter={() => onHot(a.id)} onMouseLeave={() => onHot(undefined)} onFocus={() => onHot(a.id)} onBlur={() => onHot(undefined)} onClick={() => onOpen(a.id)} aria-label={`${a.name}: ${fmt(a.ratings)} ratings, ${label(pct(a.ratings))} of all. Open its record.`}>
              <span className="rank-n mono">{i + 1}</span>
              <span className="rank-name">
                {a.name}
                <span className="rank-sub">{[a.developer, a.launchedAt ? `since ${a.launchedAt.slice(0, 4)}` : null, a.status === 'inactive' ? 'Fading' : null].filter(Boolean).join(' · ')}</span>
              </span>
              <span className="rank-bar" aria-hidden="true"><b style={{ width: `${Math.max(1.5, (100 * a.ratings) / max)}%` }} /></span>
              <span className="rank-v mono">{fmt(a.ratings)}<small>{label(pct(a.ratings))}</small></span>
            </button>
          </li>
        ))}
      </ol>
      {rest.length > 0 && (
        <div className="rank-rest">
          <span className="muted">The other {rest.length} apps together</span>
          <span className="share" aria-hidden="true">{rest.map((a) => <span key={a.id} style={{ flex: Math.max(a.ratings, 1) }} />)}</span>
          <span className="mono">{fmt(restSum)} <small className="muted">{label(pct(restSum))}</small></span>
        </div>
      )}
      <p className="muted small" style={{ marginTop: 12 }}>Ratings show visibility in the store, not downloads or revenue. Click an app to open its record.</p>
    </div>
  );
}

/** New entrants per year: pick a year to see which apps launched then, and how far each got. */
function Entrants({ report, hot, onHot, onOpen }: { report: Report; hot?: string; onHot: (id?: string) => void; onOpen: (id: string) => void }) {
  const niche = report.appNiche!;
  const m = report.compare?.market;
  const years = niche.launchesByYear;
  const max = Math.max(1, ...years.map((y) => y.launched));
  const [year, setYear] = useState(() => [...years].reverse().find((y) => y.launched >= 3)?.year ?? years[years.length - 1]?.year);
  const apps = niche.apps.filter((a) => a.launchedAt?.startsWith(year ?? '')).sort((x, y) => y.ratings - x.ratings);
  const sel = years.find((y) => y.year === year);
  return (
    <div className="card">
      <div className="kicker">New entrants per year</div>
      <div className="h-card">{m?.recent && m.recent.launched >= 3 ? <>{m.recent.launched} launched in {m.recent.years}; <span className="candle">{m.recent.reached100}</span> reached 100 ratings.</> : 'When the listed apps launched.'}</div>
      <div className="wave pick" role="group" aria-label="Pick a launch year">
        {years.map((y) => (
          <button key={y.year} aria-pressed={y.year === year} onClick={() => setYear(y.year)} aria-label={`${y.year}: ${y.launched} launched, ${y.reached100} reached 100 ratings`}>
            <span className="ct">{y.launched}</span>
            <span className="col" style={{ height: `${(74 * y.launched) / max}%` }}><b style={{ height: `${(100 * y.reached100) / y.launched}%` }} /></span>
            <span className="yr">’{y.year.slice(2)}</span>
          </button>
        ))}
      </div>
      <div className="row small muted" style={{ gap: 14, marginTop: 8 }}><span><span className="candle">■</span> reached 100 ratings</span><span>□ launched, still listed</span></div>
      {sel && (
        <div className="year-pick">
          <div className="small"><b>{sel.year}</b> · {sel.launched} launched, {sel.reached100} reached 100 ratings</div>
          <ul className="list">
            {apps.slice(0, 6).map((a) => (
              <li key={a.id}>
                <button className={`linkrow${a.id === hot ? ' hot' : ''}`} onMouseEnter={() => onHot(a.id)} onMouseLeave={() => onHot(undefined)} onClick={() => onOpen(a.id)}>
                  <span>{short(a.name, 34)}</span>
                  <span className={`mono${a.ratings >= 100 ? ' candle' : ' muted'}`}>{fmt(a.ratings)}</span>
                </button>
              </li>
            ))}
          </ul>
          {apps.length > 6 && <div className="muted small">and {apps.length - 6} more</div>}
        </div>
      )}
      {m && (
        <p className="small muted" style={{ marginTop: 12 }}>
          Apple's charts today: {m.inCharts.length ? m.inCharts.slice(0, 3).map((h, i) => <span key={i}>{i > 0 && ' · '}<a href={h.url} target="_blank" rel="noreferrer">#{h.rank} {h.list} {h.store.toUpperCase()}</a> {h.name}</span>) : `none of the ${niche.count} is in the top 100.`}
        </p>
      )}
    </div>
  );
}

/** Store by store, as tiles: where the ratings are, how many of the apps show up, and who leads. */
function Stores({ report }: { report: Report }) {
  const niche = report.appNiche!;
  const reach = storeReach(report);
  if (reach.length < 2) return null;
  const total = reach.reduce((n, s) => n + s.ratings, 0);
  const langs = Object.entries(niche.languages).sort((a, b) => b[1] - a[1]);
  return (
    <div className="card">
      <div className="kicker">Store by store</div>
      <div className="h-card">{reach[0].store.toUpperCase()} holds {Math.round((100 * reach[0].ratings) / Math.max(1, total))}% of the ratings.</div>
      <div className="tiles">
        {reach.map((s, i) => (
          <div key={s.store} className={`tile${i === 0 ? ' lead' : ''}`}>
            <span className="mono kicker">{s.store.toUpperCase()}</span>
            <span className="tile-v">{fmt(s.ratings)}</span>
            <span className="small muted">{s.apps} of {niche.count} apps</span>
            <span className="small" title={s.top}>{short(s.top ?? '—', 26)}</span>
          </div>
        ))}
      </div>
      <p className="small muted" style={{ marginTop: 12 }}>Languages declared: {langs.map(([l, c]) => `${l} ${c}`).join(' · ')} of {niche.count}. iPhone share varies by country, so this is not demand. Google Play is not covered.</p>
    </div>
  );
}

export function Field({ c, report, view, setView, rows, focusId, onOpen, hot, onHot }: { c: Chapter; report: Report; view: View; setView: (v: View) => void; rows: FieldRow[]; focusId?: string; onOpen: (id: string) => void; hot?: string; onHot: (id?: string) => void }) {
  const niche = report.appNiche;
  const cohort = report.peers.filter((p) => p.inBaseRate);
  const repos = cohort.filter((p) => p.kind === 'repo').length;
  const undated = (view === 'apps' ? [] : cohort).filter((p) => !p.launchedAt);
  const others = report.peers.filter((p) => !p.inBaseRate && !(niche && p.kind === 'app'));
  const groups = (Object.keys(EXCLUDED) as ExclusionReason[]).map((r) => ({ r, peers: others.filter((p) => p.excludedBecause === r) })).filter((g) => g.peers.length);
  return (
    <ChapterSection c={c}>
      <KeyStrip
        label="The field, in numbers"
        items={
          view === 'apps' && niche
            ? [
                { value: niche.count, label: 'apps listed for this idea', sub: `in ${niche.stores.map((s) => s.toUpperCase()).join(', ')}` },
                { value: niche.active, of: niche.count, label: 'shipped an update in the last 12 months', tone: 'candle' as const },
                { value: niche.fading, of: niche.count, label: 'fading: no update in more than 2 years', tone: niche.fading ? ('ember' as const) : undefined },
                ...(report.compare?.market.recent ? [{ value: report.compare.market.recent.reached100, of: report.compare.market.recent.launched, label: `launched in ${report.compare.market.recent.years} reached 100 ratings` }] : []),
              ]
            : [
                { value: report.cohort.gone, of: report.cohort.active + report.cohort.gone, label: 'with a proven fate are gone', tone: 'ember' as const },
                { value: report.cohort.active, label: 'still running', tone: 'candle' as const },
                ...(repos ? [{ value: repos, of: cohort.length, label: 'are code repositories, not products with a site' }] : []),
                ...(report.lifelines.medianGoneMonths !== undefined && report.lifelines.goneMonths.length >= 3 ? [{ value: `${Math.round(report.lifelines.medianGoneMonths)} mo`, label: 'median time a closed site was seen alive' }] : []),
              ]
        }
      />
      <Reveal className="row" style={{ marginBottom: 28, justifyContent: 'space-between' }}>
        <ViewToggle report={report} view={view} setView={setView} />
        <span className="muted small" style={{ maxWidth: 620 }}>
          {view === 'apps' && niche ? niche.note : report.headline.enough ? `${report.cohort.active} still running and ${report.cohort.gone} closed or inactive, each status decided by written rules from dated evidence.` : `Fewer than ${report.headline.minForRate} verified cases: counts only, no rates.`}
        </span>
      </Reveal>
      {view === 'web' && cohort.length >= 4 && repos * 2 > cohort.length && (
        <p className="warn" style={{ marginBottom: 24 }}>{repos} of {cohort.length} are code repositories, not products with a site: read this set as experiments, not as a market.</p>
      )}
      {view === 'apps' && niche ? (
        <div className="field-grid">
          <Reveal className="fg-main"><Attention report={report} hot={hot} onHot={onHot} onOpen={onOpen} /></Reveal>
          <Reveal className="fg-side" delay={80}><Entrants report={report} hot={hot} onHot={onHot} onOpen={onOpen} /></Reveal>
          <Reveal className="fg-wide" delay={140}><Stores report={report} /></Reveal>
        </div>
      ) : (
        <Reveal>
          <div className="card">
            <div className="kicker">By launch year</div>
            <div className="h-card">Who is still here, by the year they started.</div>
            <ul className="list small" style={{ columns: '2 320px', columnGap: 40 }}>
              {report.lifelines.byLaunchYear.map((y) => (
                <li key={y.year} style={{ display: 'grid', gridTemplateColumns: '52px 1fr auto', gap: 10, alignItems: 'center', breakInside: 'avoid' }}>
                  <span className="mono">{y.year}</span>
                  <span className="dots" aria-hidden="true">{Array.from({ length: y.launched }, (_, i) => <i key={i} className={i < y.stillRunning ? 'on' : undefined} style={{ color: 'var(--candle)' }} />)}</span>
                  <span className="mono muted">{y.stillRunning} of {y.launched} running</span>
                </li>
              ))}
            </ul>
            {report.lifelines.medianGoneMonths !== undefined && report.lifelines.goneMonths.length >= 3 && <p className="small" style={{ marginTop: 10 }}>Closed sites were seen alive for a median of {Math.round(report.lifelines.medianGoneMonths)} months (a lower bound: we know the last capture, not the closing day).</p>}
          </div>
        </Reveal>
      )}
      <Reveal className="gap-l">
        <Lifelines key={view} report={report} rows={rows} view={view} focusId={hot ?? focusId} onOpen={onOpen} />
        {(undated.length > 0 || groups.length > 0) && (
          <div style={{ marginTop: 18 }}>
            {undated.length > 0 && (
              <p className="small muted" style={{ marginBottom: 10 }}>
                Without a launch date, not drawn: {undated.map((p, i) => <span key={p.id}>{i > 0 && ', '}<button className="linklike" onClick={() => onOpen(p.id)}>{displayName(p)}</button></span>)}.
              </p>
            )}
            {groups.length > 0 && (
              <More label={`${others.length} more products were found and left out of this count: see each one, and why`}>
                <div className="card flat">
                  {groups.map((g, gi) => (
                    <div key={g.r} style={{ marginTop: gi ? 16 : 0 }}>
                      <div className="kicker" style={g.r === 'not_same_idea' ? { color: 'var(--spectral)' } : undefined}>{EXCLUDED[g.r]} · {g.peers.length}</div>
                      <div className="small" style={{ marginTop: 6, lineHeight: 2 }}>
                        {g.peers.map((p, i) => <span key={p.id}>{i > 0 && ' · '}<button className="linklike mono" onClick={() => onOpen(p.id)} title={p.relevance?.reason}>{displayName(p)}</button></span>)}
                      </div>
                    </div>
                  ))}
                </div>
              </More>
            )}
          </div>
        )}
      </Reveal>
    </ChapterSection>
  );
}
