import { extractPrices, type PriceMention, type Period } from '../core/prices';
import type { AiClient } from './client';
import { containsQuote, parseModelJson } from './json';
import type { CostMeter } from './meter';

const SYSTEM = `You read text from a product's website or app description and list its paid plans.
Answer ONLY with JSON: {"plans":[{"name":"...","amount":4.99,"currency":"USD|EUR|GBP","period":"week|month|year|one_time","quote":"exact text copied from the input that shows this price"}]}.
Rules: copy "quote" character by character from the input; include the price in it. Skip prices that are not for this product (donations, examples, money inside stories). If there are no plans, answer {"plans":[]}.`;

const PRICEY = /[$€£]|USD|EUR|GBP|pric|plan|premium|subscri|month|year|trial/i;

/** Keep the parts of a long page most likely to contain prices, within a character budget. */
export function pricingWindow(text: string, budget = 5000): string {
  if (text.length <= budget) return text;
  const parts: string[] = [];
  let used = 0;
  for (const chunk of text.match(/.{1,400}(?:\s|$)/g) ?? []) {
    if (!PRICEY.test(chunk)) continue;
    parts.push(chunk.trim());
    used += chunk.length;
    if (used >= budget) break;
  }
  return parts.join(' … ') || text.slice(0, budget);
}

/**
 * R22.1b step 4. The model must quote its source; a plan is kept only if the quote
 * exists in the input and the patterns can read the same amount from that quote.
 * So the model can locate prices, but cannot invent them.
 */
export async function extractPricesWithAi(text: string, client: AiClient, meter: CostMeter): Promise<{ mentions: PriceMention[]; rejected: number }> {
  const input = pricingWindow(text);
  const res = await meter.call(client, 'prices', { system: SYSTEM, user: input, maxTokens: 600 });
  const parsed = parseModelJson<{ plans?: Array<{ amount?: number; currency?: string; period?: string; quote?: string }> }>(res.text);
  const mentions: PriceMention[] = [];
  let rejected = 0;
  for (const p of parsed?.plans ?? []) {
    if (!p.quote || typeof p.amount !== 'number' || !containsQuote(input, p.quote)) {
      rejected++;
      continue;
    }
    const fromQuote = extractPrices(p.quote).find((m) => Math.abs(m.amount - p.amount!) < 0.005);
    if (!fromQuote) {
      rejected++;
      continue;
    }
    const period = (['week', 'month', 'year', 'one_time'] as const).includes(p.period as Period) ? (p.period as Period) : fromQuote.period;
    mentions.push({ amount: fromQuote.amount, currency: fromQuote.currency, period, quote: p.quote });
  }
  return { mentions, rejected };
}
