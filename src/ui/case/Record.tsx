import { useEffect, useRef, useState } from 'react';
import type { Report, ReportPeer } from '../../core/report';
import { TRAIT_LABEL } from '../../core/appTraits';
import { OWN_CHECK_URL, type Evidence } from '../../core/types';
import { cleanQuote, displayName, fmtDate, months, priceText } from '../format';
import { Candle, Count, Ext, Tomb } from './bits';
import { epitaph, silence } from './story';

const KIND_TEXT: Record<Evidence['kind'], string> = {
  snapshot: 'Captured by the Wayback Machine.',
  commit: 'Code pushed.',
  post: 'Posted on Hacker News.',
  announcement: 'Announcement.',
  http_check: 'Site checked today.',
  dns_check: 'Domain checked today.',
  rdap: 'Domain registration checked.',
  app_store: 'App Store listing.',
};

/** Log-like notes in plain words. */
const plain = (n: string) =>
  n.replace(/^Domain does not resolve.*$/, 'Domain no longer exists').replace(/^No response: .*$/, "Site doesn't answer").replace(/^Responds with HTTP (\d+).*$/, (_m, c) => (Number(c) < 400 ? 'Site answers' : `Site answers with an error (${c})`));
const tagOf = (e: Evidence, today: string) => (e.url === OWN_CHECK_URL ? (e.date === today ? `${e.kind === 'dns_check' ? 'DNS' : 'HTTP'}, checked today` : e.source) : e.source);

/**
 * One product's record, stitched from sources that were never meant to work together (UX_UI §4.4):
 * dated facts, the rule applied, and everything else the case knows about it. A side panel; Esc closes.
 */
export function Record({ report, peer, onClose, onOpen, onRemove }: { report: Report; peer: ReportPeer; onClose: () => void; onOpen: (id: string) => void; onRemove: (id: string) => void }) {
  const [showGhost, setShowGhost] = useState(false);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      back?.focus?.();
    };
  }, [onClose]);
  useEffect(() => {
    setShowGhost(false);
    panel.current?.scrollTo(0, 0);
  }, [peer.id]);

  const today = report.analyzedAt;
  const gone = peer.status === 'closed' || peer.status === 'inactive';
  const isApp = peer.kind === 'app';
  const rows = [...peer.evidence].sort((a, b) => a.date.localeCompare(b.date));
  const sources = [...new Set(rows.map((e) => e.source))];
  const byId = new Map(report.peers.map((p) => [p.id, p]));
  const later = peer.laterPeers.map((id) => byId.get(id)).filter((p): p is ReportPeer => Boolean(p));
  const app = isApp ? report.appNiche?.apps.find((x) => x.id === peer.id) : undefined;
  const row = isApp ? report.compare?.rows.find((x) => x.id === peer.id) : undefined;
  const grow = report.growth?.apps.find((x) => x.id === peer.id);
  const kicker = gone ? (isApp ? 'Fading record' : 'Death certificate') : peer.status === 'active' ? 'Still standing' : peer.status === 'acquired' ? 'Passed on' : 'In the fog';
  const ep = epitaph(peer);
  const quiet = silence(peer, report.analyzedAt);
  const color = gone ? 'var(--ember)' : peer.status === 'active' ? 'var(--candle)' : 'var(--mist)';

  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <aside className="drawer" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="record-name">
        <button className="drawer-x" onClick={onClose} aria-label="Close the record">×</button>
        <div className="kicker" style={{ color }}>{kicker}</div>
        <h2 id="record-name" style={{ fontSize: 34, margin: '6px 0 6px', overflowWrap: 'anywhere' }}>{displayName(peer)}</h2>
        <div className="row" style={{ gap: 8, fontSize: 15 }}>
          {peer.status === 'active' ? <Candle /> : peer.status === 'unknown' ? null : <Tomb />}
          <b style={{ color: peer.status === 'active' ? 'var(--candle)' : undefined }}>{isApp && peer.status === 'inactive' ? 'Inactive · Fading' : peer.statusLabel}</b>
          {peer.evidenceStrength > 0 && <span className="pill" title="Distinct sources behind this status">{peer.evidenceStrength === 3 ? '3+ sources' : `${peer.evidenceStrength} ${peer.evidenceStrength === 1 ? 'source' : 'sources'}`}</span>}
          {peer.kind === 'repo' && <span className="pill">code repository</span>}
        </div>
        <p className="muted" style={{ fontSize: 15, margin: '6px 0 0' }}>
          {gone && peer.closure && <>{peer.launchedAt ? `Seen alive for ${months(peer.launchedAt, peer.closure.lastAlive)} months · ` : ''}{isApp ? `last update ${fmtDate(peer.closure.lastAlive, 'month')}` : `closed between ${fmtDate(peer.closure.start, 'month')} and ${fmtDate(peer.closure.end, 'month')}`}</>}
          {peer.status === 'active' && peer.launchedAt && <>Running since {fmtDate(peer.launchedAt, 'month')}</>}
        </p>
        {ep && (
          <figure className="epitaph" aria-label={`Tombstone of ${displayName(peer)}${ep.years ? `, ${ep.years}` : ''}`}>
            <div className="rip" aria-hidden="true">R.I.P.</div>
            {ep.years && <div className="years">{ep.years}</div>}
            {ep.words && <blockquote>“{ep.words}”</blockquote>}
            {ep.words && ep.url && <figcaption className="src">Its last words: its own headline in the last capture we could read{ep.date ? `, ${fmtDate(ep.date)}` : ''}. <Ext href={ep.url}>Wayback ↗</Ext></figcaption>}
          </figure>
        )}
        {quiet && (
          <figure className="epitaph quiet" aria-label={`Still listed, no update since ${fmtDate(quiet.since, 'month')}`}>
            <div className="rip" aria-hidden="true">Still listed</div>
            <blockquote>{quiet.years} years without an update.</blockquote>
            <figcaption className="src">Last version {fmtDate(quiet.since)}, from its App Store listing. Fading, not closed: the store still lists it.</figcaption>
          </figure>
        )}
        <p className="small" style={{ margin: '12px 0 16px', lineHeight: 1.5, padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,.03)', border: '1px solid var(--line)' }}>
          <span className="kicker" style={{ display: 'block', marginBottom: 3 }}>Rule applied</span>
          {peer.explanation}
        </p>

        {rows.length > 0 ? (
          <ol className="list" aria-label="Evidence, oldest first" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {rows.map((e, i) => (
              <li key={`${e.kind}-${e.date}-${i}`} className={`ev${i > 0 && rows[i - 1].source !== e.source ? ' seam' : ''}`}>
                <span className="mono small" style={{ color: e.date === today ? 'var(--ember)' : 'var(--mist)' }}>{fmtDate(e.date)}</span>
                <span>
                  {e.note ? (e.kind === 'post' ? `“${cleanQuote(e.note, 140)}”` : plain(e.note)) : KIND_TEXT[e.kind]}{' '}
                  {e.url === OWN_CHECK_URL ? <span className="tag">{tagOf(e, today)}</span> : <Ext href={e.url} className="tag" label={`${e.source} source, opens in a new tab`}>{tagOf(e, today)} ↗</Ext>}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="warn">No dated evidence was found, so we don't say what happened to it.</p>
        )}
        {sources.length > 1 && <p className="muted small" style={{ marginTop: 8 }}>Stitched from {sources.length} sources: {sources.join(', ')}. The dashed seams mark where one source ends and the next begins.</p>}

        {app && (
          <section style={{ marginTop: 18, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <div className="kicker">In the store today</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))', gap: 8, marginTop: 8 }}>
              {Object.entries(app.byStore).map(([s, v]) => (
                <div key={s} style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '8px 10px' }} title={v.name !== app.name ? `Listed as ${v.name}` : undefined}>
                  <div className="mono small muted">{s.toUpperCase()}</div>
                  <div className="mono" style={{ fontSize: 17 }}>{(v.ratings ?? 0).toLocaleString('en-US')}</div>
                  <div className="small muted">{v.rating ? `${v.rating.toFixed(2)}★` : 'no ratings'}</div>
                </div>
              ))}
            </div>
            {Object.values(app.byStore).some((v) => v.name !== app.name) && <p className="small muted" style={{ marginTop: 8 }}>Also listed as: {[...new Set(Object.entries(app.byStore).filter(([, v]) => v.name !== app.name).map(([s, v]) => `${v.name} (${s.toUpperCase()})`))].join(' · ')}</p>}
            <p className="small muted" style={{ marginTop: 6 }}>
              {app.developer ? `By ${app.developer} · ` : ''}{app.languages.length ? `${app.languages.length} ${app.languages.length === 1 ? 'language' : 'languages'} declared (${app.languages.slice(0, 8).join(', ')}${app.languages.length > 8 ? '…' : ''})` : 'no languages declared'}{app.contentRating ? ` · rated ${app.contentRating}` : ''} · iTunes Search API, {fmtDate(today)}
            </p>
          </section>
        )}

        {row && (
          <section style={{ marginTop: 16, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <div className="kicker">How it charges, and how its users feel</div>
            <ul className="list small" style={{ marginTop: 6 }}>
              <li style={{ borderTop: 0 }}><span className="muted">Model · </span>{row.model}</li>
              {row.prices.map((p, i) => <li key={i}><span className="mono">{p.text}</span> <span className="muted">· {p.from}</span> {p.url && <Ext href={p.url}>source ↗</Ext>}{p.quote && <div className="muted">“{cleanQuote(p.quote, 120)}”</div>}</li>)}
              {row.lowReviews && <li><span className="muted">Unhappy recent reviews · </span><Count have={row.lowReviews.low} of={row.lowReviews.read} color="var(--ember)" width={70} />{row.topComplaint && <span className="muted"> · most about {row.topComplaint.label} ({row.topComplaint.count})</span>}</li>}
              {row.reviewsPerMonth !== undefined && <li><span className="muted">Written reviews per month · </span><span className="mono">{row.reviewsPerMonth}</span>{grow?.rising && <b className="candle"> · rising</b>}</li>}
              {row.charts.map((h, i) => <li key={i}><Ext href={h.url}>#{h.rank} {h.list}{h.genreName ? ` · ${h.genreName}` : ''} · {h.store.toUpperCase()} ↗</Ext></li>)}
              {row.traits.length > 0 && <li><span className="muted">Says it offers · </span>{row.traits.map((k) => TRAIT_LABEL[k]).join(', ')}</li>}
            </ul>
            {grow && grow.signals.length > 0 && <p className="small muted" style={{ marginTop: 4 }}>{grow.signals.length} dated promotion {grow.signals.length === 1 ? 'signal' : 'signals'} in “How they grow”.</p>}
          </section>
        )}
        {!isApp && grow && report.growth?.unit === 'hn_links' && (
          <p className="small muted">
            Hacker News stories linking to it · <span className="mono">{grow.last3 ?? '—'}</span> in the last 3 months{grow.prev6 !== null ? <>, <span className="mono">{grow.prev6}</span> in the 6 before</> : null}
            {grow.rising && <b className="candle"> · rising</b>}
            {grow.signals.length > 0 ? ` · ${grow.signals.length} dated promotion ${grow.signals.length === 1 ? 'signal' : 'signals'} in “How they grow”` : ''}.
          </p>
        )}

        {peer.facts?.promise && (
          <section style={{ marginTop: 16, borderTop: '1px solid var(--line)', paddingTop: 14 }}>
            <div className="kicker">What its page said{peer.facts.via === 'wayback' ? ', as of its last capture' : ''}</div>
            <p className="quote" style={{ fontSize: 21, marginTop: 6 }}>{cleanQuote(peer.facts.promise.quote, 170)}</p>
            <p className="small" style={{ marginTop: 4 }}><Ext href={peer.facts.url}>source ↗</Ext></p>
            {peer.price?.entry && <p className="small" style={{ marginTop: 4 }}>Entry price: {priceText(peer.price.entry)}{peer.price.entry.billedYearly ? ' (billed yearly)' : ''}{peer.price.byAi && <span className="spectral"> · 🔮 found by AI, quote checked</span>}</p>}
            {peer.facts.audience && <p className="small spectral" style={{ marginTop: 4 }}>🔮 Audience, our reading: {peer.facts.audience.value}</p>}
          </section>
        )}

        {peer.relevance && (
          <p className="small" style={{ marginTop: 14, lineHeight: 1.5 }}>
            <span className="muted">{peer.relevance.value === 'same_idea' ? "Why it's a peer: " : `Judged ${peer.relevance.value === 'adjacent' ? 'adjacent' : 'unrelated'}: `}</span>
            {peer.match ? <Ext href={peer.match.url}>{cleanQuote(peer.match.text, 90)}</Ext> : <span className="mono">{peer.matchedTerms.join(', ')}</span>}
            {peer.relevance.by === 'ai' && peer.relevance.reason && <span className="spectral"> · 🔮 {peer.relevance.reason}</span>}
          </p>
        )}

        {gone && later.length > 0 && (
          <p className="small" style={{ marginTop: 12, lineHeight: 1.6 }}>
            After it stopped, {later.length} similar {later.length === 1 ? 'idea' : 'ideas'} launched:{' '}
            {later.slice(0, 4).map((q, i) => <span key={q.id}>{i > 0 && ', '}<button className="linklike" onClick={() => onOpen(q.id)}>{displayName(q)}</button></span>)}
            {later.length > 4 && ` and ${later.length - 4} more`}.
          </p>
        )}

        <div className="row" style={{ marginTop: 18 }}>
          {peer.ghost && <button className="btn" aria-expanded={showGhost} onClick={() => setShowGhost((v) => !v)}>{showGhost ? 'Hide its ghost' : `See its ghost · ${fmtDate(peer.ghost.date, 'month')}`}</button>}
          {peer.ghost && <Ext className="btn" href={peer.ghost.url}>Open in Wayback ↗</Ext>}
          {peer.status === 'active' && <Ext className="btn" href={peer.url}>Visit ↗</Ext>}
          <button className="btn" onClick={() => onRemove(peer.id)}>Not a peer</button>
        </div>
        {showGhost && peer.ghost && (
          <iframe title={`Last live capture of ${displayName(peer)}, ${fmtDate(peer.ghost.date)}, from the Wayback Machine`} src={peer.ghost.iframeUrl} sandbox="" loading="lazy" style={{ marginTop: 12, width: '100%', height: 380, border: '1px solid var(--line)', borderRadius: 10, filter: 'sepia(0.5) grayscale(0.4)', opacity: 0.85, background: '#fff' }} />
        )}
      </aside>
    </>
  );
}
