import type { PriceComparison, PricePoint } from '../../core/benchmark';
import { money } from '../format';

/**
 * Entry prices of the living (above the axis) and the closed (below), per month on one axis.
 * Yearly plans are hollow: placed by their per-month figure but labeled with what the page lists.
 */
export function PriceChart({ pc }: { pc: PriceComparison }) {
  const name = (id: string) => id.replace(/^app:/, 'app ').replace(/^repo:/, '');
  const all = [...pc.alive, ...pc.closed];
  if (all.length === 0) return null;
  const max = Math.max(...all.map((p) => p.monthly)) * 1.12;
  const W = 640, X0 = 20, X1 = 620;
  const x = (v: number) => X0 + (v / max) * (X1 - X0);
  const ticks = [0, 5, 10, 15, 20, 30, 50, 100].filter((t) => t <= max);
  const yearly = (p: PricePoint) => p.original.period === 'year';

  const anchor = (px: number) => (px < 90 ? 'start' : px > W - 90 ? 'end' : 'middle');
  // Each label goes on the first row where it doesn't overlap the previous label (about 7.8 px per mono character).
  const lane = (pts: PricePoint[]) => {
    const ends: number[] = [];
    return [...pts]
      .sort((a, b) => a.monthly - b.monthly)
      .map((p) => {
        const px = x(p.monthly);
        const w = Math.min(18, name(p.peerId).length) * 7.8 + 12;
        const a = anchor(px);
        const start = a === 'start' ? px : a === 'end' ? px - w : px - w / 2;
        let lvl = ends.findIndex((end) => end < start);
        if (lvl === -1) lvl = ends.length;
        ends[lvl] = start + w;
        return { p, px, lvl };
      });
  };
  const up = lane(pc.alive);
  const down = lane(pc.closed);
  const rowsUp = Math.max(1, ...up.map((l) => l.lvl + 1));
  const rowsDown = Math.max(0, ...down.map((l) => l.lvl + 1));
  const AXIS = 34 + rowsUp * 16 + 14;
  const H = AXIS + 30 + (rowsDown ? 30 + rowsDown * 16 : 0);
  const desc = (side: string, pts: PricePoint[]) => (pts.length ? `${side}: ${pts.map((p) => `${name(p.peerId)} ${p.listed}`).join('; ')}.` : '');

  return (
    <figure style={{ margin: '8px 0 6px' }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }} role="img" aria-label={`Entry price per month. ${desc('Still running', pc.alive)} ${desc('Closed', pc.closed)}`}>
        {pc.aliveMonthlyRange && (
          <rect x={x(pc.aliveMonthlyRange.min) - 6} y={AXIS - 34} width={x(pc.aliveMonthlyRange.max) - x(pc.aliveMonthlyRange.min) + 12} height={34} rx={6} fill="rgba(242,176,74,.12)" />
        )}
        <line x1={X0} y1={AXIS} x2={X1} y2={AXIS} stroke="var(--line)" strokeWidth={2} />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} y1={AXIS - 3} x2={x(t)} y2={AXIS + 3} stroke="var(--stone)" />
            <text x={x(t)} y={AXIS + 18} textAnchor="middle" fontSize={13} fill="var(--mist)" fontFamily="var(--mono)">{money(pc.currency, t)}</text>
          </g>
        ))}
        {up.map(({ p, px, lvl }) => (
          <g key={p.peerId}>
            {lvl > 0 && <line x1={px} y1={AXIS - 22} x2={px} y2={AXIS - 30 - lvl * 16 + 4} stroke="var(--stone)" strokeWidth={1} />}
            <circle cx={px} cy={AXIS - 14} r={7} fill={yearly(p) ? 'none' : 'var(--candle)'} stroke="var(--candle)" strokeWidth={2} />
            <text x={px} y={AXIS - 28 - lvl * 16} textAnchor={anchor(px)} fontSize={13} fill="var(--bone)" fontFamily="var(--mono)">{name(p.peerId).slice(0, 18)}</text>
          </g>
        ))}
        {down.map(({ p, px, lvl }) => (
          <g key={p.peerId}>
            <path d={`M${px - 7},${AXIS + 44} v-9 a7,7 0 0 1 14,0 v9 z`} fill={yearly(p) ? 'none' : 'var(--stone)'} stroke="var(--stone)" strokeWidth={2} />
            <text x={px} y={AXIS + 62 + lvl * 16} textAnchor={anchor(px)} fontSize={13} fill="var(--mist)" fontFamily="var(--mono)">{name(p.peerId).slice(0, 18)}</text>
          </g>
        ))}
      </svg>
      <figcaption className="muted small">
        Monthly entry plan in {pc.currency}; candles are still running, stones are closed. Hollow marks list only a yearly plan, placed by its per-month figure.
        {pc.oneTime.alive.length + pc.oneTime.closed.length > 0 && ` One-time prices shown apart: ${[...pc.oneTime.alive, ...pc.oneTime.closed].map((p) => `${name(p.peerId)} ${p.listed}`).join(', ')}.`}
        {pc.leftOut.length > 0 && ` Left out: ${pc.leftOut.map((l) => `${name(l.peerId)} (${l.reason})`).join('; ')}.`}
      </figcaption>
    </figure>
  );
}
