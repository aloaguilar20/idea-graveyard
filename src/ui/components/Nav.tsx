export type Tab = 'dig' | 'graveyard' | 'compare' | 'moves';

export function Nav({ current, slug }: { current: Tab; slug?: string }) {
  const tab = (id: Tab, label: string, href?: string) =>
    href ? (
      <a className="tab" href={href} aria-current={current === id ? 'page' : undefined} style={{ textDecoration: 'none' }}>{label}</a>
    ) : (
      <span className="tab" style={{ color: 'var(--stone)' }} title="Open a case first">{label}</span>
    );
  return (
    <nav className="nav" aria-label="Main">
      <a className="brand" href="#/">Idea Graveyard</a>
      <div className="tabs">
        {tab('dig', 'Dig', '#/')}
        {tab('graveyard', 'Graveyard', slug && `#/case/${slug}`)}
        {tab('compare', 'Compare', slug && `#/case/${slug}/compare`)}
        {tab('moves', 'What to do', slug && `#/case/${slug}/moves`)}
        <span className="tab" style={{ color: 'var(--stone)' }}>Market map · soon</span>
      </div>
    </nav>
  );
}
