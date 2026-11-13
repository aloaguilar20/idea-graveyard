import { describe, expect, it } from 'vitest';
import type { Growth } from './adtrail';
import { growthMoves } from './growthMoves';

const app = (id: number, name: string, rising: boolean, signals: Growth['apps'][number]['signals']): Growth['apps'][number] => ({
  appId: id, store: 'us', counts: [], last3: 3, prev6: 9, rising, url: '', id: `app:${id}`, name, ratings: 100, signals,
});

const growth: Growth = {
  months: [],
  store: 'us',
  apps: [
    app(1, 'Minno', false, [
      { appId: 1, kind: 'youtube', label: 'Own channel: Samson', url: 'https://youtube.com/watch?v=a', count: 2_800_000, date: '2026-02-07', source: 'YouTube Data API' },
      { appId: 1, kind: 'ad_tag', tag: 'meta_pixel', label: 'Meta pixel (Facebook and Instagram ads)', url: 'https://web.archive.org/x', date: '2024-01-09', source: 'Wayback Machine' },
      { appId: 1, kind: 'campaign_page', label: 'www.gominno.com/churches', url: 'https://web.archive.org/y', date: '2024-04-17', source: 'Wayback Machine' },
    ]),
    app(2, 'Quiet app', false, [{ appId: 2, kind: 'ad_tag', tag: 'gtm', label: 'Google Tag Manager', url: 'https://q.example', source: 'Idea Graveyard check' }]),
  ],
  counts: { apps: 2, rising: 0, withAdTags: 1, withGoogleAds: 0, withYoutube: 1, withPodcast: 0, withCreators: 0 },
  creators: [],
  coverage: [],
  notes: [],
};

describe('growthMoves', () => {
  it('every move links the apps it counts, and never claims a cause', () => {
    const moves = growthMoves({ growth, you: { label: 'Your page', text: 'Para iglesias y campañas misioneras' } });
    expect(moves.map((m) => m.id)).toEqual(['grow_own_channel', 'grow_churches', 'grow_paid_test']);
    for (const m of moves) {
      expect(m.supporters.length).toBeGreaterThan(0);
      expect(m.supporters.every((s) => s.peerId === 'app:1')).toBe(true); // Tag Manager alone is not an ad tag
      expect(m.why).toMatch(/^1 of the 2 top apps/);
      expect(m.why).toMatch(/None of them is rising/);
      expect(`${m.title} ${m.why} ${m.howToTest}`).not.toMatch(/\b(because|caused?|thanks to|will (?:grow|succeed|work)|guarantee)\b/i);
    }
    expect(moves.find((m) => m.id === 'grow_churches')?.you?.status).toBe('yes');
  });
});
