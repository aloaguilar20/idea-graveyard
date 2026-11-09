import { describe, expect, it } from 'vitest';
import { detectTraits } from './appTraits';

describe('detectTraits', () => {
  it('reads a pitch deck without taking "No videos" as video (Biblicuentos deck, Nov 9)', () => {
    const deck =
      'Illustrated, narrated Bible stories for the whole family. Warm, paper-like pages No ads. No videos. Parent lock to exit ' +
      'Every story ends with questions to talk about. English and Spanish, in every story. Christian families with kids 3–12 ' +
      'Monthly $4.99 per month 7-day free trial Lifetime $49 one payment';
    const t = detectTraits(deck);
    expect(Object.keys(t.has).sort()).toEqual(['audio', 'bilingual', 'discussion', 'free_trial', 'lifetime', 'no_ads', 'parental', 'stories', 'subscription']);
    expect(t.ages).toMatchObject({ min: 3, max: 12 });
  });

  it('reads a store description (Minno, recorded Nov 9)', () => {
    const minno = 'Minno is the #1 Christian streaming app for kids. Watch thousands of Bible stories, cartoons and episodes. Start your free trial. Subscription auto-renews.';
    const t = detectTraits(minno, ['EN']);
    expect(t.has.video).toBeDefined();
    expect(t.has.subscription).toBeDefined();
    expect(t.has.bilingual).toBeUndefined();
  });
});
