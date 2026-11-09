import { useRef, useState } from 'react';
import { ApiError, uploadDeck, type DeckResult } from '../api';
import { cleanQuote, priceText } from '../format';

export type YourProduct = { kind: 'none' } | { kind: 'url'; url: string } | { kind: 'deck'; name: string; deck: DeckResult };

const ACCEPT = '.pdf,.pptx,.docx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

/**
 * Optional: your product, so the moves say where you stand (R2.1, R2.9). Either a public URL or a
 * pitch deck. The deck is read once by the Worker; we keep only the facts it quotes.
 */
export function ProductInput({ value, onChange, disabled }: { value: YourProduct; onChange: (v: YourProduct) => void; disabled?: boolean }) {
  const [mode, setMode] = useState<'url' | 'deck'>(value.kind === 'deck' ? 'deck' : 'url');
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

  const facts = value.kind === 'deck' ? value.deck.facts : undefined;
  const price = value.kind === 'deck' ? value.deck.price : undefined;

  return (
    <fieldset className="card" style={{ margin: 0 }} disabled={disabled}>
      <legend className="sr-only">Your product (optional)</legend>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="kicker">Your product · optional</div>
        <div className="row" role="tablist" aria-label="How to describe your product" style={{ gap: 4 }}>
          <button role="tab" aria-selected={mode === 'url'} className="tab" aria-current={mode === 'url' ? 'page' : undefined} onClick={() => setMode('url')} type="button">Public URL</button>
          <button role="tab" aria-selected={mode === 'deck'} className="tab" aria-current={mode === 'deck' ? 'page' : undefined} onClick={() => setMode('deck')} type="button">Not public yet: pitch deck</button>
        </div>
      </div>
      <p className="muted small" style={{ margin: '6px 0 10px' }}>Add it and each move says where you stand against the products found.</p>

      {mode === 'url' ? (
        <div className="row">
          <label htmlFor="your-url" className="sr-only">Your product's URL</label>
          <input
            id="your-url"
            className="input"
            style={{ fontSize: 16, padding: '10px 14px' }}
            placeholder="https://your-product.com"
            inputMode="url"
            value={value.kind === 'url' ? value.url : ''}
            onChange={(e) => onChange(e.target.value.trim() ? { kind: 'url', url: e.target.value.trim() } : { kind: 'none' })}
          />
        </div>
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
              <li>Competitors named: {value.deck.competitors.map((c) => c.name).join(', ')} <span className="muted">(searched by name in the App Store)</span></li>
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
