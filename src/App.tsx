import { useEffect, useMemo, useState } from 'react';
import { reportWithout, type SavedAnalysis } from './core/report';
import { addGrowth } from './analysis/orchestrator';
import { remoteSteps } from './ui/api';
import type { GrowthOffer } from './ui/case/CasePage';
import { DigPage } from './pages/DigPage';
import { CasePage } from './ui/case/CasePage';
import { chapterOf, type ChapterId } from './ui/case/story';
import { Nudge } from './ui/components/Nudge';
import { useDemoCards } from './ui/components/CaseCards';
import { lostLine } from './ui/nudges';

const LIVE = 'live';
const LIVE_KEY = 'idea-graveyard:live';
const NONE: string[] = [];
const MISSING = 'missing';

type Route = { tab: 'dig'; idea?: string } | { tab: 'case'; slug: string; chapter?: ChapterId };

function parse(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const m = /^\/case\/([a-z0-9-]+)(?:\/([a-z]+))?$/.exec(path);
  if (m) return { tab: 'case', slug: m[1], chapter: chapterOf(m[2]) };
  return { tab: 'dig', idea: new URLSearchParams(query).get('idea') ?? undefined };
}

function useHashRoute(): Route {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return useMemo(() => parse(hash), [hash]);
}

function loadLive(): SavedAnalysis | undefined {
  try {
    const s = sessionStorage.getItem(LIVE_KEY);
    return s ? (JSON.parse(s) as SavedAnalysis) : undefined;
  } catch {
    return undefined;
  }
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bar">
        <div className="bar-in wrap"><a className="brand" href="#/"><svg width="15" height="18" viewBox="0 0 16 19" aria-hidden="true"><path d="M2,18 v-10 a6,6 0 0 1 12,0 v10 z" fill="var(--candle)" /></svg>Idea Graveyard</a></div>
      </header>
      <main className="wrap" style={{ paddingTop: 40, minHeight: '60vh' }}>{children}</main>
    </>
  );
}

export default function App() {
  const route = useHashRoute();
  const [cases, setCases] = useState<Record<string, SavedAnalysis>>(() => {
    const live = loadLive();
    const out: Record<string, SavedAnalysis> = {};
    if (live) out[LIVE] = live;
    return out;
  });
  const [removed, setRemoved] = useState<Record<string, string[]>>({});
  const [loadError, setLoadError] = useState<string>();

  const slug = route.tab === 'case' ? route.slug : undefined;
  useEffect(() => {
    if (!slug) return void window.scrollTo(0, 0);
    if (cases[slug] || slug === LIVE) return;
    setLoadError(undefined);
    // Listed demos and local cases (e.g. one built from a private deck with the CLI) load the same way.
    fetch(`/demo/${slug}.json`)
      .then((r) => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : Promise.reject(new Error(r.ok || r.status === 404 ? MISSING : `HTTP ${r.status}`))))
      .then((a: SavedAnalysis) => setCases((c) => ({ ...c, [slug]: a })))
      .catch((e: Error) => setLoadError(e.message));
  }, [slug, cases]);

  const saved = slug ? cases[slug] : undefined;
  const gone = (slug && removed[slug]) || NONE;
  const report = useMemo(() => (saved ? reportWithout(saved, new Set(gone)) : undefined), [saved, gone]);

  const keepLive = (a: SavedAnalysis) => {
    try {
      sessionStorage.setItem(LIVE_KEY, JSON.stringify(a));
    } catch {
      // Too large for session storage: the result still lives in memory for this tab.
    }
    setCases((c) => ({ ...c, [LIVE]: a }));
  };
  const onDone = (a: SavedAnalysis) => {
    keepLive(a);
    setRemoved((r) => ({ ...r, [LIVE]: [] }));
    setGrowth({});
    window.location.hash = `#/case/${LIVE}`;
  };

  // "Measure how they grow" on the live case: the growth stage alone, run when the reader asks (3 to 6 minutes).
  const [growth, setGrowth] = useState<Omit<GrowthOffer, 'run'>>({});
  const measure = async () => {
    const a = cases[LIVE];
    if (!a || growth.progress) return;
    setGrowth({ progress: { done: 0, total: 0 } });
    try {
      const next = await addGrowth(remoteSteps, a, {
        today: new Date().toISOString().slice(0, 10),
        paceMs: 1500,
        sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
        onProgress: (p) => setGrowth({ progress: p }),
      });
      keepLive(next);
      const nothing = !next.velocity?.length && !next.marketing?.length;
      setGrowth(nothing ? { note: `Nothing to measure: ${(next.growthCoverage ?? []).map((c) => c.reason).filter(Boolean).join('; ') || 'no living products of the same idea'}.` } : {});
    } catch (e) {
      setGrowth({ note: `The measurement stopped: ${(e as Error).message}. Try again in a minute.` });
    }
  };

  if (route.tab === 'dig') return <DigPage key={route.idea ?? ''} prefill={route.idea} onDone={onDone} />;
  if (loadError) return <Shell><Lost kind={loadError === MISSING ? 'missing' : 'failed'} detail={loadError === MISSING ? slug : loadError} /></Shell>;
  if (!report) return <Shell>{slug === LIVE ? <Lost kind="live-gone" /> : <p role="status" className="muted">Opening the case…</p>}</Shell>;
  return (
    <CasePage
      key={route.slug}
      report={report}
      slug={route.slug}
      chapter={route.chapter}
      precomputed={slug !== LIVE}
      growthOffer={slug === LIVE ? { ...growth, run: measure } : undefined}
      removed={gone}
      onRemove={(id) => setRemoved((r) => ({ ...r, [route.slug]: [...(r[route.slug] ?? []), id] }))}
      onRestore={(ids) => setRemoved((r) => ({ ...r, [route.slug]: ids ? (r[route.slug] ?? []).filter((x) => !ids.includes(x)) : [] }))}
    />
  );
}

/** A link that leads nowhere: a tombstone for it, and the two ways out to the two ways out. */
function Lost({ kind, detail }: { kind: 'missing' | 'live-gone' | 'failed'; detail?: string }) {
  const { epitaph, line } = lostLine(kind, detail);
  const feature = useDemoCards()?.[0];
  return (
    <section className="lost" aria-labelledby="lost-h">
      <div>
        <div className="lost-stone">
          <div className="rip" aria-hidden="true">R.I.P.</div>
          <h1 id="lost-h">{epitaph}</h1>
        </div>
        <Nudge line={line} live="assertive">
          {feature && <a className="btn primary sm" href={`#/case/${feature.slug}`}>Open a finished case ▸</a>}
          <a className="btn sm" href="#/">Start a new dig</a>
        </Nudge>
      </div>
    </section>
  );
}
