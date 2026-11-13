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
  };
}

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
});
