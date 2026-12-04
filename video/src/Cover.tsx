// Medium cover: npx remotion still Cover out/medium-cover.png
// Numbers: Sensor Tower via NYT (Jul 20, 2026): new App Store apps in H1 2026 about doubled (~560,000); downloads +2%.
import { AbsoluteFill } from 'remotion';
import { C, mono, sans, serif } from './theme';

const Candle: React.FC<{ h: number; glow?: number }> = ({ h, glow = 1 }) => (
  <div style={{ position: 'relative', width: 12, height: h, background: 'linear-gradient(#efe3c6, #8d8471)', borderRadius: 3 }}>
    <div style={{ position: 'absolute', left: -44, top: -70, width: 100, height: 100, borderRadius: '50%', background: `radial-gradient(circle, rgba(242,176,74,${0.5 * glow}) 0%, transparent 70%)` }} />
    <div style={{ position: 'absolute', left: 2, top: -18, width: 8, height: 15, borderRadius: '50% 50% 40% 40%', background: '#ffd98a' }} />
  </div>
);
const Stone: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <div style={{ width: 52 * s, height: 66 * s, borderRadius: `${26 * s}px ${26 * s}px 4px 4px`, background: 'linear-gradient(#444c5a, #1d2128)', boxShadow: '0 6px 20px rgba(0,0,0,0.5)' }} />
);

const Bar: React.FC<{ label: string; before: number; after: number; tag: string; color: string }> = ({ label, before, after, tag, color }) => (
  <div style={{ marginBottom: 34 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontFamily: sans, fontSize: 26, color: C.mist }}>
      <span>{label}</span>
      <span style={{ fontFamily: serif, fontSize: 52, fontWeight: 600, color }}>{tag}</span>
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
      <div style={{ height: 18, width: `${before}%`, background: 'rgba(236,230,214,0.22)', borderRadius: 9 }} />
      <div style={{ height: 18, width: `${after}%`, background: color, borderRadius: 9, boxShadow: `0 0 24px ${color}66` }} />
    </div>
  </div>
);

export const Cover: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 78% 75%, #2a1c14 0%, ${C.void} 62%)`, color: C.bone, padding: '90px 110px' }}>
    <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.06, mixBlendMode: 'overlay' }}>
      <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} /></filter>
      <rect width="100%" height="100%" filter="url(#g)" />
    </svg>
    <div style={{ fontFamily: sans, fontSize: 24, letterSpacing: '0.18em', textTransform: 'uppercase', color: C.candle }}>The App Store in 2026</div>
    <div style={{ fontFamily: serif, fontWeight: 600, fontSize: 112, lineHeight: 1, marginTop: 22, width: 900 }}>
      Twice the apps.
      <br />
      <span style={{ color: C.ember }}>Same downloads.</span>
    </div>
    <div style={{ width: 760, marginTop: 70 }}>
      <Bar label="New apps, first half of the year" before={48} after={96} tag="×2" color={C.ember} />
      <Bar label="Downloads, same period" before={94} after={96} tag="+2%" color={C.candle} />
      <div style={{ fontFamily: mono, fontSize: 17, color: C.mist }}>H1 2025 vs H1 2026 · Sensor Tower, via The New York Times</div>
    </div>
    <div style={{ position: 'absolute', right: 120, bottom: 150, display: 'flex', alignItems: 'flex-end', gap: 34 }}>
      <Stone s={1.2} />
      <Candle h={120} />
      <Stone />
      <Stone s={1.35} />
      <Candle h={90} glow={0.8} />
      <Stone s={0.9} />
      <Stone s={1.15} />
      <Candle h={140} />
    </div>
    <div style={{ position: 'absolute', right: 120, bottom: 120, width: 600, height: 2, background: 'linear-gradient(90deg, transparent, rgba(236,230,214,0.25), transparent)' }} />
    <div style={{ position: 'absolute', right: 120, top: 100, textAlign: 'right' }}>
      <div style={{ fontFamily: serif, fontSize: 46, fontWeight: 600 }}>Idea Graveyard</div>
      <div style={{ fontFamily: sans, fontSize: 22, color: C.mist, marginTop: 6 }}>Before you build it, see who already tried.</div>
      <div style={{ fontFamily: sans, fontSize: 20, color: C.bone, opacity: 0.8, marginTop: 14, letterSpacing: '0.03em' }}>
        Built by <b>Alonso Aguilar</b>
      </div>
    </div>
  </AbsoluteFill>
);
