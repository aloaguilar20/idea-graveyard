import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { MCP } from '../generated';
import { FPS } from '../script';
import { C, mono, sans, serif } from '../theme';
import { Kicker } from './kit';

const fade = (t: number, at: number, d = 0.5) => interpolate(t, [at, at + d], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
const rise = (t: number, at: number) => `translateY(${(1 - fade(t, at)) * 16}px)`;

const Panel: React.FC<{ title: string; children: React.ReactNode; style?: React.CSSProperties }> = ({ title, children, style }) => (
  <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 18, padding: '26px 30px', ...style }}>
    <div style={{ fontFamily: sans, fontSize: 18, letterSpacing: '0.14em', textTransform: 'uppercase', color: C.mist, marginBottom: 18 }}>{title}</div>
    {children}
  </div>
);

/** The real call Kiro makes to the Idea Graveyard MCP server, and the real answer (src/generated.ts). */
export const Mcp: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  return (
    <AbsoluteFill style={{ background: C.void, color: C.bone, padding: '56px 120px' }}>
      <Kicker t={t} chapter="Into my app's repository" criterion="Implementation · MCP + Kiro Power" />
      <div style={{ fontFamily: serif, fontSize: 64, fontWeight: 600, marginTop: 16, opacity: fade(t, 0.2) }}>The evidence, where Biblicuentos is built.</div>
      <div style={{ display: 'flex', gap: 34, marginTop: 26 }}>
        <div style={{ flex: '0 0 700px', display: 'flex', flexDirection: 'column', gap: 26 }}>
          <Panel title="I ask, in my app's repository" style={{ opacity: fade(t, 1), transform: rise(t, 1) }}>
            <div style={{ fontFamily: sans, fontSize: 30, lineHeight: 1.35 }}>Review the paywall against the competition, using the case biblicuentos.</div>
          </Panel>
          <Panel title="Kiro calls the MCP tool" style={{ opacity: fade(t, 3), transform: rise(t, 3) }}>
            <div style={{ fontFamily: mono, fontSize: 25, lineHeight: 1.5 }}>
              <span style={{ color: C.candle }}>idea-graveyard</span> · {MCP.call.name}
              <br />
              <span style={{ color: C.mist }}>{JSON.stringify(MCP.call.args)}</span>
            </div>
          </Panel>
          <Panel title="The Power's skill tells it to" style={{ opacity: fade(t, 11), transform: rise(t, 11) }}>
            {MCP.skillRules.map((r) => (
              <div key={r} style={{ fontFamily: sans, fontSize: 22, lineHeight: 1.4, marginBottom: 8 }}>· {r}</div>
            ))}
          </Panel>
        </div>
        <Panel title="The answer: facts with ids, sources and dates" style={{ flex: 1, opacity: fade(t, 4.5), transform: rise(t, 4.5) }}>
          <div style={{ fontFamily: sans, fontSize: 24, color: C.mist, marginBottom: 20 }}>{MCP.summary}</div>
          {MCP.facts.map((f, i) => (
            <div key={f.id} style={{ borderTop: `1px dashed ${C.line}`, padding: '12px 0', opacity: fade(t, 5.5 + i * 1.3) }}>
              <div style={{ fontFamily: mono, fontSize: 21, color: C.candle }}>[{f.id}]</div>
              <div style={{ fontFamily: serif, fontSize: 27, lineHeight: 1.22, marginTop: 4 }}>{i === 0 ? f.text : `“${f.text}”`}</div>
              <div style={{ fontFamily: mono, fontSize: 18, color: C.mist, marginTop: 6 }}>
                {f.source} · {f.date}
              </div>
            </div>
          ))}
          <div style={{ fontFamily: mono, fontSize: 19, color: C.mist, marginTop: 10, opacity: fade(t, 9.5) }}>how_to_cite: {MCP.howToCite}</div>
        </Panel>
      </div>
      <div style={{ position: 'absolute', top: 896, left: 40, fontFamily: mono, fontSize: 18, color: C.mist, opacity: fade(t, 1) }}>
        Real call and answer from the MCP server in mcp/, captured by video/scripts/snapshot.mjs · {MCP.tools.length} tools
      </div>
    </AbsoluteFill>
  );
};
