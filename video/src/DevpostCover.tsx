// Devpost gallery thumbnail (3:2): npx remotion still DevpostCover out/devpost-cover.png
// The real app (the AI bedtime stories case) next to the hook, and the stitched sources.
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { DATA } from './generated';
import { C, mono, sans, serif } from './theme';

const SOURCES = ['Hacker News', 'GitHub', 'Wayback', 'DNS', 'App Store', 'Reviews'];

const Candle: React.FC<{ x: number; h: number; glow?: number }> = ({ x, h, glow = 1 }) => (
  <div style={{ position: 'absolute', left: x, bottom: 0, width: 14, height: h, background: 'linear-gradient(#f3e8cc, #8d8471)', borderRadius: 3 }}>
    <div style={{ position: 'absolute', left: -58, top: -90, width: 130, height: 130, borderRadius: '50%', background: `radial-gradient(circle, rgba(242,176,74,${0.55 * glow}) 0%, transparent 70%)` }} />
    <div style={{ position: 'absolute', left: 3, top: -20, width: 9, height: 17, borderRadius: '50% 50% 40% 40%', background: '#ffd98a' }} />
  </div>
);
const Stone: React.FC<{ x: number; s?: number; text?: string }> = ({ x, s = 1, text }) => (
  <div style={{ position: 'absolute', left: x, bottom: 0, width: 70 * s, height: 90 * s, borderRadius: `${35 * s}px ${35 * s}px 5px 5px`, background: 'linear-gradient(#4a5261, #1b1f26)', boxShadow: '0 10px 30px rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: serif, fontSize: 20 * s, color: 'rgba(236,230,214,0.45)', letterSpacing: '0.1em' }}>
    {text}
  </div>
);

export const DevpostCover: React.FC = () => {
  const d = DATA.bedtime;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 80% 30%, #1d2230 0%, ${C.void} 60%)`, color: C.bone, overflow: 'hidden' }}>
      {/* The real app, tilted, glowing */}
      <div style={{ position: 'absolute', left: 960, top: 250, width: 980, height: 551, transform: 'perspective(1800px) rotateY(-14deg) rotateX(3deg)', transformOrigin: 'left center', borderRadius: 18, overflow: 'hidden', boxShadow: '0 40px 120px rgba(0,0,0,0.8), 0 0 80px rgba(242,176,74,0.18)', border: '1px solid rgba(236,230,214,0.18)' }}>
        <Img src={staticFile('shots/bib-verdict.png')} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(7,8,11,0.35), transparent 40%)' }} />
      </div>

      {/* Left column */}
      <div style={{ position: 'absolute', left: 90, top: 90, width: 760 }}>
        <div style={{ fontFamily: sans, fontSize: 24, letterSpacing: '0.18em', textTransform: 'uppercase', color: C.candle }}>Kiroween 2026 · Frankenstein</div>
        <div style={{ fontFamily: serif, fontWeight: 600, fontSize: 124, lineHeight: 0.95, marginTop: 22 }}>Idea Graveyard</div>
        <div style={{ fontFamily: serif, fontSize: 52, lineHeight: 1.1, marginTop: 22 }}>
          Who tried your idea
          <br />
          before you?
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 18, marginTop: 44 }}>
          <span style={{ fontFamily: serif, fontWeight: 600, fontSize: 150, lineHeight: 0.9, color: C.ember }}>{d.gone}</span>
          <span style={{ fontFamily: serif, fontSize: 56, color: C.mist }}>of {d.known}</span>
          <span style={{ fontFamily: serif, fontWeight: 600, fontSize: 56 }}>are gone.</span>
        </div>
        <div style={{ fontFamily: sans, fontSize: 24, color: C.mist, marginTop: 10 }}>AI bedtime stories for kids · each death with dated proof</div>
      </div>

      {/* My launch, in numbers */}
      <div style={{ position: 'absolute', left: 90, top: 860, display: 'flex', gap: 22 }}>
        {[
          [`${DATA.bib.apps}`, 'apps already do my idea'],
          [`${DATA.bib.share}%`, 'of ratings held by the top two'],
          [`${DATA.bib.paywall} of ${DATA.bib.low}`, 'unhappy reviews: the paywall'],
        ].map(([v, l]) => (
          <div key={l} style={{ width: 250, background: C.panel, border: `1px solid ${C.line}`, borderTop: `3px solid ${C.candle}`, borderRadius: 14, padding: '16px 20px' }}>
            <div style={{ fontFamily: serif, fontWeight: 600, fontSize: 52, lineHeight: 1, color: C.candle }}>{v}</div>
            <div style={{ fontFamily: sans, fontSize: 19, color: C.bone, marginTop: 8, lineHeight: 1.3 }}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 90, top: 818, fontFamily: sans, fontSize: 20, letterSpacing: '0.14em', textTransform: 'uppercase', color: C.mist }}>My own launch · Biblicuentos</div>

      {/* Stitched sources */}
      <div style={{ position: 'absolute', left: 90, top: 700, display: 'flex', alignItems: 'center' }}>
        {SOURCES.map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center' }}>
            {i > 0 && <div style={{ width: 24, borderTop: `3px dashed ${C.ember}`, margin: '0 6px' }} />}
            <div style={{ fontFamily: mono, fontSize: 20, padding: '7px 12px', border: `1.5px solid ${C.line}`, borderRadius: 10, background: C.panel }}>{s}</div>
          </div>
        ))}
      </div>

      {/* Graveyard strip */}
      <div style={{ position: 'absolute', right: 90, bottom: 120, width: 760, height: 200 }}>
        <Stone x={0} s={1.1} text="RIP" />
        <Candle x={120} h={130} />
        <Stone x={180} />
        <Stone x={290} s={1.3} text="RIP" />
        <Candle x={420} h={100} glow={0.8} />
        <Stone x={480} s={0.9} />
        <Candle x={580} h={150} />
        <Stone x={640} s={1.15} text="RIP" />
        <div style={{ position: 'absolute', left: -40, right: -40, bottom: -6, height: 2, background: 'linear-gradient(90deg, transparent, rgba(236,230,214,0.3), transparent)' }} />
      </div>

      <div style={{ position: 'absolute', left: 90, bottom: 70, fontFamily: sans, fontSize: 24, color: C.bone, opacity: 0.85 }}>
        Market research for founders, in minutes · <span style={{ color: C.ai }}>Kiro Power + MCP</span> · by <b>Alonso Aguilar</b>
      </div>

      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.05, mixBlendMode: 'overlay' }}>
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} /></filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};
