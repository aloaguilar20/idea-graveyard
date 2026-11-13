import { useEffect, useRef, useState } from 'react';
import type { GraveyardScene, Plot } from '../scene/GraveyardScene';
import { fmtDate } from '../format';

/**
 * The field in 3D (three.js, loaded on demand). Mouse-only by design: the same products are a keyboard-
 * reachable list in the lifelines chart, so the scene is presented to assistive tech as one image.
 * Without WebGL it renders nothing and the page reads the same.
 */
export function Graveyard3D({ plots, today, you, focusId, onPick, interactive = true, shift = 0, labels = 0, summary }: { plots: Plot[]; today: string; you?: string; focusId?: string; onPick?: (id: string) => void; interactive?: boolean; shift?: number; labels?: number; summary: string }) {
  const host = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const scene = useRef<GraveyardScene>();
  const pick = useRef(onPick);
  pick.current = onPick;
  const [hover, setHover] = useState<Plot | null>(null);
  const latest = useRef({ plots, today });
  latest.current = { plots, today };

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    import('../scene/GraveyardScene')
      .then(({ GraveyardScene }) => {
        if (dead) return;
        scene.current = new GraveyardScene(el, {
          plots: latest.current.plots,
          today: latest.current.today,
          you,
          labels,
          interactive,
          shift,
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onPick: (id) => pick.current?.(id),
          onHover: (p, x, y) => {
            setHover(p);
            if (p && tip.current) (tip.current.style.left = `${x}px`), (tip.current.style.top = `${y}px`);
          },
        });
      })
      .catch(() => undefined);
    return () => {
      dead = true;
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, [you, interactive, shift, labels]);

  // A new set of products updates the same scene: what already stands stays, the rest rises.
  useEffect(() => {
    scene.current?.setPlots(plots, today);
  }, [plots, today]);

  useEffect(() => {
    scene.current?.setFocus(focusId);
  }, [focusId, plots]);

  return (
    <div className="scene" ref={host} role="img" aria-label={summary}>
      <div ref={tip} className={`scene-tip glass${hover ? ' on' : ''}`} aria-hidden="true">
        {hover && (
          <>
            <b>{hover.name}</b>
            <div className="muted">
              {hover.state === 'alive' ? <span className="candle">Still running</span> : hover.state === 'gone' ? 'Stopped' : 'Fate not proven'} · since {fmtDate(hover.from, 'month')}
              {hover.state !== 'alive' && <> · last sign of life {fmtDate(hover.to, 'month')}</>}
            </div>
            {interactive && <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>Click to open its record</div>}
          </>
        )}
      </div>
    </div>
  );
}
