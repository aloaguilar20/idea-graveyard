/**
 * The lines the interface says where the user waits, is lost or hits an error (docs/UX_UI.md 2.7). Each line is
 * plain, a little dry, and ends with what to do next. It never states a status, a date or a count that is not
 * passed in from the report, the progress or a source.
 */
export type NudgeMood = 'guide' | 'busy' | 'oops';
export interface NudgeLine {
  mood: NudgeMood;
  say: string;
  /** Rendered in the spectral color with 🔮 (an AI suggestion). */
  spectral?: boolean;
}

export type LandingState = {
  idea: string;
  isUrl: boolean;
  reading: boolean;
  tried: boolean;
  terms: number;
  /** Show HN counts for the terms are still on their way. */
  counting: boolean;
  hasProduct: boolean;
  ideaFrom: 'deck' | 'page' | 'headline' | null;
};

/** The hint under the idea field when there is no Show HN count to show yet. */
export function landingLine(s: LandingState): NudgeLine {
  if (!s.idea.trim()) {
    if (s.tried) return { mood: 'oops', say: "There's nothing to dig up yet. Type your idea in a few words, or paste your product's address." };
    return s.hasProduct
      ? { mood: 'guide', say: 'Now the idea in a few words: what it is and who it is for. Then press Dig.' }
      : { mood: 'guide', say: "Describe the idea in a few words, or paste your product's address to start from your page." };
  }
  if (s.isUrl) return s.reading ? { mood: 'busy', say: 'Reading your page…' } : { mood: 'guide', say: "We'll read this page first and suggest what to search for. Nothing is searched yet. Press Read page." };
  if (!s.terms) return { mood: 'oops', say: 'Add at least one search term in step 4.' };
  if (s.ideaFrom === 'deck' || s.ideaFrom === 'page') return { mood: 'guide', spectral: true, say: `🔮 Suggested from your ${s.ideaFrom}. Edit it if it doesn't describe your product, then press Dig.` };
  if (s.ideaFrom === 'headline') return { mood: 'guide', say: "Taken from your page's description. Rewrite it as what the product is and who it's for, then press Dig." };
  return s.counting ? { mood: 'busy', say: 'Counting who already launched this on Hacker News…' } : { mood: 'guide', say: 'Ready. Press Dig: about 5 minutes; keep this tab open.' };
}

/** Above this a term is flagged "too broad" on its chip, and it says little about this idea. */
export const TOO_BROAD = 200;

/**
 * The scare before the dig: a real Show HN count for one of the user's terms (distinct posts are at least that
 * many). It uses the largest count among terms that are not too broad, so one generic word ("tracker") does not
 * speak for the idea; when every term is too broad, the narrowest one.
 */
export function omen(counts: ReadonlyArray<{ term: string; n: number }>): { term: string; n: number; lead: string; next: string } | undefined {
  if (!counts.length) return undefined;
  const fit = counts.filter((c) => c.n <= TOO_BROAD);
  const top = fit.length ? [...fit].sort((a, b) => b.n - a.n || b.term.length - a.term.length)[0] : [...counts].sort((a, b) => a.n - b.n)[0];
  if (top.n === 0) return { ...top, lead: 'No Show HN post matches these words.', next: 'Either nobody launched it there, or they called it something else. Add an older word in step 4, or dig anyway: GitHub and the App Store are still searched.' };
  return {
    ...top,
    lead: `${top.n === 1 ? 'One Show HN post matches' : `At least ${top.n.toLocaleString('en-US')} Show HN posts match`} “${top.term}”.`,
    next: top.n === 1 ? 'Press Dig to see whether it is still alive.' : 'Press Dig to see how many of them are still alive.',
  };
}

/** While the dig runs: what is happening now, with the real counts, then one patience line. */
export function digLine(stage: string, done: number, total: number, seconds: number): NudgeLine {
  const now =
    stage === 'search' ? 'Asking Hacker News and GitHub who tried this before.'
    : stage === 'apps' ? 'Walking the App Store, one country at a time.'
    : stage === 'check' ? (total ? `Knocking on ${total} doors. ${done} have answered so far.` : 'Knocking on doors.')
    : stage === 'relevance' ? 'Sorting the same idea from the look-alikes.'
    : stage === 'read' || stage === 'ghost' ? 'Reading what they said about themselves, in their own words.'
    : stage === 'reviews' ? 'Reading what their users wrote. Some of it is not kind.'
    : 'Laying out the case.';
  const PATIENCE = [
    'Keep this tab in front: browsers put hidden tabs to sleep.',
    'The Wayback Machine is 30 years old. We let it take its time.',
    'Every stone gets a dated source. That is the slow part, and the point.',
  ];
  return { mood: 'busy', say: `${now} ${PATIENCE[Math.floor(seconds / 15) % PATIENCE.length]}` };
}

export type DigFailure = { kind: 'limit' } | { kind: 'refused'; message: string } | { kind: 'stopped'; message: string };

export function digErrorLine(f: DigFailure): NudgeLine {
  if (f.kind === 'limit') return { mood: 'oops', say: 'Too many séances today: live digs are paused until the daily limit resets. A finished case still opens at once.' };
  if (f.kind === 'refused') return { mood: 'oops', say: `${f.message} Change it in step 1 and press Dig again.` };
  return { mood: 'oops', say: `The dig hit something hard: ${f.message.replace(/\.$/, '')}. Not your fault. Try again in a minute, or open a finished case.` };
}

/** A case link that leads nowhere, or a live result whose tab is gone. */
export function lostLine(kind: 'missing' | 'live-gone' | 'failed', detail?: string): { epitaph: string; line: NudgeLine } {
  if (kind === 'live-gone') return { epitaph: 'Here lies a live result. It lived only in its tab.', line: { mood: 'oops', say: 'When that tab closed, the result went with it. Dig the idea again, or open a finished case.' } };
  if (kind === 'missing') return { epitaph: `Here lies “${detail ?? 'this case'}”. It never existed.`, line: { mood: 'oops', say: 'The saddest kind of grave: nobody was ever buried here. Open a finished case, or start a dig.' } };
  return { epitaph: 'This case would not open.', line: { mood: 'oops', say: `Something went wrong on our side (${detail ?? 'unknown error'}). Try again in a minute, or open another case.` } };
}

/** On the verdict of a web case with nothing found: the dead end, and the way out. */
export function emptyFieldLine(known: number): NudgeLine | undefined {
  return known === 0 ? { mood: 'oops', say: 'Nobody is buried here. Either the idea is new, or people called it something else. Dig again with the words they used years ago.' } : undefined;
}
