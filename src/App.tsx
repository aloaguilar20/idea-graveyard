import { useEffect, useMemo, useState } from 'react';
import { reportWithout, type SavedAnalysis } from './core/report';
import { DigPage } from './pages/DigPage';
import { CasePage } from './ui/case/CasePage';
import { chapterOf, type ChapterId } from './ui/case/story';

const LIVE = 'live';
const LIVE_KEY = 'idea-graveyard:live';
const NONE: string[] = [];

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
      .then((r) => (r.ok && /json/.test(r.headers.get('content-type') ?? '') ? r.json() : Promise.reject(new Error(r.ok || r.status === 404 ? `there is no finished case called “${slug}”` : `HTTP ${r.status}`))))
      .then((a: SavedAnalysis) => setCases((c) => ({ ...c, [slug]: a })))
      .catch((e: Error) => setLoadError(`Couldn't load this case: ${e.message}`));
  }, [slug, cases]);

  const saved = slug ? cases[slug] : undefined;
  const gone = (slug && removed[slug]) || NONE;
  const report = useMemo(() => (saved ? reportWithout(saved, new Set(gone)) : undefined), [saved, gone]);

  const onDone = (a: SavedAnalysis) => {
    try {
      sessionStorage.setItem(LIVE_KEY, JSON.stringify(a));
    } catch {
      // Too large for session storage: the result still lives in memory for this tab.
    }
    setCases((c) => ({ ...c, [LIVE]: a }));
    setRemoved((r) => ({ ...r, [LIVE]: [] }));
    window.location.hash = `#/case/${LIVE}`;
  };

  if (route.tab === 'dig') return <DigPage key={route.idea ?? ''} prefill={route.idea} onDone={onDone} />;
  if (loadError) return <Shell><p className="warn" role="alert">{loadError} <a href="#/">Start a dig</a></p></Shell>;
  if (!report) return <Shell><p role="status" className="muted">{slug === LIVE ? 'This live result is gone (it only lives in this tab). ' : 'Opening the case…'}{slug === LIVE && <a href="#/">Start a new dig</a>}</p></Shell>;
  return (
    <CasePage
      key={route.slug}
      report={report}
      slug={route.slug}
      chapter={route.chapter}
      precomputed={slug !== LIVE}
      removed={gone}
      onRemove={(id) => setRemoved((r) => ({ ...r, [route.slug]: [...(r[route.slug] ?? []), id] }))}
      onRestore={(ids) => setRemoved((r) => ({ ...r, [route.slug]: ids ? (r[route.slug] ?? []).filter((x) => !ids.includes(x)) : [] }))}
    />
  );
}
