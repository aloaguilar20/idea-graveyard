import type { Relevance } from '../core/types';
import type { AiClient } from './client';
import { parseModelJson } from './json';
import { BudgetExceeded, type CostMeter } from './meter';

export interface RelevanceInput {
  id: string;
  /** Why it matched: Show HN title, repo description or app name. */
  text: string;
  matchedTerms: readonly string[];
}

export interface RelevanceVerdict {
  relevance: Relevance;
  reason: string;
  by: 'ai' | 'terms';
}

const SYSTEM = `You classify products against an idea. For each product decide:
- "same_idea": it tries to solve the same problem for the same kind of user.
- "adjacent": related market or audience, but a different product.
- "unrelated": the match is only a shared word (for example "story bible" for novelists vs. Bible stories for kids).
Answer ONLY with JSON: {"items":[{"id":"...","relevance":"same_idea|adjacent|unrelated","reason":"max 12 words"}]}.
Use only the text given. Never say a product will succeed or fail.`;

const VALID: ReadonlySet<string> = new Set(['same_idea', 'adjacent', 'unrelated']);

/** R3.7 fallback without AI: same idea if it matched at least 2 search terms. */
export function relevanceByTerms(items: readonly RelevanceInput[]): Map<string, RelevanceVerdict> {
  return new Map(
    items.map((i) => [
      i.id,
      i.matchedTerms.length >= 2
        ? { relevance: 'same_idea', reason: `Matched ${i.matchedTerms.length} search terms`, by: 'terms' }
        : { relevance: 'adjacent', reason: 'Matched 1 search term', by: 'terms' },
    ]),
  );
}

/**
 * R3.6–R3.8: one model call for all peers. Anything the model omits or garbles falls
 * back to the term rule, so every peer always gets a verdict.
 */
export async function classifyRelevance(
  idea: string,
  items: readonly RelevanceInput[],
  client: AiClient | null,
  meter: CostMeter,
): Promise<{ verdicts: Map<string, RelevanceVerdict>; usedAi: boolean; error?: string }> {
  const fallback = relevanceByTerms(items);
  if (!client || items.length === 0) return { verdicts: fallback, usedAi: false, error: client ? undefined : 'AI not configured' };
  const list = items.map((i) => `- id: ${i.id}\n  text: ${i.text.replace(/\s+/g, ' ').slice(0, 160)}`).join('\n');
  try {
    const res = await meter.call(client, 'relevance', {
      system: SYSTEM,
      user: `Idea: ${idea}\n\nProducts:\n${list}`,
      maxTokens: Math.min(4000, 200 + items.length * 40),
    });
    const parsed = parseModelJson<{ items?: Array<{ id?: string; relevance?: string; reason?: string }> }>(res.text);
    const verdicts = new Map(fallback);
    let used = 0;
    for (const it of parsed?.items ?? []) {
      if (!it.id || !verdicts.has(it.id) || !it.relevance || !VALID.has(it.relevance)) continue;
      verdicts.set(it.id, { relevance: it.relevance as Relevance, reason: (it.reason ?? '').slice(0, 120), by: 'ai' });
      used++;
    }
    return { verdicts, usedAi: used > 0, error: used === 0 ? 'AI answer could not be read' : undefined };
  } catch (e) {
    return { verdicts: fallback, usedAi: false, error: e instanceof BudgetExceeded ? 'AI budget reached' : (e as Error).message.slice(0, 120) };
  }
}
