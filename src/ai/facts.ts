import { findCta, findSocialProof, isMarketSize, type Fact, type PageFacts, type SocialProofKind } from '../core/facts';
import type { AiClient } from './client';
import { containsQuote, parseModelJson } from './json';
import type { CostMeter } from './meter';

const SYSTEM = `You read the top of a product's web page and extract facts.
Answer ONLY with JSON:
{"promise":{"value":"the main promise, max 15 words","quote":"exact text from the page"},
 "audience":{"value":"who it is for, max 8 words","quote":"exact text from the page that shows it"},
 "primary_cta":{"value":"main button text","quote":"exact text"},
 "social_proof":[{"kind":"testimonials|user_counts|ratings|logos|press","quote":"exact text"}]}
Copy every "quote" character by character from the input. Use null for anything the page does not show. Never guess.`;

const KINDS: ReadonlySet<string> = new Set(['testimonials', 'user_counts', 'ratings', 'logos', 'press']);

interface PageInput {
  url: string;
  via: PageFacts['via'];
  title?: string;
  description?: string;
  h1?: string;
  text: string;
  html?: string;
}

type Raw = { value?: string | null; quote?: string | null } | null | undefined;

/**
 * Patterns first (CTA, social proof); the model adds promise and audience and may add
 * proof the patterns missed. Every AI fact must quote the page, or it is dropped.
 */
export interface RejectedQuote {
  field: string;
  /** What the model claimed the page said. */
  quote: string;
}

export async function extractPageFacts(page: PageInput, ai: { client: AiClient; meter: CostMeter } | null): Promise<{ facts: PageFacts; rejected: number; rejectedQuotes: RejectedQuote[] }> {
  const source = [page.title, page.description, page.h1, page.text].filter(Boolean).join(' \n ');
  const facts: PageFacts = {
    url: page.url,
    via: page.via,
    primaryCta: page.html ? findCta(page.html) : undefined,
    socialProof: findSocialProof(page.text),
  };
  // Without AI, the headline is the best available statement of the promise.
  const headline = page.h1 ?? page.title;
  if (headline) facts.promise = { value: headline.slice(0, 140), quote: headline.slice(0, 140), by: 'patterns' };

  let rejected = 0;
  const rejectedQuotes: RejectedQuote[] = [];
  if (!ai) return { facts, rejected, rejectedQuotes };

  const input = [`Title: ${page.title ?? ''}`, `Description: ${page.description ?? ''}`, `H1: ${page.h1 ?? ''}`, page.text.slice(0, 3000)].join('\n');
  const res = await ai.meter.call(ai.client, 'page_facts', { system: SYSTEM, user: input, maxTokens: 500 });
  const parsed = parseModelJson<{ promise?: Raw; audience?: Raw; primary_cta?: Raw; social_proof?: Array<{ kind?: string; quote?: string }> }>(res.text);
  if (!parsed) return { facts, rejected, rejectedQuotes };

  const take = (r: Raw, opinion: boolean, field: string): Fact | undefined => {
    if (!r?.value || !r.quote) return undefined;
    if (!containsQuote(source, r.quote)) {
      rejected++;
      rejectedQuotes.push({ field, quote: r.quote.slice(0, 200) });
      return undefined;
    }
    return { value: r.value.slice(0, 140), quote: r.quote.slice(0, 200), by: 'ai', ...(opinion ? { opinion: true } : {}) };
  };
  facts.promise = take(parsed.promise, false, 'promise') ?? facts.promise;
  facts.audience = take(parsed.audience, true, 'audience'); // who it is for is an interpretation (R2.5)
  facts.primaryCta = facts.primaryCta ?? take(parsed.primary_cta, false, 'main button');
  for (const p of parsed.social_proof ?? []) {
    if (!p.kind || !KINDS.has(p.kind) || facts.socialProof.some((f) => f.value === p.kind)) continue;
    if (p.quote && isMarketSize(p.quote)) continue;
    if (!p.quote || !containsQuote(source, p.quote)) {
      rejected++;
      if (p.quote) rejectedQuotes.push({ field: `social proof (${p.kind})`, quote: p.quote.slice(0, 200) });
      continue;
    }
    facts.socialProof.push({ value: p.kind as SocialProofKind, quote: p.quote.slice(0, 200), by: 'ai' });
  }
  return { facts, rejected, rejectedQuotes };
}
