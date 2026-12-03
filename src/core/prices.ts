/**
 * Deterministic price extraction (REQUIREMENTS R22.1, R22.1a, R22.1b step 1–3).
 * The AI step (R22.1b.4) comes later and must return the same shape with a quote.
 */

export type Period = 'week' | 'month' | 'year' | 'one_time';
export type PricingModel = 'free' | 'freemium' | 'free_trial' | 'paid' | 'subscription' | 'in_app_purchases' | 'unknown';

export interface PriceMention {
  amount: number;
  /** "$0.50 / story": priced per unit, not a plan. */
  perUnit?: boolean;
  /** "$49 / year · $4.08 / month": a per-month figure of a plan billed yearly. Not a monthly plan. */
  billedYearly?: boolean;
  currency: 'USD' | 'EUR' | 'GBP';
  period?: Period;
  /** Exact surrounding text, so the price can be checked against its source. */
  quote: string;
}

export interface PriceSummary {
  model: PricingModel;
  /** Lowest non-zero price. */
  entry?: PriceMention;
  mentions: PriceMention[];
  freeSignal: boolean;
  trialSignal: boolean;
}

const ENTITIES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&#36;': '$', '&euro;': '€', '&pound;': '£', '&#8364;': '€', '&quot;': '"', '&#39;': "'" };

export function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[#a-z0-9]+;/gi, (e) => ENTITIES[e.toLowerCase()] ?? ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SYMBOL: Record<string, PriceMention['currency']> = { $: 'USD', '€': 'EUR', '£': 'GBP', usd: 'USD', eur: 'EUR', gbp: 'GBP' };

// "$9.99", "$ 12.99", "€9", "USD 9", "9,99 €", "9.99 EUR". Amount captured in group "a".
const AMOUNT = String.raw`\d{1,3}(?:,\d{3})+(?!\d)|\d{1,4}(?:\s?[.,]\s?\d{2})?(?!\d)`;
const PRICE = new RegExp(
  String.raw`(?:(?<s1>[$€£])\s?(?<a1>${AMOUNT})|(?<c1>USD|EUR|GBP)\s?(?<a2>${AMOUNT})|(?<a3>${AMOUNT})\s?(?<s2>€|EUR|USD|GBP)(?![a-z]))`,
  'gi',
);
const PERIOD: Array<[RegExp, Period]> = [
  [/^\s*(?:\/|per|a|an|every)?\s*(?:week|wk)\b/i, 'week'],
  // Single letters only after a slash: "$9/m", "$90/y". Spanish "y" is "and" ("$40 y $70 al año", biblicuentos.com).
  [/^\s*(?:(?:\/|per|a|an|every)?\s*(?:mo|month|monthly)\b|\/\s*m\b)/i, 'month'],
  [/^\s*(?:(?:\/|per|a|an|every)?\s*(?:yr|year|yearly|annually|annual)\b|\/\s*y\b)/i, 'year'],
  [/^\s*(?:\/|,)?\s*(?:only\s+)?(?:one[- ]time|lifetime|once)\b/i, 'one_time'],
  // Spanish and Portuguese: "$4.99 al mes", "R$ 9,90 por mês", "$19.99 al año", "$49 un solo pago".
  [/^\s*(?:\/|al|a la|por|ao|a)?\s*(?:semana)\b/i, 'week'],
  [/^\s*(?:\/|al|por|ao)?\s*(?:mes|mês|mensual(?:es)?|mensal)(?![a-zñ])/i, 'month'],
  [/^\s*(?:\/|al|por|ao)?\s*(?:año|ano|anual(?:es)?)(?![a-zñ])/i, 'year'],
  [/^\s*(?:,)?\s*(?:un solo pago|una sola vez|pago único|de por vida|pagamento único|uma vez)(?![a-zñ])/i, 'one_time'],
];
// "Other apps charge between $40 and $70 a year": prices of others, said on the page to compare.
const OTHERS = /\b(?:other apps|others charge|competitors?|otras apps|otras aplicaciones|la competencia|outros apps|outros aplicativos)\b[^.!?]*$/i;
// "per user / month": allow a short qualifier before the period.
const QUALIFIER = /^\s*(?:\/|per)\s*(?:user|seat|member|site|editor)\s*/i;
// "$4.95 USD/month": a currency code between the amount and the period.
const CODE = /^\s*(?:USD|EUR|GBP|US)\b/i;
// "$0.50 / story": a per-unit price, not a plan.
const PER_UNIT = /^\s*(?:\/|per|a|each)\s*(?:story|stories|credit|coin|book|image|video|page|request|message|call|sms|download)s?\b/i;
// Words that make a price without a period still look like a price (and not money inside content).
const PRICE_CONTEXT = /\b(?:pric|plan|premium|pro\b|subscri|buy|purchase|lifetime|one[- ]time|pay|trial|unlock|upgrade|billed|tier|starter|basic|family|license|annual|monthly|year|month|week|precio|preço|suscrip|assinatura|pago|mensual|anual|prueba|de por vida)/i;

function periodAfter(rest: string): Period | undefined {
  const s = rest.replace(CODE, '').replace(QUALIFIER, ' / ');
  for (const [re, p] of PERIOD) if (re.test(s)) return p;
  if (/^\s*(?:billed|paid)\s+(?:annually|yearly)/i.test(s)) return 'year';
  if (/^\s*(?:billed|paid)\s+monthly/i.test(s)) return 'month';
  return undefined;
}

function parseAmount(raw: string): number {
  const r = raw.replace(/\s/g, '');
  if (/^\d{1,3}(?:,\d{3})+$/.test(r)) return Number(r.replace(/,/g, '')); // "1,044"
  return Number(r.replace(',', '.')); // "9,99" (EU decimal) or "9.99"
}

export function extractPrices(text: string, maxMentions = 20): PriceMention[] {
  const out: PriceMention[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(PRICE)) {
    const g = m.groups ?? {};
    const rawAmount = g.a1 ?? g.a2 ?? g.a3;
    const cur = (g.s1 ?? g.c1 ?? g.s2 ?? '').toLowerCase();
    const currency = SYMBOL[cur];
    if (!rawAmount || !currency) continue;
    const amount = parseAmount(rawAmount);
    if (!Number.isFinite(amount) || amount > 5000) continue;
    if (OTHERS.test(text.slice(Math.max(0, (m.index ?? 0) - 120), m.index))) continue;
    const end = (m.index ?? 0) + m[0].length;
    const after = text.slice(end, end + 30);
    const period = periodAfter(after);
    const perUnit = !period && PER_UNIT.test(after.replace(CODE, ''));
    const start = Math.max(0, (m.index ?? 0) - 40);
    const quote = text.slice(start, end + 30).trim();
    // Without a period, a price needs pricing words nearby; "$16" inside a story is not a price.
    if (!period && !perUnit && amount > 0 && !PRICE_CONTEXT.test(quote)) continue;
    const key = `${amount}|${currency}|${period ?? ''}|${perUnit}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(perUnit ? { amount, currency, perUnit, quote } : { amount, currency, period, quote });
    if (out.length >= maxMentions) break;
  }
  // A per-month figure next to a yearly price that is 12× it is the same plan, billed yearly
  // (oscarstories.com: "$49 / year $4.08 / month"). Review of Nov 9.
  for (const m of out) {
    if (m.period !== 'month') continue;
    const yearly = out.find((y) => y.period === 'year' && y.currency === m.currency && Math.abs(y.amount / 12 - m.amount) <= 0.02 && (y.quote.includes(m.quote.slice(30, 50)) || m.quote.includes(String(y.amount))));
    if (yearly) m.billedYearly = true;
  }
  return out;
}

const FREE = /\b(?:free (?:plan|tier|forever|version|account)|start (?:for )?free|get started (?:for )?free|always free|\$0\b|gratis para siempre|gratis para empezar|empiecen gratis|empieza gratis|grátis para sempre|plan gratuito|versión gratuita)/i;
const TRIAL = /\b(?:free trial|\d+[- ]days? (?:free )?trial|\d+[- ]days? free|try (?:it )?(?:for )?free|prueba gratis|prueba gratuita|teste grátis|\d+ días? (?:de prueba )?gratis|\d+ dias? grátis)/i;

export function summarizePrices(text: string, opts: { appDownloadPrice?: number; inAppMentioned?: boolean } = {}): PriceSummary {
  const mentions = extractPrices(text);
  const paid = mentions.filter((m) => m.amount > 0 && !m.perUnit);
  // The entry is a real plan: skip per-month figures of yearly plans when the yearly price is there.
  const plans = paid.filter((m) => !m.billedYearly);
  const freeSignal = FREE.test(text) || mentions.some((m) => m.amount === 0) || opts.appDownloadPrice === 0;
  const trialSignal = TRIAL.test(text);
  const isRecurring = (m: PriceMention) => m.period === 'week' || m.period === 'month' || m.period === 'year';
  const recurring = plans.some(isRecurring);
  // Entry price: the cheapest plan; recurring plans win over one-off amounts when both exist.
  const monthlyFirst = (a: PriceMention, b: PriceMention) => Number(a.period !== 'month') - Number(b.period !== 'month') || a.amount - b.amount;
  const entry = [...(recurring ? plans.filter(isRecurring) : plans)].sort(monthlyFirst)[0];

  let model: PricingModel = 'unknown';
  if (opts.appDownloadPrice === 0 && paid.length === 0) model = opts.inAppMentioned || /\bin-app (?:purchase|subscription)s?\b|\bsubscription\b/i.test(text) ? 'in_app_purchases' : 'unknown';
  else if (opts.appDownloadPrice !== undefined && opts.appDownloadPrice > 0 && paid.length === 0) model = 'paid';
  else if (paid.length === 0 && freeSignal) model = 'free';
  // A listed $0 plan ("KIRO FREE $0 per month") is a free tier, even if the page also talks about trial
  // credits (regression: kiro.dev read as a free trial, Nov 14).
  else if (paid.length && mentions.some((m) => m.amount === 0 && m.period)) model = 'freemium';
  // A trial in front of any paid plan is a free trial, recurring or not (kidtalesai.com: "$89 3 day free trial").
  else if (trialSignal && paid.length) model = 'free_trial';
  else if (freeSignal && paid.length) model = 'freemium';
  else if (recurring) model = 'subscription';
  else if (paid.length) model = 'paid';
  return { model, entry, mentions, freeSignal, trialSignal };
}
