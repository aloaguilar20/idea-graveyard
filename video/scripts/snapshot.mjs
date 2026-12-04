// Collects everything the video shows that is not a screenshot, from the repository itself:
//  1. checks that each number the voice-over says is in the saved case (product rule: no evidence, no display);
//  2. reads the real .kiro files shown in the Kiro scene;
//  3. calls the real Idea Graveyard MCP server (stdio) for the tool call shown in the MCP scene.
// Writes src/generated.ts. Fails if a number no longer matches, so a re-dug case cannot ship a stale video.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = resolve('..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));

// 1. Numbers in the voice-over, checked against the committed reports.
const bed = json('public/demo/ai-bedtime-stories.report.json');
const bib = json('public/demo/biblicuentos.report.json');
const paywall = bib.voice.themes.find((t) => t.theme === 'paywall');
const share = Math.round((100 * bib.appNiche.concentration.topRatings) / bib.appNiche.concentration.totalRatings);
const checks = [
  ['AI bedtime stories: 19 with a known status', bed.headline.known, 19],
  ['AI bedtime stories: 8 gone', bed.headline.known - bed.headline.active, 8],
  ['Biblicuentos: 40 listed apps', bib.appNiche.count, 40],
  ['Biblicuentos: top two hold 62% of ratings', share, 62],
  ['Biblicuentos: 438 reviews read', bib.voice.read, 438],
  ['Biblicuentos: 91 unhappy reviews', bib.voice.low, 91],
  ['Biblicuentos: 30 mention paying or the paywall', paywall?.lowReviews, 30],
  ['Biblicuentos: my page says free forever', bib.compare.you.traits.includes('free_forever'), true],
];
const failed = checks.filter(([, got, want]) => got !== want);
for (const [what, got, want] of checks) console.log(`${got === want ? 'ok  ' : 'FAIL'} ${what} (case: ${got}, script: ${want})`);
if (failed.length) {
  console.error(`\n${failed.length} number(s) in the voice-over no longer match the saved case. Update src/script.ts and docs/VOICE_SCRIPT.md.`);
  process.exit(1);
}

// Data for the slides, read from the same reports (no typed numbers).
const rec = bed.peers.find((p) => p.name === 'bedtime-ai.nokk.io');
if (!rec || rec.status !== 'closed') throw new Error('bedtime-ai.nokk.io is no longer a closed peer in the case');
const statusTs = read('src/core/status.ts');
const ruleText = statusTs.match(new RegExp(`'${rec.rule}', '([^']+)'`))?.[1];
if (!ruleText) throw new Error(`rule text for ${rec.rule} not found in src/core/status.ts`);
const lifeYears = Number(bed.headline.text.match(/([\d.]+) years/)?.[1]);
const edge = (key) => {
  const e = bib.compare.edges.find((x) => x.key === key);
  return { label: e.label, have: e.top.have, of: e.top.of };
};
const audio = bib.voice.themes.find((t) => t.theme === 'audio');
const data = {
  bedtime: {
    idea: bed.idea,
    known: bed.headline.known,
    active: bed.headline.active,
    gone: bed.headline.known - bed.headline.active,
    medianMonths: Math.round(lifeYears * 12),
    record: {
      name: rec.name,
      rule: rec.rule,
      ruleText,
      rows: rec.evidence.map((e) => ({ date: e.date, source: e.source, note: e.note })),
    },
  },
  bib: {
    apps: bib.appNiche.count,
    share,
    top: bib.appNiche.concentration.top.map((a) => a.name),
    read: bib.voice.read,
    low: bib.voice.low,
    paywall: paywall.lowReviews,
    audio: audio.lowReviews,
    price: bib.compare.you.price,
    edges: [edge('no_ads'), edge('free_trial'), edge('coloring')],
    nextTest: bib.benchmark.moves[0].title,
    sources: bib.stitch.length,
    sourceLabels: bib.stitch.map((x) => x.label),
    storefronts: bib.appNiche.stores.length,
    // What the most-rated apps do well: the traits most of them say they offer.
    doWell: bib.compare.traits
      .filter((x) => x.top.of && x.top.have / x.top.of >= 0.6)
      .sort((a, b) => b.top.have - a.top.have)
      .slice(0, 3)
      .map((x) => ({ label: x.label, have: x.top.have, of: x.top.of, rest: Math.round((100 * x.rest.have) / x.rest.of) })),
    growApps: bib.growth?.apps?.length ?? 0,
    growMonths: bib.growth?.months?.length ?? 0,
  },
};
console.log(`ok   slides: record ${rec.name} (${rec.evidence.length} rows, rule ${rec.rule}); median ${data.bedtime.medianMonths} months; next test "${data.bib.nextTest}"`);

// 2. Real Kiro files.
const list = (dir) => readdirSync(join(ROOT, dir)).filter((f) => !f.startsWith('.')).sort();
const specs = list('.kiro/specs').map((name) => {
  const tasks = read(`.kiro/specs/${name}/tasks.md`);
  return { name, done: (tasks.match(/^\s*- \[x\]/gim) ?? []).length, total: (tasks.match(/^\s*- \[[ x]\]/gim) ?? []).length };
});
const hookOf = (file) => {
  const h = json(`.kiro/hooks/${file}`).hooks[0];
  return { file, name: h.name, trigger: h.trigger, matcher: h.matcher, command: h.action.command };
};
const pbt = read('tests/pbt/evidence-core.pbt.test.ts');
const p1 = pbt.slice(pbt.indexOf("  it('P1"), pbt.indexOf("  it('P2")).trimEnd();
const kiro = {
  steering: list('.kiro/steering'),
  specs,
  hooks: [hookOf('block-prohibited-sources.json'), hookOf('test-core-on-save.json'), hookOf('ui-tone-on-save.json')],
  agents: list('.kiro/agents').map((f) => f.replace(/\.json$/, '')),
  pbtFiles: list('tests/pbt'),
  pbtSample: p1,
  productRule: read('.kiro/steering/product.md').match(/1\. \*\*(.+?)\*\*/)?.[1] ?? 'No evidence, no display.',
};

// 3. One real MCP call, as Kiro makes it.
const sdk = (p) => import(pathToFileURL(join(ROOT, 'node_modules/@modelcontextprotocol/sdk/dist/esm', p)).href);
const { Client } = await sdk('client/index.js');
const { StdioClientTransport } = await sdk('client/stdio.js');
const client = new Client({ name: 'video-snapshot', version: '1.0.0' });
const tsx = join(ROOT, 'node_modules/.bin/tsx');
if (!existsSync(tsx)) throw new Error('run npm install in the repository root first');
await client.connect(new StdioClientTransport({ command: tsx, args: [join(ROOT, 'mcp/server.ts')], cwd: ROOT, env: { ...process.env, IDEA_GRAVEYARD_HOME: ROOT } }));
const { tools } = await client.listTools();
const args = { case: 'biblicuentos', theme: 'paywall' };
const res = await client.callTool({ name: 'complaints', arguments: args });
await client.close();
const answer = JSON.parse(res.content[0].text);
// The rules the Power's skill gives the agent, quoted from the file.
const skill = read('power/skills/review-against-market/SKILL.md');
const rule = (re) => {
  const m = skill.match(re);
  if (!m) throw new Error(`rule ${re} not found in SKILL.md`);
  return m[0].replace(/\*\*/g, '').replace(/^\s*(\d+\.|-)\s*/, '').trim();
};
const plugin = json('power/plugin.json');
const skillDesc = (name) => read(`power/skills/${name}/SKILL.md`).match(/^description: (.+)$/m)?.[1] ?? '';
const power = {
  name: plugin.name,
  keywords: plugin.keywords,
  skills: list('power/skills').map((name) => ({ name, description: skillDesc(name) })),
};
const mcp = {
  skillRules: [rule(/^- \*\*Cite every market claim.*$/m), rule(/^\d+\. \*\*Propose at most 5 changes\*\*.*$/m), rule(/^- Ask before changing prices.*$/m)],
  tools: tools.map((t) => t.name),
  call: { name: 'complaints', args },
  summary: answer.summary,
  facts: answer.facts.slice(0, 3).map((f) => ({ id: f.id, text: f.quote ?? `${f.theme}: ${f.lowReviews}`, source: f.source, date: f.date })),
  howToCite: answer.how_to_cite,
};
console.log(`ok   MCP: ${tools.length} tools; complaints returned ${answer.facts.length} facts, first ${answer.facts[0].id}`);

const out = `// Generated by scripts/snapshot.mjs on ${new Date().toISOString().slice(0, 10)}. Do not edit.\nexport const KIRO = ${JSON.stringify(kiro, null, 2)} as const;\nexport const MCP = ${JSON.stringify(mcp, null, 2)} as const;\nexport const DATA = ${JSON.stringify(data, null, 2)} as const;\nexport const POWER = ${JSON.stringify(power, null, 2)} as const;\n`;
writeFileSync('src/generated.ts', out);
console.log('wrote src/generated.ts');
