import { KIRO, MCP } from '../generated';
import { C, mono, serif } from '../theme';
import { enter, H, Kicker, Slide, Src, useT } from './kit';

const Card: React.FC<{ at: number; t: number; path: string; title: string; children: React.ReactNode; accent?: string }> = ({ at, t, path, title, children, accent = C.candle }) => (
  <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderTop: `3px solid ${accent}`, borderRadius: 16, padding: '18px 22px', ...enter(t, at) }}>
    <Src style={{ color: accent, fontSize: 16 }}>{path}</Src>
    <div style={{ fontFamily: serif, fontSize: 32, fontWeight: 600, lineHeight: 1.1, margin: '6px 0 10px' }}>{title}</div>
    {children}
  </div>
);
const Line: React.FC<{ children: React.ReactNode }> = ({ children }) => <div style={{ fontFamily: mono, fontSize: 17, lineHeight: 1.55, color: C.bone }}>{children}</div>;

/** The rules Kiro enforces while the app is built: the real .kiro files (read by scripts/snapshot.mjs). */
export const Kiro: React.FC = () => {
  const t = useT();
  const [block, save, tone] = KIRO.hooks;
  return (
    <Slide>
      <Kicker t={t} chapter="How Kiro built it" criterion="Implementation · Kiro" />
      <H t={t} at={0.2} size={58} style={{ marginTop: 18 }}>
        The product's rule is the process's rule: <span style={{ color: C.candle }}>{KIRO.productRule}</span>
      </H>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.25fr', gap: 20, marginTop: 30 }}>
        <Card t={t} at={0.8} path=".kiro/steering/" title={`${KIRO.steering.length} steering files`}>
          {KIRO.steering.map((f) => (
            <Line key={f}>{f}</Line>
          ))}
        </Card>
        <Card t={t} at={2.8} path={`.kiro/hooks/${block.file}`} title={`${block.trigger}: blocks prohibited sources`} accent={C.ember}>
          <Line>
            <span style={{ color: C.mist }}>runs</span> {block.command.replace('node ', '')}
          </Line>
          <Line>
            <span style={{ color: C.mist }}>exit 2 on</span> devpost.com, producthunt.com, reddit.com, x.com, apps.apple.com, play.google.com
          </Line>
        </Card>
        <Card t={t} at={5.8} path={`.kiro/hooks/${save.file} · ${tone.file}`} title={`${save.trigger}: property tests, UI tone`}>
          <Line>
            <span style={{ color: C.mist }}>on</span> {save.matcher}
          </Line>
          <Line>
            <span style={{ color: C.mist }}>runs</span> {save.command}
          </Line>
          <Line>
            <span style={{ color: C.mist }}>on</span> {tone.matcher} <span style={{ color: C.mist }}>· no predictive language</span>
          </Line>
        </Card>
        <Card t={t} at={8.6} path=".kiro/agents/" title={`${KIRO.agents.length} custom agents`} accent={C.ai}>
          {KIRO.agents.map((a) => (
            <Line key={a}>{a}</Line>
          ))}
        </Card>
        <Card t={t} at={9.4} path="mcp/ · power/" title="Our own MCP server, as a Kiro Power" accent={C.ai}>
          <Line>{MCP.tools.length} tools over saved cases and live sources</Line>
          <Line>skills: review-against-market, dig-a-market</Line>
        </Card>
        <Card t={t} at={7.2} path={`tests/pbt/ · ${KIRO.pbtFiles.length} files · fast-check`} title="A rule that must hold for any input">
          <pre style={{ fontFamily: mono, fontSize: 13, lineHeight: 1.4, margin: 0, whiteSpace: 'pre-wrap', color: C.bone }}>{KIRO.pbtSample.replace(/^ {2}/gm, '')}</pre>
        </Card>
      </div>
    </Slide>
  );
};
