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
