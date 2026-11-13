import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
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
