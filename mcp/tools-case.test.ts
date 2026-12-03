// get_peers puts statuses in front of the agent, so product rule 1 holds here too: no dated evidence, no status.
// Runs over the real committed demos, plus one case with the evidence of a closed product stripped out.
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildReport } from '../src/core/report';
import { listCases, loadCase } from './runtime';
import { peerFacts } from './tools-case';
const repo = resolve(__dirname, '..');
const demos = listCases(repo).filter((c) => c.dir.endsWith('demo'));
const isDate = (d: unknown) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d);

describe('get_peers', () => {
  it('shows a status other than Unknown only with dated evidence, in every demo case', () => {
    expect(demos.length).toBeGreaterThan(0);
    for (const { slug } of demos) {
      const { facts } = peerFacts(slug, buildReport(loadCase(slug, repo)), { all: true, limit: 1000 });
      for (const f of facts.filter((x) => x.id.includes(':peer:'))) {
        if (f.status === 'Unknown') continue;
        expect((f.evidence as Array<{ date: string }>).some((e) => isDate(e.date)), `${f.id}`).toBe(true);
      }
    }
  });

  it('shows a closed product as Unknown when its evidence has no dates', () => {
    const saved = loadCase('ai-bedtime-stories', repo);
    const report = buildReport(saved);
    const closed = report.peers.find((p) => p.status === 'closed');
    expect(closed).toBeDefined();
    const broken = { ...report, peers: report.peers.map((p) => (p.id === closed!.id ? { ...p, evidence: p.evidence.map((e) => ({ ...e, date: '' as never })) } : p)) };
    const fact = peerFacts('x', broken, { all: true, limit: 1000 }).facts.find((f) => f.id === `case:x:peer:${closed!.id}`)!;
    expect(fact.status).toBe('Unknown');
    expect(fact.closure).toBeUndefined();
    expect(fact.lastLiveCapture).toBeUndefined();
  });

  it('never calls a similar idea a copy', () => {
    for (const { slug } of demos) {
      const text = JSON.stringify(peerFacts(slug, buildReport(loadCase(slug, repo)), { all: true, limit: 1000 }));
      expect(text).not.toMatch(/\bcop(y|ied|ies)\b/i);
    }
  });
});
