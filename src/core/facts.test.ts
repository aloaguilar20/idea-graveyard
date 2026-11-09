import { describe, expect, it } from 'vitest';
import { findSocialProof } from './facts';

describe('social proof', () => {
  it('market size is not social proof (regression: Biblicuentos deck, Nov 9)', () => {
    expect(findSocialProof('Our estimate from: US Census (33.3M families with children under 18, 2024)')).toEqual([]);
    expect(findSocialProof('Loved by 12,000 families every night').map((f) => f.value)).toContain('user_counts');
  });
});
