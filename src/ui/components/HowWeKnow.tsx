import type { Report } from '../../core/report';
import { cleanQuote, fmtDate, hostOf } from '../format';

const SOURCE_NAME: Record<string, string> = {
  show_hn: 'Show HN',
  github: 'GitHub',
  itunes: 'App Store',
  wayback: 'Wayback',
  http: 'HTTP',
  dns: 'DNS',
  rdap: 'RDAP',
  pages: 'Pages',
  ai: 'Workers AI',
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Coroner's notes (UX_UI §4.6): what was checked, what was left out and why, and what the AI was caught doing. Always shown. */
export function HowWeKnow({ report, removed, precomputed, onRestore }: { report: Report; removed: number; precomputed: boolean; onRestore: () => void }) {
  const f = report.funnel;
  const hidden = f.found - f.shown;
  const parts = [
    f.notSameIdea && `${f.notSameIdea} were judged a different idea 🔮`,
    f.unknownFate && `${f.unknownFate} ${f.unknownFate === 1 ? 'has' : 'have'} no clear fate`,
    f.appSearchOnly && `${plural(f.appSearchOnly, 'is an app', 'are apps')} found only through App Store search, which lists live apps only`,
    f.yourProduct && 'one is your product',
  ].filter(Boolean) as string[];
  const ai = report.coverage.ai;
  const failed = report.coverage.sources.filter((s) => s.state === 'failed');

  return (
    <section className="card" aria-labelledby="how-we-know" style={{ marginTop: 22 }}>
      <div className="grid2" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div>
          <h2 id="how-we-know" className="kicker" style={{ fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 400 }}>How we know · Coroner's notes</h2>
          <p style={{ fontSize: 15, lineHeight: 1.55, margin: '6px 0 0' }}>
            {f.found} products matched{hidden > 0 ? `; ${hidden} are not counted in the rate: ${parts.join(', ')}.` : '.'} Every status is decided by written rules from dated evidence, not by the AI.
            {removed > 0 && (
              <>
                {' '}You removed {plural(removed, 'product')}. <button className="linklike" onClick={onRestore}>Put {removed === 1 ? 'it' : 'them'} back</button>
              </>
            )}
          </p>
          <ul className="row small" style={{ listStyle: 'none', padding: 0, margin: '12px 0 0', gap: 14 }} aria-label="Sources checked">
            {report.coverage.sources.map((s) => (
              <li key={s.source}>
                <span aria-hidden="true" style={{ color: s.state === 'checked' ? 'var(--candle)' : 'var(--ember)' }}>{s.state === 'checked' ? '✓' : '✗'}</span> {SOURCE_NAME[s.source] ?? s.source}
                <span className="sr-only">{s.state === 'checked' ? 'checked' : s.state}</span>
              </li>
            ))}
          </ul>
          {report.appSearch && (
            <p className="small" style={{ marginTop: 10, lineHeight: 1.55 }}>
              App Store: {report.appSearch.phrases.length} phrases{report.appSearch.seeds.length ? ` and ${report.appSearch.seeds.length} named competitors` : ''} in the {report.appSearch.stores.map((s) => s.toUpperCase()).join(', ')} stores found {report.appSearch.candidates} apps;{' '}
              {report.appSearch.offTopic} never mention the topic, {report.appSearch.unrelated} were judged a different idea 🔮, {report.appSearch.kept} were kept.
              {report.voice && ` Reviews: the ${report.voice.read} most recent of ${report.voice.apps.length} apps (iTunes RSS).`}{' '}
              <span className="muted">Not covered: Google Play (no public API, and its pages are off limits to us).</span>
            </p>
          )}
          {failed.map((s) => (
            <p key={s.source} className="warn" style={{ marginTop: 8 }}>
              {SOURCE_NAME[s.source] ?? s.source}: {(s.reason ?? '').replace(/\s*\([0-9a-f-]{36}\)/g, '').replace(/(AiError: )+/g, '').replace(/^Workers AI 429: Capacity temporarily exceeded, please try again\.?/, 'The AI was busy; those products were checked without it.')}{s.peersAffected ? ` (${plural(s.peersAffected, 'product')} not fully checked)` : ''}
            </p>
          ))}
          <p className="muted small" style={{ marginTop: 10 }}>
            {precomputed ? 'Precomputed' : 'Analyzed'} on {fmtDate(report.analyzedAt)}.
          </p>
        </div>
        <div style={{ borderLeft: '2px dashed var(--spectral)', paddingLeft: 18 }}>
          <div className="kicker" style={{ color: 'var(--spectral)' }}>{ai.rejected.length ? `The AI was caught ${ai.rejected.length === 1 ? 'once' : `${ai.rejected.length} times`}` : 'What the AI did'}</div>
          <p style={{ fontSize: 15, lineHeight: 1.55, margin: '6px 0 0' }}>
            {ai.usedFor.length
              ? `The AI ${[ai.usedFor.includes('relevance') && 'sorted products by idea', ai.usedFor.includes('page_facts') && 'read promises from their pages', ai.usedFor.includes('prices') && 'looked for prices'].filter(Boolean).join(' and ')}. It must quote the page; the code checks every quote before using it.`
              : 'No AI was used in this analysis.'}
          </p>
          {ai.rejected.slice(0, 2).map((r, i) => (
            <div key={i} style={{ marginTop: 10, fontSize: 15 }}>
              <del style={{ color: 'var(--mist)' }}>“{cleanQuote(r.quote, 120)}”</del>
              <div className="small muted">
                Offered as the {r.field} of <a href={r.url} target="_blank" rel="noreferrer">{hostOf(r.url)}</a>. The code could not find this text on the page, so it threw it away.
              </div>
            </div>
          ))}
          <p className="muted small" style={{ marginTop: 10 }}>
            AI cost: {ai.costUsd < 0.01 ? 'under 1¢' : `$${ai.costUsd.toFixed(2)}`} (cap {Math.round(ai.capUsd * 100)}¢).
          </p>
        </div>
      </div>
    </section>
  );
}
