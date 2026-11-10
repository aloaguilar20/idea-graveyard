import type { Report } from '../../core/report';

/**
 * The Frankenstein ribbon: each source this case was stitched from, with what it added, joined by
 * the same dashed seam the death certificate uses. Counts come from report.stitch.
 */
export function Stitched({ stitch }: { stitch: Report['stitch'] }) {
  if (!stitch.length) return null;
  return (
    <div className="stitched" aria-label="Sources stitched into this case">
      <span className="kicker" style={{ marginRight: 4 }}>Stitched from</span>
      {stitch.map((s, i) => (
        <span key={s.source} className="stitch-node">
          {i > 0 && <span className="stitch-seam" aria-hidden="true" />}
          <span className={`stitch-pill${s.failed ? ' failed' : ''}`} title={s.failed ? 'This source failed for part of the case; see How we know' : undefined}>
            <b>{s.label}</b>{' '}
            {s.source === 'ai' && s.count === 0 ? <span className="muted">every quote checked</span> : <><span className="mono">{s.count.toLocaleString('en-US')}</span> <span className="muted">{s.unit}</span></>}
            {s.failed && <span style={{ color: 'var(--ember)' }}> · partial</span>}
          </span>
        </span>
      ))}
    </div>
  );
}
