import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { buildVoice, complaintMoves, type ReviewSample } from './complaints';

const texts = [
  'One episode then bam gotta pay',
  'I canceled my subscription but they keep charging me',
  'The app crashes on my iPad',
  'Not from the real bible, made up stories',
  'It sounded like AI',
  'My kid loves it',
  'Music is too loud',
];

const sample = fc.record({
  appId: fc.integer({ min: 1, max: 4 }),
  store: fc.constantFrom('us', 'mx'),
  read: fc.integer({ min: 0, max: 50 }),
  low: fc.array(
    fc.record({ stars: fc.integer({ min: 1, max: 5 }), text: fc.constantFrom(...texts), date: fc.constantFrom('2026-01-02', '2026-05-20', '2026-10-01') }),
    { maxLength: 30 },
  ),
});

describe('buildVoice', () => {
  it('a theme never counts more low reviews than were read, and its apps add up to it (property)', () => {
    fc.assert(
      fc.property(fc.array(sample, { maxLength: 8 }), (raw) => {
        const samples: ReviewSample[] = raw.map((s) => ({ ...s, low: s.low.map((r) => ({ ...r, appId: s.appId, store: s.store, title: '', url: 'u' })) }));
        const v = buildVoice({ apps: [1, 2, 3, 4].map((id) => ({ id, name: `App ${id}`, rating: 4.7 })), samples });
        expect(v.low).toBeLessThanOrEqual(v.read);
        for (const t of v.themes) {
          expect(t.lowReviews).toBeLessThanOrEqual(v.low);
          expect(t.apps.reduce((n, a) => n + a.count, 0)).toBe(t.lowReviews);
          expect(t.quotes.length).toBeLessThanOrEqual(3);
        }
      }),
    );
  });

  it('a theme becomes a move only with 8+ low reviews in 2+ apps', () => {
    const low = (appId: number, n: number, text: string) => Array.from({ length: n }, (_, i) => ({ appId, store: 'us', stars: 1, date: `2026-0${(i % 9) + 1}-01`, title: '', text, url: 'u' }));
    const apps = [1, 2].map((id) => ({ id, name: `App ${id}` }));
    const one = buildVoice({ apps, samples: [{ appId: 1, store: 'us', read: 50, low: low(1, 12, 'you have to pay for the rest') }] });
    expect(complaintMoves(one)).toEqual([]);
    const two = buildVoice({ apps, samples: [{ appId: 1, store: 'us', read: 50, low: low(1, 5, 'you have to pay for the rest') }, { appId: 2, store: 'us', read: 50, low: low(2, 4, 'paywall after one story') }] });
    expect(complaintMoves(two).map((m) => m.id)).toEqual(['voice_paywall']);
  });
});
