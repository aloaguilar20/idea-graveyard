import { describe, expect, it } from 'vitest';
import { storeLinks } from '../sources/page';
import { checkProfile } from './profile';

const pages = [
  { url: 'https://example.app/', text: 'Illustrated Bible stories for kids, narrated in Spanish and English. Works offline.' },
  { url: 'https://example.app/features', text: 'Over 120 stories. Parental controls. Download on iPhone and iPad.' },
];

describe('checkProfile', () => {
  it('keeps only items whose quote is on a page, and cites that page', () => {
    const { profile, rejected } = checkProfile(
      {
        features: [
          { value: '120+ stories', quote: 'Over 120 stories' },
          { value: 'AI tutor', quote: 'An AI tutor for every child' }, // not on any page
        ],
        platforms: [{ value: 'iOS', quote: 'Download on iPhone and iPad' }],
        competitors: [{ value: 'Superbook', quote: 'Works offline' }], // quote exists but does not name it
      },
      pages,
    );
    expect(profile.features).toEqual([{ value: '120+ stories', quote: 'Over 120 stories', url: 'https://example.app/features' }]);
    expect(profile.platforms[0].url).toBe('https://example.app/features');
    expect(profile.competitors).toEqual([]);
    expect(rejected).toEqual([{ field: 'feature', quote: 'An AI tutor for every child' }]);
  });
});

describe('storeLinks', () => {
  it('reads store ids from the href shapes sites use', () => {
    const r = storeLinks([
      { href: 'https://apps.apple.com/mx/app/biblia-para-ninos/id668692393?l=en-GB' },
      { href: 'https://itunes.apple.com/us/app/id1234567890' },
      { href: 'https://play.google.com/store/apps/details?id=com.example.kids&hl=es' },
      { href: 'https://play.google.com/store/apps/details?hl=en&id=org.other.app' },
      { href: 'https://apps.apple.com/us/developer/example-inc/id987654321' }, // a developer page, not an app
    ]);
    expect(r.appStore).toEqual([668692393, 1234567890]);
    expect(r.googlePlay).toEqual(['com.example.kids', 'org.other.app']);
  });
});
