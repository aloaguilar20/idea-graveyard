// Recompute the benchmark from a saved demo without re-running discovery: npm run bench -- <slug>
import { readFileSync } from 'node:fs';
import { benchmarkFromAnalysis, printBenchmark } from './bench-lib';
const slug = process.argv[2];
if (!slug) { console.error('Usage: npm run bench -- <slug>'); process.exit(1); }
printBenchmark(benchmarkFromAnalysis(JSON.parse(readFileSync(`public/demo/${slug}.json`, 'utf8'))));
