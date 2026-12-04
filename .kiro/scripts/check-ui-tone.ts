/**
 * PostFileSave hook: the UI may not promise outcomes.
 *
 * Runs the engine's own tone rule (src/core/tone.ts, property P6/P10) over the text in src/ui and
 * src/pages, so a sentence like "your idea will succeed" or "70% probability" fails on save, the
 * same way it fails in the engine's tests. Only predictive language is checked here: the UI has
 * legitimate buttons such as "Copy brief", so the copy-language rule stays in the engine tests.
 *
 * Exit codes: 0 = clean, 1 = violations (listed on stderr with file and line).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { checkTone } from '../../src/core/tone';

const roots = ['src/ui', 'src/pages'];
const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx|ts)$/.test(name) && !/\.test\./.test(name)) files.push(p);
  }
};
roots.forEach(walk);

let bad = 0;
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return; // comments explain the rule; they are not shown
    for (const v of checkTone(line).filter((x) => x.reason === 'predictive_language')) {
      console.error(`${file}:${i + 1}  "${v.phrase}"  (${v.reason}: describe what happened, never predict)`);
      bad++;
    }
  });
}
if (bad) {
  console.error(`\n${bad} predictive phrase(s) in UI text. Rule: .kiro/steering/product.md, "No predictions".`);
  process.exit(1);
}
console.log(`tone ok: ${files.length} UI files, no predictive language`);
