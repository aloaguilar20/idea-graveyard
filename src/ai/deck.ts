/**
 * Pitch deck → the user's product facts (REQUIREMENTS R2.9). The deck is converted to Markdown by
 * Workers AI (toMarkdown supports .pdf, .pptx, .docx, checked Nov 9) and then read like a page:
 * every fact must quote the deck. Nothing is stored.
 */
import type { PageFacts } from '../core/facts';
import { summarizePrices } from '../core/prices';
import type { AiClient } from './client';
import { extractPageFacts, type RejectedQuote } from './facts';
import { containsQuote, parseModelJson } from './json';
import type { CostMeter } from './meter';
import { extractPricesWithAi } from './prices';

export const DECK_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};
export const MAX_DECK_BYTES = 10 * 1024 * 1024;

export interface DeckFacts {
  label: 'your pitch deck';
  facts: PageFacts;
  price?: { model: ReturnType<typeof summarizePrices>['model']; entry?: ReturnType<typeof summarizePrices>['entry']; status: 'found' | 'free_only' | 'not_public'; source: { url: string; by: 'patterns' | 'ai' } };
  rejected: RejectedQuote[];
  /** First words of the deck, so the user can confirm we read the right file. */
  preview: string;
  /**
   * A short description to search for (the Dig needs an idea, and a tagline like "God's Word, at every
   * moment of the day" finds nothing). Written by the AI from a deck quote the code checked. A suggestion
   * the user edits, never a fact.
   */
  idea?: { text: string; quote: string };
}

const IDEA_SYSTEM =
  'You read a startup pitch deck. Describe what the product is in plain words, the way someone would search for it: ' +
  'product type + main feature + audience, 3 to 8 words, no brand names, no slogans (e.g. "Bible stories app for kids", ' +
  '"AI bedtime stories for children"). Also copy one exact sentence or phrase from the deck that supports it. ' +
  'Reply with JSON only: {"idea": "...", "quote": "..."}';

async function suggestIdea(text: string, ai: { client: AiClient; meter: CostMeter }): Promise<DeckFacts['idea']> {
  try {
    const res = await ai.meter.call(ai.client, 'deck_idea', { system: IDEA_SYSTEM, user: text.slice(0, 8000), maxTokens: 120 });
    const r = parseModelJson<{ idea?: string; quote?: string }>(res.text);
    const idea = r?.idea?.trim().replace(/^["“]|["”.]$/g, '');
    if (!idea || !r?.quote || idea.split(/\s+/).length > 10 || !containsQuote(text, r.quote)) return undefined;
    return { text: idea, quote: r.quote };
  } catch {
    return undefined;
  }
}

export async function deckFacts(name: string, markdown: string, ai: { client: AiClient; meter: CostMeter } | null): Promise<DeckFacts> {
  const text = markdown.replace(/\r/g, '').slice(0, 60_000);
  const firstHeading = /^#{1,3}\s+(.+)$/m.exec(text)?.[1]?.trim();
  const url = `deck:${name}`;
  const { facts, rejectedQuotes } = await extractPageFacts({ url, via: 'pitch_deck', title: firstHeading ?? name, text }, ai);
  let s = summarizePrices(text);
  let by: 'patterns' | 'ai' = 'patterns';
  if (!s.entry && ai) {
    const r = await extractPricesWithAi(text, ai.client, ai.meter);
    if (r.mentions.length) {
      const entry = [...r.mentions].sort((a, b) => a.amount - b.amount)[0];
      s = { ...s, entry, mentions: r.mentions, model: entry.period && entry.period !== 'one_time' ? 'subscription' : 'paid' };
      by = 'ai';
    }
  }
  return {
    label: 'your pitch deck',
    facts,
    price: { model: s.model, entry: s.entry, status: s.entry ? 'found' : s.model === 'free' ? 'free_only' : 'not_public', source: { url, by } },
    rejected: rejectedQuotes,
    preview: text.replace(/\s+/g, ' ').slice(0, 240),
    idea: ai ? await suggestIdea(text, ai) : undefined,
  };
}
