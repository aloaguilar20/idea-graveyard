// The voice-over and what the screen shows while it is said: one source for the video, the captions,
// the AI voice (scripts/voice.py) and docs/VOICE_SCRIPT.md.
//
// Each beat lasts as long as its recorded voice clip (public/voice/<id>.mp3, timing in voice.json) plus
// a short tail; before a clip exists, the length is estimated from the words. Times inside a beat
// (camera moves, highlights, slide animations) are seconds from the beat's start.
// Every number said here is checked against the saved case by scripts/snapshot.mjs.
import timing from './voice.json';

export const FPS = 30;

/** Where the camera looks at a moment of the beat: the visible rectangle, left, top and width. */
export interface Cam { at: number; x: number; y: number; w: number }
/** A highlight drawn over the screenshot, in the same pixels, from `at` to the end of the beat. */
export interface Mark { at: number; x: number; y: number; w: number; h: number }

export type SlideId = 'graveyard' | 'stitch' | 'market' | 'decisions' | 'power' | 'mcp' | 'kiroSpec' | 'kiro' | 'recap';

export const CHAPTERS = ['The question', 'The graveyard', 'My launch', 'Into my repo', 'Built with Kiro'];
export const AUTHOR = 'Alonso Aguilar';

export type Beat = {
  id: string;
  chapter: number;
  /** What the voice says. Captions are cut from it. */
  vo: string;
  /** What the screen must show while it is said (for review). */
  intent: string;
  /** Shortest length in seconds, for slides whose animation needs the time. */
  min?: number;
} & (
  | { kind: 'shot'; shot: string; label: string; cams: Cam[]; marks?: Mark[] }
  /** A screen recording of the deployed app (public/clips/<clip>.mp4), from `from` seconds, sped up by `rate`. */
  | { kind: 'clip'; clip: string; label: string; cams: Cam[] }
  | { kind: 'slide'; slide: SlideId }
  | { kind: 'title' | 'close' }
);

export const BEATS: Beat[] = [
  {
    id: 'hook', chapter: 0, kind: 'slide', slide: 'graveyard', min: 9,
    vo: 'Nineteen products tried AI bedtime stories for kids. Eight are already gone. Half of the closed sites were last seen alive within about thirteen months.',
    intent: 'Cold open, no chrome: "8 of 19 are gone" counting up, 19 marks (8 stones, 11 candles), then the 13-month median.',
  },
  {
    id: 'title', chapter: 0, kind: 'title',
    vo: "This is Idea Graveyard: exhaustive market research for founders, in minutes. I'm Alonso, about to launch Biblicuentos, illustrated Bible stories for kids, and I want to know who tried this before me, and what happened to them.",
    intent: 'Title card: Idea Graveyard, Kiroween 2026, Frankenstein, built with Kiro; the stitched sources appear one by one.',
  },
  {
    id: 'dig', chapter: 1, kind: 'clip', clip: 'dig-cut', label: 'Live on the public site · a real dig, sped up 14×',
    cams: [{ at: 0, x: 0, y: 0, w: 1920 }, { at: 2.2, x: 0, y: 0, w: 1920 }, { at: 5, x: 180, y: 330, w: 1560 }],
    vo: "I built it with Kiro. Here's a real dig on the public site, with the rival I worry about: Hacker News, GitHub, the Wayback Machine and the App Store, searched live.",
    intent: 'Screen recording on the public URL: the "Bible stories app for kids, with Theo" example, Dig, the live progress per source, the case opening.',
  },
  {
    id: 'field', chapter: 1, kind: 'clip', clip: 'field-cut', label: 'Case · AI bedtime stories for kids',
    cams: [{ at: 0, x: 0, y: 0, w: 1920 }, { at: 5.2, x: 0, y: 0, w: 1920 }, { at: 6.8, x: 960, y: 40, w: 960 }],
    vo: 'Every product lands in the field. Candles still burn; stones have stopped. Open one, and you get its death certificate.',
    intent: 'Screen recording: the verdict over the 3D field, then the field chapter and the death certificate of bedtime-ai.nokk.io.',
  },
  {
    id: 'stitch', chapter: 1, kind: 'slide', slide: 'stitch', min: 12,
    vo: 'A Show HN launch, an archived repository, the last Wayback capture, a dead domain: four sources never meant to work together, stitched into one record, and a written rule decides.',
    intent: 'Slide (Frankenstein): the dated rows of that record fly in, joined by dashed seams; then the rule from src/core/status.ts.',
  },
  {
    id: 'caught', chapter: 1, kind: 'clip', clip: 'proof-cut', label: 'How we know · the AI, caught',
    cams: [{ at: 0, x: 0, y: 0, w: 1920 }, { at: 1, x: 0, y: 0, w: 1920 }, { at: 2.6, x: 320, y: 484, w: 1300 }],
    vo: 'The AI only reads. When it invents a quote, the code catches it and shows you. No evidence, no display.',
    intent: 'Screen recording: How we know, "The AI was caught once", the struck-through quote.',
  },
  {
    id: 'market', chapter: 2, kind: 'slide', slide: 'market', min: 10,
    vo: 'Then my own launch. Forty apps already do this, and the top two hold sixty-two percent of all ratings. I see what the most-rated do well, and what my page says that few of them say: no ads, a free trial, coloring.',
    intent: 'Slide (potential impact): 40 apps, 62% held by the top two, then three cards: no ads 2 of 8, free trial 2 of 8, coloring 1 of 8.',
  },
  {
    id: 'voice', chapter: 2, kind: 'shot', shot: 'bib-voice', label: 'Their users',
    vo: 'Their users told me more. Thirty of ninety-one unhappy reviews are about paying or the paywall. One says: it only gives you one story, then you have to pay for the rest.',
    intent: 'The app, Their users: "30 of 91 unhappy reviews mention paying or the paywall", then the quote panel.',
    cams: [{ at: 0, x: 330, y: 160, w: 1260 }, { at: 5.5, x: 330, y: 160, w: 1260 }, { at: 8, x: 900, y: 560, w: 1000 }],
    marks: [
      { at: 2, x: 766, y: 420, w: 388, h: 135 },
      { at: 8.5, x: 1053, y: 760, w: 470, h: 80 },
      { at: 11, x: 1050, y: 674, w: 470, h: 70 },
    ],
  },
  {
    id: 'grow', chapter: 2, kind: 'clip', clip: 'grow-cut', label: 'Case · Biblicuentos · how they grow',
    vo: 'And it dates the market: month by month, which top apps are gaining reviews, next to the promotion and the creators around them.',
    intent: 'The app, How they grow: written reviews per month for the top apps, with dated promotion signals and YouTube creators.',
    cams: [{ at: 0, x: 0, y: 0, w: 1920 }, { at: 1.5, x: 0, y: 0, w: 1920 }, { at: 7, x: 260, y: 80, w: 1400 }],
  },
  {
    id: 'decisions', chapter: 2, kind: 'slide', slide: 'decisions', min: 12,
    vo: "So I fix my product before launch, not after. I lead with what's free. I say what few of them say. And my next test gives parents control of voice, music and volume. Tests, not promises.",
    intent: 'Slide (potential impact): three decisions, each with its count. Then "Tests, not promises."',
  },
  {
    id: 'power', chapter: 3, kind: 'slide', slide: 'power', min: 12,
    vo: 'Then the evidence goes where the product is built. Idea Graveyard ships as a Kiro Power, for any idea: our own MCP server and two skills. One digs a new market from a sentence; the other reviews your repository against it. It wakes up when you mention competitors, pricing or reviews.',
    intent: 'Slide (implementation · Kiro Power): the power folder (plugin.json, mcp.json, two skills, the bundled server, the cases), the steps to import it in Kiro, the words that activate it, the MCP tools.',
  },
  {
    id: 'mcp', chapter: 3, kind: 'slide', slide: 'mcp', min: 12,
    vo: 'In my repository, Kiro calls its tools, gets facts with ids, sources and dates, and must cite each one and propose at most five small changes, each with a test.',
    intent: 'Slide: the real call to the MCP server (complaints, case biblicuentos, theme paywall), its real answer with ids, and the skill rules.',
  },
  {
    id: 'kiroSpec', chapter: 4, kind: 'slide', slide: 'kiroSpec', min: 8,
    vo: 'Kiro built the engine with me, spec first: requirements, then design, then tasks, checked off one by one.',
    intent: 'Slide: requirements.md → design.md → tasks.md, then the real specs with their task counts filling up.',
  },
  {
    id: 'kiro', chapter: 4, kind: 'slide', slide: 'kiro', min: 12.8,
    vo: 'Steering holds the product rules. One hook blocks forbidden sources before any tool call; another runs property tests on every save.',
    intent: 'Slide: the real .kiro files: steering, the PreToolUse and PostFileSave hooks, one property test, custom agents, the MCP server and Power.',
  },
  {
    id: 'recap', chapter: 4, kind: 'slide', slide: 'recap', min: 9,
    vo: 'Exhaustive market research in minutes, from dated evidence. And Kiro holding the rules, from the first spec to the Power in my repo.',
    intent: 'Slide: what you just saw, one line per judging question.',
  },
  {
    id: 'close', chapter: 4, kind: 'close', min: 6,
    vo: "Idea Graveyard. Before you build it, see who already tried. It's live, open source, and free to try.",
    intent: 'End card: the line, the public URL, the repository, MIT license, built with Kiro.',
  },
];

type Timing = { seconds: number; speech: number[][]; resumes?: number[] };
export const VOICE = timing as Record<string, Timing>;

/** Seconds of silence after the voice before the next beat starts. */
const TAIL = 0.55;
/** Frames each beat overlaps the next (the crossfade). */
export const XF = 10;

const words = (s: string) => s.split(/\s+/).length;
/** Length of a beat in seconds: its voice clip plus a tail, never below `min`. */
export const lengthOf = (b: Beat) => Math.max(b.min ?? 0, (VOICE[b.id]?.seconds ?? words(b.vo) / 2.7) + TAIL + XF / FPS);

export const FRAMES = BEATS.map((b) => Math.round(lengthOf(b) * FPS));
export const STARTS = FRAMES.reduce<number[]>((acc, _f, i) => [...acc, i ? acc[i - 1] + FRAMES[i - 1] - XF : 0], []);
export const TOTAL = STARTS[STARTS.length - 1] + FRAMES[FRAMES.length - 1];
export const DURATION = TOTAL / FPS;

/** Caption chunks: a sentence, or a clause of a long one (about two lines at most). */
export function chunks(text: string): string[] {
  const sentences = text.match(/.+?[.?!:]["”]?(?=\s|$)|.+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  return sentences.flatMap(split);
}
const MAX = 84;
function split(sentence: string): string[] {
  if (sentence.length <= MAX) return [sentence];
  const cuts = [...sentence.matchAll(/[,;] /g)].map((m) => m.index! + 1);
  if (!cuts.length) return [sentence];
  const mid = sentence.length / 2;
  const at = cuts.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  return [...split(sentence.slice(0, at).trim()), ...split(sentence.slice(at).trim())];
}

/** When each caption chunk starts and ends, in seconds from the beat's start, following the real voice:
 * characters are spread over the time the voice speaks (not its pauses), and a chunk that starts near
 * the start of a span of speech snaps to it. Without a clip, chunks are spread over the beat. */
export function captions(b: Beat, beatSeconds: number): Array<{ from: number; to: number; text: string }> {
  const parts = chunks(b.vo);
  const vt = VOICE[b.id];
  const offsets: number[] = [];
  let from = 0;
  for (const p of parts) {
    const i = b.vo.indexOf(p, from);
    offsets.push(i);
    from = i + p.length;
  }
  const n = b.vo.length;
  if (!vt) {
    const span = beatSeconds - 0.6;
    return parts.map((text, k) => ({ text, from: 0.25 + (offsets[k] / n) * span, to: 0.25 + ((offsets[k + 1] ?? n) / n) * span }));
  }
  const spans = vt.speech.length ? vt.speech : [[0, vt.seconds]];
  const talk = spans.reduce((a, [x, y]) => a + (y - x), 0);
  const at = (frac: number) => {
    let left = frac * talk;
    for (const [x, y] of spans) {
      if (left <= y - x) return x + left;
      left -= y - x;
    }
    return spans[spans.length - 1][1];
  };
  const starts = offsets.map((o, k) => {
    const t = at(o / n);
    if (k === 0) return spans[0][0];
    const snap = spans.map(([x]) => x).find((x) => Math.abs(x - t) < 0.7);
    return snap ?? t;
  });
  const end = spans[spans.length - 1][1];
  return parts.map((text, k) => ({ text, from: starts[k], to: Math.max(starts[k] + 0.4, (starts[k + 1] ?? end + 0.3)) }));
}

/** Seconds into beat `id` at which the voice reaches `phrase` (for slides that follow the voice). */
export function cueAt(id: string, phrase: string): number {
  const b = BEATS.find((x) => x.id === id);
  if (!b) throw new Error(`cueAt: no beat ${id}`);
  const i = b.vo.indexOf(phrase);
  if (i < 0) throw new Error(`cueAt: "${phrase}" is not in the ${id} voice-over`);
  const vt = VOICE[id];
  if (!vt) return 0.3 + (i / b.vo.length) * (lengthOf(b) - 1);
  const spans = vt.speech.length ? vt.speech : [[0, vt.seconds]];
  const talk = spans.reduce((a, [x, y]) => a + (y - x), 0);
  let left = (i / b.vo.length) * talk;
  for (const [x, y] of spans) {
    if (left <= y - x) return x + left;
    left -= y - x;
  }
  return spans[spans.length - 1][1];
}
