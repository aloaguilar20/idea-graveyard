import { useState } from 'react';
import type { Report } from '../../core/report';
import { WEB_CLAIMS, WEB_CLAIM_LABEL, type WebCell, type WebRow } from '../../core/webCompare';
import { cleanQuote, priceText } from '../format';
import { ChapterSection, Count, Detail, Ext, KeyStrip, PickRow, Reveal } from './bits';
import type { Chapter } from './story';

/**
 * Where you stand, for web products (UX_UI 2.5): your page next to the living products of the same idea and
 * the alternatives a buyer weighs (🔮), claim by claim, each with the words it comes from.
 */
export function StandWeb({ c, report, hot, onHot, onOpen }: { c: Chapter; report: Report; hot?: string; onHot: (id?: string) => void; onOpen: (id: string) => void }) {
  const w = report.webCompare!;
  const you = w.you!;
  const [pick, setPick] = useState<string>(w.rows[0].id);
  const sel = w.rows.find((r) => r.id === pick) ?? w.rows[0];
  const gaps = w.claims.filter((x) => w.gaps.includes(x.key));
  const title = gaps.length
    ? `${gaps.length} ${gaps.length === 1 ? 'thing most of them say that your page does not' : 'things most of them say that your page does not'}.`
    : 'Your page says what most of them say.';
  const yes = (r: WebRow) => WEB_CLAIMS.filter((k) => r.cells[k]?.value).length;
  return (
    <ChapterSection c={c} tone="paper" title={title} lede={`Your page next to ${w.rows.length} products still running: the same idea, and alternatives a buyer weighs (🔮, the AI's reading). Every cell is the page's own words, with its link.`}>
      <KeyStrip
        label="What they say on their pages, and what you say"
        items={w.claims.filter((x) => x.of > 0).map((x) => ({ value: x.have, of: x.of, label: x.label, sub: x.you === undefined ? 'your page: no data' : x.you ? 'your page: yes' : 'your page: no', tone: w.gaps.includes(x.key) ? ('ember' as const) : x.have ? ('candle' as const) : ('mist' as const) }))}
      />
      <div className="master">
        <Reveal>
          <div className="card">
            <div className="kicker">Still running · {w.rows.length}</div>
            <div className="h-card">Choose one to read its page next to yours.</div>
            <div className="list-head" aria-hidden="true"><span /><span>Product</span><span>Claims made</span><span>Entry price</span></div>
            {w.rows.map((r, i) => (
              <PickRow
                key={r.id}
                n={i + 1}
                name={r.name}
                sub={[r.named ? 'you named it' : null, r.kind === 'same_idea' ? 'same idea' : '🔮 alternative'].filter(Boolean).join(' · ')}
                bar={yes(r) / WEB_CLAIMS.length}
                tone={r.kind === 'same_idea' ? 'var(--candle)' : 'var(--stone)'}
                value={r.price?.entry ? priceText(r.price.entry) : '—'}
                valueSub={r.price?.model && r.price.model !== 'unknown' ? r.price.model.replace('_', ' ') : undefined}
                selected={r.id === pick}
                hot={r.id === hot}
                onHover={(on) => onHot(on ? r.id : undefined)}
                onClick={() => setPick(r.id)}
                label={`${r.name}: ${yes(r)} of ${WEB_CLAIMS.length} claims, entry price ${r.price?.entry ? priceText(r.price.entry) : 'not found'}. Compare with your page.`}
              />
            ))}
          </div>
        </Reveal>
        <Reveal delay={60}>
          <Detail kicker={sel.kind === 'same_idea' ? 'Same idea' : '🔮 Alternative a buyer weighs'} title={<button className="linklike" style={{ color: 'inherit', textDecoration: 'none', fontFamily: 'inherit', fontSize: 'inherit' }} onClick={() => onOpen(sel.id)}>{sel.name} ▸</button>}>
            {sel.promise && <p className="small" style={{ marginBottom: 10 }}>“{cleanQuote(sel.promise.quote, 160)}” <Ext href={sel.promise.url}>page ↗</Ext></p>}
            <table className="small" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <caption className="sr-only">{`${sel.name} and your page, claim by claim`}</caption>
              <thead><tr><th scope="col" style={{ textAlign: 'left' }}>Claim</th><th scope="col" style={{ textAlign: 'left' }}>{sel.name}</th><th scope="col" style={{ textAlign: 'left' }}>Your page</th></tr></thead>
              <tbody>
                <tr>
                  <th scope="row" style={{ textAlign: 'left', fontWeight: 400, padding: '6px 8px 6px 0' }}>Entry price</th>
                  <td style={{ padding: '6px 8px 6px 0' }}>{sel.price?.entry ? <>{priceText(sel.price.entry)}{sel.price.url && <> <Ext href={sel.price.url}>↗</Ext></>}</> : <span className="muted">not found</span>}</td>
                  <td>{you.price?.entry ? <>{priceText(you.price.entry)}{you.price.url && <> <Ext href={you.price.url}>↗</Ext></>}</> : <span className="muted">not found</span>}</td>
                </tr>
                {WEB_CLAIMS.map((k) => (
                  <tr key={k} style={{ borderTop: '1px solid var(--line)' }}>
                    <th scope="row" style={{ textAlign: 'left', fontWeight: 400, padding: '6px 8px 6px 0' }}>{WEB_CLAIM_LABEL[k]}</th>
                    <td style={{ padding: '6px 8px 6px 0' }}><CellView cell={sel.cells[k]} /></td>
                    <td><CellView cell={you.cells[k]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Detail>
        </Reveal>
      </div>
      <Reveal className="gap-l">
        <div className="card">
          <div className="kicker">Claim by claim, all of them</div>
          <ul className="list small" style={{ marginTop: 8 }}>
            {w.claims.map((x) => (
              <li key={x.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <span>{x.label}{w.gaps.includes(x.key) && <b className="ember"> · most of them say it, your page doesn't</b>}</span>
                <span className="row" style={{ gap: 10 }}><Count have={x.have} of={x.of} /><span className="muted">your page: {x.you === undefined ? 'no data' : x.you ? 'yes' : 'no'}</span></span>
              </li>
            ))}
          </ul>
          <p className="muted small" style={{ marginTop: 10 }}>Counted over the products with something read for that claim. These are what their pages say, not a measure of what works.</p>
        </div>
      </Reveal>
    </ChapterSection>
  );
}

function CellView({ cell }: { cell?: WebCell }) {
  if (!cell) return <span className="muted">no data</span>;
  return (
    <span>
      <b style={{ color: cell.value ? 'var(--bone)' : 'var(--mist)' }}>{cell.value ? '✓ yes' : '✗ no'}</b>
      {cell.quote ? <span className="muted"> · “{cleanQuote(cell.quote, 70)}”</span> : cell.note && <span className="muted"> · {cell.note}</span>}
      {cell.url && <> <Ext href={cell.url}>↗</Ext></>}
    </span>
  );
}
