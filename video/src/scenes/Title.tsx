import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { FPS } from '../script';
import { C, mono, sans, serif } from '../theme';

const SOURCES = ['Hacker News', 'GitHub', 'Wayback Machine', 'DNS + HTTP', 'App Store', 'Reviews', 'Workers AI'];

const fade = (t: number, at: number, d = 0.6) => interpolate(t, [at, at + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

/** Candles that flicker as a pure function of the frame (no clock). */
const Candle: React.FC<{ x: number; y: number; h: number; t: number; seed: number }> = ({ x, y, h, t, seed }) => {
  const flick = 0.75 + 0.25 * Math.sin(t * 7 + seed * 3.1) * Math.sin(t * 2.3 + seed);
  return (
    <div style={{ position: 'absolute', left: x, top: y }}>
      <div style={{ position: 'absolute', left: -60, top: -70, width: 120, height: 120, borderRadius: '50%', background: `radial-gradient(circle, rgba(242,176,74,${0.32 * flick}) 0%, transparent 70%)` }} />
      <div style={{ position: 'absolute', left: -3, top: -16, width: 6, height: 14, borderRadius: '50% 50% 40% 40%', background: '#ffd98a', opacity: flick }} />
      <div style={{ width: 8, height: h, marginLeft: -4, background: 'linear-gradient(#e8dcc0, #8d8471)', borderRadius: 2 }} />
    </div>
  );
};

const Stone: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <div style={{ position: 'absolute', left: x, top: y, width: 34, height: 44, borderRadius: '17px 17px 3px 3px', background: 'linear-gradient(#3a4250, #232831)' }} />
);

export const Title: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 70% 60%, #151a22 0%, ${C.void} 70%)`, color: C.bone }}>
      <div style={{ opacity: fade(t, 0, 1.2) }}>
        {[[1180, 520, 90], [1320, 600, 70], [1460, 470, 110], [1600, 640, 60], [1700, 520, 95]].map(([x, y, h], i) => (
          <Candle key={i} x={x} y={y} h={h} t={t} seed={i} />
        ))}
        {[[1250, 700], [1530, 560], [1390, 760]].map(([x, y], i) => (
          <Stone key={i} x={x} y={y} />
        ))}
      </div>
      <div style={{ position: 'absolute', left: 140, top: 220, width: 1100 }}>
        <div style={{ fontFamily: sans, fontSize: 24, letterSpacing: '0.16em', textTransform: 'uppercase', color: C.mist, opacity: fade(t, 0.2) }}>
          Kiroween 2026 · Frankenstein category · Built with Kiro
        </div>
        <div style={{ fontFamily: serif, fontWeight: 600, fontSize: 150, lineHeight: 1, marginTop: 24, opacity: fade(t, 0.5, 0.9) }}>Idea Graveyard</div>
        <div style={{ fontFamily: serif, fontSize: 52, lineHeight: 1.15, marginTop: 28, color: C.bone, opacity: fade(t, 1.4) }}>
          Exhaustive market research for founders,
          <br />
          <span style={{ color: C.candle }}>in minutes.</span>
        </div>
        <div style={{ fontFamily: sans, fontSize: 22, color: C.mist, marginTop: 70, opacity: fade(t, 3) }}>Stitched from sources that were never meant to work together</div>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 18, width: 1700 }}>
          {SOURCES.map((s, i) => {
            const o = fade(t, 3 + i * 0.45, 0.4);
            return (
              <div key={s} style={{ display: 'flex', alignItems: 'center', opacity: o }}>
                {i > 0 && <div style={{ width: 26, borderTop: `3px dashed ${C.ember}`, margin: '0 6px' }} />}
                <div style={{ fontFamily: mono, fontSize: 22, padding: '9px 14px', border: `1.5px solid ${i === SOURCES.length - 1 ? C.ai : C.line}`, borderRadius: 10, background: C.panel }}>{s}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
