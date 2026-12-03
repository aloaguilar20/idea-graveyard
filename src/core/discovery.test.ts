import { describe, expect, it } from 'vitest';
import { groupCandidates, type Candidate } from './discovery';
import { productHost, registrableDomain } from './hosts';
import { appPhrases, proposeTerms } from './terms';

describe('proposeTerms', () => {
  it('keeps specific two-word phrases first', () => {
    expect(proposeTerms('AI bedtime stories for kids')).toEqual(['ai bedtime stories', 'ai bedtime', 'bedtime stories', 'kids bedtime']);
  });
  it('keeps a 3-word idea whole (regression: "AI code editor" became "ai code" and "code editor", Kiro dig, Nov 14)', () => {
    expect(proposeTerms('AI code editor')[0]).toBe('ai code editor');
  });
  it('no single words when there are phrases (regression: "stories", "bible", "kids" all too broad, Nov 9)', () => {
    expect(proposeTerms('Bible stories for kids')).toEqual(['bible stories', 'kids bible']);
    expect(appPhrases('Bible stories for kids')).toEqual(['bible stories for kids', 'kids bible stories', 'bible for kids', 'kids bible', "children's bible", 'bible stories']);
  });
  it('searches the store the way parents type it, whatever word the idea uses (regression: Theo missed, Nov 13)', () => {
    expect(appPhrases('illustrated Bible stories app for children')).toEqual([
      'bible stories for kids',
      'kids bible stories',
      'bible for kids',
      'kids bible',
      "children's bible",
      'illustrated bible stories for children',
    ]);
  });
  it('drops filler words', () => {
    const t = proposeTerms('A simple app to help developers monitor uptime and status pages');
    expect(t).toContain('status pages');
    expect(t).not.toContain('app');
    expect(t.length).toBeLessThanOrEqual(6);
  });
});

describe('hosts', () => {
  it('keeps subdomain products apart (validation: bedtime-ai.nokk.io)', () => {
    expect(productHost('bedtime-ai.nokk.io')).toBe('bedtime-ai.nokk.io');
    expect(productHost('www.storybooks.app')).toBe('storybooks.app');
    expect(productHost('app.example.com')).toBe('example.com');
  });
  it('treats multi-tenant subdomains as the registrable unit', () => {
    expect(registrableDomain('beru-bedtime-stories.vercel.app')).toBe('beru-bedtime-stories.vercel.app');
    expect(registrableDomain('shop.example.co.uk')).toBe('example.co.uk');
  });
});

const c = (over: Partial<Candidate>): Candidate => ({ source: 'show_hn', term: 't', url: 'https://a.com', title: 'x', sourceUrl: 'https://news.ycombinator.com/item?id=1', ...over });

describe('groupCandidates', () => {
  it('merges www and repo homepage into one site peer, keeps repo-only peers', () => {
    const r = groupCandidates([
      c({ url: 'https://www.fantasaur.com', term: 'bedtime stories', date: '2023-12-27' }),
      c({ url: 'https://fantasaur.com/', term: 'kids stories', date: '2023-09-07' }),
      c({ source: 'github', url: 'https://github.com/a/b', repo: { fullName: 'a/b', url: 'https://github.com/a/b', archived: false, stars: 3 } }),
    ]);
    expect(r.peers.map((p) => p.id)).toEqual(['fantasaur.com', 'repo:a/b']);
    expect(r.peers[0]).toMatchObject({ matchedTerms: ['bedtime stories', 'kids stories'], launchedAt: '2023-09-07' });
  });
  it('drops prohibited and non-product URLs', () => {
    const r = groupCandidates([
      c({ url: 'https://twitter.com/laktek/status/1' }),
      c({ url: 'https://www.youtube.com/watch?v=1' }),
      c({ url: 'https://apps.apple.com/app/id1' }),
      c({ url: 'not a url' }),
    ]);
    expect(r.peers).toEqual([]);
    expect(r.dropped).toEqual({ prohibited: 2, notAProduct: 1, invalidUrl: 1 });
  });
  it('caps and reports it', () => {
    const many = Array.from({ length: 45 }, (_, i) => c({ url: `https://p${i}.com` }));
    const r = groupCandidates(many);
    expect(r.peers).toHaveLength(40);
    expect(r).toMatchObject({ found: 45, capped: true });
  });
  it('GitHub stars count like HN points, so a starred repo is not pushed out by small Show HN posts (regression: Kiro dig, Nov 14)', () => {
    const posts = Array.from({ length: 45 }, (_, i) => c({ url: `https://p${i}.com`, date: '2024-01-01', points: 9 + (i % 5) }));
    const starred = c({ source: 'github', url: 'https://github.com/continuedev/continue', date: '2023-05-01', repo: { fullName: 'continuedev/continue', url: 'https://github.com/continuedev/continue', archived: false, stars: 30000 } });
    const r = groupCandidates([...posts, starred]);
    expect(r.peers.map((p) => p.id)).toContain('repo:continuedev/continue');
  });
  it('every launch era keeps places, and GitHub-only repos fill at most half (regression: Kiro dig, Nov 16, 33 of 40 were 2025–26 repos)', () => {
    const repo = (i: number) => c({ source: 'github', url: `https://github.com/agents/r${i}`, date: '2026-02-01', repo: { fullName: `agents/r${i}`, url: `https://github.com/agents/r${i}`, archived: false, stars: 50000 + i } });
    const old = (i: number) => c({ url: `https://old${i}.com`, date: `201${4 + (i % 5)}-06-01`, points: 5 });
    const r = groupCandidates([...Array.from({ length: 60 }, (_, i) => repo(i)), ...Array.from({ length: 10 }, (_, i) => old(i))]);
    expect(r.peers).toHaveLength(30);
    expect(r.peers.filter((p) => p.kind === 'repo')).toHaveLength(20);
    expect(r.peers.filter((p) => p.id.startsWith('old'))).toHaveLength(10);
  });
  it('a competitor you named is never cut by the cap, and HN points beat age for the other places', () => {
    const many = Array.from({ length: 45 }, (_, i) => c({ url: `https://p${i}.com`, date: `2014-01-${String((i % 28) + 1).padStart(2, '0')}` }));
    const noticed = c({ url: 'https://noticed.dev', date: '2025-06-01', points: 400 });
    const named = c({ source: 'named', url: 'https://cursor.com/', term: 'cursor.com', title: 'cursor.com', date: undefined });
    const r = groupCandidates([...many, noticed, named]);
    expect(r.peers[0].id).toBe('cursor.com');
    expect(r.peers.map((p) => p.id)).toContain('noticed.dev');
  });
});
