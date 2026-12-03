import type { Report } from '../../core/report';
import { cleanQuote, fmtDate, hostOf } from '../format';
import { ChapterSection, Ext, KeyStrip, Reveal } from './bits';
import type { Chapter } from './story';

const SOURCE_NAME: Record<string, string> = { show_hn: 'Show HN', github: 'GitHub', itunes: 'App Store', wayback: 'Wayback', http: 'HTTP', dns: 'DNS', rdap: 'RDAP', pages: 'Pages', ai: 'Workers AI' };
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Coroner's notes (UX_UI §4.6): what was checked, what was left out and why, and what the AI was caught doing. Always shown. */
export function Proof({ c, report, removed, precomputed, onRestore }: { c: Chapter; report: Report; removed: number; precomputed: boolean; onRestore: () => void }) {
  const f = report.funnel;
  const ai = report.coverage.ai;
  const failed = report.coverage.sources.filter((s) => s.state === 'failed');
  const parts = [
    { n: f.shown, label: 'web products and repos with a proven fate', color: 'var(--candle)' },
    { n: f.appSearchOnly, label: 'apps found only through App Store search (live apps only, so not in any rate)', color: 'var(--bone)' },
    { n: f.notSameIdea, label: 'judged a different idea 🔮', color: 'var(--spectral)' },
    { n: f.aiSuggested ?? 0, label: 'known attempts the AI named 🔮 (checked, shown, not counted)', color: 'var(--moss)' },
    { n: f.unknownFate, label: 'with no clear fate', color: 'var(--stone)' },
    { n: f.yourProduct, label: 'your own product', color: 'var(--link)' },
  ].filter((p) => p.n > 0);
  const s = report.appSearch;
  return (
    <ChapterSection c={c} tone="paper" last title={`${f.found} products found. Here is where every one of them went.`} lede="Every status is decided by written rules from dated evidence, never by the AI. What we could not check is listed, not hidden.">
      <KeyStrip
        label="How we know, in numbers"
        items={[
          { value: report.coverage.peersWithProvenStatus, of: f.found, label: 'products with a status proven by dated evidence' },
          { value: report.stitch.length, label: 'sources stitched into one record per product', sub: report.stitch.map((x) => x.label).join(', ') },
          { value: ai.rejected.length, label: `AI ${ai.rejected.length === 1 ? 'quote' : 'quotes'} caught and thrown away`, sub: 'every quote is checked against the page', tone: ai.rejected.length ? ('ember' as const) : undefined },
          { value: ai.costUsd < 0.01 ? '<1¢' : `$${ai.costUsd.toFixed(2)}`, label: 'AI cost of the whole case', sub: `cap ${Math.round(ai.capUsd * 100)}¢` },
        ]}
      />
      <Reveal>
        <div className="card">
          <div className="funnel" role="img" aria-label={parts.map((p) => `${p.n} ${p.label}`).join('; ')}>
            {parts.map((p) => <span key={p.label} style={{ flex: p.n, background: p.color, color: p.color === 'var(--stone)' ? '#101216' : undefined }}>{p.n}</span>)}
          </div>
          <ul className="row small" style={{ listStyle: 'none', padding: 0, margin: '12px 0 0', gap: '6px 20px' }}>
            {parts.map((p) => <li key={p.label}><span aria-hidden="true" style={{ color: p.color }}>■</span> <b className="mono">{p.n}</b> {p.label}</li>)}
          </ul>
          {removed > 0 && <p className="small" style={{ marginTop: 10 }}>You removed {plural(removed, 'product')}; everything was recounted. <button className="linklike" onClick={onRestore}>Put {removed === 1 ? 'it' : 'them'} back</button></p>}
        </div>
      </Reveal>
      <Reveal delay={60} style={{ marginTop: 18 }}>
        <div className="card">
          <div className="kicker">Stitched from sources that were never meant to work together</div>
          <div className="stitch" style={{ marginTop: 14 }}>
            {report.stitch.map((x, i) => (
              <span key={x.source} className="stitch-node">
                {i > 0 && <span className="stitch-seam" aria-hidden="true" />}
                <span className={`stitch-box${x.failed ? ' failed' : ''}`}>
                  <span className="kicker" style={{ display: 'block', color: x.source === 'ai' ? 'var(--spectral)' : undefined }}>{x.label}</span>
                  <span className="c">{x.source === 'ai' && x.count === 0 ? '✓' : x.count.toLocaleString('en-US')}</span>
                  <span className="small muted" style={{ display: 'block' }}>{x.source === 'ai' && x.count === 0 ? 'every quote checked' : x.unit}{x.failed && <span className="ember"> · partial</span>}</span>
                </span>
              </span>
            ))}
          </div>
          <ul className="row small" style={{ listStyle: 'none', padding: 0, margin: '16px 0 0', gap: '6px 16px' }} aria-label="Sources checked">
            {report.coverage.sources.map((x) => (
              <li key={x.source}><span aria-hidden="true" style={{ color: x.state === 'checked' ? 'var(--candle)' : 'var(--ember)' }}>{x.state === 'checked' ? '✓' : '✗'}</span> {SOURCE_NAME[x.source] ?? x.source}<span className="sr-only"> {x.state}</span></li>
            ))}
            <li className="muted">– Google Play: not covered (no public API; its pages are off limits to us)</li>
          </ul>
          {failed.map((x) => (
            <p key={x.source} className="warn" style={{ marginTop: 10 }}>
              {SOURCE_NAME[x.source] ?? x.source}: {(x.reason ?? '').replace(/\s*\([0-9a-f-]{36}\)/g, '').replace(/(AiError: )+/g, '').replace(/^Workers AI 429: Capacity temporarily exceeded, please try again\.?/, 'The AI was busy; those products were checked without it.')}{x.peersAffected ? ` (${plural(x.peersAffected, 'product')} not fully checked)` : ''}
            </p>
          ))}
        </div>
      </Reveal>
      <div className="split even" style={{ marginTop: 18 }}>
        <Reveal>
          <div className="card" style={{ borderColor: 'rgba(185, 167, 240, 0.4)', height: '100%' }}>
            <div className="kicker spectral">🔮 {ai.rejected.length ? `The AI was caught ${ai.rejected.length === 1 ? 'once' : `${ai.rejected.length} times`}` : 'What the AI did'}</div>
            <p style={{ fontSize: 15.5, lineHeight: 1.55, marginTop: 8 }}>
              {ai.usedFor.length
                ? `The AI ${[ai.usedFor.includes('relevance') && 'sorted products by idea', ai.usedFor.includes('page_facts') && 'read promises from their pages', ai.usedFor.includes('prices') && 'looked for prices'].filter(Boolean).join(' and ')}. It reads, it never decides a status. It must quote the page, and the code checks every quote before using it.`
                : 'No AI was used in this analysis.'}
            </p>
            {ai.rejected.slice(0, 3).map((r, i) => (
              <div key={i} style={{ marginTop: 12 }}>
                <del className="quote" style={{ fontSize: 20, color: 'var(--mist)' }}>{cleanQuote(r.quote, 120)}</del>
                <div className="small muted" style={{ marginTop: 2 }}>Offered as the {r.field} of <Ext href={r.url}>{hostOf(r.url)}</Ext>. The code could not find this text on the page, so it threw it away.</div>
              </div>
            ))}
            <p className="muted small" style={{ marginTop: 12 }}>AI cost of the whole case: {ai.costUsd < 0.01 ? 'under 1¢' : `$${ai.costUsd.toFixed(2)}`} (cap {Math.round(ai.capUsd * 100)}¢).</p>
          </div>
        </Reveal>
        <Reveal delay={60}>
          <div className="card" style={{ height: '100%' }}>
            <div className="kicker">How the search was run</div>
            <ul className="list small" style={{ marginTop: 8 }}>
              {report.terms.map((t) => (
                <li key={t.term} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <span className="mono">{t.term}{t.tooBroad && <span className="ember"> · too broad</span>}</span>
                  <span className="muted">{[t.showHnTotal !== undefined && `${t.showHnTotal} Show HN`, t.githubTotal !== undefined && `${t.githubTotal.toLocaleString('en-US')} GitHub`].filter(Boolean).join(' · ')}</span>
                </li>
              ))}
            </ul>
            {s && (
              <p className="small" style={{ marginTop: 10, lineHeight: 1.6 }}>
                App Store: {s.phrases.length} phrases{s.seeds.length ? ` and ${s.seeds.length} named competitors` : ''} in the {s.stores.map((x) => x.toUpperCase()).join(', ')} stores returned <b>{s.candidates}</b> apps; {s.offTopic} never mention the topic, {s.unrelated} were judged a different idea 🔮, and <b className="candle">{s.kept} were kept</b>.
                {report.voice && ` Reviews: the ${report.voice.read} most recent of ${report.voice.apps.length} apps.`}
              </p>
            )}
            {report.field && (
              <p className="small spectral" style={{ marginTop: 10, lineHeight: 1.6 }}>
                🔮 The AI proposed the field: {report.field.what ?? 'this kind of product'}{report.field.alternatives.length ? `; alternatives a buyer weighs: ${report.field.alternatives.join('; ')}` : ''}. Terms it proposed: {report.field.terms.map((t) => `“${t.term}”${t.era ? ` (${t.era})` : ''}`).join(', ')}.
                {report.field.dropped.length > 0 && <span className="muted"> The code left out {report.field.dropped.map((d) => `“${d.term}” (${d.reason})`).join(', ')}.</span>}
                {(report.field.knownFound?.length ?? 0) > 0 && (
                  <span className="muted"> Known attempts it named, checked like any product and left out of the rate: {report.field.knownFound!.map((k) => `${k.name}${k.peerId ? '' : ` (not added: ${k.note ?? 'not found'})`}`).join(', ')}.</span>
                )}
                <span className="muted"> Whether a product is the same idea, or an alternative a buyer weighs, is the AI's reading, shown on each product; every status, date and count comes from written rules.</span>
              </p>
            )}
            {s && <details style={{ marginTop: 6 }}><summary className="small">The phrases</summary><p className="small mono muted" style={{ marginTop: 6, lineHeight: 1.7 }}>{s.phrases.map((p) => `“${p}”`).join(' · ')}</p></details>}
            <p className="muted small" style={{ marginTop: 12 }}>{precomputed ? 'Precomputed' : 'Analyzed'} on {fmtDate(report.analyzedAt)}. {report.coverage.peersWithProvenStatus} of {report.coverage.peersFound} products have a status proven by dated evidence.</p>
          </div>
        </Reveal>
      </div>
    </ChapterSection>
  );
}
