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

/** Words that name who the product is for. They narrow a topic; alone they match everything ("kids": 919 Show HN posts). */
const AUDIENCE = new Set(['kids', 'kid', 'children', 'child', 'toddlers', 'toddler', 'family', 'families', 'parents', 'teens', 'teenagers', 'students', 'babies', 'preschoolers']);
const MODIFIERS = new Set(['personal', 'custom', 'smart', 'daily', 'digital', 'mobile', 'private', 'faithful', 'modern', 'short', 'little', 'kid-friendly']);
const KIDLIKE = new Set(['kids', 'kid', 'children', 'child', 'toddlers', 'toddler', 'babies', 'preschoolers']);

function topicAndAudience(idea: string) {
  const content = words(idea).filter(isContent);
  const audience = content.find((w) => AUDIENCE.has(w));
  const topic = content.filter((w) => !AUDIENCE.has(w));
  // "ai" describes how, not what: "AI bedtime stories" is searched as "bedtime stories" in stores.
  const core = topic.filter((w) => w !== 'ai');
  return { content, audience, topic, core: core.length ? core : topic };
}

export function proposeTerms(idea: string, max = 6): string[] {
  const ws = words(idea);
  const phrases: string[] = [];
  for (let i = 0; i < ws.length - 1; i++) {
    if (isContent(ws[i]) && isContent(ws[i + 1])) phrases.push(`${ws[i]} ${ws[i + 1]}`);
  }
  const { audience, core } = topicAndAudience(idea);
  const head = core.find((w) => !MODIFIERS.has(w) && !/(?:ed|ful|ly|ive)$/.test(w));
  if (audience && head) phrases.push(`${audience} ${head}`);
  const out: string[] = [];
  const add = (t: string) => out.length < max && !out.includes(t) && out.push(t);
  // The idea's own phrase first, when it is 3 or 4 words in a row: "AI code editor" is searched as one
  // term, not split into "ai code" (6,956 Show HN posts) and "code editor" (regression: Kiro dig, Nov 14).
  let run: string[] = [];
  let best: string[] = [];
  for (const w of [...ws, '']) {
    if (w && isContent(w)) run.push(w);
    else {
      if (run.length > best.length) best = run;
      run = [];
    }
  }
  if (best.length >= 3 && best.length <= 4) add(best.join(' '));
  phrases.forEach(add);
  // Single words only when phrases are not enough: each one alone is too broad
  // (live run of Nov 9: "stories", "bible" and "kids" were all flagged). Longer first.
  if (out.length < 2) {
    ws.filter(isContent)
      .sort((a, b) => b.length - a.length)
      .forEach(add);
  }
  return out.length >= 2 || ws.length === 0 ? out : out.concat(ws.filter((w) => !out.includes(w))).slice(0, Math.max(out.length, 2));
}

/**
 * Stems an app's name or description must contain to be judged at all (app-niche Req 1.4): the
 * head word of the topic, accent-insensitive ("bibl" matches Bible, Biblia, Bíblia).
 */
export function topicStems(idea: string): string[] {
  const { core } = topicAndAudience(idea);
  const head = core.find((w) => !MODIFIERS.has(w) && !/(?:ed|ful|ly|ive)$/.test(w)) ?? core[0];
  if (!head) return [];
  return [head.length > 5 ? head.slice(0, -2) : head.slice(0, 4)];
}

/**
 * When the idea names an audience, a listing that never mentions it is not the same idea
 * ("Bible - Daily Bible Verse KJV", 498k ratings, was judged same idea for "Bible stories for kids", Nov 9).
 * Accent-insensitive, English, Spanish and Portuguese.
 */
export function audienceTest(idea: string): ((text: string) => boolean) | undefined {
  const { audience } = topicAndAudience(idea);
  if (!audience) return undefined;
  const re = KIDLIKE.has(audience)
    ? /\b(?:kids?|child(?:ren)?|toddlers?|preschool\w*|famil(?:y|ies)|bedtime|ninos?|ninas?|infantil|criancas?|familia|bebes?|babies)\b/
    : new RegExp(`\\b${audience.replace(/s$/, '')}s?\\b`);
  return (text) => re.test(fold(text));
}

export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * App Store phrases: how parents and users search a store, not how founders describe a product
 * ("bible for kids", "kids bible", "children's bible"; manual review of Nov 9, 2026).
 */
export function appPhrases(idea: string, max = 6): string[] {
  const { audience, core } = topicAndAudience(idea);
  if (!core.length) return proposeTerms(idea, max);
  const topic = core.join(' ');
  // The head is the first word that names a thing, not a modifier ("illustrated bible stories" → "bible").
  const head = core.find((w) => !MODIFIERS.has(w) && !/(?:ed|ful|ly|ive)$/.test(w)) ?? core[0];
  const out: string[] = [];
  const add = (t: string) => out.length < max && !out.includes(t) && out.push(t);
  if (audience && KIDLIKE.has(audience)) {
    // Parents type "kids", not "children", and no adjectives: Theo (4,273 ratings) ranks for "bible stories for kids"
    // and "kids bible", never for "illustrated bible stories for children" (Biblicuentos case, Nov 13).
    const plain = core.filter((w) => !MODIFIERS.has(w) && !/(?:ed|ful|ly|ive)$/.test(w)).join(' ') || topic;
    add(`${plain} for kids`);
    add(`kids ${plain}`);
    if (plain.includes(' ')) {
      add(`${head} for kids`);
      add(`kids ${head}`);
    }
    add(`children's ${plain.includes(' ') ? head : plain}`);
    // The founder's own words last, so the search also covers how they described it.
    add(audience !== 'kids' || topic !== plain ? `${topic} for ${audience}` : topic);
    return out;
  }
  if (audience) {
    add(`${topic} for ${audience}`);
    add(`${audience} ${topic}`);
    if (core.length > 1) {
      add(`${head} for ${audience}`);
      add(`${audience} ${head}`);
    }
    if (KIDLIKE.has(audience)) add(`children's ${core.length > 1 ? head : topic}`);
  }
  add(topic);
  return out;
}
