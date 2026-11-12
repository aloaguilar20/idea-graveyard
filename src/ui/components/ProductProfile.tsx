import type { ListedApp, ProductProfile as Profile, Quoted } from '../../core/facts';
import { cleanQuote, fmtDate } from '../format';

const pathOf = (url: string) => {
  try {
    const u = new URL(url);
    return u.pathname === '/' ? u.host : u.pathname;
  } catch {
    return url;
  }
};

function Line({ q, opinion }: { q: Quoted; opinion?: boolean }) {
  return (
    <li style={opinion ? { color: 'var(--spectral)' } : undefined}>
      {opinion && '🔮 '}
      {q.value} <span className="muted">“{cleanQuote(q.quote, 110)}”</span>{' '}
      <a className="small" href={q.url} target="_blank" rel="noreferrer">{pathOf(q.url)}</a>
    </li>
  );
}

function Group({ title, items, opinion }: { title: string; items: Quoted[]; opinion?: boolean }) {
  if (!items.length) return null;
  return (
    <div style={{ marginTop: 10 }}>
      <div className="kicker">{title}</div>
      <ul className="list small" style={{ marginTop: 4 }}>
        {items.map((q, i) => <Line key={i} q={q} opinion={opinion} />)}
      </ul>
    </div>
  );
}

/**
 * What your site says about the product, across its pages. Each line is our short wording next to
 * the text it comes from and a link to that page; readings that interpret (audience, what sets you
 * apart) are marked 🔮.
 */
export function ProductProfile({ profile, app, googlePlay }: { profile?: Profile; app?: ListedApp; googlePlay?: string[] }) {
  if (!profile && !app) return null;
  return (
    <div>
      {profile?.what && (
        <p className="small" style={{ margin: '10px 0 0' }}>
          {profile.what.value} <span className="muted">“{cleanQuote(profile.what.quote, 140)}”</span>
        </p>
      )}
      {app && (
        <div style={{ marginTop: 10 }}>
          <div className="kicker">Your App Store listing</div>
          <p className="small" style={{ margin: '4px 0 0' }}>
            <a href={app.url} target="_blank" rel="noreferrer">{app.name}</a>
            {' · '}
            {app.ratings ? `${app.ratings.toLocaleString('en-US')} ratings${app.rating ? `, ${app.rating.toFixed(1)}★` : ''}` : 'no ratings yet'} in the {app.store.toUpperCase()} store
            {app.lastVersionAt && ` · updated ${fmtDate(app.lastVersionAt, 'month')}`}
            {app.languages?.length ? ` · ${app.languages.length} ${app.languages.length === 1 ? 'language' : 'languages'} declared` : ''}
            {app.contentRating && ` · rated ${app.contentRating}`}
            <span className="muted"> · iTunes lookup, linked from your site</span>
          </p>
        </div>
      )}
      {googlePlay?.length ? <p className="small muted" style={{ margin: '6px 0 0' }}>Your site links to Google Play ({googlePlay.join(', ')}). We don't read Google Play.</p> : null}
      {profile && (
        <>
          <Group title="Features your site names" items={profile.features} />
          <Group title="Plans" items={profile.plans} />
          <Group title="Where it runs" items={profile.platforms} />
          <Group title="Languages" items={profile.languages} />
          <Group title="Who it's for, our reading" items={profile.audiences} opinion />
          <Group title="What your site says sets it apart, our reading" items={profile.differentiators} opinion />
          <p className="muted small" style={{ marginTop: 10 }}>
            Read {profile.pages.length} {profile.pages.length === 1 ? 'page' : 'pages'}: {profile.pages.map(pathOf).join(', ')}
          </p>
        </>
      )}
    </div>
  );
}
