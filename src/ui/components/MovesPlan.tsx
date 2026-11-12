import type { Move } from '../../core/benchmark';
import type { Report } from '../../core/report';
import { cleanQuote, displayName, whereRead } from '../format';
import { PriceChart } from './PriceChart';

const HORIZON: Record<Move['horizon'], string> = { this_week: 'Try this week', next: 'Next', stop: 'Consider stopping' };
const STRENGTH: Record<Move['strength'], { text: string; color: string }> = {
  differentiator: { text: 'Survivors did this more', color: 'var(--candle)' },
  gap: { text: 'Your gap', color: 'var(--candle)' },
  survivor_trait: { text: "Survivors' habit · no closed data to compare", color: 'var(--mist)' },
  table_stakes: { text: "Expected · don't skip", color: 'var(--mist)' },
  small_sample: { text: 'Pattern · small sample', color: 'var(--candle)' },
  user_complaints: { text: "From competitors' reviews", color: 'var(--candle)' },
  growth_signal: { text: 'From how they grow', color: 'var(--candle)' },
};
const EFFORT: Record<Move['effort'], string> = { S: 'Small effort: hours', M: 'Medium effort: days', L: 'Large effort: weeks' };

function MoveCard({ move, n, report, first }: { move: Move; n: number; report: Report; first: boolean }) {
  const s = STRENGTH[move.strength];
  const name = (id: string) => {
    const p = report.peers.find((q) => q.id === id);
    return p ? displayName(p) : id;
  };
  return (
    <article className={`card${first ? ' hot' : ''}`} aria-labelledby={`move-${move.id}`} style={{ padding: '22px 24px' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="kicker">Move {n} · {EFFORT[move.effort]}</div>
        <span className="badge" style={{ color: s.color }}>{s.text}</span>
      </div>
      <h2 id={`move-${move.id}`} style={{ fontSize: first ? 32 : 25 }}>{move.title}</h2>
      <p style={{ fontSize: 16, lineHeight: 1.55, margin: '6px 0 10px' }}>{move.why}</p>
      {move.id === 'price_range' && report.benchmark.priceComparison && <PriceChart pc={report.benchmark.priceComparison} />}
      {move.you && (
        <p style={{ margin: '6px 0' }}>
          <span aria-hidden="true" style={{ color: move.you.status === 'yes' ? 'var(--candle)' : move.you.status === 'no' ? 'var(--ember)' : 'var(--mist)' }}>
            {move.you.status === 'yes' ? '✓' : move.you.status === 'no' ? '✗' : '?'}
          </span>{' '}
          <b>You:</b> {move.you.note}
        </p>
      )}
      <div className="test">
        <div className="kicker" style={{ color: 'var(--candle)' }}>
          How to test it <span className="muted" style={{ textTransform: 'none', letterSpacing: 0 }}>· our suggestion</span>
        </div>
        <div style={{ fontSize: 16, lineHeight: 1.5, marginTop: 4 }}>{move.howToTest}</div>
        <div className="small" style={{ marginTop: 6 }}><span className="muted">Measure: </span>{move.measure}</div>
      </div>
      {move.supporters.length > 0 && (
        <>
          <div className="kicker" style={{ marginTop: 14 }}>Where we read it</div>
          <ul className="list" style={{ marginTop: 6 }}>
            {move.supporters.map((sp) => (
              <li key={sp.peerId + sp.url} style={{ borderTop: 0, padding: '5px 0' }}>
                <a href={sp.url} target="_blank" rel="noreferrer" className="mono">{name(sp.peerId)}</a>{' '}
                <span style={{ fontSize: 15 }}>“{cleanQuote(sp.note)}”</span>{' '}
                <span className="muted small">· {whereRead(sp.url, report.analyzedAt)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

/** The founder's plan (UX_UI §4.7, mocks v3): moves by horizon, each with evidence, a test and a measure. */
export function MovesPlan({ report }: { report: Report }) {
  const moves = report.benchmark.moves;
  if (moves.length === 0) {
    return (
      <div className="card">
        <h2 style={{ fontSize: 24 }}>No move is backed well enough yet</h2>
        <p className="muted">
          A move needs at least 3 products behind it and a difference between the living and the closed.{' '}
          {report.benchmark.tableStakes.length
            ? 'This set doesn’t reach that. The habits they shared are listed alongside.'
            : `We could read the pages of ${report.cohort.read.active} still running and ${report.cohort.read.gone} closed, too few to compare. Open the graveyard to read each record.`}
        </p>
      </div>
    );
  }
  let n = 0;
  return (
    <div className="stack">
      {(['this_week', 'next', 'stop'] as const).map((h) => {
        const group = moves.filter((m) => m.horizon === h);
        if (!group.length) return null;
        return (
          <section key={h} className="stack" aria-label={HORIZON[h]}>
            <div className="kicker" style={{ color: h === 'stop' ? 'var(--ember)' : 'var(--bone)' }}>{HORIZON[h]}</div>
            {group.map((m) => {
              n++;
              return <MoveCard key={m.id} move={m} n={n} report={report} first={n === 1} />;
            })}
          </section>
        );
      })}
    </div>
  );
}

export function TableStakes({ report }: { report: Report }) {
  const ts = report.benchmark.tableStakes;
  if (!ts.length) return null;
  const mark = (v?: 'yes' | 'no' | 'unknown') => (v === 'yes' ? 'you ✓' : v === 'no' ? 'you ✗' : v === 'unknown' ? 'you ?' : '');
  return (
    <div className="card">
      <div className="kicker">Did not separate them</div>
      <div className="muted small" style={{ marginTop: 4 }}>Common to the living and the closed, so they don't explain who lasted. Expected, not decisive.</div>
      <ul className="list" style={{ marginTop: 10 }}>
        {ts.map((t) => (
          <li key={t.trait} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 4, fontSize: 15 }}>
            <span>{t.label[0].toUpperCase() + t.label.slice(1)}</span>
            <span className="small" style={{ textAlign: 'right' }}>{mark(t.you)}</span>
            <span className="small" style={{ color: 'var(--candle)' }}>{t.activeHave} of {t.activeWithData} still running</span>
            <span className="small muted" style={{ textAlign: 'right' }}>{t.closedHave} of {t.closedWithData} closed</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
