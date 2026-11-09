// Writes the UI report for a saved demo: npm run report -- <slug>  →  public/demo/<slug>.report.json
import { readFileSync, writeFileSync } from 'node:fs';
import { buildReport, type SavedAnalysis } from '../src/core/report';
const slug = process.argv[2];
if (!slug) { console.error('Usage: npm run report -- <slug>'); process.exit(1); }
const r = buildReport(JSON.parse(readFileSync(`public/demo/${slug}.json`, 'utf8')) as SavedAnalysis);
writeFileSync(`public/demo/${slug}.report.json`, JSON.stringify(r, null, 2));
console.log(`cohort ${r.cohort.active} alive / ${r.cohort.gone} gone · moves ${r.benchmark.moves.length} · ${r.headline.text}`);
