/**
 * The user's product, read from several pages of its site (R2.4): what it is, what it does, where it
 * runs, its plans and what it says sets it apart. The model only locates; every item must quote one
 * of the pages, and the code checks the quote before keeping it. Nothing here decides a status or a count.
 */
import type { AiClient } from './client';
import { containsQuote, parseModelJson } from './json';
import type { CostMeter } from './meter';
import type { ProductProfile, Quoted } from '../core/facts';

export interface ProfilePage {
  url: string;
  text: string;
}

const SYSTEM = `You read pages from one product's website and describe the product for a market comparison.
Answer ONLY with JSON:
{"what":{"value":"what the product is, max 20 words","quote":"..."},
 "idea":{"value":"how someone would search for it: product type + main feature + audience, 3 to 8 words, no brand names, no slogans","quote":"..."},
 "features":[{"value":"one feature, max 10 words","quote":"..."}],
 "platforms":[{"value":"iOS|Android|Web|Mac|Windows|API|Browser extension|...","quote":"..."}],
 "audiences":[{"value":"one audience, max 6 words","quote":"..."}],
 "differentiators":[{"value":"what the page says sets it apart, max 12 words","quote":"..."}],
 "plans":[{"value":"plan name and what it includes, max 15 words","quote":"..."}],
 "languages":[{"value":"a language the product is offered in","quote":"..."}],
 "competitors":[{"value":"a competitor product the pages name","quote":"..."}]}
Rules: every "quote" is copied character by character from the pages (short, under 25 words). Up to 8 features, 4 of each other list.
Only what the pages say; leave a list empty if they don't say it. Never guess. Competitors: only names written in the pages.`;

type Raw = { value?: string | null; quote?: string | null } | null | undefined;
type RawProfile = Partial<Record<'what' | 'idea', Raw>> & Partial<Record<'features' | 'platforms' | 'audiences' | 'differentiators' | 'plans' | 'languages' | 'competitors', Raw[]>>;

/** Keeps the text of each page within a budget, home first, so the model sees all of them. */
export function profileInput(pages: readonly ProfilePage[], budget = 24_000): string {
  const per = Math.floor(budget / Math.max(1, pages.length));
  return pages.map((p) => `=== PAGE ${p.url}\n${p.text.slice(0, per)}`).join('\n\n');
}

/** Checks every quote against the page it could come from; returns the kept profile and what was dropped. */
export function checkProfile(raw: RawProfile | null, pages: readonly ProfilePage[]): { profile: ProductProfile; rejected: Array<{ field: string; quote: string }> } {
  const rejected: Array<{ field: string; quote: string }> = [];
  const one = (r: Raw, field: string, maxLen: number): Quoted | undefined => {
    const value = r?.value?.trim();
    const quote = r?.quote?.trim();
    if (!value || !quote) return undefined;
    const page = pages.find((p) => containsQuote(p.text, quote));
    if (!page) {
      rejected.push({ field, quote: quote.slice(0, 200) });
      return undefined;
    }
    return { value: value.slice(0, maxLen), quote: quote.slice(0, 200), url: page.url };
  };
  const many = (rs: Raw[] | undefined, field: string, max: number, maxLen = 120): Quoted[] => {
    const out: Quoted[] = [];
    for (const r of rs ?? []) {
      const q = one(r, field, maxLen);
      if (q && !out.some((x) => x.value.toLowerCase() === q.value.toLowerCase())) out.push(q);
      if (out.length >= max) break;
    }
    return out;
  };
  const idea = one(raw?.idea, 'search idea', 80);
  const competitors = many(raw?.competitors, 'competitor', 6, 60).filter((c) => containsQuote(c.quote, c.value));
  return {
    profile: {
      what: one(raw?.what, 'what it is', 160),
      // A search phrase longer than 10 words finds nothing.
      idea: idea && idea.value.split(/\s+/).length <= 10 ? { ...idea, value: idea.value.replace(/^["“]|["”.]$/g, '') } : undefined,
      features: many(raw?.features, 'feature', 8),
      platforms: many(raw?.platforms, 'platform', 6, 40),
      audiences: many(raw?.audiences, 'audience', 4, 60),
      differentiators: many(raw?.differentiators, 'differentiator', 4),
      plans: many(raw?.plans, 'plan', 4, 140),
      languages: many(raw?.languages, 'language', 6, 30),
      competitors,
      pages: pages.map((p) => p.url),
    },
    rejected,
  };
}

export async function extractProfile(pages: readonly ProfilePage[], ai: { client: AiClient; meter: CostMeter }): Promise<{ profile: ProductProfile; rejected: Array<{ field: string; quote: string }> }> {
  const res = await ai.meter.call(ai.client, 'product_profile', { system: SYSTEM, user: profileInput(pages), maxTokens: 1400 });
  return checkProfile(parseModelJson<RawProfile>(res.text), pages);
}
