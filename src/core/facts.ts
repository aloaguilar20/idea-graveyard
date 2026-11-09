/**
 * Page facts (REQUIREMENTS R2.4, R2.5, R22.1). Each fact carries the exact text it comes
 * from. `by` says how it was obtained; 'ai' facts are shown as opinions (🔮) when they
 * interpret rather than copy (audience).
 */

export type SocialProofKind = 'testimonials' | 'user_counts' | 'ratings' | 'logos' | 'press';

export interface Fact<T = string> {
  value: T;
  quote: string;
  by: 'patterns' | 'ai';
  /** True when the value is an interpretation of the quote, not a copy of it (R2.5). */
  opinion?: boolean;
}

export interface PageFacts {
  url: string;
  via: 'live' | 'wayback' | 'app_store_description' | 'pitch_deck';
  promise?: Fact;
  audience?: Fact;
  primaryCta?: Fact;
  socialProof: Array<Fact<SocialProofKind>>;
}

const CTA_WORDS = /^(?:start|try|get|sign ?up|join|download|create|book|request|see|install|begin|make|claim|subscribe|buy)\b/i;

/** First button-like link or button whose label starts with an action verb. */
export function findCta(html: string): Fact | undefined {
  for (const m of html.matchAll(/<(a|button)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const label = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (label.length >= 3 && label.length <= 40 && CTA_WORDS.test(label)) return { value: label, quote: label, by: 'patterns' };
  }
  return undefined;
}

const PROOF: Array<[SocialProofKind, RegExp]> = [
  ['user_counts', /\b\d[\d,.]*\s?(?:k|K|M|\+)?\+?\s+(?:happy\s+)?(?:users|parents|families|customers|teams|developers|companies|kids|children|readers|downloads|stories (?:created|generated|read))\b/],
  ['ratings', /\b[34]\.\d\s?(?:\/\s?5|out of 5|stars?|★)|★★★★|\brated\s+[34]\.\d\b/i],
  ['testimonials', /\b(?:testimonials?|what (?:our )?(?:parents|customers|users|people) (?:say|are saying)|loved by)\b/i],
  ['logos', /\b(?:trusted by|used by|as seen in|featured in)\b/i],
  ['press', /\b(?:as featured in|press|in the news)\b/i],
];

export function findSocialProof(text: string): Array<Fact<SocialProofKind>> {
  const out: Array<Fact<SocialProofKind>> = [];
  for (const [kind, re] of PROOF) {
    const m = re.exec(text);
    if (!m) continue;
    const start = Math.max(0, m.index - 30);
    out.push({ value: kind, quote: text.slice(start, m.index + m[0].length + 30).trim(), by: 'patterns' });
  }
  return out;
}
