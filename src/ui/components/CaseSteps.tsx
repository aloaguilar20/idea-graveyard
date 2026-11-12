import type { Report } from '../../core/report';

export type StepId = 'graveyard' | 'compare' | 'grow' | 'moves';

export interface Step {
  id: StepId;
  title: string;
  question: string;
  href: string;
}

/** The analysis as one story: what happened, where you stand, how they grow, what to try. Compare only when the App Store was searched. */
export function caseSteps(report: Report, slug: string): Step[] {
  const you = Boolean(report.userProduct);
  const steps: Step[] = [{ id: 'graveyard', title: 'What happened', question: 'Who tried it, and who is still running', href: `#/case/${slug}` }];
  if (report.compare) steps.push({ id: 'compare', title: you ? 'Where you stand' : 'The competition', question: you ? 'You next to the apps that do it' : 'What the apps that do it offer and charge', href: `#/case/${slug}/compare` });
  if (report.growth) steps.push({ id: 'grow', title: 'How they grow', question: 'Review pace and how the top apps get found', href: `#/case/${slug}/grow` });
  steps.push({ id: 'moves', title: 'What to try', question: 'Moves with a cheap test and a measure', href: `#/case/${slug}/moves` });
  return steps;
}

export function CaseSteps({ report, slug, current }: { report: Report; slug: string; current: StepId }) {
  const steps = caseSteps(report, slug);
  const at = steps.findIndex((s) => s.id === current);
  return (
    <nav aria-label="Analysis steps" className="steps">
      <ol>
        {steps.map((s, i) => (
          <li key={s.id} className={i === at ? 'now' : i < at ? 'done' : undefined}>
            <a href={s.href} aria-current={i === at ? 'step' : undefined}>
              <span className="step-n" aria-hidden="true">{i < at ? '✓' : i + 1}</span>
              <span>
                <span className="step-title">{s.title}</span>
                <span className="step-q">{s.question}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** End of each step: where the story goes next. */
export function NextStep({ report, slug, current }: { report: Report; slug: string; current: StepId }) {
  const steps = caseSteps(report, slug);
  const i = steps.findIndex((s) => s.id === current);
  const next = steps[i + 1];
  if (!next) {
    return (
      <div className="card next-step">
        <div className="kicker">You've reached the end of the analysis</div>
        <div className="row" style={{ marginTop: 8 }}>
          {report.compare && <a className="btn" href={`#/case/${slug}/compare`}>Download the market brief for your coding agent</a>}
          <a className="btn" href="#/">Dig another idea</a>
        </div>
      </div>
    );
  }
  return (
    <a className="card next-step hot" href={next.href}>
      <div className="kicker" style={{ color: 'var(--candle)' }}>Next · step {i + 2} of {steps.length}</div>
      <div className="next-title">{next.title} ▸</div>
      <div className="muted">{next.question}</div>
    </a>
  );
}
