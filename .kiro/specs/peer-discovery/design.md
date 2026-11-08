# Design: peer-discovery

## Files

| File | Pure? | Responsibility |
|---|---|---|
| `src/core/terms.ts` | yes | `proposeTerms(idea)` |
| `src/core/hosts.ts` | yes | `productHost`, `registrableDomain`, multi-tenant, prohibited and not-a-product lists, `isDomainMarketplace` |
| `src/core/discovery.ts` | yes | `groupCandidates(candidates, cap)` → `PeerDraft[]` |
| `src/sources/context.ts` | — | `SourceContext { fetch, userAgent, sleep, now }` |
| `src/sources/hn.ts` | — | `searchShowHn(term, ctx)` |
| `src/sources/github.ts` | — | `searchGithubRepos(term, ctx, token?)` |
| `src/sources/wayback.ts` | — | `waybackSignals(host, ctx)` with pacing and one retry |
| `src/sources/site.ts` | — | `checkSite(url, ctx)` → HTTP signals |
| `src/sources/dns.ts` | — | `checkDns(host, ctx)` |
| `src/sources/discover.ts` | — | `discover(terms, ctx)`: orchestrates search → group → signals → `decideStatus` |

## Flow

```
terms ──► searchShowHn + searchGithubRepos (per term) ──► Candidate[]
      ──► groupCandidates ──► PeerDraft[] (≤ 40)
      ──► per site: checkDns, checkSite, waybackSignals   (repo: repo fields only)
      ──► PeerSignals ──► decideStatus ──► Peer[] + SourceReport[]
```

Peers are checked one at a time in this first version. Wayback pacing dominates (40 × 1.5 s ≈ 60 s), within the 2-minute budget. Progressive results and KV caching come in tasks 1.7 and 1.19.

## Candidate

```ts
interface Candidate {
  source: 'show_hn' | 'github';
  term: string;
  url: string;          // product URL (homepage for repos when present)
  title: string;
  date?: IsoDate;
  sourceUrl: string;    // HN item or GitHub repo page
  repo?: { fullName: string; url: string; archived: boolean; lastCommit?: IsoDate; stars: number };
  points?: number;
}
```

## Wayback

CDX query: `url=<host>&output=json&fl=timestamp,statuscode,digest&collapse=digest&filter=statuscode:200`. With `collapse=digest` each row is a distinct content version, so the last row is both the last live capture and the last content change. `lastLiveUrl` = `https://web.archive.org/web/<ts>/<host>`.

## Site check

`fetch(url, { redirect: 'follow' })`, read at most 64 KB of the body. `finalUrl = response.url`. Cross-domain = registrable domain of final URL ≠ original. Marketplace = final host in the marketplace list. Parked = body contains a parking phrase.
