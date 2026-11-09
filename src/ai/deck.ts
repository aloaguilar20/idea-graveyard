/**
 * Pitch deck → the user's product facts (REQUIREMENTS R2.9). The deck is converted to Markdown by
 * Workers AI (toMarkdown supports .pdf, .pptx, .docx, checked Nov 9) and then read like a page:
 * every fact must quote the deck. Nothing is stored.
 */
import type { PageFacts } from '../core/facts';
import { summarizePrices } from '../core/prices';
import type { AiClient } from './client';
import { extractPageFacts, type RejectedQuote } from './facts';
import { deckOwnText, detectTraits, type Traits } from '../core/appTraits';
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
  price?: { model: ReturnType<typeof summarizePrices>['model']; entry?: ReturnType<typeof summarizePrices>['entry']; mentions?: ReturnType<typeof summarizePrices>['mentions']; status: 'found' | 'free_only' | 'not_public'; source: { url: string; by: 'patterns' | 'ai' } };
  rejected: RejectedQuote[];
  /** First words of the deck, so the user can confirm we read the right file. */
  preview: string;
  /**
   * A short description to search for (the Dig needs an idea, and a tagline like "God's Word, at every
   * moment of the day" finds nothing). Written by the AI from a deck quote the code checked. A suggestion
   * the user edits, never a fact.
   */
  idea?: { text: string; quote: string };
  /** Competitors the deck names, each with a checked quote: used as App Store seeds (app-niche Req 5.2). */
  competitors?: Array<{ name: string; quote: string }>;
  /** What the deck says the product is and does, without its competition and market pages. */
  traits: Traits;
}

const IDEA_SYSTEM =
  'You read a startup pitch deck. (1) Describe what the product is in plain words, the way someone would search for it: ' +
  'product type + main feature + audience, 3 to 8 words, no brand names, no slogans (e.g. "Bible stories app for kids", ' +
  '"AI bedtime stories for children"). Copy one exact phrase from the deck that supports it. ' +
  '(2) List the competitor products or apps the deck names (max 6), each with the exact phrase where it is named. ' +
  'Only names written in the deck; none if there are none. ' +
  'Reply with JSON only: {"idea": "...", "quote": "...", "competitors": [{"name": "...", "quote": "..."}]}';

async function readDeckSummary(text: string, ai: { client: AiClient; meter: CostMeter }): Promise<Pick<DeckFacts, 'idea' | 'competitors'>> {
  try {
    const res = await ai.meter.call(ai.client, 'deck_idea', { system: IDEA_SYSTEM, user: text.slice(0, 12000), maxTokens: 300 });
    const r = parseModelJson<{ idea?: string; quote?: string; competitors?: Array<{ name?: string; quote?: string }> }>(res.text);
    const ideaText = r?.idea?.trim().replace(/^["“]|["”.]$/g, '');
    const idea = ideaText && r?.quote && ideaText.split(/\s+/).length <= 10 && containsQuote(text, r.quote) ? { text: ideaText, quote: r.quote } : undefined;
    // A competitor counts only if the deck quote holds and the name is inside that quote.
    const competitors = (r?.competitors ?? [])
      .filter((c): c is { name: string; quote: string } => Boolean(c.name?.trim() && c.quote && containsQuote(text, c.quote) && containsQuote(c.quote, c.name)))
      .map((c) => ({ name: c.name.trim().slice(0, 60), quote: c.quote.slice(0, 200) }))
      .slice(0, 6);
    return { idea, competitors: competitors.length ? competitors : undefined };
  } catch {
    return {};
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
    // Plans from the deck's own pages only (its competition page lists other apps' prices).
    price: { model: s.model, entry: s.entry, mentions: summarizePrices(deckOwnText(text))
      .mentions.filter((m) => !m.perUnit && m.amount > 0 && (m.period || /lifetime|one[- ]time|one payment/i.test(m.quote)))
      .map((m) => (m.period ? m : { ...m, period: 'one_time' as const }))
      .slice(0, 4), status: s.entry ? 'found' : s.model === 'free' ? 'free_only' : 'not_public', source: { url, by } },
    rejected: rejectedQuotes,
    preview: text.replace(/\s+/g, ' ').slice(0, 240),
    traits: detectTraits(deckOwnText(text)),
    ...(ai ? await readDeckSummary(text, ai) : {}),
  };
}
