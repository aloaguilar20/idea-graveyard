import { buildBenchmark, type Benchmark, type BenchPrice, type PageFacts, type Peer } from '../src/core';

type Finding = { model: BenchPrice['model']; entry?: BenchPrice['entry']; source?: { url: string } };

export function benchmarkFromAnalysis(a: {
  peers: Peer[];
  prices: Record<string, Finding>;
  facts: Record<string, PageFacts>;
  userProduct?: { facts?: PageFacts; price?: Finding };
}): Benchmark {
  const toBench = (f: Finding): BenchPrice => ({ model: f.model, entry: f.entry, sourceUrl: f.source?.url });
  const prices = Object.fromEntries(Object.entries(a.prices ?? {}).map(([k, f]) => [k, toBench(f)]));
  const user = a.userProduct?.facts || a.userProduct?.price
    ? { facts: a.userProduct.facts, price: a.userProduct.price ? toBench(a.userProduct.price) : undefined, label: 'your page' as const }
    : undefined;
  return buildBenchmark({ peers: a.peers, prices, facts: a.facts ?? {}, user });
}

export function printBenchmark(b: Benchmark) {
  console.log(`\nBENCHMARK (${b.activeCount} active, ${b.closedCount} closed or inactive, same idea)`);
  for (const t of b.traits) console.log(`  ${t.trait.padEnd(20)} active ${t.activeHave}/${t.activeWithData}   closed ${t.closedHave}/${t.closedWithData}`);
  if (b.entryPrice) console.log(`  entry price: median ${b.entryPrice.currency} ${b.entryPrice.median} (range ${b.entryPrice.min}–${b.entryPrice.max}, ${b.entryPrice.count} peers${b.entryPrice.period ? `, per ${b.entryPrice.period}` : ''})`);
  console.log(`  launch channels: ${b.launchChannels.map((c) => `${c.channel} ${c.active} active / ${c.closed} closed`).join('; ')}`);
  for (const g of b.gaps) console.log(`  GAP: ${g.text}`);
  console.log(`${b.mode === 'launch' ? 'LAUNCH PLAYBOOK' : 'PLAYBOOK'}:`);
  b.playbook.forEach((r, i) => console.log(`  ${i + 1}. [${r.kind}] ${r.observation}${r.contrast ? ` ${r.contrast}` : ''}${r.gap ? ` ${r.gap}` : ''}\n     ${r.action}  [${r.supporters.map((s) => s.peerId).join(', ')}]`));
}
