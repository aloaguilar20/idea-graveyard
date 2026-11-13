import { useEffect, useMemo, useRef, useState } from 'react';
import { runAnalysis, type Progress } from '../analysis/orchestrator';
import { buildReport, type Report, type SavedAnalysis } from '../core/report';
import { appPhrases, proposeTerms } from '../core/terms';
import { DEFAULT_STORES } from '../sources/itunes';
import { ApiError, asUrl, remoteSteps } from '../ui/api';
import { DigProgress } from '../ui/components/DigProgress';
import { ProductInput, readPage, type YourProduct } from '../ui/components/ProductInput';
import { CaseCards, SampleCertificate, useDemoIndex } from '../ui/components/CaseCards';
import { Graveyard3D } from '../ui/components/Graveyard3D';
import type { Plot } from '../ui/scene/GraveyardScene';

const today = () => new Date().toISOString().slice(0, 10);
/** The engine searches at most 5 competitor names per store (Worker: 8 phrases + 5 names per call). */
const MAX_RIVALS = 5;
/** One-click examples for a first live dig (judges, first visitors): they fill the form; Dig still starts it. */
const EXAMPLES: ReadonlyArray<{ label: string; idea: string; rivals?: string[] }> = [
  { label: 'AI bedtime stories for kids', idea: 'AI bedtime stories for kids' },
  { label: 'Bible stories app for kids, with Theo as a known rival', idea: 'illustrated Bible stories app for children', rivals: ['Theo'] },
  { label: 'Habit tracker', idea: 'habit tracker app' },
];
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function DigPage({ prefill, onDone }: { prefill?: string; onDone: (a: SavedAnalysis) => void }) {
  const [idea, setIdea] = useState(prefill ?? '');
  const [edited, setEdited] = useState<string[] | null>(null);
  const [newTerm, setNewTerm] = useState('');
  // Competitors the user names: searched by name in every store and always kept (App Store seeds).
  const [rivals, setRivals] = useState<string[]>([]);
  const [newRival, setNewRival] = useState('');
  const addRival = () => {
    // Commas let someone paste a list: "Theo, Minno, Superbook".
    const add = newRival.split(',').map((x) => x.trim().slice(0, 60)).filter(Boolean);
    setRivals((r) => [...r, ...add.filter((x) => !r.some((y) => y.toLowerCase() === x.toLowerCase()))].slice(0, MAX_RIVALS));
    setNewRival('');
  };
  const [apps, setApps] = useState(true);
  const [grow, setGrow] = useState(false);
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
  // The landing's backdrop is the featured case itself: its real lifelines, drawn as the field.
  const feature = cards?.[0];
  const plots = useMemo<Plot[]>(() => (feature?.lifelines ?? []).map((l, i) => ({ id: String(i), name: '', state: l.s === 'a' ? 'alive' : 'gone', from: l.from, to: l.to, weight: 0.2 + ((i * 7) % 5) * 0.12 })), [feature]);
  // During a dig the same field is built live: each product rises as soon as its fate is decided.
  const live = useMemo<Plot[]>(
    () =>
      (partial?.peers ?? [])
        .filter((p) => p.launchedAt && (p.relevance === undefined || p.relevance.value === 'same_idea'))
        .map((p) => ({ id: p.id, name: p.name, state: p.status === 'active' ? 'alive' : p.status === 'unknown' ? 'fog' : 'gone', from: p.launchedAt!, to: p.status === 'active' ? today() : (p.closure?.lastAlive ?? today()), weight: 0.3 })),
    [partial],
  );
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
        // Review pace and ad tags (no keys needed) add 3 to 6 minutes, so they are asked for. YouTube and
        // podcasts need keys and stay in the CLI (npm run growth).
        growth: apps && grow,
        sleep,
        userUrl: product.kind === 'url' ? product.url : undefined,
        provided:
          product.kind === 'deck'
            ? { label: 'your pitch deck', facts: product.deck.facts, price: product.deck.price, traits: product.deck.traits }
            : product.kind === 'page'
              ? { label: 'your page', url: product.page.page?.url ?? product.url, facts: product.page.facts, price: product.page.price, traits: product.page.traits }
              : undefined,
        // Yours first: the engine searches at most 5 names, and the ones you typed matter most.
        seeds: [...rivals, ...((product.kind === 'deck' ? product.deck.competitors : product.kind === 'page' ? product.page.competitors : undefined)?.map((c) => c.name) ?? [])]
          .filter((x, i, all) => all.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i)
          .slice(0, MAX_RIVALS),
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
      <header className="bar">
        <div className="bar-in wrap" style={{ justifyContent: 'space-between' }}>
          <a className="brand" href="#/"><svg width="15" height="18" viewBox="0 0 16 19" aria-hidden="true"><path d="M2,18 v-10 a6,6 0 0 1 12,0 v10 z" fill="var(--candle)" /></svg>Idea Graveyard</a>
          {feature && <a className="btn sm" href={`#/case/${feature.slug}`}>Open a finished case ▸</a>}
        </div>
      </header>
      <main>
        <section className="hero3d landing-hero">
          {(progress || (feature && plots.length > 0)) && (
            <Graveyard3D
              plots={progress ? live : plots}
              today={progress ? today() : feature!.analyzedAt}
              interactive={false}
              shift={0.1}
              summary={progress ? `The field so far: ${live.filter((p) => p.state === 'alive').length} still running, ${live.filter((p) => p.state === 'gone').length} stopped.` : `A field of candles and stones: the real lifelines of the finished case “${feature!.title}”.`}
            />
          )}
          <div className="veil" />
          <div className="over wrap">
            <div className="hero-copy">
              <div className="kicker">Who tried this before, and what happened to them?</div>
              <h1>Before you build it, see who already tried.</h1>
              <p className="lede">
                We find the products that tried your idea, prove from dated sources which are still running, put yours next to them, and leave you with a short plan of tests. Every claim links to its source. No predictions.
              </p>
              <form className="row" style={{ marginTop: 8 }} onSubmit={(e) => (e.preventDefault(), setTried(true), ideaUrl ? readFromField() : dig())}>
                <label htmlFor="idea" className="sr-only">Your idea, or your product's URL</label>
                <input id="idea" className="input" placeholder="AI bedtime stories for kids, or https://your-product.com" value={idea} disabled={running || reading} aria-describedby="idea-hint" onChange={(e) => (setIdea(e.target.value), setEdited(null), setIdeaFrom(null))} />
                {ideaUrl ? (
                  <button className="btn primary" type="submit" disabled={reading}>{reading ? 'Reading your page…' : 'Read page ▸'}</button>
                ) : (
                  <button className="btn primary" type="submit" disabled={running || !idea.trim() || !terms.length}>{running ? 'Digging…' : 'Dig ▸'}</button>
                )}
              </form>
              {!running && !progress && !idea.trim() && (
                <div className="row small" style={{ gap: 8 }} aria-label="Try it live with an example">
                  <span className="muted">Try it live:</span>
                  {EXAMPLES.map((x) => (
                    <button key={x.label} type="button" className="chip" style={{ cursor: 'pointer', color: 'var(--bone)' }} onClick={() => (setIdea(x.idea), setEdited(null), setIdeaFrom(null), setRivals(x.rivals ?? []), setTried(false))}>
                      {x.label}
                    </button>
                  ))}
                  <span className="muted">· about 5 minutes; {feature ? <a href={`#/case/${feature.slug}`}>a finished case opens at once</a> : 'finished cases open at once'}</span>
                </div>
              )}
              <div id="idea-hint" className="small" style={{ minHeight: 20 }}>
                {!running && !idea.trim() && (
                  <span style={{ color: tried ? 'var(--candle)' : 'var(--mist)' }}>
                    {product.kind === 'deck' || product.kind === 'page' ? 'Describe the idea in a few words to start the dig: what it is and who it is for.' : "Describe the idea in a few words, or paste your product's URL to start from your page."}
                  </span>
                )}
                {!running && idea.trim() && !terms.length && !ideaUrl && <span className="candle">Add at least one search term below.</span>}
                {!running && ideaUrl && !reading && <span className="muted">We'll read this page first and suggest what to search for. Nothing is searched yet.</span>}
                {!running && !ideaUrl && (ideaFrom === 'deck' || ideaFrom === 'page') && idea.trim() && (
                  <span className="spectral">🔮 Suggested from your {ideaFrom === 'deck' ? 'deck' : 'page'}. Edit it if it doesn't describe your product, then press Dig.</span>
                )}
                {!running && !ideaUrl && ideaFrom === 'headline' && idea.trim() && (
                  <span className="candle">Taken from your page's description. Rewrite it as what the product is and who it's for, then press Dig.</span>
                )}
              </div>
              {terms.length > 0 && (
                <div>
                  <div className="kicker" id="terms-label">We'll search for</div>
                  <div className="row" style={{ marginTop: 8 }} aria-labelledby="terms-label">
                    {terms.map((t) => {
                      const c = counts.get(t);
                      return (
                        <span key={t} className="chip" style={c?.tooBroad ? { borderColor: 'var(--ember)' } : undefined}>
                          {t}
                          {c?.showHnTotal !== undefined && <span className="muted">{c.showHnTotal} on Show HN</span>}
                          {c?.tooBroad && <span className="ember">too broad, try a narrower phrase</span>}
                          {!running && <button type="button" aria-label={`Remove ${t}`} onClick={() => removeTerm(t)}>×</button>}
                        </span>
                      );
                    })}
                    {!running && (
                      <form className="row" style={{ gap: 6 }} onSubmit={(e) => (e.preventDefault(), addTerm())}>
                        <label htmlFor="new-term" className="sr-only">Add a search term</label>
                        <input id="new-term" className="chip" style={{ color: 'var(--bone)', width: 170 }} placeholder="+ add a term" value={newTerm} onChange={(e) => setNewTerm(e.target.value)} />
                      </form>
                    )}
                  </div>
                  <label className="row small muted" style={{ marginTop: 10, gap: 8 }}>
                    <input type="checkbox" checked={apps} disabled={running} onChange={(e) => setApps(e.target.checked)} /> Also search the App Store (listed apps are described apart: removed apps can't be seen there)
                  </label>
                  {apps && (
                    <label className="row small muted" style={{ marginTop: 6, gap: 8, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                      <input type="checkbox" style={{ marginTop: 3 }} checked={grow} disabled={running} onChange={(e) => setGrow(e.target.checked)} /> Also measure how they grow: written reviews per month and dated ad tags of the top apps (adds 3 to 6 minutes)
                    </label>
                  )}
                  {apps && idea.trim() && (
                    <p className="small muted" style={{ margin: '6px 0 0 26px' }}>
                      App Store phrases: {appPhrases(idea).map((p) => `“${p}”`).join(' · ')}
                      {product.kind === 'deck' && product.deck.competitors?.length ? ` · plus competitors named in your deck: ${product.deck.competitors.map((c) => c.name).join(', ')}` : ''}
                      {product.kind === 'page' && product.page.competitors?.length ? ` · plus competitors named on your page: ${product.page.competitors.map((c) => c.name).join(', ')}` : ''} · stores {DEFAULT_STORES.map((s) => s.toUpperCase()).join(', ')}
                    </p>
                  )}
                  {apps && (
                    <div style={{ marginTop: 18 }}>
                      <div className="kicker" id="rivals-label">Competitors you already know · optional</div>
                      <p className="small muted" style={{ margin: '4px 0 8px' }}>Their App Store names. Each one is searched by name in every store and always counted, even if the search phrases miss it. Up to {MAX_RIVALS}.</p>
                      <div className="row" aria-labelledby="rivals-label">
                        {rivals.map((r) => (
                          <span key={r} className="chip" style={{ borderColor: 'var(--candle)' }}>
                            {r}
                            {!running && <button type="button" aria-label={`Remove ${r}`} onClick={() => setRivals(rivals.filter((x) => x !== r))}>×</button>}
                          </span>
                        ))}
                        {!running && rivals.length < MAX_RIVALS && (
                          <form className="row" style={{ gap: 6 }} onSubmit={(e) => (e.preventDefault(), addRival())}>
                            <label htmlFor="new-rival" className="sr-only">Add a competitor by its App Store name</label>
                            <input id="new-rival" className="chip" style={{ color: 'var(--bone)', width: 210 }} placeholder="+ e.g. Theo, Minno" value={newRival} onChange={(e) => setNewRival(e.target.value)} />
                          </form>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            {progress && (
              <div className="scene-legend" role="status">
                <span><i className="lg-candle" /><b className="mono" style={{ color: 'var(--bone)' }}>{live.filter((p) => p.state === 'alive').length}</b>&nbsp;still running</span>
                <span><i className="lg-stone" /><b className="mono" style={{ color: 'var(--bone)' }}>{live.filter((p) => p.state === 'gone').length}</b>&nbsp;stopped</span>
                <span><i className="lg-fog" /><b className="mono" style={{ color: 'var(--bone)' }}>{live.filter((p) => p.state === 'fog').length}</b>&nbsp;not proven yet</span>
                <span>The field fills in as each fate is decided.</span>
              </div>
            )}
            {!progress && feature && (
              <div className="scene-legend">
                <span><i className="lg-candle" />still running</span>
                <span><i className="lg-stone" />stopped</span>
                <span><i className="lg-trail" />launch to last sign of life</span>
                <span>This field is a real case: <a href={`#/case/${feature.slug}`}>{feature.title} ▸</a></span>
              </div>
            )}
          </div>
        </section>

        <div className="wrap">
          {error && <p className="warn" role="alert" style={{ marginTop: 22 }}>{error}</p>}
          {progress && <DigProgress progress={progress} report={partial} seconds={seconds} withApps={apps} />}

          {!running && (
            <section style={{ marginTop: 28, maxWidth: 900 }}>
              <ProductInput value={product} onChange={setProduct} disabled={running} />
            </section>
          )}

          {!progress && cards && cards.length > 0 && (
            <section style={{ marginTop: 56 }}>
              <div className="kicker">A finished case, opened in a second</div>
              <div className="split" style={{ marginTop: 4 }}>
                <CaseCards cards={cards} />
                {cert && <div style={{ marginTop: 16 }}><SampleCertificate c={cert} /></div>}
              </div>
            </section>
          )}

          {!progress && (
            <section style={{ marginTop: 56 }}>
              <div className="kicker">What you leave with</div>
              <div className="how" style={{ marginTop: 16 }}>
                <div className="card"><div className="h-card" style={{ marginTop: 8 }}>The field, proven</div><p className="muted" style={{ lineHeight: 1.55 }}>Who tried it, who is still running and who stopped, each fate decided by written rules from Hacker News, GitHub, the Wayback Machine, DNS and the App Store.</p></div>
                <div className="card"><div className="h-card" style={{ marginTop: 8 }}>Where you stand</div><p className="muted" style={{ lineHeight: 1.55 }}>Your page or deck next to the most-rated: what they claim, what they charge, what their users complain about, and how the ones that grow get found.</p></div>
                <div className="card hot"><div className="h-card" style={{ marginTop: 8 }}>A plan, and your agent</div><p className="muted" style={{ lineHeight: 1.55 }}>Up to 5 moves with their count, a cheap test and a measure. Track them here, or hand the cited brief to Kiro or Claude Code through the MCP.</p></div>
              </div>
            </section>
          )}
          <footer className="foot">Every status is backed by a dated source. We describe what happened; we don't predict.</footer>
        </div>
      </main>
    </>
  );
}
