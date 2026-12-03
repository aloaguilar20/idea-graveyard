import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { SourceContext } from './context';
import { runAnalysis } from '../analysis/orchestrator';
import { localSteps } from '../analysis/local';
import { buildReport } from '../core/report';
import { searchGithubRepos } from './github';
import { linkHistory, searchShowHn } from './hn';
import { parseReviews } from './reviews';
import { checkSite } from './site';
import { createWaybackClient, parseCdx, WAYBACK_MIN_GAP_MS } from './wayback';

const fixture = (name: string) => readFileSync(new URL(`../../tests/fixtures/${name}`, import.meta.url), 'utf8');
const json = (body: string, status = 200) => new Response(body, { status, headers: { 'content-type': 'application/json' } });

function ctxWith(route: (url: string) => Response | Promise<Response>, extra: Partial<SourceContext> = {}) {
  const calls: string[] = [];
  const sleeps: number[] = [];
  let t = 0;
  const ctx: SourceContext = {
    fetch: async (url) => {
      calls.push(url);
      return route(url);
    },
    userAgent: 'IdeaGraveyard/test',
    sleep: async (ms) => {
      sleeps.push(ms);
      t += ms;
    },
    clock: () => t,
    today: '2026-11-08',
    ...extra,
  };
  return { ctx, calls, sleeps };
}

describe('Show HN adapter', () => {
  it('keeps posts with a URL and dates them (recorded response)', async () => {
    const { ctx, calls } = ctxWith(() => json(fixture('hn-show-bedtime-stories.json')));
    const r = await searchShowHn('bedtime stories', ctx);
    expect(calls[0]).toContain('tags=show_hn');
    expect(r.total).toBe(37);
    expect(r.tooBroad).toBe(false);
    expect(r.candidates[0]).toMatchObject({ url: 'https://talebotai.com/', date: '2023-09-09', source: 'show_hn' });
    expect(r.candidates.every((c) => c.sourceUrl.startsWith('https://news.ycombinator.com/item?id='))).toBe(true);
  });
});

describe('iTunes reviews RSS', () => {
  it('parses rating, local date and text (recorded response, Bible for kids Bedtime stories)', () => {
    const r = parseReviews(JSON.parse(fixture('itunes-reviews-1606903165.json')), 1606903165, 'us');
    expect(r.length).toBe(3);
    expect(r[0]).toMatchObject({ stars: 2, date: '2026-11-03', version: '1.44.2', store: 'us' });
    expect(r[0].text).toContain('you have to pay');
    expect(r[0].url).toBe('https://itunes.apple.com/us/rss/customerreviews/page=1/id=1606903165/sortby=mostrecent/json');
    // One entry comes back as an object, not an array.
    expect(parseReviews({ feed: { entry: JSON.parse(fixture('itunes-reviews-1606903165.json')).feed.entry[0] } }, 1, 'us')).toHaveLength(1);
  });
});

describe('GitHub adapter', () => {
  it('uses the homepage when present, the repo page otherwise', async () => {
    const { ctx } = ctxWith(() => json(fixture('github-search-bedtime-stories.json')));
    const r = await searchGithubRepos('bedtime stories', ctx);
    const fably = r.candidates.find((c) => c.repo?.fullName === 'stefanom/fably')!;
    expect(fably.url).toBe('https://stefanom.github.io/fably/');
    const noHome = r.candidates.find((c) => c.repo?.fullName === 'timhanlon/bedtime')!;
    expect(noHome.url).toBe('https://github.com/timhanlon/bedtime');
  });
});

describe('Wayback adapter', () => {
  it('parses recorded CDX for storybooks.app', () => {
    const w = parseCdx(JSON.parse(fixture('cdx-storybooks-app.json')), 'storybooks.app');
    expect(w).toMatchObject({ firstLive: '2023-06-01', lastLive: '2026-04-16', lastChange: '2026-04-16' });
    expect(w.lastLiveUrl).toBe('https://web.archive.org/web/20260416101236/storybooks.app');
  });

  it('spaces requests and retries once after a failure', async () => {
    let n = 0;
    const { ctx, sleeps } = ctxWith(() => (++n === 2 ? json('', 503) : json(fixture('cdx-fyipe-com.json'))));
    const wb = createWaybackClient(ctx);
    await wb.signals('a.com');
    const second = await wb.signals('fyipe.com');
    expect(second.lastLive).toBe('2021-08-03');
    // 1.5 s gap before the 2nd request, 8 s before its retry; the retry is already past the gap.
    expect(sleeps).toEqual([WAYBACK_MIN_GAP_MS, 8000]);
  });
});

describe('site check', () => {
  it('detects a redirect to a domain marketplace', async () => {
    const { ctx } = ctxWith(() => {
      const r = new Response('<html>Buy this domain</html>', { status: 403 });
      Object.defineProperty(r, 'url', { value: 'https://www.hugedomains.com/domain_profile.cfm?d=fyipe.com' });
      return r;
    });
    const s = await checkSite('https://fyipe.com', ctx);
    expect(s).toMatchObject({ responds: true, statusCode: 403, crossDomainRedirect: true, forSaleRedirect: true, parked: true });
  });

  it('a network error means no response', async () => {
    const { ctx } = ctxWith(() => {
      throw new TypeError('getaddrinfo ENOTFOUND');
    });
    expect(await checkSite('https://gone.example', ctx)).toMatchObject({ responds: false, error: 'getaddrinfo ENOTFOUND' });
  });
});

describe('runAnalysis with local steps (no network)', () => {
  it('runs end to end and reports a failing source without stopping', async () => {
    const { ctx } = ctxWith((url) => {
      if (url.includes('hn.algolia.com')) return json(fixture('hn-show-bedtime-stories.json'));
      if (url.includes('api.github.com')) return json('{"message":"rate limited"}', 429);
      if (url.includes('cloudflare-dns.com')) return json('{"Status":3}');
      if (url.includes('web.archive.org/cdx')) return json(fixture('cdx-bedtime-ai-nokk-io.json'));
      throw new TypeError('ENOTFOUND');
    });
    const saved = await runAnalysis(localSteps({ ctx, ai: null }), { idea: 'AI bedtime stories', terms: ['bedtime stories'], today: '2026-11-08', sleep: ctx.sleep });
    expect(saved.peers.length).toBeGreaterThan(5);
    expect(saved.coverage.sources.find((s) => s.source === 'github')).toMatchObject({ state: 'failed', reason: 'rate limited' });
    // Every site is down with a stale capture in this fake world → closed with evidence.
    const sites = saved.peers.filter((p) => p.kind === 'site');
    expect(sites.every((p) => p.claim.status === 'closed' && p.claim.evidence.length > 0)).toBe(true);
    const r = buildReport(saved);
    expect(r.funnel.found).toBe(saved.peers.length);
  });
});

describe('HN link history (growth for sites)', () => {
  it('counts only stories whose URL is on the domain; Algolia also matches other hosts', async () => {
    // Shapes from the live query for "cursor.com" on Nov 13, 2026, plus the hosts the text match lets through.
    const hits = [
      { objectID: '1', title: 'Cursor 1.0', url: 'https://cursor.com/changelog/1-0', created_at: '2025-06-04T16:00:00Z' },
      { objectID: '2', title: 'Cursor forum: pricing', url: 'https://forum.cursor.com/t/pricing/1', created_at: '2025-06-20T10:00:00Z' },
      { objectID: '3', title: 'Cursor-like editor', url: 'https://mycursor.com.example.org/', created_at: '2025-06-21T10:00:00Z' },
      { objectID: '4', title: 'Cursor.sh launch', url: 'https://www.cursor.sh/', created_at: '2024-03-01T10:00:00Z' },
      { objectID: '5', title: 'Ask HN: Cursor?', url: null, created_at: '2025-07-01T10:00:00Z' },
    ];
    const { ctx, calls } = ctxWith(() => json(JSON.stringify({ nbHits: 5, hits })));
    const r = await linkHistory('cursor.com', '2024-11-13', ctx);
    expect(r.dates).toEqual(['2025-06-04', '2025-06-20']);
    expect(r.complete).toBe(true);
    expect(calls[0]).toContain('restrictSearchableAttributes=url');
  });
});
