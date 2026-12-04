// YouTube thumbnail: npx remotion still Thumbnail out/thumbnail.png
import { AbsoluteFill } from 'remotion';
import { DATA } from './generated';
import { C, mono, sans, serif } from './theme';

export const Thumbnail: React.FC = () => {
  const d = DATA.bedtime;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 75% 40%, #2a1c16 0%, ${C.void} 70%)`, color: C.bone, padding: '110px 130px' }}>
      <div style={{ fontFamily: sans, fontSize: 30, letterSpacing: '0.16em', textTransform: 'uppercase', color: C.mist }}>Idea Graveyard · Built with Kiro</div>
      <div style={{ fontFamily: serif, fontWeight: 600, fontSize: 260, lineHeight: 0.95, marginTop: 40, color: C.ember }}>
        {d.gone} <span style={{ fontSize: 120, color: C.mist }}>of {d.known}</span>
      </div>
      <div style={{ fontFamily: serif, fontWeight: 600, fontSize: 120, lineHeight: 1 }}>are gone.</div>
      <div style={{ fontFamily: serif, fontSize: 64, marginTop: 50, color: C.candle }}>Who tried your idea before you?</div>
      <div style={{ position: 'absolute', right: 130, bottom: 110, display: 'grid', gridTemplateColumns: 'repeat(5, 70px)', gap: 22 }}>
        {Array.from({ length: d.known }, (_, i) =>
          i < d.gone ? (
            <div key={i} style={{ width: 48, height: 62, borderRadius: '24px 24px 4px 4px', background: 'linear-gradient(#4a5261, #20252d)', alignSelf: 'end' }} />
          ) : (
            <div key={i} style={{ width: 10, height: 74, background: 'linear-gradient(#efe3c6, #8d8471)', borderRadius: 3, justifySelf: 'center', boxShadow: '0 -18px 30px rgba(242,176,74,0.55)' }} />
          ),
        )}
      </div>
      <div style={{ position: 'absolute', left: 130, bottom: 110, fontFamily: mono, fontSize: 28, color: C.mist }}>Kiroween 2026 · Frankenstein</div>
    </AbsoluteFill>
  );
};
