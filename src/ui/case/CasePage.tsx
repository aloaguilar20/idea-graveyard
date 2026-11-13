import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Report } from '../../core/report';
import { displayName } from '../format';
import { Field, Verdict } from './Field';
import { Grow } from './Grow';
import { Plan, usePlan } from './Plan';
import { Proof } from './Proof';
import { Record } from './Record';
import { Stand } from './Stand';
import { Voice } from './Voice';
import { chapters, defaultView, fieldRows, openMoves, type ChapterId, type View } from './story';

/**
 * A finished case as one story, top to bottom: the verdict over the field, then the evidence chapter by
 * chapter, ending in a plan the reader can work through. The bar keeps the chapters one click away.
 */
export function CasePage({ report, slug, chapter, precomputed, removed, onRemove, onRestore }: { report: Report; slug: string; chapter?: ChapterId; precomputed: boolean; removed: string[]; onRemove: (id: string) => void; onRestore: (ids?: string[]) => void }) {
  const [view, setView] = useState<View>(() => defaultView(report));
  const [openId, setOpenId] = useState<string>();
  // The app under the pointer anywhere in the field: highlighted in every chart and in the 3D field at once.
  const [hot, setHot] = useState<string>();
  const [undo, setUndo] = useState<{ id: string; name: string }>();
  const [at, setAt] = useState<ChapterId>('verdict');
  const [plan, setPlan] = usePlan(slug);
  const list = useMemo(() => chapters(report), [report]);
  const rows = useMemo(() => fieldRows(report, view), [report, view]);
  const peer = openId ? report.peers.find((p) => p.id === openId) : undefined;
  const by = (id: ChapterId) => list.find((c) => c.id === id);

  const open = useCallback((id: string) => report.peers.some((p) => p.id === id) && setOpenId(id), [report]);
  const close = useCallback(() => setOpenId(undefined), []);
  const scrollTo = (id?: string) => {
    if (id && id !== 'verdict') document.getElementById(id)?.scrollIntoView();
    else window.scrollTo(0, 0);
  };

  useEffect(() => {
    scrollTo(chapter);
  }, [chapter, slug]);

  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setAt(e.target.id as ChapterId)), { rootMargin: '-35% 0px -60% 0px' });
    for (const id of ['verdict', ...list.map((c) => c.id)]) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [list]);

  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(undefined), 6000);
    return () => clearTimeout(t);
  }, [undo]);

  const remove = (id: string) => {
    const p = report.peers.find((q) => q.id === id);
    setUndo({ id, name: p ? displayName(p) : id });
    setOpenId(undefined);
    onRemove(id);
  };
  const todo = openMoves(report);
  const started = todo.filter((m) => (plan[m.id]?.s ?? 'todo') !== 'todo').length;

  return (
    // A chapter link that is already in the address bar still scrolls.
    <div onClick={(e) => {
      const a = (e.target as HTMLElement).closest('a');
      const m = a && /^#\/case\/[a-z0-9-]+(?:\/([a-z]+))?$/.exec(a.getAttribute('href') ?? '');
      if (m) requestAnimationFrame(() => scrollTo(m[1] ?? 'verdict'));
    }}>
      <header className="bar">
        <div className="bar-in wrap">
          <a className="brand" href="#/" aria-label="Idea Graveyard, start a new dig"><svg width="15" height="18" viewBox="0 0 16 19" aria-hidden="true"><path d="M2,18 v-10 a6,6 0 0 1 12,0 v10 z" fill="var(--candle)" /></svg><span>Idea Graveyard</span></a>
          <nav className="chapters" aria-label="Chapters of this case">
            <a href={`#/case/${slug}`} aria-current={at === 'verdict' ? 'true' : undefined}>Verdict</a>
            {list.map((c) => <a key={c.id} href={`#/case/${slug}/${c.id}`} aria-current={at === c.id ? 'true' : undefined}><span className="n">{c.n}</span>{c.short}</a>)}
          </nav>
          {todo.length > 0 && <a className="pill only-desktop" href={`#/case/${slug}/plan`} style={{ textDecoration: 'none', color: 'var(--bone)' }}><span className="candle">●</span> {started}/{todo.length} in test</a>}
          <a className="btn sm" href="#/">+ New dig</a>
        </div>
      </header>
      <main>
        <Verdict report={report} slug={slug} view={view} setView={setView} rows={rows} focusId={hot ?? openId} onOpen={open} />
        <Field c={by('field')!} report={report} view={view} setView={setView} rows={rows} focusId={openId} onOpen={open} hot={hot} onHot={setHot} />
        {by('stand') && <Stand c={by('stand')!} report={report} hot={hot} onHot={setHot} onOpen={open} />}
        {report.voice && by('voice') && <Voice c={by('voice')!} report={report} slug={slug} hot={hot} onHot={setHot} onOpen={open} />}
        {report.growth && by('grow') && <Grow c={by('grow')!} report={report} hot={hot} onHot={setHot} onOpen={open} />}
        <Plan c={by('plan')!} report={report} slug={slug} plan={plan} setPlan={setPlan} />
        <Proof c={by('proof')!} report={report} removed={removed.length} precomputed={precomputed} onRestore={() => onRestore()} />
        <footer className="foot wrap">Every status is backed by a dated source. We describe what happened; we don't predict. <a href="#/">Dig another idea ▸</a></footer>
      </main>
      {peer && <Record report={report} peer={peer} onClose={close} onOpen={open} onRemove={remove} />}
      {undo && (
        <div className="toast glass" role="status">
          Removed <span className="mono">{undo.name}</span>; everything was recounted.
          <button className="btn sm" onClick={() => (onRestore([undo.id]), setUndo(undefined))}>Undo</button>
        </div>
      )}
    </div>
  );
}
