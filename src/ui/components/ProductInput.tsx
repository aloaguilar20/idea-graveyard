import { useRef, useState } from 'react';
import type { UserOut } from '../../analysis/steps';
import { ApiError, asUrl, readProductPage, uploadDeck, type DeckResult } from '../api';
import { cleanQuote, priceText } from '../format';
import { ProductProfile } from './ProductProfile';

export type YourProduct =
  | { kind: 'none' }
  /** Typed but not read yet: the dig reads it at the end, as before. */
  | { kind: 'url'; url: string }
  /** Read before the dig: its facts, price and suggested idea are shown and reused. */
  | { kind: 'page'; url: string; page: UserOut }
  | { kind: 'deck'; name: string; deck: DeckResult };

/** Reads a page and turns the answer into a product, or throws a message for the user. */
export async function readPage(raw: string): Promise<YourProduct & { kind: 'page' }> {
  const url = asUrl(raw);
  if (!url) throw new Error('That does not look like a web address.');
  try {
    const page = await readProductPage(url);
    if (!page.page) throw new Error(page.error ?? "We couldn't read that page. Describe it in a sentence instead.");
    return { kind: 'page', url, page };
  } catch (e) {
    if (e instanceof ApiError && e.status === 429) throw new Error('Live reading is paused for now. Try again later.');
    throw e;
  }
}

const ACCEPT = '.pdf,.pptx,.docx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/**
 * Optional: your product, so the moves say where you stand (R2.1, R2.9). Either a public URL or a
 * pitch deck. The deck is read once by the Worker; we keep only the facts it quotes.
 */
export function ProductInput({ value, onChange, disabled, bare }: { value: YourProduct; onChange: (v: YourProduct) => void; disabled?: boolean; bare?: boolean }) {
  const [mode, setMode] = useState<'url' | 'deck'>(value.kind === 'deck' ? 'deck' : 'url');
  const [draft, setDraft] = useState(value.kind === 'url' || value.kind === 'page' ? value.url : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const file = useRef<HTMLInputElement>(null);

  const upload = async (f: File) => {
    setError(undefined);
    if (f.size > 10 * 1024 * 1024) return setError('That file is over 10 MB. Export a lighter PDF and try again.');
    setBusy(true);
    try {
      onChange({ kind: 'deck', name: f.name, deck: await uploadDeck(f) });
    } catch (e) {
      setError(e instanceof ApiError && e.status === 429 ? 'Live reading is paused for now. Try again later.' : `We couldn't read that file: ${(e as Error).message}`);
    } finally {
      setBusy(false);
      if (file.current) file.current.value = '';
    }
  };

  const read = async () => {
    setError(undefined);
    setBusy(true);
    try {
      onChange(await readPage(draft));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const facts = value.kind === 'deck' ? value.deck.facts : undefined;
  const price = value.kind === 'deck' ? value.deck.price : undefined;

  return (
    <fieldset className={bare ? undefined : 'card'} style={bare ? { margin: 0, padding: 0, border: 0, minWidth: 0 } : { margin: 0 }} disabled={disabled}>
      <legend className="sr-only">Your product (optional)</legend>
      <div className="row" style={{ justifyContent: bare ? 'flex-start' : 'space-between', marginBottom: bare ? 10 : 0 }}>
        {!bare && <div className="kicker">Your product · optional</div>}
        <div className="row" role="tablist" aria-label="How to describe your product" style={{ gap: 4 }}>
          <button role="tab" aria-selected={mode === 'url'} className="tab" aria-current={mode === 'url' ? 'page' : undefined} onClick={() => setMode('url')} type="button">Public URL</button>
          <button role="tab" aria-selected={mode === 'deck'} className="tab" aria-current={mode === 'deck' ? 'page' : undefined} onClick={() => setMode('deck')} type="button">Not public yet: pitch deck</button>
        </div>
      </div>
      {!bare && <p className="muted small" style={{ margin: '6px 0 10px' }}>Add your site or pitch deck to see yourself next to them.</p>}

      {mode === 'url' && value.kind === 'page' ? (
        <PageSummary url={value.url} page={value.page} onRemove={() => (setDraft(''), onChange({ kind: 'none' }))} />
      ) : mode === 'url' ? (
        <form className="row" onSubmit={(e) => (e.preventDefault(), read())}>
          <label htmlFor="your-url" className="sr-only">Your product's URL</label>
          <input
            id="your-url"
            className="input"
            style={{ fontSize: 16, padding: '10px 14px' }}
            placeholder="https://your-product.com"
            inputMode="url"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              onChange(e.target.value.trim() ? { kind: 'url', url: asUrl(e.target.value) ?? e.target.value.trim() } : { kind: 'none' });
            }}
          />
          <button className="btn" type="submit" disabled={busy || !asUrl(draft)}>{busy ? 'Reading your page…' : 'Read page'}</button>
        </form>
      ) : value.kind === 'deck' ? (
        <div>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <span className="mono small">{value.name} · read</span>
            <button className="btn" type="button" onClick={() => onChange({ kind: 'none' })}>Remove</button>
          </div>
          <ul className="list small" style={{ marginTop: 8 }} aria-label="What we took from your deck">
            {facts?.promise && <li>Promise: “{cleanQuote(facts.promise.quote, 140)}”</li>}
            {facts?.audience && <li style={{ color: 'var(--spectral)' }}>🔮 Audience, our reading: {facts.audience.value}</li>}
            {price?.entry ? <li>Planned price: {priceText(price.entry)} · {price.model.replace('_', ' ')}</li> : price && <li>Planned model: {price.model.replace('_', ' ')}</li>}
            {facts?.socialProof.map((s, i) => <li key={i}>Proof ({s.value}): “{cleanQuote(s.quote, 100)}”</li>)}
            {!facts?.promise && !price && <li className="muted">We found no promise or price we could quote from this file.</li>}
            {value.deck.competitors?.length ? (
              <li>Competitors named: {value.deck.competitors.map((c) => c.name).join(', ')} <span className="muted">(searched as if you named them in step 3)</span></li>
            ) : null}
            {value.deck.rejected.map((r, i) => (
              <li key={`r${i}`} className="muted">
                <del>“{cleanQuote(r.quote, 100)}”</del> offered as the {r.field}; not in your file, so left out.
              </li>
            ))}
          </ul>
          <p className="muted small" style={{ marginTop: 8 }}>Labeled “from your pitch deck” on every screen. The file is not stored.</p>
        </div>
      ) : (
        <div className="row">
          <input ref={file} id="deck" type="file" accept={ACCEPT} className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <label htmlFor="deck" className="btn" style={{ cursor: busy ? 'default' : 'pointer' }} aria-disabled={busy}>
            {busy ? 'Reading your deck…' : 'Upload pitch deck'}
          </label>
          <span className="muted small">PDF, PPTX or DOCX, up to 10 MB.</span>
        </div>
      )}
      {error && <p className="warn" role="alert" style={{ marginTop: 10 }}>{error}</p>}
    </fieldset>
  );
}

/** What we took from the user's page: facts with their quote, AI readings marked 🔮. */
export function PageSummary({ url, page, onRemove }: { url: string; page: UserOut; onRemove?: () => void }) {
  const f = page.facts;
  const p = page.price;
  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <a className="mono small" href={page.page?.url ?? url} target="_blank" rel="noreferrer">
          {new URL(page.page?.url ?? url).host} · read {page.page?.via === 'wayback' ? 'from its latest Wayback capture' : 'live'}
        </a>
        {onRemove && <button className="btn" type="button" onClick={onRemove}>Remove</button>}
      </div>
      <ul className="list small" style={{ marginTop: 8 }} aria-label="What we took from your page">
        {f?.promise && <li>Promise: “{cleanQuote(f.promise.quote, 140)}”</li>}
        {f?.audience && <li style={{ color: 'var(--spectral)' }}>🔮 Audience, our reading: {f.audience.value}</li>}
        {f?.primaryCta && <li>Main button: “{cleanQuote(f.primaryCta.quote, 60)}”</li>}
        {p?.entry ? (
          <li>
            Price: {[...new Set([p.entry, ...p.mentions].map(priceText))].slice(0, 4).join(' · ')} · {p.model.replace('_', ' ')}
            {p.source?.url && <> · <a href={p.source.url} target="_blank" rel="noreferrer">source</a></>}
          </li>
        ) : p && <li>Price: {p.status === 'free_only' ? 'Free' : 'No public price'} · {p.model.replace('_', ' ')}</li>}
        {f?.socialProof.map((s, i) => <li key={i}>Proof ({s.value}): “{cleanQuote(s.quote, 100)}”</li>)}
        {page.competitors?.length ? <li>Competitors named: {page.competitors.map((c) => c.name).join(', ')} <span className="muted">(searched as if you named them in step 3)</span></li> : null}
        {!f?.promise && !p?.entry && <li className="muted">We found no promise or price we could quote from this page.</li>}
        {page.rejected.map((r, i) => (
          <li key={`r${i}`} className="muted">
            <del>“{cleanQuote(r.quote, 100)}”</del> offered as the {r.field}; not on your page, so left out.
          </li>
        ))}
      </ul>
      <ProductProfile profile={page.profile} app={page.app} googlePlay={page.googlePlay} />
    </div>
  );
}
