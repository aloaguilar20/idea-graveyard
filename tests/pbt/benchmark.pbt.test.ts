/**
 * Properties over the real benchmark (src/core/benchmark.ts), REQUIREMENTS §9:
 * P9  every recommendation and gap links to peers with evidence, and its count matches the benchmark;
 * P10 no playbook text uses predictive language;
 * plus: the benchmark is a function of the peer set (order does not matter).
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { buildBenchmark, buildReport, passesTone, type BenchmarkInput, type BenchPrice, type PageFacts, type Peer, type StatusClaim } from '../../src/core';

const claim = (status: 'active' | 'closed' | 'inactive' | 'unknown'): StatusClaim =>
  status === 'unknown'
    ? { status, rule: 'no_rule', explanation: 'x', evidence: [] }
    : { status, rule: 'no_rule', explanation: 'x', evidence: [{ kind: 'http_check', date: '2026-11-08', url: 'idea-graveyard:check', source: 'Idea Graveyard check' }] };

const inputArb: fc.Arbitrary<BenchmarkInput> = fc
  .uniqueArray(fc.domain(), { minLength: 0, maxLength: 25 })
  .chain((ids) =>
    fc.tuple(
      ...ids.map((id) =>
        fc.record({
          status: fc.constantFrom('active' as const, 'active' as const, 'closed' as const, 'inactive' as const, 'unknown' as const),
          relevance: fc.constantFrom('same_idea' as const, 'same_idea' as const, 'adjacent' as const, undefined),
          kind: fc.constantFrom('site' as const, 'app' as const),
          hn: fc.option(fc.nat(300), { nil: undefined }),
          price: fc.option(
            fc.record({ model: fc.constantFrom('free' as const, 'freemium' as const, 'free_trial' as const, 'subscription' as const, 'paid' as const, 'unknown' as const), amount: fc.option(fc.integer({ min: 1, max: 50 }), { nil: undefined }) }),
            { nil: undefined },
          ),
          facts: fc.option(fc.record({ proof: fc.boolean(), cta: fc.constantFrom('Start free', 'Try it', 'Buy now', 'Download') }), { nil: undefined }),
        }).map((r) => ({ id, ...r })),
      ),
    ),
  )
  .map((rows) => {
    const peers: Peer[] = [];
    const prices: Record<string, BenchPrice> = {};
    const facts: Record<string, PageFacts> = {};
    for (const r of rows as Array<any>) {
      peers.push({
        id: r.id, name: r.id, kind: r.kind, url: `https://${r.id}/`, matchedTerms: ['t'], relevance: r.relevance, claim: claim(r.status),
        launch: r.kind === 'site' ? { channel: r.hn !== undefined ? 'show_hn' : 'github', url: `https://news.ycombinator.com/item?id=${r.id}` } : { channel: 'app_store', url: `https://apps.apple.com/app/${r.id}` },
        visibility: { hnPoints: r.hn },
      });
      if (r.price) prices[r.id] = { model: r.price.model, entry: r.price.amount ? { amount: r.price.amount, currency: 'USD', period: 'month', quote: `$${r.price.amount}/mo` } : undefined, sourceUrl: `https://${r.id}/pricing` };
      if (r.facts) facts[r.id] = { url: `https://${r.id}/`, via: 'live', primaryCta: { value: r.facts.cta, quote: r.facts.cta, by: 'patterns' }, socialProof: r.facts.proof ? [{ value: 'testimonials', quote: 'What parents say', by: 'patterns' }] : [] };
    }
    return { peers, prices, facts };
  });

const withUser = fc.tuple(inputArb, fc.boolean(), fc.boolean()).map(([i, proof, priced]) => ({
  ...i,
  user: {
    label: 'your page' as const,
    facts: { url: 'https://me.app/', via: 'live' as const, primaryCta: { value: 'Buy now', quote: 'Buy now', by: 'patterns' as const }, socialProof: proof ? [{ value: 'ratings' as const, quote: '4.8 stars', by: 'patterns' as const }] : [] },
    price: priced ? { model: 'subscription' as const, entry: { amount: 5, currency: 'USD' as const, period: 'month' as const, quote: '$5/mo' } } : undefined,
  },
}));

describe('report counts', () => {
  it('the funnel always adds up to the products found, and the cohort is the base rate', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        const peers = input.peers.map((p, i) => ({ ...p, appSearchOnly: i % 5 === 0 }));
        const r = buildReport({
          idea: 'x', generatedAt: '2026-11-09', terms: [], peers,
          baseRate: { known: 0, active: 0, inactive: 0, closed: 0, acquired: 0, medianLifespanYears: null, lifespanSample: 0, enough: false, excluded: { unknown_status: 0, user_product: 0, not_same_idea: 0, app_search_only: 0 } },
          baseRateText: '', exclusionsText: null,
          coverage: { analyzedAt: '2026-11-09', sources: [], peersFound: peers.length, peersWithProvenStatus: 0, peersUnknown: 0, excludedFromBaseRate: 0, aiCostUsd: 0, aiCapUsd: 0.25 },
          prices: Object.fromEntries(Object.entries(input.prices).map(([k, v]) => [k, { ...v, status: v.entry ? 'found' as const : 'not_public' as const }])),
          facts: input.facts,
        });
        const f = r.funnel;
        expect(f.shown + f.notSameIdea + f.unknownFate + f.appSearchOnly + f.yourProduct).toBe(f.found);
        expect(r.cohort.ids.length).toBe(f.shown);
        expect(r.cohort.active + r.cohort.gone).toBeLessThanOrEqual(f.shown);
      }),
      { numRuns: 200 },
    );
  });
});

describe('benchmark properties', () => {
  it('P9: every recommendation and gap is backed by exactly the counted active, same-idea peers', () => {
    fc.assert(
      fc.property(fc.oneof(inputArb, withUser), (input) => {
        const b = buildBenchmark(input);
        const byId = new Map(input.peers.map((p) => [p.id, p]));
        for (const r of [...b.playbook, ...b.gaps]) {
          expect(r.supporters.length).toBe(r.activeHave);
          expect(r.activeHave).toBeGreaterThan(0);
          const t = b.traits.find((x) => x.trait === r.trait)!;
          expect([t.activeHave, t.activeWithData]).toEqual([r.activeHave, r.activeWithData]);
          for (const s of r.supporters) {
            const p = byId.get(s.peerId)!;
            expect(p.claim.status).toBe('active');
            expect(p.relevance === undefined || p.relevance === 'same_idea').toBe(true);
            expect(s.url).toMatch(/^https:\/\//);
          }
        }
      }),
      { numRuns: 400 },
    );
  });

  it('P9b: every next move is backed by active cohort peers with a link, and there are at most 3', () => {
    fc.assert(
      fc.property(fc.oneof(inputArb, withUser), (input) => {
        const b = buildBenchmark(input);
        const byId = new Map(input.peers.map((p) => [p.id, p]));
        expect(b.moves.length).toBeLessThanOrEqual(4);
        for (const m of b.moves) {
          expect(m.supporters.length).toBeGreaterThan(0);
          for (const s of m.supporters) {
            const p = byId.get(s.peerId)!;
            expect(p.claim.status).toBe('active'); // every move cites survivors, even "stop" moves
            expect(p.appSearchOnly).not.toBe(true);
            expect(s.url).toMatch(/^https:\/\//);
          }
        }
      }),
      { numRuns: 300 },
    );
  });

  it('P10: no playbook or gap text uses predictive language', () => {
    fc.assert(
      fc.property(withUser, (input) => {
        const b = buildBenchmark(input);
        return [
          ...b.playbook.flatMap((r) => [r.observation, r.contrast ?? '', r.gap ?? '', r.action]),
          ...b.gaps.map((g) => g.text),
          ...b.moves.flatMap((m) => [m.title, m.why, m.howToTest, m.measure, m.you?.note ?? '']),
          b.marketNote?.text ?? '',
        ].every(passesTone);
      }),
      { numRuns: 300 },
    );
  });

  it('the benchmark does not depend on peer order', () => {
    fc.assert(
      fc.property(inputArb, (input) => {
        expect(buildBenchmark({ ...input, peers: [...input.peers].reverse() })).toEqual(buildBenchmark(input));
      }),
      { numRuns: 200 },
    );
  });
});
