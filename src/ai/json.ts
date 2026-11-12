/** Models wrap JSON in prose or code fences. Pull out the first JSON object or array and parse it. */
export function parseModelJson<T>(text: string): T | null {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  let candidate = fenced ? fenced[1] : text;
  const start = candidate.search(/[[{]/);
  if (start < 0) return null;
  const open = candidate[start];
  const close = open === '{' ? '}' : ']';
  let depth = 0;
  let inStr = false;
  for (let i = start; i < candidate.length; i++) {
    const ch = candidate[i];
    if (inStr) {
      if (ch === '\\') i++;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === open) depth++;
    else if (open === '{' && ch === '}' && depth === 1 && /^\s*,\s*"/.test(candidate.slice(i + 1))) {
      // Gemma closed the object too early and kept writing keys ({"a":1}}, "b":2}): biblicuentos.com, Nov 11.
      // Drop the stray brace and keep reading.
      candidate = candidate.slice(0, i) + candidate.slice(i + 1);
      i--;
    } else if (ch === close && --depth === 0) {
      try {
        return JSON.parse(candidate.slice(start, i + 1)) as T;
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** Whitespace- and case-insensitive containment, for checking quotes against source text. */
export function containsQuote(source: string, quote: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  const q = norm(quote);
  return q.length >= 4 && norm(source).includes(q);
}
