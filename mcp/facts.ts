/**
 * Every tool answer is a list of facts the agent can cite. A fact has a stable id, the source, the
 * date it was read and a link; the agent writes [id] next to each claim (skills/*.md say so).
 */
export interface Fact {
  id: string;
  source: string;
  date: string;
  url?: string;
  [key: string]: unknown;
}

export interface ToolAnswer {
  /** One line the agent can lead with. Observation language, never a prediction. */
  summary: string;
  facts: Fact[];
  /** What this answer did not cover. */
  limits?: string[];
}

export const CITE_HINT = 'Cite facts as [id]. Numbers come only from facts; say "🔮" before anything that is your reading.';

/** MCP text content, compact JSON: agents read it well and it stays small. */
export function answer(a: ToolAnswer) {
  return { content: [{ type: 'text' as const, text: JSON.stringify({ ...a, how_to_cite: CITE_HINT }) }] };
}

export function fail(message: string) {
  return { isError: true, content: [{ type: 'text' as const, text: message }] };
}
