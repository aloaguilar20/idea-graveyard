// The AI's "alternative" label (field card) feeds Where you stand only: the base rate, the cohort and the
// benchmark must not move when it changes. Runs over the real committed demos.
import { readFileSync } from 'node:fs';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { buildReport, type SavedAnalysis } from '../../src/core/report';

const load = (slug: string) => JSON.parse(readFileSync(new URL(`../../public/demo/${slug}.json`, import.meta.url), 'utf8')) as SavedAnalysis;

describe('alternative label', () => {
  for (const slug of ['ai-bedtime-stories', 'biblicuentos']) {
    it(`never changes the rate, cohort or plan (${slug})`, () => {
      const a = load(slug);
      const base = buildReport(a);
      fc.assert(
        fc.property(fc.array(fc.boolean(), { minLength: a.peers.length, maxLength: a.peers.length }), (flags) => {
          const r = buildReport({ ...a, peers: a.peers.map((p, i) => ({ ...p, alternative: flags[i] })) });
          expect(r.headline).toEqual(base.headline);
          expect(r.cohort).toEqual(base.cohort);
          expect(r.benchmark.moves.map((m) => m.id)).toEqual(base.benchmark.moves.map((m) => m.id));
        }),
        { numRuns: 25 },
      );
    });
  }

  it('a known attempt the AI named is shown but never counted in the rate or the cohort', () => {
    const a = load('ai-bedtime-stories');
    const base = buildReport(a);
    fc.assert(
      fc.property(fc.subarray(a.peers.map((p) => p.id), { minLength: 1 }), (ids) => {
        const set = new Set(ids);
        const r = buildReport({ ...a, peers: a.peers.map((p) => (set.has(p.id) ? { ...p, suggestedByAi: true } : p)) } as SavedAnalysis);
        for (const id of ids) expect(r.cohort.ids).not.toContain(id);
        expect(r.peers.filter((p) => set.has(p.id)).every((p) => !p.inBaseRate)).toBe(true);
        expect(r.peers.length).toBe(base.peers.length);
      }),
      { numRuns: 20 },
    );
  });
});
