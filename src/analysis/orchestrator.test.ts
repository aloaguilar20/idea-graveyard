import { describe, expect, it } from 'vitest';
import { runAnalysis, type Steps } from './orchestrator';
import type { AppRecord } from '../sources/itunes';

const app = (id: number, name: string, ratings: number, matched: string[], description: string): AppRecord => ({
  id,
  name,
  developer: 'Dev',
  url: `https://apps.apple.com/us/app/x/id${id}`,
  description,
  downloadPrice: 0,
  currency: 'USD',
  reviews: ratings,
  rating: 4.6,
  releasedAt: '2024-01-01',
  lastVersionAt: '2026-11-01',
  byStore: { us: { ratings, rating: 4.6, name } },
  matched,
});

/** Only the App Store part runs for real; every other step answers empty. */
function steps(verdicts: Record<string, 'same_idea' | 'adjacent' | 'unrelated'>): Steps {
  const none = { failures: [] };
  return {
    search: async (term) => ({ term, tooBroad: false, candidates: [], apps: [], failures: [] }) as never,
    check: async () => {
      throw new Error('no web peers in this test');
    },
    relevance: async (_idea, items) => ({ verdicts: Object.fromEntries(items.map((i) => [i.id, { relevance: verdicts[i.id] ?? 'same_idea', reason: 'test', by: 'ai' as const }])), usedAi: true, cost: { neurons: 0, usd: 0 } }),
    read: async () => ({ ...none, rejected: [], cost: { neurons: 0, usd: 0 } }) as never,
    ghost: async () => ({ ...none, rejected: [], cost: { neurons: 0, usd: 0 } }) as never,
    user: async () => ({}) as never,
    apps: async (_phrases, store, seeds) => ({
      store,
      totals: {},
      failures: [],
      apps: store !== 'us' ? [] : [
        app(1, 'Theo: Prayer & Meditation', 4273, seeds.map((s) => `seed:${s}`), 'Bible stories and prayers for kids and families.'),
        app(2, 'Theo: Bible Study AI', 4, seeds.map((s) => `seed:${s}`), 'An AI Bible study companion.'),
        app(3, 'Kids Bible', 900, ['kids bible'], 'Bible stories for kids.'),
      ],
    }),
    reviews: async () => ({ samples: [], failures: [] }) as never,
    charts: async () => ({ charts: [], failures: [] }),
    velocity: async () => ({ failures: [] }) as never,
    adTrail: async () => ({ signals: [], checked: { site: false, wayback: false }, failures: [] }),
    named: async () => ({ candidates: [], found: [], failures: [] }),
    links: async () => ({ failures: [] }) as never,
    counts: async () => ({ counts: {} }),
    field: async () => ({ counts: {}, cost: { neurons: 0, usd: 0 } }),
  };
}

describe('a competitor named for the web', () => {
  it('is always counted, says the AI disagreed, and comes first in How they grow', async () => {
    const s = steps({ 'cursor.com': 'unrelated' });
    const linked: string[] = [];
    const web: Steps = {
      ...s,
      named: async (seeds) => ({ candidates: seeds.map((x) => ({ source: 'named' as const, term: x, url: `https://${x}/`, title: x, sourceUrl: `https://${x}/` })), found: seeds.map((x) => ({ name: x, via: 'site' as const, url: `https://${x}/` })), failures: [] }),
      check: async (d) => ({ peer: { id: d.id, name: d.name, kind: d.kind, url: d.url, matchedTerms: d.matchedTerms, claim: { status: 'active', rule: 'site_recent_change', explanation: 'test', evidence: [{ kind: 'http_check', date: '2026-11-13', url: 'idea-graveyard:check', source: 'Idea Graveyard check' }] } } as never, failures: [] }),
      links: async (t) => (linked.push(t.peerId), { failures: [] }),
    };
    const saved = await runAnalysis(web, { idea: 'AI code editor', terms: ['ai code editor'], apps: false, seeds: ['cursor.com', 'GitHub Copilot'], today: '2026-11-13', sleep: async () => undefined });
    const p = saved.peers.find((x) => x.id === 'cursor.com')!;
    expect(p.relevance).toBe('same_idea');
    expect(p.relevanceReason).toMatch(/^You named “cursor.com” as a competitor; the AI read it as unrelated/);
    expect(saved.named?.find((n) => n.name === 'cursor.com')?.peerId).toBe('cursor.com');
    expect(linked[0]).toBe('cursor.com');
  });
});

describe('a page that cannot be read', () => {
  it('never sends a prohibited seller site, and one failed read does not end the dig (regression: live dig stopped at 9 min, Nov 13)', async () => {
    const sent: Array<string | undefined> = [];
    const s = steps({});
    const withSites: Steps = {
      ...s,
      apps: async (phrases, store, seeds) => {
        const r = await s.apps(phrases, store, seeds);
        r.apps.forEach((a, i) => (a.sellerUrl = i === 0 ? 'https://www.reddit.com/r/theo' : `https://app${a.id}.example.com`));
        return r;
      },
      read: async (target) => {
        sent.push(target.app?.sellerUrl);
        if (target.id === 'app:3') throw new Error('Request failed (400)');
        return { failures: [], rejected: [], cost: { neurons: 0, usd: 0 } };
      },
    };
    const saved = await runAnalysis(withSites, { idea: 'Bible stories for kids', terms: ['bible stories'], apps: true, seeds: ['Theo'], today: '2026-11-13', growth: false, sleep: async () => undefined });
    expect(sent.length).toBeGreaterThanOrEqual(2);
    expect(sent).not.toContain('https://www.reddit.com/r/theo');
    expect(saved.coverage.sources.find((x) => x.source === 'pages')).toMatchObject({ state: 'failed' });
    expect(saved.peers.some((p) => p.id === 'app:3')).toBe(true);
  });
});

describe('competitors you name (seeds)', () => {
  it('keeps the best-rated listing of each name as the same idea, even when the AI reads it as adjacent (regression: Theo, Nov 13)', async () => {
    const saved = await runAnalysis(steps({ 'app:1': 'adjacent', 'app:2': 'unrelated' }), {
      idea: 'Bible stories for kids',
      terms: ['bible stories'],
      apps: true,
      seeds: ['Theo'],
      today: '2026-11-13',
      growth: false,
      sleep: async () => undefined,
    });
    const theo = saved.peers.find((p) => p.id === 'app:1');
    expect(theo?.relevance).toBe('same_idea');
    expect(theo?.relevanceReason).toMatch(/You named “Theo” as a competitor; the AI read it as adjacent/);
    // Its namesake the AI judged unrelated stays out: only the best-rated match of a name is promoted.
    expect(saved.peers.some((p) => p.id === 'app:2')).toBe(false);
    expect(saved.peers.find((p) => p.id === 'app:3')?.relevance).toBe('same_idea');
  });

  it('matches the name as whole words, and promotes nothing when the AI already took a listing of that name (regression: TheoTown, Nov 13)', async () => {
    const s = steps({ 'app:4': 'unrelated' });
    const withTown: Steps = {
      ...s,
      apps: async (phrases, store, seeds) => {
        const r = await s.apps(phrases, store, seeds);
        if (store === 'us') r.apps.push(app(4, 'TheoTown', 90000, seeds.map((x) => `seed:${x}`), 'Build your city. Bible of city builders.'));
        return r;
      },
    };
    const saved = await runAnalysis(withTown, { idea: 'Bible stories for kids', terms: ['bible stories'], apps: true, seeds: ['Theo'], today: '2026-11-13', growth: false, sleep: async () => undefined });
    expect(saved.peers.some((p) => p.id === 'app:4')).toBe(false);
    // Theo itself was judged the same idea by the AI: its reason is the AI's, not "You named".
    expect(saved.peers.find((p) => p.id === 'app:1')?.relevanceReason).toBe('test');
  });
});
