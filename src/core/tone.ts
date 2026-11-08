/** Tone check (REQUIREMENTS R11, R22.7; property P6 and P10). */

export interface ToneViolation {
  phrase: string;
  index: number;
  reason: 'copy_language' | 'predictive_language';
}

const RULES: ReadonlyArray<{ pattern: RegExp; reason: ToneViolation['reason'] }> = [
  { pattern: /\bcop(?:y|ied|ies|ying|ycat)\b/gi, reason: 'copy_language' },
  { pattern: /\bwill (?:succeed|fail|work|win|grow)\b/gi, reason: 'predictive_language' },
  { pattern: /\bchances? of (?:success|failure|surviving|survival)\b/gi, reason: 'predictive_language' },
  { pattern: /\bprobabilit(?:y|ies)\b/gi, reason: 'predictive_language' },
  { pattern: /\bguarantee(?:s|d)?\b/gi, reason: 'predictive_language' },
  { pattern: /\blikely to (?:succeed|fail|survive|die)\b/gi, reason: 'predictive_language' },
];

export function checkTone(text: string): ToneViolation[] {
  const out: ToneViolation[] = [];
  for (const { pattern, reason } of RULES) {
    for (const m of text.matchAll(pattern)) out.push({ phrase: m[0], index: m.index ?? 0, reason });
  }
  return out.sort((a, b) => a.index - b.index);
}

export function passesTone(text: string): boolean {
  return checkTone(text).length === 0;
}
