import { describe, expect, it } from 'vitest';
import { checkFieldTerms } from './field';

describe('checkFieldTerms', () => {
  it('keeps 2 to 4 generic words, lowercased, without duplicates; drops single words and long slogans', () => {
    const t = checkFieldTerms([
      { term: 'AI code editor', era: '2023-2026' },
      { term: 'code completion', era: '2014-2021' },
      { term: 'Code Completion' },
      { term: 'copilot' },
      { term: 'the best agentic IDE for shipping quality software fast' },
      { term: 'AI pair programmer!' },
    ]);
    expect(t).toEqual([
      { term: 'ai code editor', era: '2023-2026' },
      { term: 'code completion', era: '2014-2021' },
      { term: 'ai pair programmer', era: undefined },
    ]);
  });
});
