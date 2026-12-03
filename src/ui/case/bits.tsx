import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Chapter } from './story';

/** Fades a block in the first time it enters the viewport. Static under prefers-reduced-motion (theme.css). */
export function Reveal({ children, className = '', style, delay = 0 }: { children: ReactNode; className?: string; style?: CSSProperties; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return <div ref={ref} className={`reveal${seen ? ' in' : ''} ${className}`} style={{ ...style, transitionDelay: `${delay}ms` }}>{children}</div>;
}

export type Tone = 'night' | 'paper' | 'dusk' | 'glow';

/** One chapter, one sheet: its own material (night or paper), laid over the chapter before it. */
/** The case's chapter list, so each chapter can end by naming the next one (CasePage provides it). */
export const CaseNav = createContext<{ slug: string; list: Chapter[]; teaser: (c: Chapter) => string } | undefined>(undefined);

/** The end of a chapter: what the next one holds, one click away. */
function NextUp({ c }: { c: Chapter }) {
  const nav = useContext(CaseNav);
  const i = nav ? nav.list.findIndex((x) => x.id === c.id) : -1;
  const next = nav && i >= 0 ? nav.list[i + 1] : undefined;
  if (!nav || !next) return null;
  return (
    <a className="next-up" href={`#/case/${nav.slug}/${next.id}`}>
      <span className="kicker">Next · {next.n} {next.short}</span>
      <span className="next-t">{nav.teaser(next)}</span>
      <span className="next-go" aria-hidden="true">▸</span>
    </a>
  );
}

export function ChapterSection({ c, title, lede, tone = 'night', last, children }: { c: Chapter; title?: string; lede?: string; tone?: Tone; last?: boolean; children: ReactNode }) {
  return (
    <section id={c.id} className={`band ${tone}${last ? ' last' : ''}`} aria-labelledby={`${c.id}-h`}>
      <div className="chapter wrap">
        <Reveal className="chapter-head">
          <div className="chapter-n" aria-hidden="true">{c.n}</div>
          <div>
            <div className="kicker" style={{ marginBottom: 8 }}>{c.short}</div>
            <h2 id={`${c.id}-h`}>{title ?? c.title}</h2>
          </div>
          <p className="lede">{lede ?? c.question}</p>
        </Reveal>
        {children}
        <NextUp c={c} />
      </div>
    </section>
  );
}

/** Detail on demand: the chapter shows one idea; the rest opens here. */
export function More({ label, children, open }: { label: string; children: ReactNode; open?: boolean }) {
  return <details className="more" open={open}><summary>{label}</summary>{children}</details>;
}

/** Small counts as dots ("4 of 6" is four lit dots), larger ones as a bar. Never a percentage. */
export function Count({ have, of, color = 'var(--candle)', width = 84 }: { have: number; of: number; color?: string; width?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, color }}>
      {of <= 8 ? (
        <span className="dots" aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} className={i < have ? 'on' : undefined} />)}</span>
      ) : (
        <span className="meter" aria-hidden="true" style={{ width }}><b style={{ width: of ? `${(100 * have) / of}%` : 0 }} /></span>
      )}
      <span className="mono small" style={{ color: 'var(--bone)', whiteSpace: 'nowrap' }}>{have} of {of}</span>
    </span>
  );
}

export const Ext = ({ href, children, className, label }: { href: string; children: ReactNode; className?: string; label?: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className={className} aria-label={label}>{children}</a>
);

export const Candle = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size * 1.4} viewBox="0 0 16 22" aria-hidden="true" style={{ flex: 'none' }}>
    <rect x="5" y="9" width="6" height="12" rx="1" fill="var(--bone)" />
    <path d="M8,1 q5,6 0,9 q-5,-3 0,-9z" fill="var(--candle)" />
  </svg>
);
export const Tomb = ({ size = 14, color = 'var(--stone)' }: { size?: number; color?: string }) => (
  <svg width={size} height={size * 1.2} viewBox="0 0 16 19" aria-hidden="true" style={{ flex: 'none' }}>
    <path d="M2,18 v-10 a6,6 0 0 1 12,0 v10 z" fill={color} />
  </svg>
);

export function CopyButton({ text, label, className = 'btn' }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 2200);
    return () => clearTimeout(t);
  }, [done]);
  return <button className={className} onClick={() => navigator.clipboard?.writeText(text).then(() => setDone(true))}>{done ? 'On your clipboard ✓' : label}</button>;
}

/** The Frankenstein ribbon: each source with what it added, joined by the dashed seam. */
export function Stitched({ stitch }: { stitch: Array<{ source: string; label: string; count: number; unit: string; failed: boolean }> }) {
  if (!stitch.length) return null;
  return (
    <div className="stitched" aria-label="Sources stitched into this case">
      <span className="kicker" style={{ marginRight: 8 }}>Stitched from</span>
      {stitch.map((s, i) => (
        <span key={s.source} className="stitch-node">
          {i > 0 && <span className="stitch-seam" aria-hidden="true" />}
          <span className={`stitch-pill${s.failed ? ' failed' : ''}`}><b>{s.label}</b> <span className="mono muted">{s.source === 'ai' && s.count === 0 ? '✓' : s.count.toLocaleString('en-US')}</span></span>
        </span>
      ))}
    </div>
  );
}

export interface KeyItem { value: string | number; of?: string | number; label: string; sub?: string; tone?: 'candle' | 'ember' | 'mist' }

/** The numbers of a chapter, read before anything else. Same strip in every chapter. */
export function KeyStrip({ items, label }: { items: KeyItem[]; label: string }) {
  if (!items.length) return null;
  return (
    <Reveal style={{ marginBottom: 28 }}>
      <div className="vitals" role="list" aria-label={label}>
        {items.map((k) => (
          <div key={k.label} className="vital" role="listitem">
            <span className="v" style={{ color: k.tone ? `var(--${k.tone})` : undefined }}>{k.value}{k.of !== undefined && <small> of {k.of}</small>}</span>
            <span className="l">{k.label}</span>
            {k.sub && <span className="s">{k.sub}</span>}
          </div>
        ))}
      </div>
    </Reveal>
  );
}

/**
 * One named row: rank, name with a line under it, a bar, and the value. Used for every list in the case,
 * so pointing at a row (highlight) and choosing it (detail, or its record) work the same everywhere.
 */
export function PickRow({ n, name, sub, bar, tone = 'var(--stone)', value, valueSub, selected, hot, onHover, onClick, label }: {
  n?: number | string; name: ReactNode; sub?: ReactNode; bar?: number; tone?: string; value?: ReactNode; valueSub?: ReactNode;
  selected?: boolean; hot?: boolean; onHover?: (on: boolean) => void; onClick?: () => void; label: string;
}) {
  return (
    <button
      className={`rank-row${hot ? ' hot' : ''}`}
      aria-pressed={selected === undefined ? undefined : selected}
      aria-label={label}
      onClick={onClick}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      onFocus={() => onHover?.(true)}
      onBlur={() => onHover?.(false)}
    >
      <span className="rank-n mono">{n ?? ''}</span>
      <span className="rank-name">{name}{sub && <span className="rank-sub">{sub}</span>}</span>
      <span className="rank-bar" aria-hidden="true">{bar !== undefined && <b style={{ width: `${Math.max(1.5, Math.min(100, bar * 100))}%`, background: tone }} />}</span>
      <span className="rank-v mono">{value}{valueSub !== undefined && <small>{valueSub}</small>}</span>
    </button>
  );
}

/** The detail of what is chosen on the left. Sticks while the list scrolls. */
export function Detail({ kicker, title, children }: { kicker: string; title: ReactNode; children: ReactNode }) {
  return (
    <aside className="card detail" aria-live="polite">
      <div className="kicker">{kicker}</div>
      <div className="h-card">{title}</div>
      {children}
    </aside>
  );
}
