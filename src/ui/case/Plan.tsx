import { useEffect, useMemo, useState } from 'react';
import type { Move } from '../../core/benchmark';
import { buildBrief } from '../../core/brief';
import type { Report } from '../../core/report';
import { cleanQuote, displayName, priceText, whereRead } from '../format';
import { PriceChart } from '../components/PriceChart';
import { ProductProfile } from '../components/ProductProfile';
import { ChapterSection, CopyButton, Count, Ext, KeyStrip, Reveal } from './bits';
import { coveredMoves, moveFraction, openMoves, planHeadline, planMarkdown, type Chapter } from './story';

export type MoveStatus = 'todo' | 'testing' | 'kept' | 'dropped';
export interface MoveLog { s: MoveStatus; note?: string; at?: string }
export type PlanState = Record<string, MoveLog>;
const STATUS: Array<{ id: MoveStatus; label: string }> = [{ id: 'todo', label: 'To do' }, { id: 'testing', label: 'Testing' }, { id: 'kept', label: 'Kept' }, { id: 'dropped', label: 'Dropped' }];
const STRENGTH: Record<Move['strength'], string> = {
  differentiator: 'Survivors did this more',
  gap: 'Your gap',
  survivor_trait: "Survivors' habit",
  table_stakes: 'Expected',
  small_sample: 'Pattern · small sample',
  user_complaints: "From competitors' reviews",
  growth_signal: 'From how they grow',
};
const EFFORT: Record<Move['effort'], string> = { S: 'Hours', M: 'Days', L: 'Weeks' };
const HORIZON: Record<Move['horizon'], string> = { this_week: 'Try this week', next: 'Next', stop: 'Consider stopping' };
const today = () => new Date().toISOString().slice(0, 10);

/** Where each move stands for this reader, with what they learned. Kept in this browser only: nothing is sent anywhere. */
export function usePlan(slug: string): [PlanState, (id: string, patch: Partial<MoveLog>) => void] {
  const key = `idea-graveyard:plan:${slug}`;
  const [state, setState] = useState<PlanState>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, MoveLog | string>;
      return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === 'string' ? { s: 'todo' as const } : v]));
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Private mode or blocked storage: the plan still works for this visit.
    }
  }, [key, state]);
  return [state, (id, patch) => setState((p) => ({ ...p, [id]: { ...(p[id] ?? { s: 'todo' }), ...patch, ...(patch.s ? { at: today() } : {}) } }))];
}

/** How much a move stands on: a complaint counted in dozens of reviews is not a habit seen in two apps. */
function weightOf(move: Move): { label: string; tone: string } | undefined {
  const f = moveFraction(move);
  if (!f) return undefined;
  if (move.strength === 'growth_signal') return { label: /None of them is rising/.test(move.why) ? 'A habit of the leaders, not a proven result' : 'Seen in apps that are rising', tone: 'var(--mist)' };
  if (f.of >= 20 && f.have / f.of >= 0.2) return { label: 'Strong: a large share of what was read', tone: 'var(--candle)' };
  return f.have >= 5 ? { label: 'Solid count', tone: 'var(--candle)' } : { label: 'Small count: read it as a lead', tone: 'var(--mist)' };
}

function MoveCard({ move, n, report, first, log, onLog }: { move: Move; n: number; report: Report; first: boolean; log: MoveLog; onLog: (patch: Partial<MoveLog>) => void }) {
  const f = moveFraction(move);
  const w = weightOf(move);
  const name = (id: string) => {
    const p = report.peers.find((q) => q.id === id);
    return p ? displayName(p) : id;
  };
  const closed = log.s === 'kept' || log.s === 'dropped';
  return (
    <article className={`card move${first ? ' hot' : ''}${log.s === 'dropped' ? ' done' : ''}`} aria-labelledby={`move-${move.id}`}>
      <div className="move-head">
        <div className="row" style={{ gap: 8 }}>
          <span className="move-n">MOVE {String(n).padStart(2, '0')}</span>
          <span className="pill">{STRENGTH[move.strength]}</span>
          <span className="pill">Effort: {EFFORT[move.effort]}</span>
        </div>
        <div className="seg candle-on" role="group" aria-label={`Status of: ${move.title}`}>
          {STATUS.map((s) => <button key={s.id} aria-pressed={log.s === s.id} onClick={() => onLog({ s: s.id })}>{s.label}</button>)}
        </div>
      </div>
      <h3 id={`move-${move.id}`}>{move.title}</h3>
      {f && (
        <div className="move-ev">
          <span className="frac" style={{ color: move.strength === 'user_complaints' ? 'var(--ember)' : 'var(--candle)' }}>{f.have}<small> of {f.of}</small></span>
          <span style={{ lineHeight: 1.4 }}>{f.rest}{w && <span className="small" style={{ display: 'block', color: w.tone }}>{w.label}</span>}</span>
        </div>
      )}
      {move.id === 'price_range' && report.benchmark.priceComparison && <PriceChart pc={report.benchmark.priceComparison} />}
      {move.you && (
        <div className="you-line">
          <span className={`you-mark ${move.you.status === 'yes' ? 'yes' : 'no'}`} aria-hidden="true">{move.you.status === 'yes' ? '✓' : move.you.status === 'no' ? '✗' : '?'}</span>
          <span><b>You:</b> {move.you.note}</span>
        </div>
      )}
      <div className="test">
        <dl className="kv">
          <dt>Test</dt>
          <dd>{move.howToTest} <span className="muted small">· our suggestion</span></dd>
          <dt>Measure</dt>
          <dd>{move.measure}</dd>
        </dl>
      </div>
      {log.s !== 'todo' && (
        <label className="small" style={{ display: 'block', marginTop: 14 }}>
          <span className="kicker" style={{ display: 'block', marginBottom: 6 }}>{closed ? `What you learned · ${log.s} ${log.at ?? ''}` : `Your notes · testing since ${log.at ?? 'today'}`}</span>
          <input className="input" style={{ width: '100%', fontSize: 15, padding: '10px 14px' }} value={log.note ?? ''} placeholder={closed ? 'The number you saw, and why you decided' : 'Baseline today, and the date you will decide'} onChange={(e) => onLog({ note: e.target.value })} />
        </label>
      )}
      <details style={{ marginTop: 14 }}>
        <summary className="small">The evidence in full{move.supporters.length ? ` · ${move.supporters.length} ${move.supporters.length === 1 ? 'source' : 'sources'}` : ''}</summary>
        <p className="small" style={{ lineHeight: 1.6, color: 'var(--mist)', marginTop: 8 }}>{move.why}</p>
        <ul className="list" style={{ marginTop: 6 }}>
          {move.supporters.map((sp) => (
            <li key={sp.peerId + sp.url + sp.note} className="small" style={{ borderTop: 0, padding: '5px 0', lineHeight: 1.5 }}>
              <Ext href={sp.url} className="mono">{name(sp.peerId)}</Ext> “{cleanQuote(sp.note, 170)}” <span className="muted">· {whereRead(sp.url, report.analyzedAt)}</span>
            </li>
          ))}
        </ul>
      </details>
    </article>
  );
}

function YourProduct({ report }: { report: Report }) {
  const u = report.userProduct;
  if (!u) {
    return (
      <div className="card hot">
        <div className="kicker candle">Make it about your product</div>
        <p style={{ fontSize: 16, lineHeight: 1.5, margin: '8px 0 12px' }}>Add your page or pitch deck and every move says where you stand, quoting you.</p>
        <a className="btn primary" href={`#/?idea=${encodeURIComponent(report.idea)}`}>Add my product</a>
      </div>
    );
  }
  const label = u.label === 'your pitch deck' ? 'from your pitch deck' : u.label === 'your self-reported data' ? 'self-reported' : 'from your page';
  const p = u.profile;
  return (
    <div className="card">
      <div className="kicker candle">Your product · {label}</div>
      {u.error ? (
        <p className="warn" style={{ marginTop: 8 }}>We couldn't read that page ({u.error}). Try your pitch deck instead.</p>
      ) : (
        <>
          {u.facts?.promise && <p className="quote" style={{ fontSize: 21, margin: '10px 0 8px' }}>{cleanQuote(u.facts.promise.quote, 150)}</p>}
          <ul className="list small">
            {report.compare?.you?.price ? <li><span className="muted">Price · </span>{report.compare.you.price} · {report.compare.you.modelText}</li> : u.price?.entry ? <li><span className="muted">Price · </span>{priceText(u.price.entry)}</li> : null}
            {p?.platforms.length ? <li><span className="muted">Runs on · </span>{p.platforms.map((x) => x.value.replace(/\|/g, ', ')).join(', ')}</li> : null}
            {p?.languages.length ? <li><span className="muted">Languages · </span>{p.languages.map((x) => x.value).join(', ')}</li> : null}
            {u.facts?.audience && <li className="spectral">🔮 Audience, our reading: {u.facts.audience.value}</li>}
            {p?.differentiators.slice(0, 2).map((d, i) => <li key={i} className="spectral">🔮 Sets it apart, our reading: {d.value}</li>)}
            {!u.facts?.promise && !u.price && <li className="muted">We found nothing we could quote.</li>}
          </ul>
          {(p || u.app) && (
            <details style={{ marginTop: 8 }}>
              <summary className="small">Everything your site says, page by page, with its quote</summary>
              <ProductProfile profile={p} app={u.app} googlePlay={u.googlePlay} />
            </details>
          )}
        </>
      )}
    </div>
  );
}

function Agent({ report, slug, plan }: { report: Report; slug: string; plan: PlanState }) {
  const text = useMemo(() => buildBrief(report), [report]);
  const href = useMemo(() => URL.createObjectURL(new Blob([text], { type: 'text/markdown' })), [text]);
  useEffect(() => () => URL.revokeObjectURL(href), [href]);
  const prompt = `Read market-brief-${slug}.md and follow its instructions for this repository.`;
  return (
    <div className="card hot agent">
      <div className="kicker candle">Hand it to your coding agent</div>
      <div className="h-card">The evidence, where the product is built.</div>
      <p className="small" style={{ lineHeight: 1.55, color: 'var(--mist)' }}>A market brief for Kiro, Claude Code or any agent: every fact cited, at most 5 small changes proposed, prices never touched without asking.</p>
      <div className="row" style={{ marginTop: 12 }}>
        <a className="btn primary" href={href} download={`market-brief-${slug}.md`}>Download brief (.md)</a>
        <CopyButton text={text} label="Copy brief" />
      </div>
      <pre aria-label="Prompt for your agent">{prompt}</pre>
      <div className="row" style={{ marginTop: 8 }}>
        <CopyButton text={prompt} label="Copy prompt" className="btn sm" />
        <CopyButton text={planMarkdown(report, plan)} label="Copy plan as checklist" className="btn sm" />
        <button className="btn sm" onClick={() => window.print()}>Print the case</button>
      </div>
      <p className="muted small" style={{ marginTop: 12, lineHeight: 1.6 }}>
        With the Idea Graveyard MCP installed, the agent can also ask live:
      </p>
      <div className="row" style={{ gap: 6, marginTop: 6 }}>{['get_case', 'compare_apps', 'complaints', 'trait_quotes', 'get_reviews', 'market_brief', 'dig'].map((t) => <code key={t} className="pill mono" style={{ fontSize: 12 }}>{t}</code>)}</div>
    </div>
  );
}

export function Plan({ c, report, slug, plan, setPlan }: { c: Chapter; report: Report; slug: string; plan: PlanState; setPlan: (id: string, patch: Partial<MoveLog>) => void }) {
  const b = report.benchmark;
  const open = openMoves(report);
  const covered = coveredMoves(report);
  const { read } = report.cohort;
  const v = report.voice;
  const started = open.filter((m) => (plan[m.id]?.s ?? 'todo') !== 'todo').length;
  const kept = open.filter((m) => plan[m.id]?.s === 'kept').length;
  const quick = open.filter((m) => m.effort === 'S').length;
  const basis = [
    read.active ? `the pages of ${read.active} products still running` : '',
    read.gone ? `the last captures of ${read.gone} that closed` : '',
    v ? `${v.read} App Store reviews of ${v.apps.length} same-idea apps` : '',
    report.growth ? (report.growth.unit === 'hn_links' ? `the Hacker News links and promotion signals of ${report.growth.counts.apps} top products` : `the review pace and promotion signals of ${report.growth.counts.apps} top apps`) : '',
  ].filter(Boolean);
  let n = 0;
  // The headline is the move; the count behind it opens the paragraph.
  const [title, count] = (() => {
    const h = planHeadline(report);
    const i = h.indexOf('. ');
    return i > 0 ? [h.slice(0, i + 1), h.slice(i + 2)] : [h, ''];
  })();
  return (
    <ChapterSection c={c} tone="glow" title={title} lede={basis.length ? `${count ? `${count} ` : ''}Built from ${basis.join(basis.length > 2 ? ', ' : ' and ')}. Each move carries its count, a cheap test and a measure; the test is our suggestion, the count is not.` : c.question}>
      <KeyStrip
        label="Your plan, in numbers"
        items={[
          ...(covered.length ? [{ value: covered.length, label: `loudest ${covered.length === 1 ? 'complaint' : 'complaints'} your page already answers`, sub: 'your edge: keep it', tone: 'candle' as const }] : []),
          { value: open.length, label: `${open.length === 1 ? 'move' : 'moves'} to test`, sub: quick ? `${quick} take hours, not days` : undefined },
          { value: started, of: open.length, label: 'in test or decided', sub: kept ? `${kept} kept` : 'saved in this browser', tone: started ? ('candle' as const) : ('mist' as const) },
        ]}
      />
      <div className="split">
        <div className="stack">
          {covered.length > 0 && (
            <Reveal>
              <section className="card hot" aria-label="Your edge">
                <div className="kicker candle">Your edge · already on your page</div>
                <div className="h-card">You already answer {covered.length === 1 ? 'a complaint' : `${covered.length} of the complaints`} competitors' users write most.</div>
                {covered.map((m) => {
                  const f = moveFraction(m);
                  return (
                    <div key={m.id} className="move-ev" style={{ alignItems: 'flex-start' }}>
                      {f && <span className="frac ember">{f.have}<small> of {f.of}</small></span>}
                      <span style={{ lineHeight: 1.45 }}>
                        <b>{m.title}.</b> {f ? `${f.rest[0].toUpperCase()}${f.rest.slice(1)}.` : ''}
                        <span className="small" style={{ display: 'block', marginTop: 4 }}><span className="you-mark yes" aria-hidden="true" style={{ display: 'inline-grid', width: 18, height: 18, fontSize: 11, marginRight: 6, verticalAlign: -3 }}>✓</span>{m.you?.note}</span>
                        <span className="small muted" style={{ display: 'block', marginTop: 4 }}>Worth checking that the product does what the page says: {m.howToTest}</span>
                      </span>
                    </div>
                  );
                })}
                <p className="muted small" style={{ marginTop: 8 }}>Counted in reviews of competitors; it says what their users miss, not how yours will react.</p>
              </section>
            </Reveal>
          )}
          {b.moves.length === 0 && (
            <div className="card">
              <div className="h-card">No move is backed well enough yet</div>
              <p className="muted">A move needs at least 3 products behind it and a difference between the living and the closed. We could read the pages of {read.active} still running and {read.gone} closed, too few to compare. Open the field to read each record.</p>
            </div>
          )}
          {(['this_week', 'next', 'stop'] as const).map((h) => {
            const group = open.filter((m) => m.horizon === h);
            if (!group.length) return null;
            return (
              <section key={h} className="stack" aria-label={HORIZON[h]}>
                <div className="kicker" style={{ color: h === 'stop' ? 'var(--ember)' : 'var(--bone)' }}>{HORIZON[h]} · {group.length}</div>
                {group.map((m) => {
                  n++;
                  return <Reveal key={m.id}><MoveCard move={m} n={n} report={report} first={n === 1} log={plan[m.id] ?? { s: 'todo' }} onLog={(patch) => setPlan(m.id, patch)} /></Reveal>;
                })}
              </section>
            );
          })}
        </div>
        <div className="stack sticky">
          {report.compare && <Reveal><Agent report={report} slug={slug} plan={plan} /></Reveal>}
          <Reveal delay={60}><YourProduct report={report} /></Reveal>
          {b.marketNote && (
            <div className="card" style={{ borderColor: 'var(--spectral)' }}>
              <div className="kicker spectral">🔮 Our reading · opinion</div>
              <p style={{ fontSize: 15, lineHeight: 1.55, marginTop: 6 }}>{b.marketNote.text}</p>
            </div>
          )}
          {b.tableStakes.length > 0 && (
            <div className="card">
              <div className="kicker">Did not separate them</div>
              <p className="muted small" style={{ marginTop: 4 }}>Common to the living and the closed, so they don't explain who lasted. Expected, not decisive.</p>
              <ul className="list small" style={{ marginTop: 8 }}>
                {b.tableStakes.map((t) => (
                  <li key={t.trait}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span>{t.label[0].toUpperCase() + t.label.slice(1)}</span><span className="muted">{t.you === 'yes' ? 'you ✓' : t.you === 'no' ? 'you ✗' : ''}</span></div>
                    <div className="row" style={{ gap: 16, marginTop: 4 }}><Count have={t.activeHave} of={t.activeWithData} /><Count have={t.closedHave} of={t.closedWithData} color="var(--stone)" /></div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="card flat">
            <div className="kicker">How to read this</div>
            <p className="small" style={{ lineHeight: 1.55, marginTop: 6 }}>What they had in common, not what kept them alive. Tests are our suggestion; we invent no benchmarks, so every measure is against your own baseline.</p>
            {report.notes.map((x) => <p key={x} className="muted small" style={{ marginTop: 8 }}>{x}</p>)}
          </div>
        </div>
      </div>
    </ChapterSection>
  );
}
