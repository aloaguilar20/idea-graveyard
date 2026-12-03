import { describe, expect, it } from 'vitest';
import { closureRange, decideStatus } from './status';
import type { PeerSignals } from './types';

// Signals recorded in the validation run of 2026-11-08 (docs/demo-validation.md).
const NOW = '2026-11-08';

describe('decideStatus: validation cases', () => {
  it('bedtime-ai.nokk.io: no DNS, last live capture 2025-11-10 → closed with a range', () => {
    const s: PeerSignals = {
      kind: 'site',
      dns: { checkedAt: NOW, resolves: false, rcode: 2 },
      http: { checkedAt: NOW, responds: false, error: 'nodename nor servname provided', crossDomainRedirect: false, forSaleRedirect: false, parked: false },
      wayback: { captures: 27, firstLive: '2024-01-04', lastLive: '2025-11-10', lastChange: '2025-11-10', lastLiveUrl: 'https://web.archive.org/web/20251110014654/https://bedtime-ai.nokk.io/' },
      repo: { url: 'https://github.com/bradleyboy/tonights-bedtime-story', archived: true, lastCommit: '2025-02-09' },
      posts: [{ date: '2023-12-30', url: 'https://news.ycombinator.com/item?id=38817509', source: 'Hacker News', title: 'Show HN' }],
    };
    const c = decideStatus(s, NOW);
    expect(c.status).toBe('closed');
    expect(c.rule).toBe('site_down_stale');
    if (c.status === 'unknown') throw new Error('unreachable');
    expect(c.closure).toEqual({ lastAlive: '2025-11-10', start: '2025-11-10', end: NOW });
    expect(c.evidence.map((e) => e.kind)).toEqual(['post', 'commit', 'snapshot', 'dns_check', 'http_check']);
  });

  it('door43.org: an archived 2011 app repo does not outrank a site that changed in 2026 (regression, Nov 9)', () => {
    const c = decideStatus(
      {
        kind: 'site',
        dns: { checkedAt: NOW, resolves: true, rcode: 0 },
        http: { checkedAt: NOW, responds: true, statusCode: 404, finalUrl: 'https://door43.org/stories', crossDomainRedirect: false, forSaleRedirect: false, parked: false },
        wayback: { captures: 300, firstLive: '2014-01-01', lastLive: '2026-03-10', lastChange: '2026-03-10' },
        repo: { url: 'https://github.com/unfoldingWord-dev/TheCompassionateFatherApp', archived: true, lastCommit: '2011-04-27' },
      },
      NOW,
    );
    expect(c.status).toBe('active');
    expect(c.rule).toBe('site_recent_change');
  });

  it('storybooks.app: responds (even with HTTP 500) and changed on 2026-04-16 → active', () => {
    const c = decideStatus(
      {
        kind: 'site',
        dns: { checkedAt: NOW, resolves: true, rcode: 0 },
        http: { checkedAt: NOW, responds: true, statusCode: 500, finalUrl: 'https://www.storybooks.app/bedtime-stories', crossDomainRedirect: false, forSaleRedirect: false, parked: false },
        wayback: { captures: 42, firstLive: '2023-06-01', lastLive: '2026-04-16', lastChange: '2026-04-16' },
      },
      NOW,
    );
    expect(c.status).toBe('active');
    expect(c.rule).toBe('site_recent_change');
  });

  it('fyipe.com: redirects to hugedomains, last live capture 2021 → closed', () => {
    const c = decideStatus(
      {
        kind: 'site',
        dns: { checkedAt: NOW, resolves: true },
        http: { checkedAt: NOW, responds: true, statusCode: 403, finalUrl: 'https://www.hugedomains.com/domain_profile.cfm?d=fyipe.com', crossDomainRedirect: true, forSaleRedirect: true, parked: false },
        wayback: { captures: 28, firstLive: '2015-12-13', lastLive: '2021-08-03', lastChange: '2021-08-03' },
      },
      NOW,
    );
    expect(c.status).toBe('closed');
    expect(c.rule).toBe('site_for_sale_stale');
  });
});

describe('decideStatus: rules', () => {
  const live = { checkedAt: NOW, responds: true, statusCode: 200, crossDomainRedirect: false, forSaleRedirect: false, parked: false };

  it('down but captured live recently → unknown', () => {
    const c = decideStatus({ kind: 'site', http: { ...live, responds: false, error: 'refused' }, wayback: { captures: 3, lastLive: '2026-10-01' } }, NOW);
    expect(c).toMatchObject({ status: 'unknown', rule: 'site_down_recent' });
  });

  it('down and never captured → unknown (not enough to call it closed)', () => {
    const c = decideStatus({ kind: 'site', dns: { checkedAt: NOW, resolves: false }, http: { ...live, responds: false, error: 'ENOTFOUND' } }, NOW);
    expect(c.status).toBe('unknown');
  });

  it('cross-domain redirect → unknown', () => {
    expect(decideStatus({ kind: 'site', http: { ...live, crossDomainRedirect: true }, wayback: { captures: 9, lastChange: '2026-09-01' } }, NOW).rule).toBe('site_cross_domain_redirect');
  });

  it('parked page → inactive', () => {
    expect(decideStatus({ kind: 'site', http: { ...live, parked: true } }, NOW).status).toBe('inactive');
  });

  it('live site, last change 30 months ago → inactive; 18 months ago → unknown', () => {
    expect(decideStatus({ kind: 'site', http: live, wayback: { captures: 5, lastChange: '2024-05-01' } }, NOW).status).toBe('inactive');
    expect(decideStatus({ kind: 'site', http: live, wayback: { captures: 5, lastChange: '2025-05-01' } }, NOW).status).toBe('unknown');
  });

  it('shutdown announcement wins over a live site', () => {
    const c = decideStatus(
      { kind: 'site', http: live, wayback: { captures: 5, lastLive: '2026-01-10', lastChange: '2026-01-10' }, announcements: [{ kind: 'shutdown', date: '2025-12-01', url: 'https://example.com/goodbye', source: 'Blog' }] },
      NOW,
    );
    expect(c.status).toBe('closed');
    if (c.status === 'unknown') throw new Error('unreachable');
    // Last sign of life after the announcement: the range never starts before it.
    expect(c.closure).toEqual({ lastAlive: '2026-01-10', start: '2026-01-10', end: '2026-01-10' });
  });

  it('repo-only peers', () => {
    expect(decideStatus({ kind: 'repo', repo: { url: 'https://github.com/a/b', archived: true } }, NOW).status).toBe('inactive');
    expect(decideStatus({ kind: 'repo', repo: { url: 'https://github.com/a/b', archived: false, lastCommit: '2026-06-01' } }, NOW).status).toBe('active');
    expect(decideStatus({ kind: 'repo', repo: { url: 'https://github.com/a/b', archived: false, lastCommit: '2024-01-01' } }, NOW).status).toBe('inactive');
  });

  it('apps: delisted counts as closed only when known from another source', () => {
    const app = { url: 'https://apps.apple.com/app/id1', listedToday: false, lastVersion: '2024-02-01' };
    expect(decideStatus({ kind: 'app', app: { ...app, knownFromOtherSource: true } }, NOW).status).toBe('closed');
    expect(decideStatus({ kind: 'app', app: { ...app, knownFromOtherSource: false } }, NOW).status).toBe('unknown');
    expect(decideStatus({ kind: 'app', app: { ...app, listedToday: true, knownFromOtherSource: false, lastVersion: '2026-08-01' } }, NOW).status).toBe('active');
  });
});

describe('closureRange', () => {
  it('never ends before it starts', () => {
    expect(closureRange('2026-05-01', '2026-01-01')).toEqual({ lastAlive: '2026-05-01', start: '2026-05-01', end: '2026-05-01' });
  });
});

// Redirects recorded on 2026-11-13 (live check for the Kiro case).
describe('decideStatus: redirects', () => {
  const T = '2026-11-13';
  const site = (http: Partial<NonNullable<PeerSignals['http']>>, lastLive = '2022-12-14'): PeerSignals => ({
    kind: 'site',
    dns: { checkedAt: T, resolves: true, rcode: 0 },
    http: { checkedAt: T, responds: true, statusCode: 200, crossDomainRedirect: true, forSaleRedirect: false, parked: false, ...http },
    wayback: { captures: 900, firstLive: '2014-02-26', lastLive, lastChange: lastLive },
  });
  it('atom.io → github.blog "Sunsetting Atom": closed, with the notice as the linked announcement', () => {
    const c = decideStatus(site({ requestedUrl: 'https://atom.io/', finalUrl: 'https://github.blog/news-insights/product-news/sunsetting-atom/', title: 'Sunsetting Atom - The GitHub Blog' }), T);
    expect(c.status).toBe('closed');
    expect(c.rule).toBe('site_shutdown_notice');
    if (c.status === 'unknown') throw new Error('unreachable');
    expect(c.evidence.find((e) => e.kind === 'announcement')?.url).toBe('https://github.blog/news-insights/product-news/sunsetting-atom/');
    expect(c.closure?.start).toBe('2022-12-14');
  });
  it('windsurf.com → devin.ai/desktop: unknown, and the explanation names where it goes', () => {
    const c = decideStatus(site({ requestedUrl: 'https://windsurf.com/', finalUrl: 'https://devin.ai/desktop' }, '2026-11-01'), T);
    expect(c.status).toBe('unknown');
    expect(c.explanation).toContain('devin.ai');
  });
  it('a notice that does not name the product is not its shutdown (tabnine.com → tricentis.com)', () => {
    const c = decideStatus(site({ requestedUrl: 'https://tabnine.com/', finalUrl: 'https://www.tricentis.com/products?utm_source=www.tabnine.com', title: 'Agentic Quality Engineering Platform - Tricentis' }, '2026-10-01'), T);
    expect(c.status).toBe('unknown');
  });
  it('a Show HN link to its own blog post about sunsetting a plan is not a shutdown', () => {
    const c = decideStatus(site({ requestedUrl: 'https://acme.dev/blog/sunsetting-our-free-plan', finalUrl: 'https://acme.dev/blog/sunsetting-our-free-plan', title: 'Acme is sunsetting its free plan', crossDomainRedirect: false }, '2026-11-01'), T);
    expect(c.rule).not.toBe('site_shutdown_notice');
  });
  it('deepcode.ai → a Snyk page that names it: still unknown, and the record says where it lives now', () => {
    const c = decideStatus(site({ requestedUrl: 'https://deepcode.ai/', finalUrl: 'https://snyk.io/platform/deepcode-ai/', title: 'DeepCode AI | AI Code Review | AI Security for SAST | Snyk AI | Snyk' }, '2026-11-01'), T);
    expect(c.status).toBe('unknown');
    expect(c.explanation).toContain('a page on snyk.io that names it');
  });
});
