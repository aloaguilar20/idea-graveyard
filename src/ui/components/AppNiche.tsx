import type { AppNiche as Niche } from '../../core/appNiche';
import { fmtDate } from '../format';

const STORE = (s: string) => s.toUpperCase();

/** The listed-app niche (app-niche Req 3, 6.2): who is listed, who holds the ratings, who stopped updating. */
export function AppNicheTable({ niche, onFocus, focusId }: { niche: Niche; onFocus: (id: string) => void; focusId?: string }) {
  const top = niche.apps.slice(0, 10);
  const localByApp = new Map<string, string[]>();
  for (const l of niche.localized) localByApp.set(l.id, [...(localByApp.get(l.id) ?? []), `${STORE(l.store)}: ${l.localName}`]);
  return (
    <div className="card" style={{ padding: '16px 18px' }}>
      <h2 style={{ fontSize: 24 }}>Most-rated listed apps</h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="data">
          <caption className="sr-only">Same-idea apps by number of ratings, per store</caption>
          <thead>
            <tr>
              <th scope="col">App</th>
              {niche.stores.map((s) => (
                <th key={s} scope="col" style={{ textAlign: 'right' }}>{STORE(s)}</th>
              ))}
              <th scope="col">Last update</th>
              <th scope="col">Languages</th>
            </tr>
          </thead>
          <tbody>
            {top.map((a) => (
              <tr key={a.id} style={focusId === a.id ? { background: 'rgba(236,230,214,.06)' } : undefined}>
                <td>
                  <button className="linklike" style={{ fontFamily: 'var(--sans)', textAlign: 'left' }} onClick={() => onFocus(a.id)}>{a.name}</button>
                  {a.developer && <div className="muted small">{a.developer}</div>}
                  {localByApp.get(a.id)?.slice(0, 2).map((n) => <div key={n} className="muted small">{n}</div>)}
                </td>
                {niche.stores.map((s) => (
                  <td key={s} className="mono" style={{ textAlign: 'right' }}>{a.byStore[s]?.ratings?.toLocaleString('en-US') ?? '—'}</td>
                ))}
                <td className="small" style={{ color: a.status === 'active' ? 'var(--candle)' : a.status === 'inactive' ? 'var(--mist)' : 'var(--bone)' }}>
                  {fmtDate(a.lastVersionAt, 'month')}
                  {a.status === 'inactive' && ' · Fading'}
                </td>
                <td className="small mono">{a.languages.length > 3 ? `${a.languages.length} languages` : a.languages.join(', ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>
        Ratings counts from the iTunes Search API, per store. “—” means the app did not appear in that store's search. Declared languages under-report: some apps localize their name without declaring the language.
      </p>
    </div>
  );
}

export function nicheHeadline(n: Niche) {
  const c = n.concentration;
  const h1 = `${n.count} listed ${n.count === 1 ? 'app does' : 'apps do'} this already.${c ? (c.share !== undefined ? ` The two most-rated hold ${c.share}% of ratings.` : ` The two most-rated hold ${c.topRatings.toLocaleString('en-US')} of ${c.totalRatings.toLocaleString('en-US')} ratings.`) : ''}`;
  const last = n.launchesByYear[n.launchesByYear.length - 1];
  const prev = n.launchesByYear[n.launchesByYear.length - 2];
  const wave = last && prev ? n.launchesByYear.filter((y) => y.year >= prev.year) : [];
  const waveLaunched = wave.reduce((s, y) => s + y.launched, 0);
  const waveReached = wave.reduce((s, y) => s + y.reached100, 0);
  const parts = [
    `${n.active} shipped an update in the last 12 months; ${n.fading} ${n.fading === 1 ? 'has' : 'have'} not in more than 2 years (Fading).`,
    waveLaunched >= 3 ? `${waveLaunched} launched in ${prev.year}–${last.year}; ${waveReached} of them ${waveReached === 1 ? 'has' : 'have'} 100 ratings or more.` : '',
    c ? `Leaders: ${c.top.map((t) => `${t.name} (${t.ratings.toLocaleString('en-US')})`).join(' and ')}, ${n.mainStore.toUpperCase()} store.` : '',
  ];
  return { h1, lede: parts.filter(Boolean).join(' ') };
}
