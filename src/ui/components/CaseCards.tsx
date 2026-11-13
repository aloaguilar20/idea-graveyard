import { useEffect, useState } from 'react';
import { fmtDate } from '../format';

const plain = (n: string) => n.replace(/^Domain does not resolve.*$/, 'Domain no longer exists').replace(/^No response: .*$/, "Site doesn't answer");

export interface DemoCard {
  slug: string;
  title: string;
  idea: string;
  line: string;
  analyzedAt: string;
  stitch: string[];
  lifelines: Array<{ s: 'a' | 'g'; from: string; to: string }>;
  certificate?: Certificate;
}
export type Certificate = { name: string; status: string; closure?: { start: string; end: string }; lastAlive?: string; fromIdea?: string; rows: Array<{ date: string; source: string; note: string }> };

/** The landing's finished cases: real headline numbers from public/demo/index.json (scripts/demo-index.ts). */
export function useDemoCards(): DemoCard[] | undefined {
  return useDemoIndex().cards;
}

/** Cards plus the landing's example record (from a listed case, or another saved case when none has a closed product). */
export function useDemoIndex(): { cards?: DemoCard[]; example?: Certificate } {
  const [index, setIndex] = useState<{ cards?: DemoCard[]; example?: Certificate }>({});
  useEffect(() => {
    fetch('/demo/index.json')
      .then((r) => (r.ok ? r.json() : { cards: [] }))
      .then((d: { cards: DemoCard[]; example?: Certificate }) => setIndex({ cards: d.cards, example: d.example }))
      .catch(() => setIndex({ cards: [] }));
  }, []);
  return index;
}

/** One thin bar per product: candle color while running, stone when gone. */
function MiniLifelines({ rows, until }: { rows: DemoCard['lifelines']; until: string }) {
  if (!rows.length) return null;
  const t = (d: string) => Date.parse(d);
  const min = Math.min(...rows.map((r) => t(r.from)));
  const span = Math.max(1, t(until) - min);
  return (
    <svg viewBox="0 0 200 60" width="100%" height="60" aria-hidden="true" preserveAspectRatio="none">
      {rows.map((r, i) => {
        const y = 4 + (i * 52) / Math.max(1, rows.length - 1);
        return <line key={i} x1={(200 * (t(r.from) - min)) / span} x2={(200 * (t(r.to) - min)) / span} y1={y} y2={y} stroke={r.s === 'a' ? 'var(--candle)' : 'var(--stone)'} strokeWidth={2} strokeLinecap="round" />;
      })}
    </svg>
  );
}

export function CaseCards({ cards }: { cards: DemoCard[] }) {
  return (
    <div className="case-cards">
      {cards.map((c) => (
        <a key={c.slug} href={`#/case/${c.slug}`} className="card case-card">
          <div className="kicker">{c.title}</div>
          <div className="case-line">{c.line}</div>
          <MiniLifelines rows={c.lifelines} until={c.analyzedAt} />
          <div className="small muted">{c.stitch.slice(0, 5).join(' · ')}</div>
          <div className="small" style={{ marginTop: 6, color: 'var(--link)' }}>Open the case ▸</div>
        </a>
      ))}
    </div>
  );
}

/** A real record, cropped: how one fate is proven from dated sources. */
export function SampleCertificate({ c }: { c: Certificate }) {
  return (
    <div className="card sample-cert" aria-label={`Example record: ${c.name}`}>
      <div className="kicker" style={{ color: c.closure ? 'var(--ember)' : 'var(--stone)' }}>{c.closure ? 'Death certificate' : 'Fading record'} · a real example</div>
      <div className="cert-name">{c.name}</div>
      <div className="small muted" style={{ marginBottom: 10 }}>
        {c.status}
        {c.closure ? ` · closed between ${fmtDate(c.closure.start, 'month')} and ${fmtDate(c.closure.end, 'month')}` : c.lastAlive ? ` · last sign of life ${fmtDate(c.lastAlive, 'month')}` : ''}
      </div>
      {c.rows.map((r, i) => (
        <div key={i} className={i > 0 && c.rows[i - 1].source !== r.source ? 'cert-row seam' : 'cert-row'}>
          <span className="mono small muted">{fmtDate(r.date)}</span>
          <span className="small">{plain(r.note).length > 70 ? `${plain(r.note).slice(0, 68).replace(/\s+\S*$/, '')}…` : plain(r.note)} <span className="tag">{r.source}</span></span>
        </div>
      ))}
      <div className="small muted" style={{ marginTop: 10 }}>Sources that were never meant to work together, stitched into one record.{c.fromIdea ? ` From a dig for “${c.fromIdea}”.` : ''}</div>
    </div>
  );
}
