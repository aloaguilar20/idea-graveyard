// Before a deploy: remove from dist/ every demo file that git ignores (cases built from private decks).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
const dir = 'public/demo';
for (const f of existsSync(dir) ? readdirSync(dir) : []) {
  try {
    execFileSync('git', ['check-ignore', '-q', `${dir}/${f}`]);
    rmSync(`dist/demo/${f}`, { force: true });
    console.log(`not deployed: demo/${f}`);
  } catch {
    /* tracked file: deploy it */
  }
}
