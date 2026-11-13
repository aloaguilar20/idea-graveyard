import { describe, expect, it } from 'vitest';
import type { MarketingSignal } from './adtrail';
import { buildCreators } from './creators';

const yt = (appId: number, label: string, url: string, extra: Partial<MarketingSignal> = {}): MarketingSignal => ({ appId, kind: 'youtube', label, url, source: 'YouTube Data API', ...extra });

describe('buildCreators', () => {
  it('groups one channel across apps, reads older labels, and lists independent channels first', () => {
    const creators = buildCreators([
      {
        id: 'app:1',
        name: 'Minno',
        signals: [
          // Older saved case: the channel lives only in the label, and own channels have no name at all.
          yt(1, 'Own channel: Samson and the Lion', 'https://www.youtube.com/watch?v=a', { count: 2_800_000, date: '2026-02-07' }),
          yt(1, 'Mention by Faith Family Reviews: Best Bible apps: Minno vs Superbook', 'https://www.youtube.com/watch?v=b', { count: 12_000, date: '2025-06-01' }),
        ],
      },
      {
        id: 'app:2',
        name: 'Superbook Kids Bible',
        signals: [
          yt(2, 'Mention by Faith Family Reviews: Best Bible apps: Minno vs Superbook', 'https://www.youtube.com/watch?v=b', { count: 12_000, date: '2025-06-01', channel: 'Faith Family Reviews', own: false }),
          yt(2, 'Mention by faith family reviews: Superbook app tour', 'https://www.youtube.com/watch?v=c', { count: 900, date: '2026-01-10', paid: true }),
          { appId: 2, kind: 'podcast', label: 'Kids Ministry: Superbook', url: 'https://podcastindex.org/x', source: 'Podcast Index' },
        ],
      },
    ]);

    expect(creators.map((c) => c.name)).toEqual(['Faith Family Reviews', 'Minno (own channel)']);
    const [indie, own] = creators;
    expect(indie.ownOf).toBeUndefined();
    expect(indie.apps.map((a) => a.id).sort()).toEqual(['app:1', 'app:2']);
    // The comparison video names both apps: one video for the channel, one for each app.
    expect(indie.videos.map((v) => v.title)).toEqual(['Best Bible apps: Minno vs Superbook', 'Superbook app tour']);
    expect(indie.apps.find((a) => a.id === 'app:2')?.videos).toBe(2);
    expect([indie.views, indie.paid]).toEqual([12_900, 1]);
    expect([indie.first, indie.last]).toEqual(['2025-06-01', '2026-01-10']);
    expect(own.ownOf).toBe('app:1');
    expect(own.videos[0].title).toBe('Samson and the Lion');
  });
});
