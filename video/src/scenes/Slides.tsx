// Text slides built in Remotion. Every number comes from DATA (src/generated.ts), read from the saved cases.
import { interpolate } from 'remotion';
import { DATA, KIRO } from '../generated';
import { C, mono, sans, serif } from '../theme';
import { Big, count, enter, fade, H, Kicker, Slide, Src, useT } from './kit';

const fmtDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

/** The founder's question, line by line. */
export const Problem: React.FC = () => {
  const t = useT();
  const lines: Array<[number, string, string?]> = [
    [0.8, 'Who tried this before me?'],
    [2.6, 'What happened to them?'],
    [6.4, 'I want the answer before', C.mist],
    [7.4, 'the launch budget is spent, not after.', C.mist],
  ];
  return (
    <Slide>
      <Kicker t={t} chapter="The question" criterion="Potential impact" />
      <div style={{ marginTop: 90 }}>
        {lines.map(([at, s, color], i) => (
          <H key={s} t={t} at={at} size={i < 2 ? 112 : 64} style={{ color: color ?? C.bone, marginTop: i === 2 ? 70 : i ? 10 : 0, fontWeight: i < 2 ? 600 : 500 }}>
            {s}
          </H>
        ))}
      </div>
    </Slide>
  );
};

/** 8 of 19: candles and stones appear one by one. */
export const Graveyard: React.FC = () => {
  const t = useT();
  const d = DATA.bedtime;
  const marks = Array.from({ length: d.known }, (_, i) => i < d.gone);
  return (
    <Slide glow="#1b1514">
      <Kicker t={t} chapter={`Case · ${d.idea}`} criterion="Innovation · the dead next to the living" />
      <div style={{ display: 'flex', gap: 110, marginTop: 70, alignItems: 'flex-start' }}>
        <div style={{ flex: '0 0 760px' }}>
          <div style={enter(t, 0.4)}>
            <Big value={count(t, 0.6, d.gone)} of={`of ${d.known}`} color={C.ember} size={210} />
          </div>
          <H t={t} at={1.2} size={64} style={{ marginTop: 18 }}>are gone.</H>
          <div style={{ fontFamily: sans, fontSize: 32, lineHeight: 1.4, color: C.bone, marginTop: 44, ...enter(t, 6) }}>
            Half of the closed sites were last seen alive within about <span style={{ color: C.candle }}>{d.medianMonths} months</span> of launch.
          </div>
          <Src style={{ marginTop: 22, ...enter(t, 6.4) }}>{d.active} still running · each status from dated evidence</Src>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 92px)', gap: 26, marginTop: 40 }}>
          {marks.map((gone, i) => {
            const at = 1.6 + i * 0.16;
            const flick = 0.8 + 0.2 * Math.sin(t * 6 + i * 2.1);
            return (
              <div key={i} style={{ height: 120, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', opacity: fade(t, at, 0.3) }}>
                {gone ? (
                  <div style={{ width: 60, height: 76, borderRadius: '30px 30px 4px 4px', background: 'linear-gradient(#3d4553, #20252d)' }} />
                ) : (
                  <div style={{ position: 'relative', width: 12, height: 92, background: 'linear-gradient(#efe3c6, #8d8471)', borderRadius: 3 }}>
                    <div style={{ position: 'absolute', left: -44, top: -64, width: 100, height: 100, borderRadius: '50%', background: `radial-gradient(circle, rgba(242,176,74,${0.38 * flick}) 0%, transparent 70%)` }} />
                    <div style={{ position: 'absolute', left: 1, top: -20, width: 10, height: 18, borderRadius: '50% 50% 40% 40%', background: '#ffd98a', opacity: flick }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Slide>
  );
};

const SOURCE_COLOR: Record<string, string> = { 'Hacker News': C.ember, GitHub: C.bone, 'Wayback Machine': C.candle, 'Idea Graveyard check': '#7fb6ff' };

/** The Frankenstein slide: one record assembled from sources that were never meant to work together. */
export const Stitch: React.FC = () => {
  const t = useT();
  const r = DATA.bedtime.record;
  return (
    <Slide>
      <Kicker t={t} chapter="How a death is proven" criterion="Frankenstein · stitched sources" />
      <H t={t} at={0.3} size={68} style={{ marginTop: 22 }}>
        One dated record, stitched from sources <br />
        that were never meant to work together.
      </H>
      <div style={{ display: 'flex', gap: 60, marginTop: 44 }}>
        <div style={{ flex: '0 0 1020px' }}>
          <Src style={{ marginBottom: 12, ...enter(t, 1) }}>{r.name}</Src>
          {r.rows.map((row, i) => {
            const at = 1.4 + i * 0.9;
            const x = interpolate(fade(t, at, 0.6), [0, 1], [i % 2 ? 160 : -160, 0]);
            const color = SOURCE_COLOR[row.source] ?? C.bone;
            return (
              <div key={i}>
                {i > 0 && <div style={{ height: 0, borderTop: `2.5px dashed ${C.ember}`, opacity: fade(t, at + 0.4) * 0.8, margin: '0 0' }} />}
                <div style={{ display: 'flex', alignItems: 'center', gap: 26, padding: '15px 22px', background: C.panel, opacity: fade(t, at, 0.5), transform: `translateX(${x}px)` }}>
                  <div style={{ fontFamily: mono, fontSize: 22, width: 190, color: row.source === 'Idea Graveyard check' ? C.ember : C.mist }}>{fmtDate(row.date)}</div>
                  <div style={{ fontFamily: sans, fontSize: 25, flex: 1 }}>{row.note}</div>
                  <div style={{ fontFamily: mono, fontSize: 18, color, border: `1.5px dashed ${color}`, borderRadius: 8, padding: '4px 10px' }}>{row.source}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 26 }}>
          <div style={{ border: `1.5px solid ${C.ember}`, borderRadius: 16, padding: '22px 24px', ...enter(t, 7) }}>
            <div style={{ fontFamily: sans, fontSize: 17, letterSpacing: '0.14em', color: C.ember }}>STATUS: CLOSED</div>
            <div style={{ fontFamily: serif, fontSize: 31, lineHeight: 1.22, marginTop: 10 }}>{r.ruleText}</div>
            <Src style={{ marginTop: 12 }}>written rule · src/core/status.ts</Src>
          </div>
          <div style={{ border: `1.5px solid ${C.ai}`, borderRadius: 16, padding: '22px 24px', ...enter(t, 9.6) }}>
            <div style={{ fontFamily: sans, fontSize: 17, letterSpacing: '0.14em', color: C.ai }}>THE AI ONLY READS</div>
            <div style={{ fontFamily: serif, fontSize: 31, lineHeight: 1.22, marginTop: 10 }}>It never decides a status. Every quote it uses is checked against the page.</div>
          </div>
        </div>
      </div>
    </Slide>
  );
};

/** My market: how crowded it is, what the most-rated do well, and what my page says that few of them say. */
export const Market: React.FC = () => {
  const t = useT();
  const b = DATA.bib;
  const Dots: React.FC<{ have: number; of: number; color: string }> = ({ have, of, color }) => (
    <div style={{ display: 'flex', gap: 7, marginTop: 10 }}>
      {Array.from({ length: of }, (_, k) => (
        <div key={k} style={{ width: 20, height: 20, borderRadius: '50%', background: k < have ? color : 'transparent', border: `2px solid ${k < have ? color : C.line}` }} />
      ))}
    </div>
  );
  const Col: React.FC<{ at: number; head: string; children: React.ReactNode }> = ({ at, head, children }) => (
    <div style={{ flex: 1, ...enter(t, at) }}>
      <div style={{ fontFamily: sans, fontSize: 19, letterSpacing: '0.14em', color: C.mist, textTransform: 'uppercase' }}>{head}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>{children}</div>
    </div>
  );
  const Card: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => (
    <div style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 14, padding: '14px 20px', ...enter(t, at) }}>{children}</div>
  );
  return (
    <Slide>
      <Kicker t={t} chapter="My app · Biblicuentos" criterion="Potential impact · research before launch" />
      <div style={{ display: 'flex', gap: 90, marginTop: 34, alignItems: 'flex-end' }}>
        <div style={enter(t, 0.3)}>
          <Big value={count(t, 0.4, b.apps)} size={150} />
          <div style={{ fontFamily: sans, fontSize: 27, marginTop: 8 }}>apps already do this</div>
          <Src style={{ marginTop: 6 }}>App Store, {b.storefronts} storefronts</Src>
        </div>
        <div style={enter(t, 2.2)}>
          <Big value={`${count(t, 2.3, b.share)}%`} size={150} color={C.candle} />
          <div style={{ fontFamily: sans, fontSize: 27, marginTop: 8 }}>of all ratings held by the top two</div>
          <Src style={{ marginTop: 6 }}>{b.top.join(' · ')}</Src>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 50, marginTop: 50 }}>
        <Col at={5.2} head="What the 8 most-rated do well">
          {b.doWell.map((d, i) => (
            <Card key={d.label} at={5.5 + i * 0.4}>
              <div style={{ fontFamily: serif, fontSize: 32, fontWeight: 600 }}>{d.label}</div>
              <Dots have={d.have} of={d.of} color={C.bone} />
              <Src style={{ marginTop: 8 }}>{d.have} of {d.of} most-rated · {d.rest}% of the rest</Src>
            </Card>
          ))}
        </Col>
        <Col at={8.6} head="My page says it · few of them do">
          {b.edges.map((e, i) => (
            <Card key={e.label} at={8.9 + i * 0.4}>
              <div style={{ fontFamily: serif, fontSize: 32, fontWeight: 600, color: C.candle }}>{e.label}</div>
              <Dots have={e.have} of={e.of} color={C.candle} />
              <Src style={{ marginTop: 8 }}>{e.have} of {e.of} most-rated say it · I do</Src>
            </Card>
          ))}
        </Col>
      </div>
    </Slide>
  );
};

/** What changed in my launch: three decisions, each with the count behind it. */
export const Decisions: React.FC = () => {
  const t = useT();
  const b = DATA.bib;
  const cards = [
    { at: 1.2, n: '01', title: 'Lead with what is free', fact: `${b.paywall} of ${b.low}`, why: 'unhappy reviews of competitors are about paying or the paywall. My page already gives stories free.' },
    { at: 4.4, n: '02', title: 'Say what few of them say', fact: `${b.edges[0].have} of ${b.edges[0].of}`, why: `most-rated apps say "no ads". Free trial ${b.edges[1].have} of ${b.edges[1].of}. I say both.` },
    { at: 7.6, n: '03', title: `Next test: ${b.nextTest.charAt(0).toLowerCase()}${b.nextTest.slice(1)}`, fact: `${b.audio} of ${b.low}`, why: 'unhappy reviews are about audio, voice or sound: the next complaint after paying.' },
  ];
  return (
    <Slide glow="#1a170f">
      <Kicker t={t} chapter="What changed in my launch" criterion="Potential impact" />
      <H t={t} at={0.3} size={76} style={{ marginTop: 22 }}>
        Fixed before launch, not after.
      </H>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 40 }}>
        {cards.map((c) => (
          <div key={c.n} style={{ display: 'flex', gap: 34, alignItems: 'center', background: C.panel, border: `1px solid ${C.line}`, borderLeft: `4px solid ${C.candle}`, borderRadius: 16, padding: '22px 30px', ...enter(t, c.at) }}>
            <div style={{ fontFamily: mono, fontSize: 22, color: C.candle, width: 40 }}>{c.n}</div>
            <div style={{ flex: '0 0 760px', fontFamily: serif, fontSize: 42, fontWeight: 600, lineHeight: 1.1 }}>{c.title}</div>
            <div style={{ flex: 1 }}>
              <span style={{ fontFamily: serif, fontSize: 46, fontWeight: 600, color: C.ember }}>{c.fact}</span>{' '}
              <span style={{ fontFamily: sans, fontSize: 23, lineHeight: 1.35 }}>{c.why}</span>
            </div>
          </div>
        ))}
      </div>
      <div style={{ fontFamily: serif, fontSize: 40, color: C.candle, marginTop: 34, ...enter(t, 11) }}>Tests, not promises.</div>
    </Slide>
  );
};

/** Spec first: requirements → design → tasks for each spec, with the real task counts. */
export const KiroSpec: React.FC = () => {
  const t = useT();
  const steps = ['requirements.md', 'design.md', 'tasks.md'];
  return (
    <Slide>
      <Kicker t={t} chapter="How Kiro built it" criterion="Implementation · Kiro" />
      <H t={t} at={0.3} size={80} style={{ marginTop: 22 }}>
        Spec first.
      </H>
      <div style={{ display: 'flex', gap: 18, alignItems: 'center', marginTop: 34, ...enter(t, 0.9) }}>
        {steps.map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 18, opacity: fade(t, 0.9 + i * 0.5) }}>
            {i > 0 && <div style={{ fontFamily: mono, fontSize: 30, color: C.candle }}>→</div>}
            <div style={{ fontFamily: mono, fontSize: 26, padding: '12px 20px', border: `1.5px solid ${C.line}`, borderRadius: 12, background: C.panel }}>{s}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, marginTop: 46 }}>
        {KIRO.specs.map((s, i) => {
          const at = 2.6 + i * 0.5;
          const done = count(t, at + 0.2, s.done, 1);
          return (
            <div key={s.name} style={{ background: C.panel, border: `1px solid ${C.line}`, borderRadius: 16, padding: '20px 26px', ...enter(t, at) }}>
              <Src style={{ color: C.candle }}>.kiro/specs/{s.name}/</Src>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 }}>
                <div style={{ fontFamily: serif, fontSize: 40, fontWeight: 600 }}>{s.name.replace(/-/g, ' ')}</div>
                <div style={{ fontFamily: mono, fontSize: 24 }}>
                  {done}/{s.total} tasks
                </div>
              </div>
              <div style={{ height: 8, borderRadius: 4, background: C.line, marginTop: 14 }}>
                <div style={{ height: 8, borderRadius: 4, background: C.candle, width: `${(100 * done) / s.total}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </Slide>
  );
};

/** What the judges saw, by question. */
export const Recap: React.FC = () => {
  const t = useT();
  const rows: Array<[string, string]> = [
    ['Potential impact', `Exhaustive market research in minutes: what the survivors do well, what ${DATA.bib.low} unhappy reviews say, the market by date. A founder fixes the product before launch.`],
    ['Innovation', `The living next to the dead (${DATA.bedtime.gone} of ${DATA.bedtime.known} gone), each fate proven by written rules, the AI kept to reading.`],
    ['Frankenstein', `${DATA.bib.sources} sources stitched into one record per product: ${DATA.bib.sourceLabels.join(', ')}.`],
    ['Implementation', `Kiro: ${KIRO.specs.length} specs, ${KIRO.steering.length} steering files, ${KIRO.hooks.length} hooks, ${KIRO.agents.length} custom agents, property tests, and a Kiro Power with our own MCP server for any idea.`],
    ['Design', 'One story page per case: a verdict, six chapters, every claim one click from its source.'],
  ];
  return (
    <Slide>
      <Kicker t={t} chapter="What you just saw" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, marginTop: 40 }}>
        {rows.map(([k, v], i) => (
          <div key={k} style={{ display: 'flex', gap: 34, alignItems: 'baseline', borderTop: `1px solid ${C.line}`, paddingTop: 22, ...enter(t, 0.5 + i * 0.9) }}>
            <div style={{ flex: '0 0 360px', fontFamily: sans, fontSize: 22, letterSpacing: '0.14em', textTransform: 'uppercase', color: C.candle }}>{k}</div>
            <div style={{ fontFamily: serif, fontSize: 38, lineHeight: 1.2 }}>{v}</div>
          </div>
        ))}
      </div>
    </Slide>
  );
};
