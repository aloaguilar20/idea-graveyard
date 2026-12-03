/**
 * Which search terms a dig uses, from the AI's field card and the code's Show HN counts. Pure.
 * The AI proposes; the count decides: a term with no posts finds nothing, and a term with more than
 * 1,000 brings mostly noise (Kiro dig of Nov 16: "ai coding agent", 1,676 posts, filled the field with
 * agent-tooling repos). A broad term is kept only when there are not 3 useful ones.
 */
export const MIN_USEFUL = 5;
export const MAX_USEFUL = 1000;
export const inRange = (n: number) => n >= MIN_USEFUL && n <= MAX_USEFUL;

export interface PickedTerms {
  terms: string[];
  dropped: Array<{ term: string; reason: string }>;
}

/**
 * `own`: the idea's own 3–4 word phrase, if any. `proposed`: the AI's terms, in its order. `counts`:
 * Show HN posts per term (null or missing = the count failed, kept as unknown).
 */
export function pickTerms(own: readonly string[], proposed: readonly string[], counts: Readonly<Record<string, number | null | undefined>>, max = 6): PickedTerms {
  const all = [...own, ...proposed].filter((t, i, a) => a.indexOf(t) === i);
  const n = (t: string) => counts[t];
  const dropped: PickedTerms['dropped'] = [];
  const none = all.filter((t) => n(t) === 0);
  for (const t of none) dropped.push({ term: t, reason: 'no Show HN posts' });
  const left = all.filter((t) => n(t) !== 0);
  const useful = left.filter((t) => typeof n(t) !== 'number' || inRange(n(t) as number));
  const broad = left.filter((t) => typeof n(t) === 'number' && (n(t) as number) > MAX_USEFUL);
  const tiny = left.filter((t) => typeof n(t) === 'number' && (n(t) as number) < MIN_USEFUL);
  const enough = useful.length >= 3;
  for (const t of enough ? broad : []) dropped.push({ term: t, reason: `too broad (${(n(t) as number).toLocaleString('en-US')} Show HN posts)` });
  // Kept in the AI's order; broad ones only when there are not 3 useful ones, then the very small ones last.
  const keep = [...useful, ...(enough ? [] : broad), ...tiny].slice(0, max);
  const big = all.filter((t) => keep.includes(t) && !tiny.includes(t));
  return { terms: [...big, ...tiny.filter((t) => keep.includes(t))], dropped };
}

/**
 * The domain to check for a known attempt the AI named, or its name to look up. A site is used only when it
 * is the product's own: not a platform (github.com for "GitHub Copilot"), not a subdomain of another company
 * (aws.amazon.com for "Amazon CodeWhisperer"), and the product's whole name is the domain's name (cognition.ai is not "Devin", amazon.com is not "Amazon CodeWhisperer").
 */
export function knownLookup(k: { name: string; site?: string }, isPlatform: (host: string) => boolean): string {
  const site = k.site?.toLowerCase().replace(/^www\./, '');
  if (!site) return k.name;
  const parts = site.split('.');
  const label = parts[0];
  const ownDomain = parts.length === 2 || (parts.length === 3 && parts[1].length <= 3);
  const squash = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  // The whole name must be the domain's name: "Tabnine" → tabnine.com, but "Amazon CodeWhisperer" is not amazon.com
  // (Kiro dig, Nov 23: amazon.com was checked as a coding tool).
  return !isPlatform(site) && ownDomain && label.length >= 3 && squash(k.name) === squash(label) ? site : k.name;
}
