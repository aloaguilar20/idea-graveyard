/**
 * CLI: write the market brief for a saved case, to take into a product repository.
 *   npm run brief -- <slug> [--out path]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { buildBrief } from '../src/core/brief';
import { buildReport, type SavedAnalysis } from '../src/core/report';

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: npm run brief -- <slug> [--out path]');
  process.exit(1);
}
const i = process.argv.indexOf('--out');
const out = i > 0 ? process.argv[i + 1] : `market-brief-${slug}.md`;
const saved = JSON.parse(readFileSync(`public/demo/${slug}.json`, 'utf8')) as SavedAnalysis;
writeFileSync(out, buildBrief(buildReport(saved)));
console.log(`Wrote ${out}`);
