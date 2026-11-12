import { useEffect, useMemo, useState } from 'react';
import { reportWithout, type SavedAnalysis } from './core/report';
import { DigPage } from './pages/DigPage';
import { CaseSteps, NextStep } from './ui/components/CaseSteps';
import { GraveyardPage } from './pages/GraveyardPage';
import { MovesPage } from './pages/MovesPage';
import { ComparePage } from './pages/ComparePage';
import { GrowPage } from './pages/GrowPage';
import { Nav, type Tab } from './ui/components/Nav';

const LIVE = 'live';
const LIVE_KEY = 'idea-graveyard:live';
const NONE: string[] = [];

type Route = { tab: 'dig'; idea?: string } | { tab: 'graveyard' | 'compare' | 'grow' | 'moves'; slug: string };

function parse(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?');
  const m = /^\/case\/([a-z0-9-]+)(?:\/(moves|compare|grow))?$/.exec(path);
  if (m) return { tab: (m[2] as 'moves' | 'compare' | 'grow' | undefined) ?? 'graveyard', slug: m[1] };
  return { tab: 'dig', idea: new URLSearchParams(query).get('idea') ?? undefined };
}

function useHashRoute(): Route {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const on = () => (setHash(window.location.hash), window.scrollTo(0, 0));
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
  const [lastSlug, setLastSlug] = useState<string | undefined>(cases[LIVE] ? LIVE : undefined);

  const slug = route.tab === 'dig' ? undefined : route.slug;
  useEffect(() => {
    if (!slug) return;
    setLastSlug(slug);
    if (cases[slug] || slug === LIVE) return;
    setLoadError(undefined);
    // Listed demos and local cases (e.g. one built from a private deck with the CLI) load the same way.
    fetch(`/demo/${slug}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status === 404 ? `there is no finished case called “${slug}”` : `HTTP ${r.status}`))))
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
  const onRemove = (id: string) => slug && setRemoved((r) => ({ ...r, [slug]: [...(r[slug] ?? []), id] }));
  const onRestore = (ids?: string[]) => slug && setRemoved((r) => ({ ...r, [slug]: ids ? (r[slug] ?? []).filter((x) => !ids.includes(x)) : [] }));

  const tab: Tab = route.tab;
  const precomputed = slug !== LIVE;

  return (
    <main className="wrap">
      <Nav current={tab} slug={slug ?? lastSlug} />
      {route.tab === 'dig' ? (
        <DigPage key={route.idea ?? ''} prefill={route.idea} onDone={onDone} />
      ) : loadError ? (
        <p className="warn" role="alert" style={{ marginTop: 26 }}>{loadError} <a href="#/">Start a dig</a></p>
      ) : !report ? (
        <p role="status" className="muted" style={{ marginTop: 26 }}>{slug === LIVE ? 'This live result is gone (it only lives in this tab). ' : 'Opening the case…'}{slug === LIVE && <a href="#/">Start a new dig</a>}</p>
      ) : null}
      {route.tab !== 'dig' && report && !loadError && <CaseSteps report={report} slug={route.slug} current={route.tab} />}
      {route.tab === 'dig' || loadError || !report ? null : route.tab === 'graveyard' ? (
        <GraveyardPage key={slug} report={report} slug={route.slug} precomputed={precomputed} removed={gone} onRemove={onRemove} onRestore={onRestore} />
      ) : route.tab === 'compare' ? (
        <ComparePage report={report} slug={route.slug} />
      ) : route.tab === 'grow' ? (
        <GrowPage report={report} />
      ) : (
        <MovesPage report={report} precomputed={precomputed} removed={gone.length} onRestore={() => onRestore()} />
      )}
      {route.tab !== 'dig' && report && !loadError && <NextStep report={report} slug={route.slug} current={route.tab} />}
    </main>
  );
}
