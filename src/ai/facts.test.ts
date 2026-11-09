import { describe, expect, it } from 'vitest';
import type { AiClient } from './client';
import { extractPageFacts } from './facts';
import { CostMeter } from './meter';

const page = {
  url: 'https://storybooks.app/',
  via: 'live' as const,
  title: 'Storybooks – AI bedtime stories',
  h1: 'Personalized bedtime stories for your kids',
  text: 'Personalized bedtime stories for your kids. Made for parents of children aged 3 to 8. Loved by 10,000 parents. Start free.',
  html: '<a href="/signup">Start free</a>',
};

const client = (answer: object): AiClient => ({
  model: '@cf/google/gemma-4-26b-a4b-it',
  run: async () => ({ text: JSON.stringify(answer), inputTokens: 500, outputTokens: 80, model: '@cf/google/gemma-4-26b-a4b-it' }),
});

describe('page facts', () => {
  it('keeps AI facts that quote the page and drops the ones that do not', async () => {
    const { facts, rejected } = await extractPageFacts(page, {
      client: client({
        promise: { value: 'Personalized bedtime stories', quote: 'Personalized bedtime stories for your kids' },
        audience: { value: 'Parents of kids 3–8', quote: 'Made for parents of children aged 3 to 8' },
        social_proof: [{ kind: 'press', quote: 'As featured in The New York Times' }], // not on the page
      }),
      meter: new CostMeter(0.25),
    });
    expect(facts.promise).toMatchObject({ by: 'ai', value: 'Personalized bedtime stories' });
    expect(facts.audience).toMatchObject({ by: 'ai', opinion: true });
    expect(facts.socialProof.map((s) => s.value)).toEqual(['user_counts', 'testimonials']); // from patterns; press rejected
    expect(facts.primaryCta?.value).toBe('Start free');
    expect(rejected).toBe(1);
  });
});
