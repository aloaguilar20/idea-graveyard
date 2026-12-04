// Idea Graveyard as a Kiro Power: the folder Kiro imports, its two skills, the words that wake it up,
// and the MCP tools it brings. Everything shown is read from power/ and the MCP server (src/generated.ts).
import { MCP, POWER } from '../generated';
import { cueAt } from '../script';
import { C, mono, sans, serif } from '../theme';
import { enter, fade, H, Kicker, Slide, Src, useT } from './kit';

const at = (phrase: string) => cueAt('power', phrase);

const FILES: Array<[string, string]> = [
  ['plugin.json', 'name, keywords, license'],
  ['mcp.json', 'starts our own MCP server'],
  ['server/idea-graveyard-mcp.mjs', 'bundled, runs locally'],
  ['skills/dig-a-market/SKILL.md', ''],
  ['skills/review-against-market/SKILL.md', ''],
  ['demo/', 'saved cases, open instantly'],
];

export const Power: React.FC = () => {
  const t = useT();
  const tPower = at('Kiro Power');
  const tSkills = at('One digs');
  const tOther = at('the other reviews');
  const tWake = at('It wakes up');
  const skills = [
    { name: 'dig-a-market', when: tSkills, line: 'Any idea, from a sentence: who tried it, what happened, the App Store niche.' },
    { name: 'review-against-market', when: tOther, line: "Reads your repository, then your paywall, listing and pricing against the market." },
  ];
  return (
    <Slide glow="#17142a">
      <Kicker t={t} chapter="Into my repo" criterion="Implementation · Kiro Power + MCP" />
      <H t={t} at={0.2} size={70} style={{ marginTop: 16 }}>
        The evidence goes where the product is built.
      </H>
      <div style={{ display: 'flex', gap: 30, marginTop: 34 }}>
        <div style={{ flex: '0 0 560px', background: C.panel, border: `1px solid ${C.line}`, borderTop: `3px solid ${C.ai}`, borderRadius: 16, padding: '20px 24px', ...enter(t, tPower) }}>
          <Src style={{ color: C.ai }}>A Kiro Power · one folder</Src>
          <div style={{ fontFamily: mono, fontSize: 24, marginTop: 10, color: C.bone }}>{POWER.name}-power/</div>
          {FILES.map(([f, note], i) => (
            <div key={f} style={{ fontFamily: mono, fontSize: 18, lineHeight: 1.7, color: C.bone, opacity: fade(t, tPower + 0.4 + i * 0.25) }}>
              <span style={{ color: C.mist }}>├─ </span>
              {f} {note && <span style={{ color: C.mist }}>· {note}</span>}
            </div>
          ))}
          <div style={{ borderTop: `1px dashed ${C.line}`, marginTop: 14, paddingTop: 12, fontFamily: sans, fontSize: 20, lineHeight: 1.45, ...enter(t, tPower + 2.2) }}>
            Kiro → <b>Powers</b> → Add Custom Power → <b>Import power from a folder</b>
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {skills.map((s) => (
            <div key={s.name} style={{ background: C.panel, border: `1px solid ${C.line}`, borderLeft: `4px solid ${C.candle}`, borderRadius: 14, padding: '16px 22px', ...enter(t, s.when) }}>
              <Src style={{ color: C.candle }}>skill · {s.name}</Src>
              <div style={{ fontFamily: serif, fontSize: 31, fontWeight: 600, lineHeight: 1.15, marginTop: 6 }}>{s.line}</div>
            </div>
          ))}
          <div style={{ ...enter(t, tWake) }}>
            <Src>Wakes up when you mention</Src>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginTop: 10 }}>
              {POWER.keywords.slice(0, 14).map((k, i) => (
                <span key={k} style={{ fontFamily: mono, fontSize: 18, padding: '5px 12px', borderRadius: 999, border: `1.5px solid ${C.ai}`, color: C.bone, opacity: fade(t, tWake + 0.15 * i, 0.3) }}>
                  {k}
                </span>
              ))}
            </div>
          </div>
          <div style={{ ...enter(t, tWake + 1.6) }}>
            <Src>{MCP.tools.length} MCP tools, each answer a fact with an id, a source and a date</Src>
            <div style={{ fontFamily: mono, fontSize: 16, color: C.mist, marginTop: 8, lineHeight: 1.5 }}>{MCP.tools.join(' · ')}</div>
          </div>
        </div>
      </div>
    </Slide>
  );
};
