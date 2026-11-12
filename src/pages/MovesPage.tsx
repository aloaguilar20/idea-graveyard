import type { Report } from '../core/report';
import { HowWeKnow } from '../ui/components/HowWeKnow';
import { MovesPlan, TableStakes } from '../ui/components/MovesPlan';
import { UserComplaints } from '../ui/components/UserComplaints';
import { Stitched } from '../ui/components/Stitched';
import { ProductProfile } from '../ui/components/ProductProfile';
import { cleanQuote, priceText } from '../ui/format';

const LABEL = { 'your page': 'from your page', 'your pitch deck': 'from your pitch deck', 'your self-reported data': 'self-reported' } as const;

function YourProduct({ report }: { report: Report }) {
  const u = report.userProduct;
  if (!u) {
    return (
      <div className="card hot">
        <div className="kicker" style={{ color: 'var(--candle)' }}>Make it about your product</div>
        <div style={{ fontSize: 17, lineHeight: 1.5, marginTop: 6 }}>
          Add your page or your pitch deck. Each move then says where you stand against these {report.cohort.active + report.cohort.gone + (report.appNiche?.count ?? 0)} products.
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <a className="btn primary" href={`#/?idea=${encodeURIComponent(report.idea)}`}>Add my product</a>
        </div>
      </div>
    );
  }
  const label = LABEL[u.label ?? 'your page'];
  return (
    <div className="card hot">
      <div className="kicker" style={{ color: 'var(--candle)' }}>Your product · {label}</div>
      {u.error ? (
        <p className="warn" style={{ marginTop: 8 }}>We couldn't read that page ({u.error}). Try your pitch deck instead.</p>
      ) : (
        <ul className="list small" style={{ marginTop: 8 }}>
          {u.facts?.promise && <li>Promise: “{cleanQuote(u.facts.promise.quote, 140)}”</li>}
          {u.facts?.audience && <li style={{ color: 'var(--spectral)' }}>🔮 Audience, our reading: {u.facts.audience.value}</li>}
          {report.compare?.you?.price ? <li>Price: {report.compare.you.price} · {report.compare.you.modelText}</li> : u.price?.entry ? <li>Price: {priceText(u.price.entry)} · {u.price.model.replace(/_/g, ' ')}</li> : u.price && <li>Model: {u.price.model.replace(/_/g, ' ')}</li>}
          {!u.facts?.promise && !u.price && <li className="muted">We found nothing we could quote.</li>}
        </ul>
      )}
      {!u.error && (u.profile || u.app) && (
        <details style={{ marginTop: 8 }}>
          <summary className="small">What your site says, page by page</summary>
          <ProductProfile profile={u.profile} app={u.app} googlePlay={u.googlePlay} />
        </details>
      )}
    </div>
  );
}

/** "What to do": the founder's plan, then what didn't separate the living from the dead, then the method (mock v3). */
export function MovesPage({ report, precomputed, removed, onRestore }: { report: Report; precomputed: boolean; removed: number; onRestore: () => void }) {
  const b = report.benchmark;
  const { read } = report.cohort;
  const v = report.voice;
  // The first move you don't already cover leads (a complaint your page answers is a confirmation, not a test).
  const first = b.moves.find((m) => m.you?.status !== 'yes');
  const fromVoice = b.moves.filter((m) => m.strength === 'user_complaints' || m.strength === 'growth_signal').length;
  const theme = first?.strength === 'user_complaints' ? v?.themes.find((t) => `voice_${t.theme}` === first.id) : undefined;
  const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  const h1 = first && theme && v
    ? `First test: ${lower(first.title)}. ${theme.lowReviews} of ${v.low} unhappy competitor reviews mention ${theme.label}.`
    : first?.strength === 'growth_signal'
      ? `First test: ${lower(first.title)}. ${first.why.split('. ')[0].replace(/ \(.*$/, '')}.`
      : b.marketNote
      ? 'Little on these pages separates the survivors from the closed.'
      : b.moves.length
        ? 'Here is what the survivors did that the closed did less.'
        : 'Not enough evidence for a move yet.';
  const priceFirst = !fromVoice && b.moves[0]?.id === 'price_range';
  return (
    <>
      <div style={{ marginTop: 26 }} className="kicker">
        What to do · {report.idea} · from {report.cohort.active} survivors and {report.cohort.gone} closed products{report.appNiche ? `, and ${report.appNiche.count} listed apps` : ''}
      </div>
      <h1>{h1}{b.marketNote && priceFirst ? ' Price is the clearest pattern.' : ''}</h1>
      <p className="lede">
        {[
          read.active ? `the pages of ${read.active} products still running` : '',
          read.gone ? `the last captures of ${read.gone} that closed` : '',
          v ? `${v.read} App Store reviews from the last 2 years of ${v.apps.length} same-idea apps` : '',
          report.growth ? `the review pace and promotion signals of ${report.growth.counts.apps} top apps` : '',
        ].filter(Boolean).reduce((acc, x, i, all) => acc + (i === 0 ? 'We read ' : i === all.length - 1 ? ' and ' : ', ') + x, '')}.
        {b.moves.length === 1 && ' One move is worth testing first, with a cheap test and a way to measure it.'}
        {b.moves.length > 1 && ` ${b.moves.length} moves are worth testing, each with a cheap test and a way to measure it.`}
      </p>
      <Stitched stitch={report.stitch} />
      <section className="grid2" style={{ marginTop: 22, alignItems: 'start' }}>
        <MovesPlan report={report} />
        <div className="stack">
          <YourProduct report={report} />
          {b.marketNote && (
            <div className="card" style={{ borderColor: 'var(--spectral)' }}>
              <div className="kicker" style={{ color: 'var(--spectral)' }}>🔮 Our reading · opinion</div>
              <p style={{ fontSize: 15, lineHeight: 1.55, margin: '6px 0 0' }}>{b.marketNote.text}</p>
            </div>
          )}
          <TableStakes report={report} />
          <div className="card">
            <div className="kicker">How to read this</div>
            <p style={{ fontSize: 15, lineHeight: 1.55, margin: '6px 0 0' }}>Survivors vs the closed: what they had in common, not what kept them alive.</p>
            <details className="small muted" style={{ marginTop: 6 }}><summary>Method</summary>A case-control comparison, the method epidemiologists use to compare people who got sick with people who didn't.</details>
            {report.notes.map((n) => (
              <p key={n} className="muted small" style={{ margin: '8px 0 0' }}>{n}</p>
            ))}
          </div>
        </div>
      </section>
      {v && <UserComplaints voice={v} />}
      <HowWeKnow report={report} removed={removed} precomputed={precomputed} onRestore={onRestore} />
    </>
  );
}
