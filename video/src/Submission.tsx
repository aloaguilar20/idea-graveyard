import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { BEATS, captions, FPS, type Beat, type SlideId } from './script';
import { Close } from './scenes/Close';
import { Kiro } from './scenes/Kiro';
import { Mcp } from './scenes/Mcp';
import { Shot } from './scenes/Shot';
import { Decisions, Graveyard, KiroSpec, Market, Problem, Recap, Stitch } from './scenes/Slides';
import { Title } from './scenes/Title';
import { C, sans } from './theme';

export type SubmissionProps = {
  /** The public URL of the app; left out of the end card when empty. */
  publicUrl: string;
  repoUrl: string;
  /** File in public/ with the recorded voice-over (e.g. "voice.wav"); empty renders captions only. */
  voice: string;
};

const XFADE = 8; // frames

const SLIDES: Record<SlideId, React.FC> = { problem: Problem, graveyard: Graveyard, stitch: Stitch, market: Market, decisions: Decisions, mcp: Mcp, kiroSpec: KiroSpec, kiro: Kiro, recap: Recap };

const Scene: React.FC<{ beat: Beat; props: SubmissionProps }> = ({ beat, props }) => {
  const frame = useCurrentFrame();
  const len = (beat.end - beat.start) * FPS;
  const opacity = interpolate(frame, [0, XFADE, len - XFADE, len], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ opacity }}>
      {beat.kind === 'shot' && <Shot shot={beat.shot} label={beat.label} cams={beat.cams} marks={beat.marks} />}
      {beat.kind === 'title' && <Title />}
      {beat.kind === 'slide' && (() => {
        const S = SLIDES[beat.slide];
        return <S />;
      })()}
      {beat.kind === 'close' && <Close publicUrl={props.publicUrl} repoUrl={props.repoUrl} />}
    </AbsoluteFill>
  );
};

const ALL = BEATS.flatMap(captions);

/** Burned-in English captions from the voice-over (judges often watch muted). */
const Captions: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const c = ALL.find((x) => t >= x.from && t < x.to);
  if (!c) return null;
  const o = interpolate(t, [c.from, c.from + 0.15, c.to - 0.1, c.to], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ top: 880, height: 200, justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ maxWidth: 1480, fontFamily: sans, fontSize: 38, lineHeight: 1.32, fontWeight: 500, color: C.bone, padding: '0 28px', borderRadius: 14, textAlign: 'center', opacity: o }}>
        {c.text}
      </div>
    </AbsoluteFill>
  );
};

export const Submission: React.FC<SubmissionProps> = (props) => (
  <AbsoluteFill style={{ backgroundColor: C.void }}>
    {BEATS.map((b) => (
      <Sequence key={b.id} name={b.id} from={b.start * FPS} durationInFrames={(b.end - b.start) * FPS}>
        <Scene beat={b} props={props} />
      </Sequence>
    ))}
    <Captions />
    {props.voice && <Audio src={staticFile(props.voice)} />}
  </AbsoluteFill>
);
