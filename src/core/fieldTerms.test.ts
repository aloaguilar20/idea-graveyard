import { describe, expect, it } from 'vitest';
import { knownLookup, pickTerms } from './fieldTerms';
import { isNotAProduct } from './hosts';

// Counts from the Kiro dig of Nov 16 (Show HN, Algolia).
const KIRO = { 'ai coding agent': 1676, 'intelligent code completion': 4, 'automated code generation': 80, 'ai coding assistant': 379, 'autonomous programming agent': 13, 'ai powered ide': 737 };

describe('pickTerms', () => {
  it('drops a term over 1,000 posts when 3 useful ones remain, and says why', () => {
    const r = pickTerms(['ai coding agent'], Object.keys(KIRO).slice(1), KIRO);
    expect(r.terms).not.toContain('ai coding agent');
    expect(r.dropped).toEqual([{ term: 'ai coding agent', reason: 'too broad (1,676 Show HN posts)' }]);
    expect(r.terms[0]).toBe('automated code generation');
  });
  it('keeps a broad term when there are not 3 useful ones, and drops terms with no posts', () => {
    const r = pickTerms(['ai coding agent'], ['code completion engine', 'ai powered ide'], { 'ai coding agent': 1676, 'code completion engine': 0, 'ai powered ide': 737 });
    expect(r.terms).toEqual(['ai coding agent', 'ai powered ide']);
    expect(r.dropped).toEqual([{ term: 'code completion engine', reason: 'no Show HN posts' }]);
  });
  it('a failed count is not a reason to drop a term', () => {
    expect(pickTerms([], ['a b', 'c d'], { 'a b': null }).terms).toEqual(['a b', 'c d']);
  });
});

describe('knownLookup', () => {
  // Names and domains as the AI gave them for Kiro on Nov 16.
  it('uses the domain only when it is the product\'s own', () => {
    expect(knownLookup({ name: 'Tabnine', site: 'tabnine.com' }, isNotAProduct)).toBe('tabnine.com');
    expect(knownLookup({ name: 'GitHub Copilot', site: 'github.com' }, isNotAProduct)).toBe('GitHub Copilot');
    expect(knownLookup({ name: 'Amazon CodeWhisperer', site: 'aws.amazon.com' }, isNotAProduct)).toBe('Amazon CodeWhisperer');
    expect(knownLookup({ name: 'Devin', site: 'cognition.ai' }, isNotAProduct)).toBe('Devin');
    expect(knownLookup({ name: 'Amazon CodeWhisperer', site: 'amazon.com' }, isNotAProduct)).toBe('Amazon CodeWhisperer');
    expect(knownLookup({ name: 'Code Pilot', site: 'codepilot.dev' }, isNotAProduct)).toBe('codepilot.dev');
    expect(knownLookup({ name: 'Kite' }, isNotAProduct)).toBe('Kite');
  });
});
