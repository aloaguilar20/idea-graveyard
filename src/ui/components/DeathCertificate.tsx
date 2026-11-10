import { useState } from 'react';
import type { Report, ReportPeer } from '../../core/report';
import { OWN_CHECK_URL, type Evidence } from '../../core/types';
import { cleanQuote, displayName, fmtDate, months, priceText } from '../format';
import { Candle, Tomb } from './Icons';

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

/** Log-like notes in plain words; the original stays in the title for the curious. */
const plain = (n: string) =>
  n.replace(/^Domain does not resolve.*$/, 'Domain no longer exists').replace(/^No response: .*$/, "Site doesn't answer").replace(/^Responds with HTTP (\d+).*$/, (_m, c) => (Number(c) < 400 ? 'Site answers' : `Site answers with an error (${c})`));

const tagOf = (e: Evidence, today: string) => (e.url === OWN_CHECK_URL ? (e.date === today ? `${e.kind === 'dns_check' ? 'DNS' : 'HTTP'}, checked today` : e.source) : e.source);

function Strength({ n }: { n: number }) {
  if (n === 0) return null;
  return (
    <span title={`${n === 3 ? 'Strong' : n === 2 ? 'Medium' : 'Weak'} evidence: ${n === 3 ? '3 or more sources' : `${n} source${n === 1 ? '' : 's'}`}`}>
      <span aria-hidden="true">{'💎'.repeat(n)}</span>
      <span className="sr-only">{n === 3 ? 'Strong evidence: 3 or more sources' : `Evidence from ${n} source${n === 1 ? '' : 's'}`}</span>
    </span>
  );
}

/**
 * The record of one product, stitched from sources that were never meant to work together
 * (UX_UI §4.4). Each row is a dated fact with its source; the dashed seams mark where one source ends.
 */
export function DeathCertificate({ report, peer, onFocus, onRemove }: { report: Report; peer: ReportPeer; onFocus: (id: string) => void; onRemove: (id: string) => void }) {
  const [showGhost, setShowGhost] = useState(false);
  const today = report.analyzedAt;
  const gone = peer.status === 'closed' || peer.status === 'inactive';
  const rows = [...peer.evidence].sort((a, b) => a.date.localeCompare(b.date));
  const sources = [...new Set(rows.map((e) => e.source))];
  const byId = new Map(report.peers.map((p) => [p.id, p]));
  const later = peer.laterPeers.map((id) => byId.get(id)).filter((p): p is ReportPeer => Boolean(p));
  const kicker = gone ? 'Death certificate' : peer.status === 'active' ? 'Still standing' : peer.status === 'acquired' ? 'Passed on' : 'In the fog';

  return (
    <article className="card" aria-labelledby="cert-name">
      <div className="kicker" style={{ color: gone ? 'var(--ember)' : peer.status === 'active' ? 'var(--candle)' : 'var(--mist)' }}>{kicker}</div>
      <h2 id="cert-name" style={{ fontSize: 30, marginBottom: 2, overflowWrap: 'anywhere' }}>
        {displayName(peer)}
      </h2>
      <div className="row" style={{ fontSize: 15, gap: 8 }}>
        {peer.status === 'active' ? <Candle /> : peer.status === 'unknown' ? null : <Tomb />}
        <span style={{ color: peer.status === 'active' ? 'var(--candle)' : 'var(--bone)' }}>{peer.statusLabel}</span>
        <Strength n={peer.evidenceStrength} />
      </div>
      <div className="muted" style={{ fontSize: 15, margin: '4px 0 10px' }}>
        {gone && peer.closure && (
          <>
            {peer.launchedAt ? `Seen alive for ${months(peer.launchedAt, peer.closure.lastAlive)} months · c` : 'C'}losed between {fmtDate(peer.closure.start, 'month')} and {fmtDate(peer.closure.end, 'month')}
          </>
        )}
        {peer.status === 'active' && peer.launchedAt && <>Running since {fmtDate(peer.launchedAt, 'month')}</>}
      </div>
      <p className="small" style={{ margin: '0 0 14px', lineHeight: 1.5 }}>
        <span className="muted">Rule applied: </span>
        {peer.explanation}
      </p>

      {rows.length > 0 ? (
        <ol className="list" aria-label="Evidence, oldest first" style={{ marginBottom: 6 }}>
          {rows.map((e, i) => {
            const seam = i > 0 && rows[i - 1].source !== e.source;
            return (
              <li key={`${e.kind}-${e.date}-${i}`} className={seam ? 'seam' : undefined} style={{ display: 'grid', gridTemplateColumns: '108px 1fr', gap: 12, alignItems: 'baseline', borderTop: i === 0 ? 0 : undefined }}>
                <span className="mono small" style={{ color: e.date === today ? 'var(--ember)' : 'var(--mist)' }}>{fmtDate(e.date)}</span>
                <span style={{ fontSize: 15, lineHeight: 1.45 }}>
                  {e.note ? (e.kind === 'post' ? `“${cleanQuote(e.note, 140)}”` : plain(e.note)) : KIND_TEXT[e.kind]}{' '}
                  {e.url === OWN_CHECK_URL ? (
                    <span className="tag">{tagOf(e, today)}</span>
                  ) : (
                    <a href={e.url} target="_blank" rel="noreferrer" className="tag" style={{ textDecoration: 'none' }} aria-label={`${e.source} source, opens in a new tab`}>{tagOf(e, today)} ↗</a>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="warn">No dated evidence was found, so we don't say what happened to it. {peer.explanation}</p>
      )}
      {sources.length > 1 && (
        <p className="muted small" style={{ margin: '8px 0 0' }}>
          Stitched from {sources.length} sources: {sources.join(', ')}. The dashed lines mark where one source ends and the next begins.
        </p>
      )}

      {(() => {
        const a = peer.kind === 'app' ? report.appNiche?.apps.find((x) => x.id === peer.id) : undefined;
        if (!a) return null;
        const stores = Object.entries(a.byStore);
        return (
          <div style={{ marginTop: 14, borderTop: '1px solid var(--line)', paddingTop: 12, fontSize: 15, lineHeight: 1.6 }}>
            <div className="kicker">In the store today</div>
            <div className="mono small" style={{ marginTop: 4 }}>
              {stores.map(([s, v]) => `${s.toUpperCase()} ${v.ratings?.toLocaleString('en-US') ?? 0} ratings${v.rating ? ` · ${v.rating.toFixed(2)}★` : ''}`).join('  |  ')}
            </div>
            {stores.some(([, v]) => v.name !== a.name) && (
              <div className="small muted">Listed as: {[...new Set(stores.map(([s, v]) => `${v.name} (${s.toUpperCase()})`))].join(' · ')}</div>
            )}
            <div className="small muted">
              {a.languages.length ? `Declares ${a.languages.length} ${a.languages.length === 1 ? 'language' : 'languages'}: ${a.languages.slice(0, 8).join(', ')}${a.languages.length > 8 ? '…' : ''}` : 'No languages declared'}
              {a.contentRating ? ` · rated ${a.contentRating}` : ''} · source: iTunes Search API, {fmtDate(report.analyzedAt)}
            </div>
          </div>
        );
      })()}

      {peer.facts?.promise && (
        <div style={{ marginTop: 14, borderTop: '1px solid var(--line)', paddingTop: 12, fontSize: 15, lineHeight: 1.5 }}>
          <div className="kicker">What its page said{peer.facts.via === 'wayback' ? `, as of its last capture` : ''}</div>
          <div style={{ marginTop: 4 }}>
            “{cleanQuote(peer.facts.promise.quote, 160)}”{' '}
            <a href={peer.facts.url} target="_blank" rel="noreferrer" className="small">source ↗</a>
          </div>
          {peer.price?.entry && (
            <div className="small" style={{ marginTop: 4 }}>
              Entry price: {priceText(peer.price.entry)}
              {peer.price.entry.billedYearly ? ' (billed yearly)' : ''}
              {peer.price.byAi && <span style={{ color: 'var(--spectral)' }}> · 🔮 found by AI, quote checked</span>}
            </div>
          )}
          {peer.facts.audience && (
            <div className="small" style={{ marginTop: 4, color: 'var(--spectral)' }}>
              🔮 Audience, our reading: {peer.facts.audience.value}
            </div>
          )}
        </div>
      )}

      {peer.relevance && (
        <div className="small" style={{ marginTop: 12 }}>
          <span className="muted">Why it's a peer: </span>
          {peer.match ? (
            <a href={peer.match.url} target="_blank" rel="noreferrer">{cleanQuote(peer.match.text, 90)}</a>
          ) : (
            <span className="mono">{peer.matchedTerms.join(', ')}</span>
          )}
          {peer.relevance.by === 'ai' && peer.relevance.reason && <span style={{ color: 'var(--spectral)' }}> · 🔮 {peer.relevance.reason}</span>}
        </div>
      )}

      {gone && later.length > 0 && (
        <p style={{ marginTop: 14, fontSize: 15, lineHeight: 1.5 }}>
          After it stopped, {later.length} similar {later.length === 1 ? 'idea' : 'ideas'} launched:{' '}
          {later.slice(0, 3).map((q, i) => (
            <span key={q.id}>
              {i > 0 && (i === Math.min(3, later.length) - 1 && later.length <= 3 ? ' and ' : ', ')}
              <button className="linklike" onClick={() => onFocus(q.id)}>{displayName(q)}</button>
            </span>
          ))}
          {later.length > 3 && ` and ${later.length - 3} more`}.
        </p>
      )}

      <div className="row" style={{ marginTop: 14 }}>
        {peer.ghost && (
          <>
            <a className="btn" href={peer.ghost.url} target="_blank" rel="noreferrer">See its ghost ({fmtDate(peer.ghost.date, 'month')} capture) ↗</a>
            <button className="btn" aria-expanded={showGhost} onClick={() => setShowGhost((v) => !v)}>{showGhost ? 'Hide' : 'Show it here'}</button>
          </>
        )}
        {peer.status === 'active' && (
          <a className="btn" href={peer.url} target="_blank" rel="noreferrer">Visit ↗</a>
        )}
        <button className="btn" onClick={() => onRemove(peer.id)}>Not a peer</button>
      </div>
      {showGhost && peer.ghost && (
        <iframe
          title={`Last live capture of ${displayName(peer)}, ${fmtDate(peer.ghost.date)}, from the Wayback Machine`}
          src={peer.ghost.iframeUrl}
          sandbox=""
          loading="lazy"
          style={{ marginTop: 12, width: '100%', height: 360, border: '1px solid var(--line)', borderRadius: 8, filter: 'sepia(0.5) grayscale(0.4)', opacity: 0.85, background: '#fff' }}
        />
      )}
    </article>
  );
}
