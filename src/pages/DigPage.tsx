import { useEffect, useMemo, useRef, useState } from 'react';
import { runAnalysis, type Progress } from '../analysis/orchestrator';
import { buildReport, type Report, type SavedAnalysis } from '../core/report';
import { appPhrases, proposeTerms } from '../core/terms';
import { DEFAULT_STORES } from '../sources/itunes';
import { ApiError, asUrl, remoteSteps } from '../ui/api';
import { DigProgress } from '../ui/components/DigProgress';
import { ProductInput, readPage, type YourProduct } from '../ui/components/ProductInput';
import { CaseCards, SampleCertificate, useDemoIndex } from '../ui/components/CaseCards';

const today = () => new Date().toISOString().slice(0, 10);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function DigPage({ prefill, onDone }: { prefill?: string; onDone: (a: SavedAnalysis) => void }) {
  const [idea, setIdea] = useState(prefill ?? '');
  const [edited, setEdited] = useState<string[] | null>(null);
  const [newTerm, setNewTerm] = useState('');
  const [apps, setApps] = useState(true);
  const [product, setProductState] = useState<YourProduct>({ kind: 'none' });
  const [ideaFrom, setIdeaFrom] = useState<'deck' | 'page' | 'headline' | null>(null);
  const [reading, setReading] = useState(false);
  // A deck or page with a suggested idea fills the idea field (empty, or holding the URL); the user can still edit it.
  const setProduct = (p: YourProduct, replace = !idea.trim()) => {
    setProductState(p);
    if (!replace) return;
    const head = p.kind === 'page' ? (p.page.page?.description ?? p.page.page?.h1 ?? p.page.page?.title)?.slice(0, 120) : undefined;
    const suggested = p.kind === 'deck' ? p.deck.idea?.text : p.kind === 'page' ? (p.page.idea?.text ?? head) : undefined;
    if (!suggested) return;
    setIdea(suggested);
    setEdited(null);
    setIdeaFrom(p.kind === 'deck' ? 'deck' : p.kind === 'page' && p.page.idea ? 'page' : 'headline');
  };
  // UX_UI 4.1: one field for an idea or a URL. A URL is read first, and the dig waits for the user.
  const ideaUrl = asUrl(idea);
  const readFromField = async () => {
    if (!ideaUrl) return;
    setError(undefined);
    setReading(true);
    try {
      setProduct(await readPage(ideaUrl), true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setReading(false);
    }
  };
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<Progress>();
  const [partial, setPartial] = useState<Report>();
  const [error, setError] = useState<string>();
  const [tried, setTried] = useState(false);
  const { cards, example: cert } = useDemoIndex();
  const [seconds, setSeconds] = useState(0);
  const started = useRef(0);

  const terms = useMemo(() => (asUrl(idea) ? [] : (edited ?? proposeTerms(idea, 4))), [edited, idea]);
  const counts = new Map(partial?.terms.map((t) => [t.term, t]) ?? []);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds(Math.round((Date.now() - started.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [running]);

  const dig = async () => {
    if (!idea.trim() || !terms.length) return;
    setError(undefined);
    setRunning(true);
    setPartial(undefined);
    // Show the source rows at once, before the first step returns (live run: 50 s of a blank screen).
    setProgress({ stage: 'search', done: 0, total: terms.length, sources: {} as Progress['sources'] });
    started.current = Date.now();
    setSeconds(0);
    try {
      const saved = await runAnalysis(remoteSteps, {
        idea: idea.trim(),
        terms,
        apps,
        today: today(),
        paceMs: 1500,
        // Review pace and ad trails add 3 to 6 minutes; precomputed cases carry them (npm run growth).
        growth: false,
        sleep,
        userUrl: product.kind === 'url' ? product.url : undefined,
        provided:
          product.kind === 'deck'
            ? { label: 'your pitch deck', facts: product.deck.facts, price: product.deck.price, traits: product.deck.traits }
            : product.kind === 'page'
              ? { label: 'your page', url: product.page.page?.url ?? product.url, facts: product.page.facts, price: product.page.price, traits: product.page.traits }
              : undefined,
        seeds: (product.kind === 'deck' ? product.deck.competitors : product.kind === 'page' ? product.page.competitors : undefined)?.map((c) => c.name),
        onUpdate: (a, p) => {
          setProgress(p);
          setPartial(buildReport(a));
        },
      });
      onDone(saved);
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 429
          ? 'Live digs are paused for now (daily limit reached). Try a finished case below.'
          : e instanceof ApiError && e.status === 400
            ? e.message
            : `The dig stopped: ${(e as Error).message}. Try again in a minute, or open a finished case.`,
      );
    } finally {
      setRunning(false);
    }
  };

  const removeTerm = (t: string) => setEdited(terms.filter((x) => x !== t));
  const addTerm = () => {
    const t = newTerm.trim().toLowerCase();
    if (t && !terms.includes(t)) setEdited([...terms, t]);
    setNewTerm('');
  };

  return (
    <>
      <section className="hero">
      <div>
        <div className="kicker">Who tried this before, and what happened to them?</div>
        <h1>Before you build it, see who already tried.</h1>
        <p className="lede muted" style={{ marginBottom: 6 }}>
          We find the products that tried your idea, check which are still running from dated sources (Hacker News, GitHub, the Wayback Machine, DNS and the App Store), and show what the survivors had in common.
        </p>
        <form className="row" style={{ marginTop: 16 }} onSubmit={(e) => (e.preventDefault(), setTried(true), ideaUrl ? readFromField() : dig())}>
          <label htmlFor="idea" className="sr-only">Your idea</label>
          <input id="idea" className="input" placeholder="e.g. AI bedtime stories for kids, or https://your-product.com" value={idea} disabled={running || reading} aria-describedby="idea-hint" onChange={(e) => (setIdea(e.target.value), setEdited(null), setIdeaFrom(null))} />
          {ideaUrl ? (
            <button className="btn primary" type="submit" disabled={reading}>{reading ? 'Reading your page…' : 'Read page ▸'}</button>
          ) : (
            <button className="btn primary" type="submit" disabled={running || !idea.trim() || !terms.length}>{running ? 'Digging…' : 'Dig ▸'}</button>
          )}
        </form>
        <div id="idea-hint" className="small" style={{ marginTop: 8, minHeight: 20 }}>
          {!running && !idea.trim() && (
            <span style={{ color: tried ? 'var(--candle)' : 'var(--mist)' }}>
              {product.kind === 'deck' || product.kind === 'page' ? 'Describe the idea in a few words to start the dig: what it is and who it is for.' : "Describe the idea in a few words, or paste your product's URL to start from your page."}
            </span>
          )}
          {!running && idea.trim() && !terms.length && <span style={{ color: 'var(--candle)' }}>Add at least one search term below.</span>}
          {!running && ideaUrl && !reading && <span className="muted">We'll read this page first and suggest what to search for. Nothing is searched yet.</span>}
          {!running && !ideaUrl && (ideaFrom === 'deck' || ideaFrom === 'page') && idea.trim() && (
            <span style={{ color: 'var(--spectral)' }}>🔮 Suggested from your {ideaFrom === 'deck' ? 'deck' : 'page'}. Edit it if it doesn't describe your product, then press Dig.</span>
          )}
          {!running && !ideaUrl && ideaFrom === 'headline' && idea.trim() && (
            <span style={{ color: 'var(--candle)' }}>Taken from your page's description. Rewrite it as what the product is and who it's for, then press Dig.</span>
          )}
        </div>
        {terms.length > 0 && (
          <div style={{ marginTop: 22 }}>
            <div className="kicker" id="terms-label">We'll search for</div>
            <div className="row" style={{ marginTop: 8 }} aria-labelledby="terms-label">
              {terms.map((t) => {
                const c = counts.get(t);
                return (
                  <span key={t} className="chip" style={c?.tooBroad ? { borderColor: 'var(--ember)' } : undefined}>
                    {t}
                    {c?.showHnTotal !== undefined && <span className="muted">{c.showHnTotal} on Show HN</span>}
                    {c?.tooBroad && <span style={{ color: 'var(--ember)' }}>too broad, try a narrower phrase</span>}
                    {!running && <button type="button" aria-label={`Remove ${t}`} onClick={() => removeTerm(t)}>×</button>}
                  </span>
                );
              })}
              {!running && (
                <form className="row" style={{ gap: 6 }} onSubmit={(e) => (e.preventDefault(), addTerm())}>
                  <label htmlFor="new-term" className="sr-only">Add a search term</label>
                  <input id="new-term" className="chip" style={{ background: 'transparent', color: 'var(--bone)', width: 170 }} placeholder="+ add a term" value={newTerm} onChange={(e) => setNewTerm(e.target.value)} />
                </form>
              )}
            </div>
            <label className="row small muted" style={{ marginTop: 10, gap: 8 }}>
              <input type="checkbox" checked={apps} disabled={running} onChange={(e) => setApps(e.target.checked)} /> Also search the App Store (listed apps are described apart: removed apps can't be seen there)
            </label>
            {apps && idea.trim() && (
              <p className="small muted" style={{ margin: '6px 0 0 26px' }}>
                App Store phrases: {appPhrases(idea).map((p) => `“${p}”`).join(' · ')}
                {product.kind === 'deck' && product.deck.competitors?.length ? ` · plus competitors named in your deck: ${product.deck.competitors.map((c) => c.name).join(', ')}` : ''}
                {product.kind === 'page' && product.page.competitors?.length ? ` · plus competitors named on your page: ${product.page.competitors.map((c) => c.name).join(', ')}` : ''} · stores {DEFAULT_STORES.map((s) => s.toUpperCase()).join(', ')}
              </p>
            )}
          </div>
        )}
      </div>
      {!progress && cert && <SampleCertificate c={cert} />}
      </section>

      {!progress && cards && cards.length > 0 && (
        <section style={{ marginTop: 26 }}>
          <div className="kicker">Or open a finished case</div>
          <CaseCards cards={cards} />
        </section>
      )}

      {!running && (
        <section style={{ marginTop: 22, maxWidth: 900 }}>
          <ProductInput value={product} onChange={setProduct} disabled={running} />
        </section>
      )}
      {error && <p className="warn" role="alert" style={{ marginTop: 18 }}>{error}</p>}
      {progress && <DigProgress progress={progress} report={partial} seconds={seconds} withApps={apps} />}
      <p className="muted small" style={{ marginTop: 26 }}>Every status is backed by a dated source. We describe what happened; we don't predict.</p>
    </>
  );
}
