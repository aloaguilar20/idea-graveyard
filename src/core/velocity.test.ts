import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { buildSeries, monthsEnding, toSample } from './velocity';

const today = '2026-11-11';
const months = monthsEnding(today);

describe('review pace', () => {
  it('a history the feed cut inside the last 9 months is never "rising"', () => {
    fc.assert(
      fc.property(fc.array(fc.nat(40), { minLength: 24, maxLength: 24 }), fc.integer({ min: 15, max: 23 }), (counts, cut) => {
        const byMonth = Object.fromEntries(months.map((m, i) => [m, counts[i]]));
        const s = buildSeries({ appId: 1, store: 'us', months: byMonth, visibleFrom: `${months[cut]}-15`, read: 0, url: '' }, today);
        expect(s.rising).toBe(false);
        expect(s.counts.slice(0, cut + 1).every((c) => c === null)).toBe(true);
      }),
    );
  });

  it('a doubled monthly rate over full months is rising; the month in progress does not count', () => {
    const dates = [
      ...Array.from({ length: 6 }, (_, i) => `2026-0${i + 2}-10`), // 6 in Feb–Jul
      ...Array.from({ length: 6 }, () => '2026-09-05'), // 6 in Aug–Oct
      ...Array.from({ length: 30 }, () => '2026-11-02'), // current month: ignored
    ];
    const s = buildSeries(toSample(1, 'us', dates, '2024-11-11', true, ''), today);
    expect([s.prev6, s.last3, s.rising]).toEqual([6, 6, true]);
    const flat = buildSeries(toSample(1, 'us', [...dates.slice(0, 6), '2026-09-05'], '2024-11-11', true, ''), today);
    expect(flat.rising).toBe(false);
  });
});
