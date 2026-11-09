/**
 * Pitch deck → the user's product facts (REQUIREMENTS R2.9). The deck is converted to Markdown by
 * Workers AI (toMarkdown supports .pdf, .pptx, .docx, checked Nov 9) and then read like a page:
 * every fact must quote the deck. Nothing is stored.
 */
import type { PageFacts } from '../core/facts';
import { summarizePrices } from '../core/prices';
import type { AiClient } from './client';
import { extractPageFacts, type RejectedQuote } from './facts';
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
  };
}
