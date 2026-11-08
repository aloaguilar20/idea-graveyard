/**
 * Property-based tests over the real evidence engine (src/core).
 * Properties from .kiro/specs/evidence-core/requirements.md (P1, P2, P3, P5, P6, P7).
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  buildAnalysis,
  decideStatus,
  describeBaseRate,
  describeCoverage,
  isIsoDate,
  passesTone,
  withoutPeer,
  type IsoDate,
  type Peer,
  type PeerSignals,
} from '../../src/core';

const BASE = Date.parse('2010-01-01T00:00:00Z');
const isoDate = (min = 0, max = 6200): fc.Arbitrary<IsoDate> =>
  fc.integer({ min, max }).map((d) => new Date(BASE + d * 86_400_000).toISOString().slice(0, 10));

const NOW: IsoDate = '2026-11-08';
const pastDate = isoDate(0, 6155); // up to NOW
const opt = <T>(a: fc.Arbitrary<T>) => fc.option(a, { nil: undefined });

const httpArb = fc.record({
  checkedAt: fc.constant(NOW),
  responds: fc.boolean(),
  statusCode: opt(fc.constantFrom(200, 301, 403, 404, 500)),
  error: opt(fc.constantFrom('ENOTFOUND', 'ECONNREFUSED', 'timeout')),
  finalUrl: opt(fc.webUrl()),
  crossDomainRedirect: fc.boolean(),
  forSaleRedirect: fc.boolean(),
  parked: fc.boolean(),
});

const signalsArb: fc.Arbitrary<PeerSignals> = fc.oneof(
  fc.record({
    kind: fc.constant('site' as const),
    http: opt(httpArb),
    dns: opt(fc.record({ checkedAt: fc.constant(NOW), resolves: fc.constantFrom(true, false, null) })),
    wayback: opt(fc.record({ captures: fc.nat(500), lastLive: opt(pastDate), lastChange: opt(pastDate) })),
    repo: opt(fc.record({ url: fc.webUrl(), archived: fc.boolean(), lastCommit: opt(pastDate) })),
    announcements: opt(fc.array(fc.record({ kind: fc.constantFrom('shutdown' as const, 'acquisition' as const), date: pastDate, url: fc.webUrl(), source: fc.constant('Blog') }), { maxLength: 3 })),
    posts: opt(fc.array(fc.record({ date: pastDate, url: fc.webUrl(), source: fc.constant('Hacker News') }), { maxLength: 3 })),
  }),
  fc.record({
    kind: fc.constant('repo' as const),
    repo: opt(fc.record({ url: fc.webUrl(), archived: fc.boolean(), lastCommit: opt(pastDate) })),
    posts: opt(fc.array(fc.record({ date: pastDate, url: fc.webUrl(), source: fc.constant('Hacker News') }), { maxLength: 2 })),
  }),
  fc.record({
    kind: fc.constant('app' as const),
    app: opt(fc.record({ url: fc.webUrl(), listedToday: fc.boolean(), lastVersion: opt(pastDate), knownFromOtherSource: fc.boolean() })),
  }),
);

const peerArb = (id: string): fc.Arbitrary<Peer> =>
  fc.record({
    signals: signalsArb,
    launchedAt: opt(pastDate),
    relevance: opt(fc.constantFrom('same_idea' as const, 'adjacent' as const, 'unrelated' as const)),
    isUserProduct: fc.integer({ min: 0, max: 9 }).map((n) => n === 0),
    appSearchOnly: fc.boolean(),
  }).map(({ signals, ...rest }) => ({
    id,
    name: id,
    kind: signals.kind,
    url: `https://${id}`,
    matchedTerms: ['term'],
    ...rest,
    claim: decideStatus(signals, NOW),
  }));

const peersArb = fc
  .uniqueArray(fc.domain(), { minLength: 0, maxLength: 30 })
  .chain((ids) => (ids.length ? fc.tuple(...ids.map(peerArb)) : fc.constant([] as Peer[])));

const analyze = (peers: readonly Peer[]) => buildAnalysis({ peers, analyzedAt: NOW, sources: [{ source: 'show_hn', state: 'checked' }] });

describe('evidence-core properties', () => {
  it('P1: every known status has at least one evidence item with a valid date', () => {
    fc.assert(
      fc.property(signalsArb, (s) => {
        const c = decideStatus(s, NOW);
        if (c.status === 'unknown') return true;
        return c.evidence.length >= 1 && c.evidence.every((e) => isIsoDate(e.date) && e.url.length > 0 && e.source.length > 0);
      }),
      { numRuns: 2000 },
    );
  });

  it('P2: with fewer than 8 known peers, the base-rate text has no percentage', () => {
    fc.assert(
      fc.property(peersArb, (peers) => {
        const a = analyze(peers);
        if (a.baseRate.enough) return true;
        return !a.baseRateText.includes('%');
      }),
      { numRuns: 500 },
    );
  });

  it('P3: removing a peer and adding it back leaves the analysis unchanged', () => {
    fc.assert(
      fc.property(peersArb.filter((p) => p.length > 0), fc.nat(), fc.nat(), (peers, pick, pos) => {
        const target = peers[pick % peers.length];
        const rest = withoutPeer(peers, target.id);
        const readded = [...rest.slice(0, pos % (rest.length + 1)), target, ...rest.slice(pos % (rest.length + 1))];
        expect(analyze(readded)).toEqual(analyze(peers));
      }),
      { numRuns: 300 },
    );
  });

  it('P5: closure ranges never start before the last sign of life, never end before they start', () => {
    fc.assert(
      fc.property(signalsArb, (s) => {
        const c = decideStatus(s, NOW);
        if (c.status === 'unknown' || !c.closure) return true;
        const { lastAlive, start, end } = c.closure;
        return lastAlive <= start && start <= end;
      }),
      { numRuns: 2000 },
    );
  });

  it('P6: every text produced by the engine passes the tone check', () => {
    fc.assert(
      fc.property(peersArb, (peers) => {
        const a = analyze(peers);
        const texts = [
          a.baseRateText,
          a.exclusionsText ?? '',
          describeCoverage(a.coverage),
          describeBaseRate(a.baseRate),
          ...a.peers.flatMap((p) => [p.claim.explanation, ...p.claim.evidence.map((e) => e.note ?? '')]),
        ];
        return texts.every(passesTone);
      }),
      { numRuns: 300 },
    );
  });

  it('P7: status does not depend on the order in which list signals arrive', () => {
    fc.assert(
      fc.property(signalsArb, fc.integer(), (s, seed) => {
        const shuffle = <T>(xs: readonly T[] | undefined) => {
          if (!xs) return xs;
          const out = [...xs];
          let r = Math.abs(seed) + 1;
          for (let i = out.length - 1; i > 0; i--) {
            r = (r * 1103515245 + 12345) % 2147483648;
            const j = r % (i + 1);
            [out[i], out[j]] = [out[j], out[i]];
          }
          return out;
        };
        const reordered: PeerSignals = s.kind === 'site' ? { ...s, posts: shuffle(s.posts), announcements: shuffle(s.announcements) } : { ...s, posts: shuffle(s.posts) };
        expect(decideStatus(reordered, NOW)).toEqual(decideStatus(s, NOW));
      }),
      { numRuns: 1000 },
    );
  });
});
