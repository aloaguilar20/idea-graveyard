import { describe, expect, it } from 'vitest';
import type { PageFacts } from './facts';
import { buildWebCompare, webMoves } from './webCompare';

// Pages as read in the Kiro dig of Nov 14 (prices and main buttons quoted from the live pages).
const facts = (url: string, cta: string, proof = 1): PageFacts => ({ url, via: 'live', primaryCta: { value: cta, quote: cta }, socialProof: Array.from({ length: proof }, () => ({ value: 'logos', quote: 'Trusted by' })) as PageFacts['socialProof'] });
const usd = (amount: number, quote: string) => ({ amount, currency: 'USD' as const, period: 'month' as const, quote });

describe('buildWebCompare', () => {
  const r = buildWebCompare({
    peers: [
      { id: 'zed.dev', name: 'zed.dev', url: 'https://zed.dev/', kind: 'same_idea', named: true, facts: facts('https://zed.dev/', 'Sign up', 2), price: { entry: usd(10, 'Pro Free Trial $10 per month'), model: 'free_trial', url: 'https://zed.dev/pricing' } },
      { id: 'cursor.com', name: 'cursor.com', url: 'https://cursor.com/', kind: 'same_idea', named: true, facts: facts('https://cursor.com/', 'Download', 2), price: { entry: usd(8, 'Plus $8 /month'), model: 'freemium', url: 'https://cursor.com/pricing' } },
      { id: 'refact.ai', name: 'refact.ai', url: 'https://refact.ai/', kind: 'same_idea', facts: facts('https://refact.ai/', 'Try AI Code Generator'), price: { entry: usd(10, 'Pro From $10/month'), model: 'subscription', url: 'https://refact.ai/' } },
      { id: 'voideditor.com', name: 'voideditor.com', url: 'https://voideditor.com/', kind: 'same_idea', facts: facts('https://voideditor.com/', 'Download'), price: { model: 'unknown' } },
      { id: 'nothing.read', name: 'nothing.read', url: 'https://nothing.read/', kind: 'alternative' },
    ],
    you: { url: 'https://kiro.dev/', facts: facts('https://kiro.dev/', 'Download Kiro Crew', 2), price: { entry: usd(20, 'Pro ($20/month)'), model: 'freemium', url: 'https://kiro.dev/pricing/' } },
  })!;
  it('a price that was not found is "no data", never "no"', () => {
    const price = r.claims.find((c) => c.key === 'public_price')!;
    expect(price).toMatchObject({ have: 3, of: 3, you: true });
  });
  it('a product with nothing read is left out of the table', () => {
    expect(r.rows.map((x) => x.id)).not.toContain('nothing.read');
  });
  it('a gap needs at least 3 products that say it, and at least half of those with data', () => {
    // Only refact.ai's main button invites a free try: 1 of 4 is not a gap, even though Kiro's button does not.
    expect(r.claims.find((c) => c.key === 'try_cta')).toMatchObject({ have: 1, of: 4, you: false });
    expect(r.gaps).toEqual([]);
  });
});

describe('webMoves', () => {
  it('a gap becomes a move whose count and supporters are the ones in the chapter (evidence rule 9)', () => {
    const p = (id: string, model: 'free_trial' | 'freemium') => ({ id, name: id, url: `https://${id}/`, kind: 'same_idea' as const, facts: facts(`https://${id}/`, 'Download'), price: { entry: usd(10, `${id} Pro $10 per month`), model, url: `https://${id}/pricing` } });
    const w = buildWebCompare({ peers: [p('a.dev', 'free_trial'), p('b.dev', 'free_trial'), p('c.dev', 'free_trial'), p('d.dev', 'freemium')], you: { url: 'https://kiro.dev/', facts: facts('https://kiro.dev/', 'Download'), price: { entry: usd(20, 'Pro ($20/month)'), model: 'freemium' } } })!;
    expect(w.gaps).toEqual(['free_trial']);
    const [m] = webMoves(w);
    expect(m.id).toBe('web_free_trial');
    expect(m.why).toMatch(/^3 of 4 products/);
    expect(m.supporters.map((s) => s.peerId)).toEqual(['a.dev', 'b.dev', 'c.dev']);
  });
});
