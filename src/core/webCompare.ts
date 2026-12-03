/**
 * "Where you stand" for products that are not apps (UX_UI 2.5): your page next to the living products of the
 * same idea and the alternatives a buyer weighs, claim by claim, from what we read on each page. Pure.
 * Every cell is a quote with its link or "no data"; counts are of products with data for that claim.
 */
import type { PageFacts } from './facts';
import type { PriceMention, PricingModel } from './prices';
import type { Move } from './benchmark';

export type WebClaim = 'public_price' | 'free_entry' | 'free_trial' | 'try_cta' | 'social_proof';
export const WEB_CLAIM_LABEL: Record<WebClaim, string> = {
  public_price: 'Shows a price',
  free_entry: 'Free way in (free plan or trial)',
  free_trial: 'Free trial',
  try_cta: 'Main button invites a free try',
  social_proof: 'Social proof (users, logos, quotes)',
};
export const WEB_CLAIMS = Object.keys(WEB_CLAIM_LABEL) as WebClaim[];

export interface WebCell {
  value: boolean;
  /** The words it comes from, and where. */
  quote?: string;
  /** When there are no words to quote: what it was read from, e.g. "pricing model: freemium". */
  note?: string;
  url?: string;
}

export interface WebRow {
  id: string;
  name: string;
  url: string;
  /** "same idea" or a 🔮 alternative a buyer weighs. */
  kind: 'same_idea' | 'alternative' | 'you';
  named?: boolean;
  promise?: { quote: string; url: string };
  price?: { entry?: PriceMention; model: PricingModel; url?: string };
  cells: Partial<Record<WebClaim, WebCell>>;
}

export interface WebCompare {
  you?: WebRow;
  rows: WebRow[];
  claims: Array<{ key: WebClaim; label: string; have: number; of: number; you?: boolean }>;
  /** Claims most of them make (at least 3, and at least half of those with data) that your page does not. */
  gaps: WebClaim[];
}

interface Input {
  id: string;
  name: string;
  url: string;
  kind: 'same_idea' | 'alternative';
  named?: boolean;
  facts?: PageFacts;
  price?: { entry?: PriceMention; model: PricingModel; url?: string };
}

const FREE_MODELS: ReadonlySet<PricingModel> = new Set(['free', 'freemium', 'free_trial']);
const TRY = /\bfree\b|\btry\b|\btrial\b|\bget started\b/i;
const TRIAL = /\btrial\b|\b\d+[- ]days? free\b/i;

function cellsOf(facts?: PageFacts, price?: Input['price']): WebRow['cells'] {
  const c: WebRow['cells'] = {};
  if (price && price.model !== 'unknown') {
    c.public_price = { value: Boolean(price.entry), quote: price.entry?.quote, url: price.url };
    const note = `pricing model: ${price.model.replace('_', ' ')}`;
    c.free_entry = { value: FREE_MODELS.has(price.model), note, url: price.url };
    c.free_trial = { value: price.model === 'free_trial' || Boolean(facts?.primaryCta && TRIAL.test(facts.primaryCta.value)), note, url: price.url };
  } else if (price?.entry) c.public_price = { value: true, quote: price.entry.quote, url: price.url };
  if (facts?.primaryCta) c.try_cta = { value: TRY.test(facts.primaryCta.value), quote: facts.primaryCta.quote, url: facts.url };
  if (facts) c.social_proof = { value: facts.socialProof.length > 0, quote: facts.socialProof[0]?.quote, url: facts.url };
  return c;
}

export function buildWebCompare(input: { peers: readonly Input[]; you?: { url: string; facts?: PageFacts; price?: Input['price'] } }, max = 12): WebCompare | undefined {
  const rows: WebRow[] = input.peers
    .map((p) => ({ id: p.id, name: p.name, url: p.url, kind: p.kind, named: p.named, promise: p.facts?.promise ? { quote: p.facts.promise.quote, url: p.facts.url } : undefined, price: p.price, cells: cellsOf(p.facts, p.price) }))
    .filter((r) => Object.keys(r.cells).length > 0)
    .sort((a, b) => Number(Boolean(b.named)) - Number(Boolean(a.named)) || Number(b.kind === 'same_idea') - Number(a.kind === 'same_idea') || Object.keys(b.cells).length - Object.keys(a.cells).length || a.id.localeCompare(b.id))
    .slice(0, max);
  if (!rows.length) return undefined;
  const y = input.you;
  const you: WebRow | undefined = y ? { id: 'you', name: 'Your page', url: y.url, kind: 'you', promise: y.facts?.promise ? { quote: y.facts.promise.quote, url: y.facts.url } : undefined, price: y.price, cells: cellsOf(y.facts, y.price) } : undefined;
  const claims = WEB_CLAIMS.map((key) => {
    const withData = rows.filter((r) => r.cells[key]);
    return { key, label: WEB_CLAIM_LABEL[key], have: withData.filter((r) => r.cells[key]!.value).length, of: withData.length, you: you?.cells[key]?.value };
  });
  const gaps = you ? claims.filter((c) => c.you === false && c.have >= 3 && c.have * 2 >= c.of).map((c) => c.key) : [];
  return { you, rows, claims, gaps };
}

const COPY: Partial<Record<WebClaim, { title: string; how: string; measure: string; effort: 'S' | 'M' }>> = {
  free_trial: { title: 'Test a free trial of your paid plan', how: 'Offer the paid plan free for 7 or 14 days to new sign-ups, card not required; keep the free plan as it is.', measure: 'Paid conversions per 100 trial starts, and how many stay after the first bill. Decide after 6 weeks.', effort: 'M' },
  free_entry: { title: 'Test a free way in', how: 'Add a free plan or a short trial for new sign-ups; change nothing else.', measure: 'Sign-ups per 100 visitors and paid conversions after 4 weeks, against the 4 weeks before.', effort: 'M' },
  public_price: { title: 'Put a price on your page', how: 'Show your entry plan and its price on the home or a pricing page.', measure: 'Sign-ups per 100 visitors over 4 weeks, against the 4 weeks before.', effort: 'S' },
  try_cta: { title: 'Make the main button an invitation to try it free', how: 'Change only the main button to a free try ("Try it free"), keeping the page the same.', measure: 'Clicks and sign-ups per 100 visitors for 2 weeks.', effort: 'S' },
  social_proof: { title: 'Add proof to your page', how: 'Add one line of proof you can back: a user count, logos you may use, or a quote with a name.', measure: 'Sign-ups per 100 visitors for 4 weeks, against the 4 weeks before.', effort: 'S' },
};

/**
 * Where-you-stand gaps as moves (evidence rule 9): each one counts the products that make the claim, links
 * each one with its own words, and says your page does not. The count is the one shown in the chapter.
 */
export function webMoves(w: WebCompare): Move[] {
  return w.gaps.flatMap((key): Move[] => {
    const copy = COPY[key];
    const claim = w.claims.find((c) => c.key === key);
    if (!copy || !claim) return [];
    const rows = w.rows.filter((r) => r.cells[key]?.value);
    return [{
      id: `web_${key}`,
      horizon: copy.effort === 'S' ? 'this_week' : 'next',
      title: copy.title,
      why: `${claim.have} of ${claim.of} products still running with data say it on their pages (${rows.map((r) => r.name).join(', ')}); your page does not.`,
      howToTest: copy.how,
      measure: copy.measure,
      effort: copy.effort,
      strength: 'gap',
      you: { status: 'no', note: `Your page: no ${WEB_CLAIM_LABEL[key].toLowerCase()}.` },
      supporters: rows.map((r) => ({ peerId: r.id, url: r.cells[key]!.url ?? r.url, note: r.cells[key]!.quote ?? r.cells[key]!.note ?? WEB_CLAIM_LABEL[key] })),
    }];
  });
}
