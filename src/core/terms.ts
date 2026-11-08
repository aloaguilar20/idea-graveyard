/**
 * Deterministic search terms from an idea (REQUIREMENTS R1.2, phase-1 version without AI).
 * Show HN search requires every word of a query, so short, specific terms work best
 * (validation: "bible stories kids" → 0 results, "bedtime stories" → 39).
 */

const STOPWORDS = new Set(
  (
    'a an the and or but for of to in on at by with from into about as is are be been being this that these those ' +
    'it its my your our their his her we you they i me us them app apps tool tools platform service website site ' +
    'web online based using use new best simple easy free make makes making help helps who what which way ways ' +
    'like than then so very just more most any all some can could should would will one'
  ).split(' '),
);

const KEEP_SHORT = new Set(['ai', 'ar', 'vr', 'ml', 'ios', 'api', 'crm', 'seo', 'b2b', 'llm', 'gpt']);

function words(idea: string): string[] {
  return idea
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/[\s-]+/)
    .filter(Boolean);
}

const isContent = (w: string) => !STOPWORDS.has(w) && (w.length > 2 || KEEP_SHORT.has(w));

export function proposeTerms(idea: string, max = 6): string[] {
  const ws = words(idea);
  const phrases: string[] = [];
  for (let i = 0; i < ws.length - 1; i++) {
    if (isContent(ws[i]) && isContent(ws[i + 1])) phrases.push(`${ws[i]} ${ws[i + 1]}`);
  }
  // Single words: longer first, generic 2-letter words like "ai" last.
  const singles = ws.filter(isContent).sort((a, b) => b.length - a.length);
  const out: string[] = [];
  for (const t of [...phrases, ...singles]) {
    if (out.length >= max) break;
    if (!out.includes(t)) out.push(t);
  }
  return out.length >= 3 || ws.length === 0 ? out : out.concat(ws.filter((w) => !out.includes(w))).slice(0, Math.max(out.length, 3));
}
