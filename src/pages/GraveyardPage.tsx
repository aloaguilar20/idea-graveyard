import { useEffect, useMemo, useRef, useState } from 'react';
import type { ExclusionReason } from '../core/baseRate';
import type { Report, ReportPeer } from '../core/report';
import { DeathCertificate } from '../ui/components/DeathCertificate';
import { HowWeKnow } from '../ui/components/HowWeKnow';
import { Lifelines } from '../ui/components/Lifelines';
import { displayName, fmtDate } from '../ui/format';

const EXCLUDED: Record<ExclusionReason, string> = {
  not_same_idea: 'Judged a different idea 🔮',
  unknown_status: 'Fate unknown',
  app_search_only: 'Found only by App Store search',
  user_product: 'Your product',
};

/** The story first: how many are gone and how fast, then each life, then one record opened (mock v3, UX_UI §4.3). */
function Headline({ report }: { report: Report }) {
  const { active, gone } = report.cohort;
  const known = active + gone;
  const l = report.lifelines;
  const busiest = [...l.byLaunchYear].sort((a, b) => b.launched - a.launched || a.year.localeCompare(b.year))[0];
  if (!report.headline.enough) {
    return (
      <>
        <h1>Too few cases to conclude.</h1>
        <p className="lede">
          {known} {known === 1 ? 'product has' : 'products have'} a known fate: <b style={{ color: 'var(--candle)' }}>{active} still running</b>, {gone} closed or inactive. We need at least {report.headline.minForRate} before we describe a pattern.
        </p>
      </>
    );
  }
  return (
    <>
      <h1>
        {gone} of {known} are gone.
        {l.goneMonths.length >= 3 && l.medianGoneMonths !== undefined && ` Half of the closed sites were last seen alive within about ${Math.round(l.medianGoneMonths)} months of launch.`}
      </h1>
      <p className="lede">
        <b style={{ color: 'var(--candle)' }}>{active} {active === 1 ? 'is' : 'are'} still running.</b>
        {l.goneMonths.length >= 2 && ` The shortest life we saw was ${l.goneMonths[0]} months, the longest ${l.goneMonths[l.goneMonths.length - 1]}.`}
        {busiest && busiest.launched >= 3 && ` Of the ${busiest.launched} launched in ${busiest.year}, ${busiest.stillRunning} ${busiest.stillRunning === 1 ? 'is' : 'are'} still here.`}
      </p>
    </>
  );
}

/** The record to open first: the closed product with the most sources (a story with a ghost). */
const firstFocus = (peers: ReportPeer[]) =>
  [...peers].sort((a, b) => Number(Boolean(b.ghost)) - Number(Boolean(a.ghost)) || b.evidenceStrength - a.evidenceStrength || b.evidence.length - a.evidence.length)[0]?.id;

export function GraveyardPage({ report, slug, precomputed, removed, onRemove, onRestore }: { report: Report; slug: string; precomputed: boolean; removed: string[]; onRemove: (id: string) => void; onRestore: (ids?: string[]) => void }) {
  const cohort = useMemo(() => report.peers.filter((p) => p.inBaseRate), [report]);
  const others = useMemo(() => report.peers.filter((p) => !p.inBaseRate), [report]);
  const [focusId, setFocusId] = useState<string | undefined>(() => firstFocus(cohort));
  const [undo, setUndo] = useState<{ id: string; name: string }>();
  const certRef = useRef<HTMLDivElement>(null);
  const focus = report.peers.find((p) => p.id === focusId) ?? report.peers.find((p) => p.id === firstFocus(cohort));

  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(undefined), 5000);
    return () => clearTimeout(t);
  }, [undo]);

  const open = (id: string) => {
    setFocusId(id);
    if (window.matchMedia('(max-width: 900px)').matches) requestAnimationFrame(() => certRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  const remove = (id: string) => {
    const p = report.peers.find((q) => q.id === id);
    setUndo({ id, name: p ? displayName(p) : id });
    setFocusId(undefined);
    onRemove(id);
  };
  const undated = cohort.filter((p) => !p.launchedAt);
  const groups = (Object.keys(EXCLUDED) as ExclusionReason[]).map((r) => ({ r, peers: others.filter((p) => p.excludedBecause === r) })).filter((g) => g.peers.length);

  return (
    <>
      <div style={{ marginTop: 26 }} className="kicker">
        {report.idea} · {report.cohort.active + report.cohort.gone} products with a known fate · analyzed {fmtDate(report.analyzedAt)}
      </div>
      <Headline report={report} />
      {report.notes.length > 0 && <p className="muted small" style={{ maxWidth: 880 }}>{report.notes.filter((n) => /App Store/.test(n)).join(' ')}</p>}
      <div className="row" style={{ marginTop: 16 }}>
        <a className="btn primary" href={`#/case/${slug}/moves`}>What should I do with this? ▸</a>
        {!report.userProduct && <a className="btn" href={`#/?idea=${encodeURIComponent(report.idea)}`}>Compare my product</a>}
      </div>

      <section className="grid2" style={{ marginTop: 26, alignItems: 'start' }}>
        <div className="card" style={{ padding: '16px 18px 10px' }}>
          <h2 style={{ fontSize: 24 }}>Lifelines, from launch to last sign of life</h2>
          <Lifelines report={report} peers={cohort} focusId={focus?.id} onFocus={open} />
          {undated.length > 0 && (
            <p className="muted small">
              Without a launch date, not drawn:{' '}
              {undated.map((p, i) => (
                <span key={p.id}>{i > 0 && ', '}<button className="linklike" onClick={() => open(p.id)}>{displayName(p)}</button></span>
              ))}
              .
            </p>
          )}
          {groups.length > 0 && (
            <details style={{ marginTop: 8 }}>
              <summary className="small" style={{ cursor: 'pointer' }}>Not counted here ({others.length})</summary>
              {groups.map((g) => (
                <div key={g.r} style={{ marginTop: 10 }}>
                  <div className="kicker" style={g.r === 'not_same_idea' ? { color: 'var(--spectral)' } : undefined}>{EXCLUDED[g.r]} · {g.peers.length}</div>
                  <div className="small" style={{ marginTop: 4, lineHeight: 1.8 }}>
                    {g.peers.map((p, i) => (
                      <span key={p.id}>{i > 0 && ' · '}<button className="linklike" onClick={() => open(p.id)}>{displayName(p)}</button></span>
                    ))}
                  </div>
                </div>
              ))}
            </details>
          )}
        </div>
        <div ref={certRef} style={{ scrollMarginTop: 12 }}>
          {focus ? <DeathCertificate key={focus.id} report={report} peer={focus} onFocus={open} onRemove={remove} /> : <div className="card muted">Choose a product to open its record.</div>}
        </div>
      </section>

      {undo && (
        <div className="card" role="status" style={{ position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)', zIndex: 10, display: 'flex', gap: 14, alignItems: 'center' }}>
          Removed <span className="mono">{undo.name}</span>; everything was recounted.
          <button className="btn" onClick={() => (onRestore([undo.id]), setFocusId(undo.id), setUndo(undefined))}>Undo</button>
        </div>
      )}
      <HowWeKnow report={report} removed={removed.length} precomputed={precomputed} onRestore={() => onRestore()} />
    </>
  );
}
