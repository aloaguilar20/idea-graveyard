export type Tab = 'dig' | 'graveyard' | 'compare' | 'grow' | 'moves';

/** Brand and a way back to a new dig. Inside a case, the steps (CaseSteps) are the navigation. */
export function Nav({ current }: { current: Tab; slug?: string }) {
  return (
    <nav className="nav" aria-label="Main">
      <a className="brand" href="#/">Idea Graveyard</a>
      <div className="tabs">
        <a className="tab" href="#/" aria-current={current === 'dig' ? 'page' : undefined} style={{ textDecoration: 'none' }}>{current === 'dig' ? 'Dig' : '+ New dig'}</a>
      </div>
    </nav>
  );
}
