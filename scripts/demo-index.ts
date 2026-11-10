/**
 * Builds public/demo/index.json: one small card per listed demo, so the landing shows real headline
 * numbers without downloading the full reports. Every number comes from buildReport. Runs in `npm run build`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { buildReport, type SavedAnalysis } from '../src/core/report';
import { DEMOS } from '../src/ui/demos';

const cards = DEMOS.filter((d) => existsSync(`public/demo/${d.slug}.json`)).map((d) => {
  const r = buildReport(JSON.parse(readFileSync(`public/demo/${d.slug}.json`, 'utf8')) as SavedAnalysis);
  const known = r.cohort.active + r.cohort.gone;
  const n = r.appNiche;
  const c = n?.concentration;
  const line =
    r.headline.enough && known >= (n?.count ?? 0)
      ? `${r.cohort.gone} of ${known} are gone`
      : n
        ? `${n.count} listed apps${c?.share !== undefined ? `; the top two hold ${c.share}% of ratings` : ''}`
        : `${known} products with a known fate`;
  const lifelines = r.peers
    .filter((p) => p.inBaseRate && p.launchedAt)
    .slice(0, 22)
    .map((p) => ({ s: p.status === 'active' ? 'a' : 'g', from: p.launchedAt!, to: p.status === 'active' ? r.analyzedAt : (p.closure?.lastAlive ?? r.analyzedAt) }));
  // The record to show on the landing: the closed product with a ghost and the most sources.
  const cert = r.peers
    .filter((p) => p.ghost && p.evidence.length >= 3)
    .sort((x, y) => y.evidenceStrength - x.evidenceStrength || y.evidence.length - x.evidence.length)[0];
  return {
    slug: d.slug,
    title: d.title,
    idea: r.idea,
    line,
    analyzedAt: r.analyzedAt,
    stitch: r.stitch.map((x) => x.label),
    lifelines,
    certificate: cert && {
      name: cert.id,
      status: cert.statusLabel,
      closure: cert.closure,
      rows: [...cert.evidence].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5).map((e) => ({ date: e.date, source: e.source, note: e.note ?? e.kind })),
    },
  };
});
writeFileSync('public/demo/index.json', JSON.stringify({ generatedAt: new Date().toISOString(), cards }, null, 1));
console.log(`public/demo/index.json: ${cards.length} cards`);
