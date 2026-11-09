import type { Report, ReportPeer } from '../../core/report';
import { displayName, fmtDate, months } from '../format';

/**
 * Each product as a line from launch to today (still running) or to its last live capture (closed).
 * Desktop: SVG timeline. Mobile: a list. Both come from the same rows (UX_UI §4.3, review of Nov 9).
 */
/** Fits the 220 px label column: repos without the owner, long names cut with an ellipsis. Full name stays in aria-label. */
const shortName = (p: ReportPeer) => {
  const n = p.kind === 'repo' ? displayName(p).split('/').pop()! : displayName(p);
  const max = p.kind === 'repo' ? 18 : 25;
  return n.length > max ? `${n.slice(0, max - 1)}…` : n;
};

export function Lifelines({ report, peers, focusId, onFocus, apps = false }: { report: Report; peers: ReportPeer[]; focusId?: string; onFocus: (id: string) => void; apps?: boolean }) {
  const today = report.analyzedAt;
  const rows = peers.filter((p) => p.launchedAt);
  const first = rows.reduce((m, p) => (p.launchedAt! < m ? p.launchedAt! : m), today).slice(0, 4);
  const startYear = Number(first);
  const endYear = Number(today.slice(0, 4));
  const W = 820, X0 = 236, X1 = 780, ROW = 30, TOP = 46;
  const m0 = (iso: string) => (Number(iso.slice(0, 4)) - startYear) * 12 + Number(iso.slice(5, 7)) - 1 + Number(iso.slice(8, 10)) / 31;
  const span = m0(today) + 1.5;
  const x = (iso: string) => X0 + (m0(iso) / span) * (X1 - X0);
  const H = TOP + rows.length * ROW + 6;
  const years = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);
  // Label every year up to 8 years, then every 2nd, 3rd…; never next to "today".
  const step = Math.ceil(years.length / 8);
  const labeled = (y: number) => (y - startYear) % step === 0 && x(today) - x(`${y}-01-01`) > 70;

  const label = (p: ReportPeer) =>
    p.status === 'active'
      ? `${displayName(p)}, still running since ${fmtDate(p.launchedAt, 'month')}`
      : `${displayName(p)}, ${p.statusLabel.toLowerCase()}, last seen alive ${fmtDate(p.closure?.lastAlive, 'month')}, seen alive for ${months(p.launchedAt!, p.closure?.lastAlive ?? today)} months`;

  return (
    <>
      <div className="only-desktop">
        <svg viewBox={`0 0 ${W} ${H + 4}`} width="100%" style={{ maxWidth: W }} role="group" aria-label={`Lifelines of ${rows.length} products. Each row is a button.`}>
          {years.map((y) => (
            <g key={y}>
              <line x1={x(`${y}-01-01`)} y1={24} x2={x(`${y}-01-01`)} y2={H} stroke="var(--line)" />
              {labeled(y) && <text x={x(`${y}-01-01`) + 4} y={20} fontSize={14} fill="var(--mist)" fontFamily="var(--mono)">{y}</text>}
            </g>
          ))}
          <line x1={x(today)} y1={24} x2={x(today)} y2={H} stroke="var(--candle)" strokeDasharray="3 4" />
          <text x={x(today) - 6} y={20} textAnchor="end" fontSize={14} fill="var(--candle)" fontFamily="var(--mono)">today</text>
          {rows.map((p, i) => {
            const y = TOP + i * ROW;
            const alive = p.status === 'active';
            const focus = p.id === focusId;
            const end = alive ? x(today) : x(p.closure?.lastAlive ?? today);
            return (
              <g key={p.id} role="button" tabIndex={0} aria-label={label(p)} aria-pressed={focus} style={{ cursor: 'pointer', outline: 'none' }}
                onClick={() => onFocus(p.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onFocus(p.id))}>
                <rect x={8} y={y - 13} width={W - 14} height={26} rx={6} fill={focus ? 'rgba(236,230,214,.06)' : 'transparent'} stroke={focus ? 'var(--bone)' : 'none'} />
                <text x={X0 - 14} y={y + 5} textAnchor="end" fontFamily="var(--mono)" fontSize={14} fontWeight={focus ? 600 : 400} fill={alive || focus ? 'var(--bone)' : 'var(--mist)'}>
                  {p.kind === 'repo' ? `${shortName(p)} (repo)` : shortName(p)}
                </text>
                <line x1={x(p.launchedAt!)} y1={y} x2={end} y2={y} stroke={alive ? 'var(--candle)' : 'var(--stone)'} strokeWidth={4} strokeLinecap="round" />
                {alive ? (
                  <g transform={`translate(${end + 6},${y - 12})`}><rect x="2" y="7" width="6" height="10" rx="1" fill="var(--bone)" /><path d="M5,0 q4,5 0,8 q-4,-3 0,-8z" fill="var(--candle)" /></g>
                ) : (
                  <>
                    <line x1={end} y1={y} x2={x(today)} y2={y} stroke="var(--stone)" strokeWidth={1.5} strokeDasharray="2 5" opacity={0.5} />
                    <path d={`M${end - 7},${y + 6} v-10 a7,7 0 0 1 14,0 v10 z`} fill="var(--stone)" />
                  </>
                )}
              </g>
            );
          })}
        </svg>
        <div className="muted small row" style={{ gap: 20, padding: '4px 0 6px' }}>
          <span><svg width="22" height="10" aria-hidden="true"><line x1="1" y1="5" x2="21" y2="5" stroke="var(--candle)" strokeWidth="4" /></svg> {apps ? 'updated in the last 12 months' : 'still running'}</span>
          <span><svg width="22" height="10" aria-hidden="true"><line x1="1" y1="5" x2="21" y2="5" stroke="var(--stone)" strokeWidth="4" /></svg> {apps ? 'launch to its latest version' : 'seen alive until its last capture'}</span>
          <span><svg width="22" height="10" aria-hidden="true"><line x1="1" y1="5" x2="21" y2="5" stroke="var(--stone)" strokeWidth="1.5" strokeDasharray="2 4" /></svg> {apps ? 'still listed, no update since' : 'closed somewhere between then and today'}</span>
        </div>
      </div>
      <ol className="list only-mobile">
        {rows.map((p) => (
          <li key={p.id}>
            <button className="btn" style={{ width: '100%', justifyContent: 'space-between', borderRadius: 10 }} aria-pressed={p.id === focusId} onClick={() => onFocus(p.id)}>
              <span className="mono">{displayName(p)}</span>
              <span className="small" style={{ color: p.status === 'active' ? 'var(--candle)' : 'var(--mist)' }}>
                {p.status === 'active' ? `Still running · since ${fmtDate(p.launchedAt, 'month')}` : `${p.statusLabel} · seen ${months(p.launchedAt!, p.closure?.lastAlive ?? today)} mo`}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}
