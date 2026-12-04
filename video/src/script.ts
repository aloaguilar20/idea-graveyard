// The voice-over and what the screen shows while it is said: one source for the video, the captions
// and docs/VOICE_SCRIPT.md. Times are in seconds. Camera rectangles are in screenshot pixels at
// 1920×1080 (the screenshots are taken at 2× for sharp zooms); the height follows from 16:9.
// Every number said here is checked against the saved case by scripts/snapshot.mjs.

export const FPS = 30;

/** Where the camera looks at a moment of the beat: the visible rectangle, left, top and width. */
export interface Cam { at: number; x: number; y: number; w: number }
/** A highlight drawn over the screenshot, in the same pixels, from `at` to the end of the beat. */
export interface Mark { at: number; x: number; y: number; w: number; h: number }

export type SlideId = 'problem' | 'graveyard' | 'stitch' | 'market' | 'decisions' | 'mcp' | 'kiroSpec' | 'kiro' | 'recap';

export type Beat = {
  id: string;
  start: number;
  end: number;
  /** What the presenter says. Captions are cut from it at sentence ends. */
  vo: string;
  /** What the screen must show while it is said (for the person recording, and for review). */
  intent: string;
} & (
  | { kind: 'shot'; shot: string; label: string; cams: Cam[]; marks?: Mark[] }
  | { kind: 'slide'; slide: SlideId }
  | { kind: 'title' | 'close' }
);

const FULL = (at: number): Cam => ({ at, x: 0, y: 0, w: 1920 });

export const BEATS: Beat[] = [
  {
    id: 'title',
    kind: 'title',
    start: 0,
    end: 8,
    vo: "I'm Alonso, and I'm about to launch my own app: Biblicuentos, illustrated Bible stories for kids.",
    intent: 'Title card: Idea Graveyard, Kiroween 2026, Frankenstein category, built with Kiro; the stitched sources appear one by one, joined by seams.',
  },
  {
    id: 'problem',
    kind: 'slide',
    slide: 'problem',
    start: 8,
    end: 19,
    vo: 'Before I spend on the launch, I want to know: who tried this before me, and what happened to them? I want that answer before the budget is spent, not after.',
    intent: 'Slide (potential impact): "Who tried this before me? What happened to them?", then "I want the answer before the launch budget is spent, not after."',
  },
  {
    id: 'landing',
    kind: 'shot',
    shot: 'landing',
    label: 'Idea Graveyard · start',
    start: 19,
    end: 26,
    vo: 'So I built Idea Graveyard, with Kiro. Type an idea, or paste your site.',
    intent: 'The landing page: "Before you build it, see who already tried." and the dig field with the "Try it live" examples.',
    cams: [FULL(0), { at: 6, x: 330, y: 90, w: 1150 }],
    marks: [{ at: 3.4, x: 376, y: 488, w: 720, h: 54 }],
  },
  {
    id: 'graveyard',
    kind: 'slide',
    slide: 'graveyard',
    start: 26,
    end: 37,
    vo: 'First, a graveyard. Nineteen products tried AI bedtime stories for kids. Eight are gone. Half of the closed sites were last seen alive within about thirteen months.',
    intent: 'Slide (innovation): "8 of 19 are gone" counting up, 19 marks appearing (8 stones, 11 candles); then the 13-month median.',
  },
  {
    id: 'record',
    kind: 'shot',
    shot: 'record',
    label: 'Death certificate · bedtime-ai.nokk.io',
    start: 37,
    end: 45,
    vo: 'Open any of them, and you get its death certificate.',
    intent: 'The app: the death certificate drawer of one closed product, tombstone first, then its dated rows.',
    cams: [{ at: 0, x: 0, y: 0, w: 1920 }, { at: 2.5, x: 0, y: 0, w: 1920 }, { at: 7, x: 960, y: 200, w: 960 }],
  },
  {
    id: 'stitch',
    kind: 'slide',
    slide: 'stitch',
    start: 45,
    end: 59,
    vo: "A Show HN launch, a repository archived, the last Wayback capture, a domain that no longer exists. Four sources never meant to work together, stitched into one record. A written rule decides it's closed. The AI only reads.",
    intent: 'Slide (Frankenstein): the five dated rows of that record fly in from alternating sides, joined by dashed seams; then the rule from src/core/status.ts; then "The AI only reads".',
  },
  {
    id: 'dig',
    kind: 'shot',
    shot: 'dig-steps',
    label: 'Dig · my own app',
    start: 59,
    end: 67,
    vo: 'Then my own launch. I pasted biblicuentos.com, named the rival I worry about, Theo, and dug.',
    intent: 'The dig form: biblicuentos.com in "Your product", Theo under "Competitors you already know".',
    cams: [{ at: 0, x: 330, y: 120, w: 1000 }, { at: 7, x: 330, y: 150, w: 1000 }],
    marks: [
      { at: 1.5, x: 450, y: 314, w: 680, h: 52 },
      { at: 4, x: 450, y: 510, w: 86, h: 38 },
    ],
  },
  {
    id: 'case',
    kind: 'shot',
    shot: 'bib-verdict',
    label: 'Case · Biblicuentos',
    start: 67,
    end: 74,
    vo: 'A few minutes later, my case opened.',
    intent: 'The Biblicuentos case: the verdict over the 3D field of App Store apps, then the key numbers.',
    cams: [{ at: 0, x: 0, y: 0, w: 1920 }, { at: 1.5, x: 0, y: 0, w: 1920 }, { at: 7, x: 0, y: 200, w: 1920 }],
  },
  {
    id: 'market',
    kind: 'slide',
    slide: 'market',
    start: 74,
    end: 86,
    vo: 'Forty apps already do this. The top two hold sixty-two percent of all ratings. But my page says things few of the most-rated say: no ads, a free trial, coloring.',
    intent: 'Slide (potential impact): 40 apps, 62% held by the top two, then three cards: says "no ads" 2 of 8, free trial 2 of 8, coloring 1 of 8.',
  },
  {
    id: 'voice',
    kind: 'shot',
    shot: 'bib-voice',
    label: 'Their users',
    start: 86,
    end: 100,
    vo: 'Their users told me more. Thirty of ninety-one unhappy reviews are about paying or the paywall. One says: it only gives you one story, then you have to pay for the rest.',
    intent: 'The app, Their users: "30 of 91 unhappy reviews mention paying or the paywall", then the quote panel with "Your page already answers this" and the reviews.',
    cams: [{ at: 0, x: 330, y: 160, w: 1260 }, { at: 5.5, x: 330, y: 160, w: 1260 }, { at: 8, x: 900, y: 560, w: 1000 }],
    marks: [
      { at: 2, x: 766, y: 420, w: 388, h: 135 },
      { at: 8.5, x: 1053, y: 760, w: 470, h: 80 },
      { at: 11, x: 1050, y: 674, w: 470, h: 70 },
    ],
  },
  {
    id: 'decisions',
    kind: 'slide',
    slide: 'decisions',
    start: 100,
    end: 114,
    vo: "So my launch changed. I lead with what's free. I say what few of them say. And my next test gives parents control of voice, music and volume. Tests, not promises.",
    intent: 'Slide (potential impact): three decisions, each with its count: lead with what is free (30 of 91), say what few say (no ads 2 of 8), next test audio controls (8 of 91). Then "Tests, not promises."',
  },
  {
    id: 'mcp',
    kind: 'slide',
    slide: 'mcp',
    start: 114,
    end: 128,
    vo: "The evidence also goes where Biblicuentos is built. In my app's repository, Kiro calls the Idea Graveyard MCP server, gets facts with ids, and has to cite each one.",
    intent: "Slide (implementation): the real call to the Idea Graveyard MCP server (complaints, case biblicuentos, theme paywall), its real answer with ids, sources and dates, and the Power's skill rules.",
  },
  {
    id: 'kiroSpec',
    kind: 'slide',
    slide: 'kiroSpec',
    start: 128,
    end: 136,
    vo: 'Kiro built the engine with me, spec first: requirements, then design, then tasks.',
    intent: 'Slide (implementation): requirements.md → design.md → tasks.md, then the four real specs with their task counts filling up.',
  },
  {
    id: 'kiro',
    kind: 'slide',
    slide: 'kiro',
    start: 136,
    end: 150,
    vo: 'Steering holds the product rules. One hook blocks forbidden sources before any call. Another runs property tests on every save, so a broken rule fails before it ships.',
    intent: 'Slide (implementation): the real .kiro files: steering, the PreToolUse and PostFileSave hooks, one property test, custom agents, our MCP server and Power.',
  },
  {
    id: 'recap',
    kind: 'slide',
    slide: 'recap',
    start: 150,
    end: 162,
    vo: "Dated evidence for a real launch. The living next to the dead. Seven sources stitched into one record. And Kiro holding the product's rules from the first spec.",
    intent: 'Slide: what you just saw, one line per judging question: potential impact, innovation, Frankenstein, implementation, design.',
  },
  {
    id: 'close',
    kind: 'close',
    start: 162,
    end: 168,
    vo: 'Idea Graveyard. Before you build it, see who already tried.',
    intent: 'End card: the line, the public URL, the repository, MIT license, built with Kiro.',
  },
];

export const DURATION = BEATS[BEATS.length - 1].end;

/** Captions: the beat's voice-over cut at sentence ends, each shown for a share of the beat by its length. */
export function captions(beat: Beat): Array<{ from: number; to: number; text: string }> {
  // A sentence ends at . ? ! followed by a space or the end, so "biblicuentos.com" stays whole.
  const sentences = beat.vo.match(/.+?[.?!]["”]?(?=\s|$)/g)?.map((s) => s.trim()) ?? [beat.vo];
  const parts = sentences.flatMap(chunk);
  const lead = 0.25;
  const span = beat.end - beat.start - lead;
  const weight = (p: string) => Math.max(p.length, 28);
  const total = parts.reduce((n, p) => n + weight(p), 0);
  let t = beat.start + lead;
  return parts.map((text) => {
    const from = t;
    t += (span * weight(text)) / total;
    return { from, to: t, text };
  });
}

const MAX = 84;
/** Split a long sentence at commas or colons so a caption stays within two lines. */
function chunk(sentence: string): string[] {
  if (sentence.length <= MAX) return [sentence];
  const cuts = [...sentence.matchAll(/[,:] /g)].map((m) => m.index! + 1);
  if (!cuts.length) return [sentence];
  const mid = sentence.length / 2;
  const at = cuts.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  return [...chunk(sentence.slice(0, at).trim()), ...chunk(sentence.slice(at).trim())];
}
