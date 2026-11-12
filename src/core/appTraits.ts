/**
 * What an app says it is and how it charges, from its own words (store description or pitch deck).
 * Deterministic patterns, each with the quote it came from, so app and deck are compared the same way.
 * A trait means "it says so", not "it does it well".
 */
export type TraitKey =
  | 'stories' | 'video' | 'audio' | 'games' | 'coloring' | 'devotional'
  | 'subscription' | 'free_trial' | 'lifetime' | 'free_forever' | 'no_ads' | 'no_account' | 'offline' | 'parental' | 'discussion' | 'bilingual' | 'ai';

export const TRAIT_LABEL: Record<TraitKey, string> = {
  stories: 'Stories to read',
  video: 'Videos or episodes',
  audio: 'Narration or audio',
  games: 'Games or quizzes',
  coloring: 'Coloring',
  devotional: 'Prayers or devotionals',
  subscription: 'Subscription',
  free_trial: 'Free trial',
  lifetime: 'Lifetime or one-time purchase',
  free_forever: 'Free forever, or a free tier',
  no_ads: 'Says "no ads"',
  no_account: 'No account needed',
  offline: 'Works offline',
  parental: 'Parental lock or controls',
  discussion: 'Questions to talk about',
  bilingual: 'More than one language',
  ai: 'Mentions AI',
};

/** Format traits describe the product; the rest describe the business or the experience. */
export const FORMAT_TRAITS: readonly TraitKey[] = ['stories', 'video', 'audio', 'games', 'coloring', 'devotional'];

const PATTERNS: Record<TraitKey, RegExp> = {
  stories: /\b(?:stor(?:y|ies)|tales?|storybooks?|cuentos?|historias?|hist[oó]rias?)\b/i,
  video: /\b(?:videos?|episodes?|cartoons?|animated (?:series|shows?))\b/i,
  audio: /\b(?:audio|narrat\w*|read[- ]aloud|read to (?:you|me)|listen\w*|audiobooks?|storyteller|voice[- ]over)\b/i,
  games: /\b(?:games?|quiz(?:zes)?|puzzles?|trivia)\b/i,
  coloring: /\b(?:colou?ring|colou?r (?:pages|book)|colorear|colorir)\b/i,
  devotional: /\b(?:devotion\w*|prayers?|verse of the day|daily verses?|oraci[oó]n\w*)\b/i,
  subscription: /\b(?:subscri\w*|premium|membership|auto-?renew\w*|per (?:month|year)|monthly plan|annual plan|suscrip\w*|assinatura|al mes|por mes|al año|por año|por mês)(?![a-zñ])/i,
  free_trial: /\b(?:free trial|\d+[- ]days? free|free for \d+ days?|\d+-day (?:free )?trial|prueba gratis|prueba gratuita|teste grátis|\d+ días? gratis|\d+ dias? grátis)(?![a-zñ])/i,
  // "Lifetime" as a plan, not "a lifetime of faith" (Superbook, Nov 9).
  lifetime: /\b(?:lifetime (?:access|purchase|plan|subscription|membership|unlock|option|deal)|lifetime\s*\$|\$\s?\d+[.,]?\d*\s*(?:for )?lifetime|one[- ]time (?:purchase|payment)|pay once|one payment|un solo pago|pago único|pagamento único)(?![a-zñ])|^lifetime\b/im,
  free_forever: /\b(?:100% free|completely free|totally free|free forever|always free|entirely free|free of charge|no in-app purchases|no subscriptions?|gratis para siempre|totalmente gratis)\b/i,
  no_account: /\b(?:no account (?:needed|required)|without (?:an )?account|no sign[- ]?up (?:needed|required)|no registration|no login (?:needed|required)|sin cuenta|sin registro|sem conta|sem cadastro)(?![a-zñ])/i,
  no_ads: /\b(?:no ads|ad[- ]free|without ads|no advertis\w*|sin anuncios|sem an[uú]ncios)\b/i,
  offline: /\b(?:offline|without (?:internet|wi-?fi|a connection)|sin conexi[oó]n)\b/i,
  parental: /\b(?:parent(?:al)? (?:lock|controls?|gate|dashboard)|parents? (?:lock|gate)|lock to exit|kid[- ]safe|coppa|candado para padres|control(?:es)? parental(?:es)?|controle dos pais)\b/i,
  discussion: /\b(?:questions to (?:talk|discuss)|discussion questions|questions to talk about|conversation starters?)\b/i,
  bilingual: /\b(?:bilingual|biling[uü]e|two languages|english and spanish|spanish and english|ingl[eé]s y (?:en )?espa[nñ]ol|espa[nñ]ol e (?:en )?ingl[eé]s|en espa[nñ]ol y en ingl[eé]s|dos idiomas)\b/i,
  // Case-sensitive on purpose: "ai" is a word in Spanish and Portuguese.
  ai: /\bA\.?I\b|\bartificial intelligence\b|\binteligencia artificial\b/,
};

export interface Traits {
  has: Partial<Record<TraitKey, { quote: string }>>;
  /** "ages 3–8", "kids 3–12". */
  ages?: { min: number; max: number; quote: string };
}

function around(text: string, index: number, length: number, pad = 50): string {
  const start = Math.max(0, index - pad);
  const end = Math.min(text.length, index + length + pad);
  return `${start > 0 ? '…' : ''}${text.slice(start, end).replace(/\s+/g, ' ').trim()}${end < text.length ? '…' : ''}`;
}

export function detectTraits(text: string, languages: readonly string[] = []): Traits {
  const has: Traits['has'] = {};
  for (const key of Object.keys(PATTERNS) as TraitKey[]) {
    const re = new RegExp(PATTERNS[key].source, PATTERNS[key].flags.includes('i') ? 'gi' : 'g');
    for (const m of text.matchAll(re)) {
      // "No ads. No videos." (Biblicuentos deck) says what the product is NOT.
      if (key !== 'no_ads' && key !== 'no_account' && /\b(?:no|not|without|never|sin|sem|zero)\s+$/i.test(text.slice(Math.max(0, m.index! - 10), m.index))) continue;
      has[key] = { quote: around(text, m.index!, m[0].length) };
      break;
    }
  }
  // Two or more declared localizations count as "more than one language" in the store's own data.
  if (!has.bilingual && languages.length >= 2) has.bilingual = { quote: `Declares ${languages.length} languages: ${languages.slice(0, 6).join(', ')}` };
  const a = /\b(?:ages?|kids|children|for)\s+(\d{1,2})\s?(?:-|–|to)\s?(\d{1,2})\b|\b(\d{1,2})\s?(?:-|–|to|a)\s?(\d{1,2})\s?(?:years?|yrs?|y\/o|a[nñ]os)(?![a-zñ])/i.exec(text);
  let ages: Traits['ages'];
  if (a) {
    const min = Number(a[1] ?? a[3]);
    const max = Number(a[2] ?? a[4]);
    if (max > min && max <= 18) ages = { min, max, quote: around(text, a.index, a[0].length, 30) };
  }
  return { has, ages };
}

/**
 * A deck describes competitors too ("Minno (videos) Subscription $69.99"). Its traits come from the
 * deck without the pages about the competition or the market, so a competitor's format is not yours.
 */
export function deckOwnText(markdown: string): string {
  const pages = markdown.split(/(?=^#{2,3}\s*Page\s+\d+)/im);
  if (pages.length < 2) return markdown;
  // Slide titles come letter-spaced ("C O M P E T I T I O N"), so compare without spaces.
  const title = (p: string) => p.slice(0, 160).replace(/\s+/g, '').toLowerCase();
  // PDF text glues words at line breaks ("per month7-day free trialAnnual"): split lower→Upper and letter→digit.
  const unglue = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/([a-zA-Z])(\d)/g, '$1 $2');
  return unglue(pages.filter((p) => !/competiti|competitor|competencia|themarket|elmercado|marketsize/.test(title(p))).join('\n'));
}
