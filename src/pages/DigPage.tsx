import { useEffect, useMemo, useRef, useState } from 'react';
import { fieldTerms, runAnalysis, type Progress } from '../analysis/orchestrator';
import { buildReport, type Report, type SavedAnalysis } from '../core/report';
import { appPhrases, proposeTerms } from '../core/terms';
import { chooseAppSearch } from '../core/appChoice';
import type { FieldOut } from '../analysis/steps';
import { hostOf, registrableDomain } from '../core/hosts';
import { DEFAULT_STORES } from '../sources/itunes';
import { ApiError, asUrl, remoteSteps } from '../ui/api';
import { DigProgress } from '../ui/components/DigProgress';
import { ProductInput, readPage, type YourProduct } from '../ui/components/ProductInput';
import { CaseCards, SampleCertificate, useDemoIndex } from '../ui/components/CaseCards';
import { Graveyard3D } from '../ui/components/Graveyard3D';
import type { Plot } from '../ui/scene/GraveyardScene';
import { Nudge } from '../ui/components/Nudge';
import { digErrorLine, landingLine, omen, TOO_BROAD, type DigFailure } from '../ui/nudges';

const today = () => new Date().toISOString().slice(0, 10);
/** The engine searches at most 5 competitor names per store (Worker: 8 phrases + 5 names per call). */
const MAX_RIVALS = 5;
/** One-click examples for a first live dig (judges, first visitors): they fill the form; Dig still starts it. */
const EXAMPLES: ReadonlyArray<{ label: string; idea: string; rivals?: string[]; apps?: boolean; terms?: string[] }> = [
  { label: 'AI bedtime stories for kids', idea: 'AI bedtime stories for kids' },
  // A developer tool, not an app: the web search with named rivals and terms from two eras (Kite and TabNine were "code completion").
  { label: 'AI code editor, with Cursor and Zed as known rivals', idea: 'AI code editor', rivals: ['cursor.com', 'zed.dev'], apps: false, terms: ['AI code editor', 'AI coding assistant', 'AI pair programmer', 'code completion'] },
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
    const all = newRival.split(',').map((x) => x.trim().slice(0, 60)).filter(Boolean);
    // Your own site typed here (it happened with kiro.dev): it belongs in step 2, not among the competitors.
    const isYours = (x: string) => {
      const h = hostOf(/^https?:\/\//i.test(x) ? x : `https://${x}`);
      return Boolean(yourDomain && h && registrableDomain(h) === yourDomain);
    };
    const add = all.filter((x) => !isYours(x));
    setRivalNote(add.length < all.length ? `${all.filter(isYours).join(', ')} is your product (step 2), so it is not added as a competitor.` : undefined);
    setRivals((r) => [...r, ...add.filter((x) => !r.some((y) => y.toLowerCase() === x.toLowerCase()))].slice(0, MAX_RIVALS));
    setNewRival('');
  };
  // The App Store is decided from your product (core/appChoice), shown with its reason; one click changes it.
  const [appsOverride, setAppsOverride] = useState<boolean | null>(null);
  const [overrideBy, setOverrideBy] = useState<'you' | 'example'>('you');
  const [rivalNote, setRivalNote] = useState<string>();
  const [product, setProductState] = useState<YourProduct>({ kind: 'none' });
  const appChoice = chooseAppSearch(
    product.kind === 'page' ? { page: { appId: product.page.app?.id, googlePlay: product.page.googlePlay, profile: product.page.profile } } : { deck: product.kind === 'deck' },
  );
  const apps = appsOverride ?? appChoice.include;
  const yourDomain = (() => {
    const u = product.kind === 'page' || product.kind === 'url' ? product.url : undefined;
    const h = u ? hostOf(u) : null;
    return h ? registrableDomain(h) : undefined;
  })();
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
  const [failure, setFailure] = useState<DigFailure>();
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

  // The field card (R1.2): the AI proposes what the product is, its alternatives and terms from every era; the
  // code counts each term on Show HN and drops the ones with no posts. Applied without asking; editable.
  const pageText = product.kind === 'page' ? [product.page.page?.title, product.page.page?.description, product.page.page?.h1, product.page.facts?.promise?.quote, product.page.profile?.what?.value, ...(product.page.profile?.features ?? []).map((f) => f.value)].filter(Boolean).join('. ').slice(0, 3000) : undefined;
  const fieldKey = asUrl(idea) || !idea.trim() ? '' : `${idea.trim().toLowerCase()}|${pageText ?? ''}`;
  const [field, setField] = useState<{ key: string; loading?: boolean; out?: FieldOut; failed?: string }>({ key: '' });
  useEffect(() => {
    if (!fieldKey || running || field.key === fieldKey) return;
    const t = setTimeout(() => {
      setField({ key: fieldKey, loading: true });
      remoteSteps
        .field(idea.trim(), pageText, 0.05)
        .then((out) => setField((f) => (f.key === fieldKey ? { key: fieldKey, out, failed: out.card ? undefined : out.error } : f)))
        .catch((e: Error) => setField((f) => (f.key === fieldKey ? { key: fieldKey, failed: e.message } : f)));
    }, 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldKey, running]);
  const card = field.key === fieldKey ? field.out?.card : undefined;
  const fieldCounts = field.key === fieldKey ? (field.out?.counts ?? {}) : {};
  const fromField = useMemo(() => (field.key === fieldKey && field.out?.card ? fieldTerms(idea, field.out) : undefined), [field, fieldKey, idea]);
  const aiTerms = fromField?.terms;
  const dropped = fromField?.field?.dropped ?? [];
  const terms = useMemo(() => (asUrl(idea) ? [] : (edited ?? aiTerms ?? proposeTerms(idea, 4))), [edited, idea, aiTerms]);
  const counts = new Map(partial?.terms.map((t) => [t.term, t]) ?? []);
  // Show HN counts before the dig, so a term that is too broad or finds nothing shows it before anything runs.
  const [pre, setPre] = useState<Record<string, number | null>>({});
  const termKey = terms.join('\n');
  useEffect(() => {
    if (running) return;
    const missing = terms.filter((t) => !(t in pre) && !(t in fieldCounts));
    if (!missing.length) return;
    const t = setTimeout(() => {
      remoteSteps
        .counts(missing)
        .then((r) => setPre((p) => ({ ...p, ...r.counts })))
        .catch(() => setPre((p) => ({ ...p, ...Object.fromEntries(missing.map((m) => [m, null])) })));
    }, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termKey, running]);
  const preOf = (t: string) => (t in fieldCounts ? fieldCounts[t] : pre[t]);
  // The scare before the dig (UX_UI 2.7): the largest real Show HN count among the terms, linked to the search.
  const known = terms.map((t) => ({ term: t, n: preOf(t) })).filter((x): x is { term: string; n: number } => typeof x.n === 'number');
  const counting = terms.some((t) => preOf(t) === undefined);
  const sign = !ideaUrl && idea.trim() && !counting ? omen(known) : undefined;
  const countOf = (t: string) => counts.get(t) ?? (typeof preOf(t) === 'number' ? { showHnTotal: preOf(t) as number, tooBroad: (preOf(t) as number) > TOO_BROAD } : undefined);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds(Math.round((Date.now() - started.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [running]);

  const dig = async () => {
    if (!idea.trim() || !terms.length) return;
    setError(undefined);
    setFailure(undefined);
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
        field: fromField?.field,
        today: today(),
        paceMs: 1500,
        // How they grow adds 3 to 6 minutes: it is offered on the finished case, once the field is worth it.
        growth: false,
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
      setFailure(
        e instanceof ApiError && e.status === 429
          ? { kind: 'limit' }
          : e instanceof ApiError && e.status === 400
            ? { kind: 'refused', message: e.message }
            : { kind: 'stopped', message: (e as Error).message },
      );
      // Nothing was decided: the hero goes back to the finished case's field instead of an empty live one.
      setProgress(undefined);
      setPartial(undefined);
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
              <div className="kicker">Has someone already built your idea? Let's dig them up.</div>
              <h1>Before you build it, see who already tried.</h1>
              <p className="lede">
                We find the products that tried your idea, prove from dated sources which are still running, put yours next to them, and leave you with a short plan of tests. Every claim links to its source. No predictions.
              </p>
              <form className="row" style={{ marginTop: 8 }} onSubmit={(e) => (e.preventDefault(), setTried(true), ideaUrl ? readFromField() : dig())}>
                <label htmlFor="idea" className="step1-label"><span className="step-n" aria-hidden="true">1</span>Your idea in a few words, or your product's address</label>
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
                    <button key={x.label} type="button" className="chip" style={{ cursor: 'pointer', color: 'var(--bone)' }} onClick={() => (setIdea(x.idea), setEdited(x.terms ? [...x.terms] : null), setIdeaFrom(null), setRivals(x.rivals ?? []), setAppsOverride(x.apps ?? null), setOverrideBy('example'), setTried(false))}>
                      {x.label}
                    </button>
                  ))}
                  <span className="muted">· about 5 minutes; {feature ? <a href={`#/case/${feature.slug}`}>a finished case opens at once</a> : 'finished cases open at once'}</span>
                </div>
              )}
              <div id="idea-hint" className="hint" aria-live="polite">
                {!running && (sign && !ideaFrom ? (
                  <div className="omen">
                    <span className={`omen-n${sign.n === 0 ? ' calm' : ''}`}>
                      {sign.n > 0 ? <>{sign.n === 1 ? 'One' : <>At least <b>{sign.n.toLocaleString('en-US')}</b></>} Show HN {sign.n === 1 ? 'post matches' : 'posts match'} “{sign.term}”.</> : sign.lead}
                    </span>
                    <span>{sign.next} <a href={`https://hn.algolia.com/?dateRange=all&type=show_hn&query=${encodeURIComponent(sign.term)}`} target="_blank" rel="noreferrer">See them on Hacker News ↗</a></span>
                  </div>
                ) : (
                  <LandingHint line={landingLine({ idea, isUrl: Boolean(ideaUrl), reading, tried, terms: terms.length, counting, hasProduct: product.kind === 'deck' || product.kind === 'page', ideaFrom })} />
                ))}
              </div>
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
          {error && (
            <Nudge line={{ mood: 'oops', say: `${error.replace(/\s*Describe it in a sentence instead\.?$/, '').replace(/\.?$/, '.')} Pages can be shy. Describe the product in a few words and I'll dig from that.` }} live="assertive" className="nudge-wide">
              <button className="btn sm" type="button" onClick={() => (setError(undefined), setIdea(''), document.getElementById('idea')?.focus())}>Describe it instead</button>
            </Nudge>
          )}
          {failure && !running && (
            <Nudge line={digErrorLine(failure)} live="assertive" className="nudge-wide">
              {failure.kind !== 'limit' && <button className="btn primary sm" type="button" onClick={() => dig()} disabled={!idea.trim() || !terms.length}>Dig again ▸</button>}
              {feature && <a className="btn sm" href={`#/case/${feature.slug}`}>Open a finished case ▸</a>}
            </Nudge>
          )}
          {progress && <DigProgress progress={progress} report={partial} seconds={seconds} withApps={apps} />}

          {!running && (
            <section className="steps" aria-label="Set up the dig">
              <p className="muted" style={{ margin: 0 }}>Only step 1 is needed. Steps 2 to 4 are filled in or optional; each one says what it changes.</p>
              <Step n={2} title="Your product" tag="optional" why="Your site or pitch deck. Every finding then says where you stand next to them, and your own site is never counted as a competitor.">
                <ProductInput value={product} onChange={setProduct} disabled={running} bare />
              </Step>
              <Step
                n={3}
                title="Competitors you already know"
                tag="optional"
                why={apps ? 'Their App Store names, or their sites. Each one is searched and always counted, even if the search terms miss it.' : 'Their sites (cursor.com), or names. A site is checked like any other product; a name is looked up as its own Show HN post or GitHub repository. Each one is always counted.'}
              >
                {rivals.length > 0 && (
                  <div className="row" style={{ marginBottom: 10 }} aria-label="Competitors you named">
                    {rivals.map((r) => (
                      <span key={r} className="chip" style={{ borderColor: 'var(--candle)' }}>
                        {r}
                        <button type="button" aria-label={`Remove ${r}`} onClick={() => setRivals(rivals.filter((x) => x !== r))}>×</button>
                      </span>
                    ))}
                  </div>
                )}
                {rivals.length < MAX_RIVALS ? (
                  <form className="row" onSubmit={(e) => (e.preventDefault(), addRival())}>
                    <label htmlFor="new-rival" className="sr-only">Add a competitor: its site or its name</label>
                    <input id="new-rival" className="input sm" placeholder={apps ? 'e.g. Theo, Minno, or theirsite.com' : 'e.g. cursor.com, zed.dev'} value={newRival} onChange={(e) => setNewRival(e.target.value)} />
                    <button className="btn" type="submit" disabled={!newRival.trim()}>Add</button>
                  </form>
                ) : (
                  <p className="small muted">{MAX_RIVALS} is the most a dig searches by name.</p>
                )}
                <p className="small muted" style={{ marginTop: 8 }}>Up to {MAX_RIVALS}; separate several with commas.</p>
                {rivalNote && <p className="small candle" role="status">{rivalNote}</p>}
              </Step>
              <Step n={4} title="How we'll search" tag="filled in for you" why="Proposed from your idea and your page: the kinds of products a buyer weighs, and the words people used for them over the years. You don't need to change anything.">
                {field.key === fieldKey && field.loading && <p className="small muted" role="status">Working out the field: what was tried before, and how people described it…</p>}
                {card && !edited && (
                  <div className="small spectral" style={{ marginBottom: 10, lineHeight: 1.5 }}>
                    🔮 {card.what ? `${card.what}${card.buyer ? `, for ${card.buyer}` : ''}.` : ''}
                    {card.alternatives.length > 0 && ` Alternatives a buyer weighs: ${card.alternatives.join('; ')}.`}
                    {card.known?.length > 0 && !apps && ` Known attempts we'll also check, shown but not counted: ${card.known.map((k) => k.name).join(', ')}.`}
                    {dropped.length > 0 && <span className="muted"> Left out, no Show HN posts: {dropped.map((d) => `“${d.term}”`).join(', ')}.</span>}
                  </div>
                )}
                {field.key === fieldKey && field.failed && !edited && <p className="small muted">The AI could not propose terms ({field.failed}); these come from the words of your idea.</p>}
                {terms.length > 0 ? (
                  <>
                    <div className="row" aria-label="Search terms">
                      {terms.map((t) => {
                        const c = countOf(t);
                        return (
                          <span key={t} className="chip" style={c?.tooBroad || c?.showHnTotal === 0 ? { borderColor: 'var(--ember)' } : undefined}>
                            {t}
                            {c?.showHnTotal !== undefined && <span className="muted">{c.showHnTotal.toLocaleString('en-US')} on Show HN</span>}
                            {c?.tooBroad && <span className="ember">too broad, try a narrower phrase</span>}
                            {c?.showHnTotal === 0 && <span className="ember">no Show HN posts; GitHub is still searched</span>}
                            <button type="button" aria-label={`Remove ${t}`} onClick={() => removeTerm(t)}>×</button>
                          </span>
                        );
                      })}
                    </div>
                    <form className="row" style={{ marginTop: 10 }} onSubmit={(e) => (e.preventDefault(), addTerm())}>
                      <label htmlFor="new-term" className="sr-only">Add a search term</label>
                      <input id="new-term" className="input sm" placeholder="Add a term, e.g. a synonym people used years ago" value={newTerm} onChange={(e) => setNewTerm(e.target.value)} />
                      <button className="btn" type="submit" disabled={!newTerm.trim()}>Add</button>
                    </form>
                  </>
                ) : (
                  <p className="small muted">{ideaUrl ? 'Read your page in step 1 first; the terms come from what it says.' : 'Type your idea in step 1 to see the terms.'}</p>
                )}
                <div className="source-line">
                  <span className="kicker">Always</span>
                  <span className="small">Show HN, GitHub, the Wayback Machine, and our own DNS and HTTP checks of every product found.</span>
                </div>
                <div className="source-line">
                  <span className="kicker">App Store</span>
                  <span className="small">
                    <b style={{ color: 'var(--bone)' }}>{apps ? 'Included' : 'Left out'}</b>
                    <span className="muted">{appsOverride === null ? `: ${appChoice.reason}.` : overrideBy === 'example' ? ': set by the example you picked.' : ': your choice.'} </span>
                    <button type="button" className="linklike" onClick={() => (setAppsOverride(!apps), setOverrideBy('you'))}>{apps ? 'Leave apps out' : 'Include apps'}</button>
                    {apps && idea.trim() && !ideaUrl && (
                      <span className="muted" style={{ display: 'block', marginTop: 4 }}>
                        Phrases {appPhrases(idea).map((x) => `“${x}”`).join(' · ')} in {DEFAULT_STORES.map((x) => x.toUpperCase()).join(', ')}. Apps found only there are described apart: the store lists live apps only.
                      </span>
                    )}
                  </span>
                </div>
                <div className="source-line">
                  <span className="kicker">How they grow</span>
                  <span className="small muted">Measured from the finished case, if you ask for it there: {apps ? 'written reviews per month' : 'Hacker News links per month'} and dated ad tags of the top {apps ? 'apps' : 'products'} (3 to 6 more minutes).</span>
                </div>
              </Step>
              <div className="steps-go">
                <p className="small muted" style={{ margin: 0 }}>
                  {idea.trim() && !ideaUrl
                    ? [`“${idea.trim()}”`, `${terms.length} ${terms.length === 1 ? 'term' : 'terms'}`, apps ? 'web and App Store' : 'web only', rivals.length ? `${rivals.length} ${rivals.length === 1 ? 'competitor' : 'competitors'} you named` : null, product.kind === 'page' || product.kind === 'url' ? 'your page' : product.kind === 'deck' ? 'your deck' : null].filter(Boolean).join(' · ')
                    : 'Start with step 1.'}
                  {' · about 5 minutes; keep this tab open.'}
                </p>
                <button className="btn primary" type="button" disabled={!idea.trim() || !terms.length || Boolean(ideaUrl)} onClick={() => (setTried(true), dig())}>Dig ▸</button>
              </div>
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

/** The plain hint under the idea field; errors in its color, AI suggestions in spectral. */
function LandingHint({ line }: { line: import('../ui/nudges').NudgeLine }) {
  return <span className={line.spectral ? 'spectral' : line.mood === 'oops' ? 'candle' : undefined}>{line.say}</span>;
}

/** One numbered step of the dig form: what it is, whether it is needed, and what it changes. */
function Step({ n, title, tag, why, children }: { n: number; title: string; tag: string; why: string; children: React.ReactNode }) {
  return (
    <section className="step" aria-labelledby={`step-${n}`}>
      <span className="step-n" aria-hidden="true">{n}</span>
      <div>
        <h2 id={`step-${n}`}>{title} <span className="step-tag">{tag}</span></h2>
        <p className="step-why">{why}</p>
        {children}
      </div>
    </section>
  );
}
