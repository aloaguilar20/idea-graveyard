/**
 * The field card (R1.2): before a dig, the AI says what kind of product this is, which kinds of products a
 * buyer would weigh against it, and how people described such products on Hacker News and GitHub over the
 * years. The research knowledge comes from the tool, not from the user. Everything here is an opinion (🔮):
 * the code counts every term on Show HN before using it, and nothing here decides a status or a count.
 */
import type { AiClient } from './client';
import { parseModelJson } from './json';
import { BudgetExceeded, type CostMeter } from './meter';

export interface FieldTerm {
  term: string;
  /** When people used these words, e.g. "2014–2019". */
  era?: string;
}

/** A product the AI knows tried this, alive or closed. The code checks it like a competitor you named. */
export interface KnownAttempt {
  name: string;
  /** Its domain, if the AI gives one ("kite.com"). Checked by DNS, HTTP and Wayback like any site. */
  site?: string;
}

export interface FieldCard {
  /** What the product is, in a few words. */
  what?: string;
  /** Who buys or uses it. */
  buyer?: string;
  /** Kinds of products a buyer would consider instead ("AI code completion plugins"). */
  alternatives: string[];
  terms: FieldTerm[];
  /** Products the AI knows tried this kind of product, including ones that closed. Kept out of the rate. */
  known: KnownAttempt[];
  by: 'ai';
}

const SYSTEM = `You are a market researcher. Given a product idea, and sometimes text from the product's own site, describe its field so a search can find everyone who tried it, past and present.
Answer ONLY with JSON:
{"what":"what the product is, max 15 words",
 "buyer":"who buys or uses it, max 10 words",
 "alternatives":["a kind of product a buyer would pick instead for the same job, max 8 words"],
 "terms":[{"term":"2 to 4 words people used to describe this kind of product","era":"years when the words were common, e.g. 2014-2019"}],
 "known":[{"name":"a product that tried this","site":"its domain, e.g. example.com, or empty if unsure"}]}
Rules:
- Up to 5 alternatives: products a buyer of this one would seriously consider for the same job, not broad categories (not "traditional tools" or "low-code platforms" unless a buyer really weighs them).
- Up to 6 terms: generic product words as people wrote them in launch posts and repository descriptions, never brand names, never slogans. Prefer specific wording a few dozen to a few hundred launch posts would use, not one so broad it matches thousands. If products of this kind existed before 2020, at least 2 terms must be the words those older products used when they launched (what is now "AI meeting notes" was earlier "meeting transcription").
- Up to 8 known: real products you know tried this. Half of them should be ones that shut down, were discontinued or were acquired, if you know such cases, because a graveyard needs the dead as much as the living. Only names you are sure of; leave "site" empty when unsure of the domain.
Never say a product will succeed or fail.`;

const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** Keeps only usable terms: 2 to 4 words, letters and digits, no duplicates. */
export function checkFieldTerms(raw: ReadonlyArray<{ term?: unknown; era?: unknown }>, max = 6): FieldTerm[] {
  const out: FieldTerm[] = [];
  for (const r of raw) {
    const term = clean(r.term, 60).toLowerCase().replace(/[^\p{L}\p{N}\s+#.-]/gu, '').trim();
    const n = term.split(/\s+/).filter(Boolean).length;
    if (n < 2 || n > 4 || out.some((x) => x.term === term)) continue;
    out.push({ term, era: clean(r.era, 20) || undefined });
    if (out.length >= max) break;
  }
  return out;
}

export async function proposeField(idea: string, pageText: string | undefined, client: AiClient | null, meter: CostMeter): Promise<{ card?: FieldCard; error?: string }> {
  if (!client) return { error: 'AI not configured' };
  try {
    const res = await meter.call(client, 'field', {
      system: SYSTEM,
      user: `Idea: ${idea}${pageText ? `\n\nText from the product's site:\n${pageText.slice(0, 3000)}` : ''}`,
      maxTokens: 600,
    });
    const j = parseModelJson<{ what?: unknown; buyer?: unknown; alternatives?: unknown[]; terms?: Array<{ term?: unknown; era?: unknown }>; known?: Array<{ name?: unknown; site?: unknown }> }>(res.text);
    if (!j) return { error: 'AI answer could not be read' };
    const terms = checkFieldTerms(Array.isArray(j.terms) ? j.terms : []);
    if (!terms.length) return { error: 'AI proposed no usable terms' };
    const alternatives = (Array.isArray(j.alternatives) ? j.alternatives : []).map((a) => clean(a, 80)).filter(Boolean).slice(0, 5);
    return { card: { what: clean(j.what, 120) || undefined, buyer: clean(j.buyer, 80) || undefined, alternatives, terms, known: checkKnown(Array.isArray(j.known) ? j.known : []), by: 'ai' } };
  } catch (e) {
    return { error: e instanceof BudgetExceeded ? 'AI budget reached' : (e as Error).message.slice(0, 120) };
  }
}

/** Names the AI gave: a plain domain is kept only if it looks like one; at most 8, no duplicates. */
export function checkKnown(raw: ReadonlyArray<{ name?: unknown; site?: unknown }>, max = 8): KnownAttempt[] {
  const out: KnownAttempt[] = [];
  for (const r of raw) {
    const name = clean(r.name, 60);
    if (name.length < 2 || out.some((x) => x.name.toLowerCase() === name.toLowerCase())) continue;
    const site = clean(r.site, 100).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    out.push({ name, site: /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(site) ? site : undefined });
    if (out.length >= max) break;
  }
  return out;
}

const REFINE = `You replace search terms that did not work. Each bad term is listed with how many Hacker News "Show HN" launch posts it matches. A good term matches roughly 10 to 400. Too broad: give narrower wording for the same kind of product. Too few: give the wording people actually used.
Answer ONLY with JSON: {"terms":[{"term":"2 to 4 words","era":"e.g. 2014-2019"}]}. Generic product words only, no brand names. Never say a product will succeed or fail.`;

/** One more call for terms whose Show HN count is out of range (the code decides the range). */
export async function refineTerms(idea: string, bad: ReadonlyArray<{ term: string; showHn: number }>, client: AiClient | null, meter: CostMeter): Promise<FieldTerm[]> {
  if (!client || !bad.length) return [];
  try {
    const res = await meter.call(client, 'field_refine', { system: REFINE, user: `Idea: ${idea}\nBad terms:\n${bad.map((b) => `- "${b.term}": ${b.showHn} posts`).join('\n')}`, maxTokens: 300 });
    const j = parseModelJson<{ terms?: Array<{ term?: unknown; era?: unknown }> }>(res.text);
    return checkFieldTerms(Array.isArray(j?.terms) ? j!.terms : [], bad.length + 1);
  } catch {
    return [];
  }
}

const CLOSED = `You are a market historian. Answer ONLY with JSON: {"closed":[{"name":"product name only","site":"its domain, or empty if unsure"}]}.
Products of the given kind, or the earlier kinds that did the same job, that shut down, were discontinued or were acquired. Only real products you are sure of, up to 8. Never say a product will succeed or fail.`;

/**
 * A second, narrow question for the dead: asked together with the living, the model names mostly survivors
 * (Kiro, Nov 16: 0 closed of 8). It still gets some wrong (it named Sublime Text); every name is checked by
 * the status rules, and none of them counts in the rate.
 */
export async function proposeClosed(idea: string, what: string | undefined, client: AiClient | null, meter: CostMeter): Promise<KnownAttempt[]> {
  if (!client) return [];
  try {
    const res = await meter.call(client, 'field_closed', { system: CLOSED, user: `Kind of product: ${what ?? idea}`, maxTokens: 400 });
    const j = parseModelJson<{ closed?: Array<{ name?: unknown; site?: unknown }> }>(res.text);
    const raw = (Array.isArray(j?.closed) ? j!.closed : []).map((x) => ({ ...x, name: typeof x.name === 'string' ? x.name.replace(/\s*\(.*?\)\s*/g, ' ').trim() : x.name }));
    return checkKnown(raw);
  } catch {
    return [];
  }
}
