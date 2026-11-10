// Regression (Nov 9, 2026): list_cases read public/demo/index.json (the demo manifest) as a case,
// buildReport threw, and the whole list failed. Runs over the real committed demos.
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildReport } from '../src/core/report';
import { listCases, loadCase } from './runtime';

const repo = resolve(__dirname, '..');

describe('saved cases', () => {
  it('lists only saved analyses, and every listed case builds a report', () => {
    const cases = listCases(repo);
    expect(cases.map((c) => c.slug)).not.toContain('index');
    expect(cases.length).toBeGreaterThan(0);
    for (const { slug } of cases) expect(() => buildReport(loadCase(slug, repo))).not.toThrow();
  });

  it('does not open the demo manifest as a case', () => {
    expect(() => loadCase('index', repo)).toThrow(/No case "index"/);
  });
});
