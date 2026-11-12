/**
 * Builds public/demo/index.json: one small card per listed demo, so the landing shows real headline
 * numbers without downloading the full reports. Every number comes from buildReport. Runs in `npm run build`.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { buildReport, type SavedAnalysis } from '../src/core/report';
import { DEMOS } from '../src/ui/demos';

type Report = ReturnType<typeof buildReport>;
const load = (slug: string): Report => buildReport(JSON.parse(readFileSync(`public/demo/${slug}.json`, 'utf8')) as SavedAnalysis);

/** A closed product of the same idea with its ghost; if none, an inactive one (the card words each differently). */
function certificateOf(r: Report) {
  const same = (p: Report['peers'][number]) => !p.relevance || p.relevance.value === 'same_idea';
  const best = (status: string) =>
    r.peers
      .filter((p) => p.ghost && p.evidence.length >= 3 && p.status === status && same(p))
      .sort((x, y) => y.evidenceStrength - x.evidenceStrength || y.evidence.length - x.evidence.length)[0];
  const cert = best('closed') ?? best('inactive');
  return (
    cert && {
      name: cert.id,
      status: cert.statusLabel,
      closure: cert.status === 'closed' ? cert.closure : undefined,
      lastAlive: cert.closure?.lastAlive,
      rows: [...cert.evidence].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5).map((e) => ({ date: e.date, source: e.source, note: e.note ?? e.kind })),
    }
  );
}

const cards = DEMOS.filter((d) => existsSync(`public/demo/${d.slug}.json`)).map((d) => {
  const r = load(d.slug);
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
  return { slug: d.slug, title: d.title, idea: r.idea, line, analyzedAt: r.analyzedAt, stitch: r.stitch.map((x) => x.label), lifelines, certificate: certificateOf(r) };
});

// The landing's example record shows how a fate is proven. If no listed case has a closed product, take one
// from another saved case: a real record, labeled with the idea it comes from.
const listed = cards.find((c) => c.certificate?.closure);
const fromOthers = () =>
  ['ai-bedtime-stories', 'bible-stories-kids']
    .filter((s) => existsSync(`public/demo/${s}.json`))
    .map((s) => {
      const r = load(s);
      const cert = certificateOf(r);
      return cert?.closure ? { ...cert, fromIdea: r.idea } : undefined;
    })
    .find(Boolean);
const example = listed ? { ...listed.certificate!, fromIdea: listed.idea } : fromOthers();
writeFileSync('public/demo/index.json', JSON.stringify({ generatedAt: new Date().toISOString(), cards, example }, null, 1));
console.log(`public/demo/index.json: ${cards.length} cards${example ? `, example ${example.name}` : ''}`);
