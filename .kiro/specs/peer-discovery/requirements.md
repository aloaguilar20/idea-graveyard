# Requirements: peer-discovery

From an idea (or the title of a product page) to a deduplicated list of peers with the signals `evidence-core` needs. Source: `docs/REQUIREMENTS.md` v0.7, R1, R3.1–R3.5, R4.6, R9.2, NF-Fuentes. Validation: `docs/demo-validation.md`.

Out of scope here: App Store and page reading (spec `page-facts` / task 1.6a), AI relevance (task 1.6f), caching in KV (task 1.7).

## Requirement 1: Search terms (R1.1–R1.4)

1.1 WHEN the user submits an idea, THE system SHALL propose 3 to 6 search terms derived deterministically: lowercase words without stopwords, plus two-word phrases that appear in the idea, longest and most specific first.
1.2 THE terms SHALL be editable before searching; discovery SHALL use exactly the terms it is given.
1.3 IF a term returns more than 200 Show HN results, THEN discovery SHALL flag it as too broad and report its count.
1.4 IF no source returns any candidate, THEN discovery SHALL return an empty list with the terms used.

## Requirement 2: Candidate search (R3.1, R3.1a, R3.1b)

2.1 THE system SHALL search each term separately in Show HN (Algolia, `tags=show_hn`, posts with a URL only) and in GitHub repository search, and keep for each candidate the source, the term, the date and a link to the source item.
2.2 THE system SHALL drop candidates on prohibited domains (devpost.com, producthunt.com, reddit.com, redd.it, twitter.com, x.com, apps.apple.com, play.google.com) and URLs that are not products (video, blogs, documents, social networks, code hosting pages other than a repo found through GitHub search).
2.3 Every outbound request SHALL send an identifiable `User-Agent` with a contact address.

## Requirement 3: Grouping (R3.2–R3.4)

3.1 THE system SHALL group candidates by product: host without `www.`, `app.` or `m.`; on multi-tenant hosts the subdomain is the product; a GitHub repo without a homepage is its own peer (`repo:owner/name`).
3.2 A GitHub repo whose homepage points to a site SHALL be merged into that site's peer and contribute its repo signals.
3.3 THE system SHALL keep at most 40 peers, ordered by number of matched terms, then number of candidates, then earliest date, and say whether the cap was hit.
3.4 Each peer SHALL carry the matched terms and the matching text (title) that explain why it is a peer.

## Requirement 4: Signals (R4.6, R9.2, NF-Fuentes)

4.1 For each site peer, THE system SHALL check DNS (DNS over HTTPS), make one HTTP request following redirects, and query Wayback CDX (`statuscode:200`, `collapse=digest`).
4.2 THE HTTP check SHALL treat any HTTP response as "responds", detect redirects to another registrable domain, redirects to domain marketplaces, and parked-domain pages.
4.3 Wayback requests SHALL be spaced at least 1.5 s apart and retried once after 8 s on failure.
4.4 IF a source fails, THEN discovery SHALL continue and report the source, the reason and how many peers were affected, in the shape `evidence-core` coverage expects.
4.5 Every adapter SHALL receive `fetch` (and, for Wayback, a sleep function) by injection so that it can be tested with recorded responses and no network.
