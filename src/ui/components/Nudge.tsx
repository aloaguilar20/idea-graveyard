import type { ReactNode } from 'react';
import type { NudgeLine } from '../nudges';

/**
 * One plain line and, when there is one, the next action (docs/UX_UI.md 2.7). Used where the user waits, is
 * lost or hits an error; never next to evidence. Errors are announced (`live="assertive"`).
 */
export function Nudge({ line, children, live, className }: { line: NudgeLine; children?: ReactNode; live?: 'polite' | 'assertive'; className?: string }) {
  return (
    <div className={`nudge${line.mood === 'oops' ? ' nudge-oops' : ''}${className ? ` ${className}` : ''}`} role={live === 'assertive' ? 'alert' : live ? 'status' : undefined}>
      <p className={line.spectral ? 'spectral' : undefined}>{line.say}</p>
      {children && <div className="nudge-act">{children}</div>}
    </div>
  );
}
