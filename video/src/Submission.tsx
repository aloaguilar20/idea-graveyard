import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { BEATS, captions, CHAPTERS, FPS, FRAMES, STARTS, TOTAL, VOICE, XF, AUTHOR, type Beat, type SlideId } from './script';
import { Close } from './scenes/Close';
import { Kiro } from './scenes/Kiro';
import { Mcp } from './scenes/Mcp';
import { Power } from './scenes/Power';
import { Shot } from './scenes/Shot';
import { Decisions, Graveyard, KiroSpec, Market, Recap, Stitch } from './scenes/Slides';
import { Title } from './scenes/Title';
import { C, mono, sans } from './theme';

export type SubmissionProps = {
  /** The public URL of the app; left out of the end card when empty. */
  publicUrl: string;
  repoUrl: string;
};

const SLIDES: Record<SlideId, React.FC> = { graveyard: Graveyard, stitch: Stitch, market: Market, decisions: Decisions, power: Power, mcp: Mcp, kiroSpec: KiroSpec, kiro: Kiro, recap: Recap };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const View: React.FC<{ beat: Beat; props: SubmissionProps }> = ({ beat, props }) => {
  if (beat.kind === 'shot') return <Shot shot={beat.shot} label={beat.label} cams={beat.cams} marks={beat.marks} />;
  if (beat.kind === 'clip') return <Shot video={beat.clip} label={beat.label} cams={beat.cams} />;
  if (beat.kind === 'slide') {
    const S = SLIDES[beat.slide];
    return <S />;
  }
  if (beat.kind === 'title') return <Title />;
  return <Close publicUrl={props.publicUrl} repoUrl={props.repoUrl} />;
};

/** Burned-in captions that follow the recorded voice (judges often watch muted). */
const Captions: React.FC<{ beat: Beat; frames: number }> = ({ beat, frames }) => {
  const t = useCurrentFrame() / FPS;
  const c = captions(beat, frames / FPS).find((x) => t >= x.from && t < x.to);
  if (!c) return null;
  const o = interpolate(t, [c.from, c.from + 0.12], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ top: 880, height: 200, justifyContent: 'center', alignItems: 'center', pointerEvents: 'none' }}>
      <div style={{ maxWidth: 1300, fontFamily: sans, fontSize: 36, lineHeight: 1.3, fontWeight: 500, color: C.bone, textAlign: 'center', opacity: o, transform: `translateY(${(1 - o) * 6}px)` }}>
        {c.text}
      </div>
    </AbsoluteFill>
  );
};

/** One beat: crossfades in and out over XF frames, sharpening from a slight blur; a slow push-in. */
const Scene: React.FC<{ beat: Beat; frames: number; first: boolean; last: boolean; props: SubmissionProps }> = ({ beat, frames, first, last, props }) => {
  const f = useCurrentFrame();
  const a = first ? 1 : interpolate(f, [0, XF], [0, 1], clamp);
  const b = last ? 1 : interpolate(f, [frames - XF, frames], [1, 0], clamp);
  const zoom = beat.kind === 'slide' || beat.kind === 'title' || beat.kind === 'close' ? 1 + interpolate(f, [0, frames], [0, 0.02], clamp) : 1;
  return (
    <AbsoluteFill style={{ opacity: a * b, filter: a < 1 ? `blur(${(1 - a) * 5}px)` : undefined }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <View beat={beat} props={props} />
      </AbsoluteFill>
      <Captions beat={beat} frames={frames} />
      {VOICE[beat.id] && <Audio src={staticFile(`voice/${beat.id}.mp3`)} />}
    </AbsoluteFill>
  );
};

/** Progress line, chapter and credit; hidden during the cold open. */
const Chrome: React.FC = () => {
  const f = useCurrentFrame();
  const i = Math.max(0, STARTS.findIndex((st, k) => f >= st && (k === STARTS.length - 1 || f < STARTS[k + 1])));
  const ch = BEATS[i].chapter;
  const chStart = STARTS[BEATS.findIndex((x) => x.chapter === ch)];
  const show = interpolate(f, [FRAMES[0] - XF, FRAMES[0]], [0, 1], clamp);
  const lab = interpolate(f - chStart, [0, 14], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: show }}>
      <div style={{ position: 'absolute', top: 0, left: 0, height: 4, width: `${(f / TOTAL) * 100}%`, background: `linear-gradient(90deg, ${C.candle}, ${C.ember})` }} />
      <div style={{ position: 'absolute', right: 40, top: 1030, fontFamily: mono, fontSize: 17, color: C.mist, display: 'flex', gap: 12, alignItems: 'baseline' }}>
        <span style={{ color: C.candle }}>0{ch + 1}</span>
        <span style={{ opacity: lab }}>{CHAPTERS[ch]}</span>
      </div>
      <div style={{ position: 'absolute', right: 40, top: 896, fontFamily: sans, fontSize: 17, color: C.bone, opacity: 0.75, letterSpacing: '0.03em' }}>
        Idea Graveyard · by <b>{AUTHOR}</b>
      </div>
    </AbsoluteFill>
  );
};

/** Film grain and a soft vignette over everything. */
const Grain: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    <svg width="100%" height="100%" style={{ position: 'absolute', opacity: 0.045, mixBlendMode: 'overlay' }}>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} stitchTiles="stitch" /></filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.45) 100%)' }} />
  </AbsoluteFill>
);

export const Submission: React.FC<SubmissionProps> = (props) => (
  <AbsoluteFill style={{ backgroundColor: C.void }}>
    {BEATS.map((b, i) => (
      <Sequence key={b.id} name={b.id} from={STARTS[i]} durationInFrames={FRAMES[i]}>
        <Scene beat={b} frames={FRAMES[i]} first={i === 0} last={i === BEATS.length - 1} props={props} />
      </Sequence>
    ))}
    <Grain />
    <Chrome />
  </AbsoluteFill>
);
