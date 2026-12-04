import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { FPS } from '../script';
import { C, mono, sans, serif } from '../theme';

const fade = (t: number, at: number, d = 0.6) => interpolate(t, [at, at + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

export const Close: React.FC<{ publicUrl: string; repoUrl: string }> = ({ publicUrl, repoUrl }) => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, #151a22 0%, ${C.void} 70%)`, color: C.bone, alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div style={{ fontFamily: serif, fontWeight: 600, fontSize: 110, lineHeight: 1, opacity: fade(t, 0) }}>Idea Graveyard</div>
      <div style={{ fontFamily: serif, fontSize: 54, marginTop: 22, opacity: fade(t, 0.8) }}>Before you build it, see who already tried.</div>
      <div style={{ fontFamily: sans, fontSize: 26, color: C.mist, marginTop: 26, opacity: fade(t, 1.6) }}>Every claim from a dated source. No predictions.</div>
      <div style={{ fontFamily: mono, fontSize: 30, marginTop: 60, lineHeight: 1.6, opacity: fade(t, 2.2) }}>
        {publicUrl && (
          <div>
            <span style={{ color: C.candle }}>Try it:</span> {publicUrl}
          </div>
        )}
        <div>
          <span style={{ color: C.candle }}>Code:</span> {repoUrl} · MIT
        </div>
      </div>
      <div style={{ fontFamily: sans, fontSize: 22, letterSpacing: '0.14em', textTransform: 'uppercase', color: C.mist, marginTop: 44, opacity: fade(t, 2.8) }}>
        Built with Kiro · Kiroween 2026 · Frankenstein
      </div>
    </AbsoluteFill>
  );
};
