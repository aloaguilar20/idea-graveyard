import type { Report } from '../core/report';
import { fmtDate } from '../ui/format';
import { GrowthPanel } from '../ui/components/GrowthPanel';

/** Step "How they grow": review pace of the top apps next to how they get found (growth-signals). */
export function GrowPage({ report }: { report: Report }) {
  const g = report.growth;
  if (!g) return <p className="warn" style={{ marginTop: 26 }}>This case has no growth signals yet. Add them with <code>npm run growth -- &lt;slug&gt;</code>.</p>;
  const c = g.counts;
  const promoted = Math.max(c.withAdTags, c.withYoutube, c.withPodcast);
  const h1 = c.rising
    ? `${c.rising} of the ${c.apps} top apps ${c.rising === 1 ? 'is' : 'are'} gaining reviews faster than before.`
    : `None of the ${c.apps} top apps is gaining reviews faster than before.`;
  const lede = promoted
    ? 'Below: when each one gained reviews, and what it shows about how it gets found (its own videos, podcasts, ad tags, pages for churches), each with its date and source.'
    : 'We found few promotion signals for these apps in the sources checked.';
  return (
    <>
      <div style={{ marginTop: 26 }} className="kicker">How they grow · {report.idea} · {c.apps} top apps · {fmtDate(report.analyzedAt)}</div>
      <h1>{h1}</h1>
      <p className="lede">{lede} Seen together is not cause: the moves in the next step are tests, not recipes.</p>
      <section style={{ marginTop: 18 }}><GrowthPanel g={g} standalone /></section>
    </>
  );
}
