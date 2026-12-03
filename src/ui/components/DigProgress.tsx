import type { Progress, Stage } from '../../analysis/orchestrator';
import type { Report } from '../../core/report';
import { displayName, fmtDate } from '../format';
import { digLine } from '../nudges';
import { Nudge } from './Nudge';

const ORDER: Stage[] = ['search', 'apps', 'check', 'relevance', 'read', 'ghost', 'reviews', 'growth', 'user', 'done'];
const at = (p: Progress, s: Stage): 'done' | 'now' | 'waiting' => {
  const i = ORDER.indexOf(p.stage), j = ORDER.indexOf(s);
  return i > j ? 'done' : i === j ? 'now' : 'waiting';
};

/** The live dig (UX_UI §6): one row per source with real counts, then the first results as they are decided. */
export function DigProgress({ progress, report, seconds, withApps }: { progress: Progress; report?: Report; seconds: number; withApps: boolean }) {
  const sum = (k: 'showHnTotal' | 'githubTotal') => report?.terms.reduce((n, t) => n + (t[k] ?? 0), 0) ?? 0;
  const failed = (s: keyof Progress['sources']) => progress.sources[s]?.failed ?? 0;
  const searchState = at(progress, 'search');
  const checkState = at(progress, 'check');
  const checkText = checkState === 'waiting' ? 'waiting for the list of products' : checkState === 'now' ? `${progress.done} of ${progress.total} checked` : 'done';
  const readState: 'done' | 'now' | 'waiting' = ORDER.indexOf(progress.stage) >= ORDER.indexOf('relevance') ? (progress.stage === 'done' ? 'done' : 'now') : 'waiting';
  const readText =
    progress.stage === 'relevance' ? 'sorting the same idea from look-alikes'
    : progress.stage === 'read' ? `reading survivors' pages · ${progress.done} of ${progress.total}`
    : progress.stage === 'ghost' ? `reading the last captures of the closed · ${progress.done} of ${progress.total}`
    : progress.stage === 'growth' ? `review pace and ad tags of the top apps · ${progress.done} of ${progress.total}`
    : progress.stage === 'user' ? 'reading your page'
    : progress.stage === 'done' ? 'done' : 'waiting: reads, never decides';

  const rows: Array<{ name: string; what: string; state: 'done' | 'now' | 'waiting'; text: string; fails: number }> = [
    { name: 'Hacker News', what: 'a forum, since 2007', state: searchState, text: searchState === 'waiting' ? '' : `${sum('showHnTotal')} Show HN posts matched`, fails: failed('show_hn') },
    { name: 'GitHub', what: 'code', state: searchState, text: searchState === 'waiting' ? '' : `${sum('githubTotal').toLocaleString('en-US')} repositories matched`, fails: failed('github') },
    ...(withApps
      ? [
          {
            name: 'App Store',
            what: 'listings in several countries',
            state: at(progress, 'apps'),
            text:
              progress.stage === 'apps'
                ? progress.current === 'judging relevance'
                  ? 'sorting the same idea from look-alikes'
                  : `store ${progress.done + 1} of ${progress.total}${progress.current ? ` · ${progress.current.toUpperCase()}` : ''}`
                : at(progress, 'apps') === 'done'
                  ? `${report?.appSearch?.candidates ?? 0} apps found · ${report?.appSearch?.kept ?? 0} kept`
                  : '',
            fails: failed('itunes'),
          },
        ]
      : []),
    { name: 'Wayback Machine', what: 'a 30-year web archive', state: checkState, text: checkState === 'now' ? `last signs of life · ${checkText}` : checkText, fails: failed('wayback') },
    { name: 'DNS + HTTP', what: 'a heartbeat, today', state: checkState, text: checkText, fails: failed('dns') },
    { name: 'Workers AI', what: 'reads, never decides', state: readState, text: readText, fails: failed('ai') },
    ...(withApps
      ? [{ name: 'App Store reviews', what: 'what users write', state: at(progress, 'reviews'), text: progress.stage === 'reviews' ? `${progress.done} of ${progress.total} apps read` : at(progress, 'reviews') === 'done' ? `${report?.voice?.read ?? 0} reviews read` : '', fails: 0 }]
      : []),
  ];
  const decided = (report?.peers ?? []).filter((p) => p.inBaseRate).slice(-6).reverse();
  const color = (s: string) => (s === 'done' ? 'var(--candle)' : s === 'now' ? 'var(--bone)' : 'var(--stone)');
  const mm = Math.floor(seconds / 60), ss = seconds % 60;

  return (
    <>
    {/* Not a live region: the patience line changes every 15 s and would chatter. The counts below are announced. */}
    <Nudge line={digLine(progress.stage, progress.done, progress.total, seconds)} className="nudge-wide" />
    <section className="grid2" style={{ marginTop: 18 }} aria-live="polite">
      <div className="card">
        <h2>Digging · {mm ? `${mm} min ` : ''}{ss} s so far</h2>
        <div className="muted" style={{ fontSize: 15 }}>Sources that were never meant to work together, stitched into one record per product.</div>
        <ul className="list" style={{ marginTop: 12 }}>
          {rows.map((r) => (
            <li key={r.name} className={r.state === 'waiting' ? undefined : 'seam'} style={{ display: 'grid', gridTemplateColumns: '26px minmax(120px, 190px) 1fr', gap: 10, alignItems: 'baseline' }}>
              <span aria-hidden="true" style={{ color: color(r.state), fontWeight: 600 }}>{r.state === 'done' ? '✓' : r.state === 'now' ? '…' : '·'}</span>
              <span style={{ color: color(r.state) }}>
                {r.name}
                <br />
                <span className="muted small">{r.what}</span>
              </span>
              <span className="mono small">
                {r.text}
                {r.fails > 0 && <span style={{ color: 'var(--ember)' }}> · {r.fails} failed</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="card">
        <div className="kicker" style={{ color: 'var(--candle)' }}>First results</div>
        <h2>{report ? `${report.funnel.found} products matched.` : 'Searching…'} {checkState === 'now' ? 'Checking which are still alive.' : ''}</h2>
        {decided.length > 0 ? (
          <ol style={{ paddingLeft: 20, lineHeight: 1.9, fontSize: 15, margin: '10px 0 0' }}>
            {decided.map((p) => (
              <li key={p.id}>
                <span className="mono">{displayName(p)}</span> ·{' '}
                {p.status === 'active' ? <span style={{ color: 'var(--candle)' }}>still running</span> : <span className="muted">{p.statusLabel.toLowerCase()}{p.closure ? ` · last seen ${fmtDate(p.closure.lastAlive, 'month')}` : ''}</span>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">Statuses appear here as each product is checked.</p>
        )}
        <p className="muted small" style={{ marginTop: 14 }}>A full dig takes a few minutes, mostly waiting politely for the Wayback Machine.</p>
      </div>
    </section>
    </>
  );
}
