import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { AiClient } from './client';
import { parseModelJson } from './json';
import { CostMeter } from './meter';
import { extractPricesWithAi } from './prices';
import { classifyRelevance } from './relevance';

const fakeClient = (text: string, usage = { inputTokens: 800, outputTokens: 120 }): AiClient => ({
  model: '@cf/google/gemma-4-26b-a4b-it',
  run: async () => ({ text, ...usage, model: '@cf/google/gemma-4-26b-a4b-it' }),
});

describe('AI output is never trusted blindly', () => {
  const page = 'Choose your plan. Family Plan $9.99 per month, cancel anytime. Annual Plan $59.99 per year.';

  it('keeps plans whose quote and amount are in the page, drops invented ones', async () => {
    const answer = JSON.stringify({
      plans: [
        { amount: 9.99, currency: 'USD', period: 'month', quote: 'Family Plan $9.99 per month' }, // real
        { amount: 4.99, currency: 'USD', period: 'month', quote: 'Basic Plan $4.99 per month' }, // invented quote
        { amount: 49.99, currency: 'USD', period: 'year', quote: 'Annual Plan $59.99 per year' }, // real quote, wrong amount
      ],
    });
    const r = await extractPricesWithAi(page, fakeClient(answer), new CostMeter(0.25));
    expect(r.mentions.map((m) => [m.amount, m.period])).toEqual([[9.99, 'month']]);
    expect(r.rejected).toBe(2);
  });

  it('reads JSON wrapped in prose and code fences, as small models return it', () => {
    expect(parseModelJson('Sure! Here it is:\n```json\n{"items":[{"id":"a","relevance":"unrelated"}]}\n```')).toEqual({ items: [{ id: 'a', relevance: 'unrelated' }] });
    expect(parseModelJson('no json here')).toBeNull();
    // Regression (biblicuentos.com, Nov 11): the object closed after "idea" and the lists were lost.
    expect(parseModelJson('```json\n{"what":{"value":"a","quote":"b"},"idea":{"value":"c","quote":"d"}},\n "features":[{"value":"e","quote":"f"}]}\n```')).toEqual({
      what: { value: 'a', quote: 'b' },
      idea: { value: 'c', quote: 'd' },
      features: [{ value: 'e', quote: 'f' }],
    });
  });

  it('falls back to the 2-term rule for peers the model skips or garbles', async () => {
    const items = [
      { id: 'kids.app', text: 'Bible stories for kids', matchedTerms: ['bible stories', 'kids bible'] },
      { id: 'repo:x/story-bible', text: 'Story bible for novelists', matchedTerms: ['bible stories'] },
      { id: 'other.com', text: 'x', matchedTerms: ['kids bible'] },
    ];
    const answer = '{"items":[{"id":"repo:x/story-bible","relevance":"unrelated","reason":"tool for fiction writers"},{"id":"other.com","relevance":"maybe"}]}';
    const { verdicts, usedAi } = await classifyRelevance('Bible stories app for kids', items, fakeClient(answer), new CostMeter(0.25));
    expect(usedAi).toBe(true);
    expect(verdicts.get('repo:x/story-bible')).toMatchObject({ relevance: 'unrelated', by: 'ai' });
    expect(verdicts.get('kids.app')).toMatchObject({ relevance: 'same_idea', by: 'terms' });
    expect(verdicts.get('other.com')).toMatchObject({ relevance: 'adjacent', by: 'terms' });
  });
});

describe('P11: recorded AI cost never exceeds the cap', () => {
  it('holds for any sequence of calls whose real usage stays within the request', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.double({ min: 0.0001, max: 0.05, noNaN: true }),
        fc.array(fc.record({ chars: fc.integer({ min: 10, max: 40_000 }), maxTokens: fc.integer({ min: 10, max: 4000 }), outRatio: fc.double({ min: 0, max: 1, noNaN: true }) }), { maxLength: 40 }),
        async (cap, calls) => {
          const meter = new CostMeter(cap);
          for (const c of calls) {
            const req = { system: '', user: 'x'.repeat(c.chars), maxTokens: c.maxTokens };
            // Real tokenizers produce ~3–4 chars per token; never fewer than 2.
            const client = fakeClient('{}', { inputTokens: Math.ceil(c.chars / 3), outputTokens: Math.floor(c.maxTokens * c.outRatio) });
            await meter.call(client, 'p', req).catch(() => undefined);
          }
          return meter.spentUsd <= cap + 1e-12;
        },
      ),
      { numRuns: 300 },
    );
  });
});
