import { ageInDays, ageInMonths, maxDate } from './dates';
import {
  OWN_CHECK_SOURCE,
  OWN_CHECK_URL,
  type ClosureRange,
  type Evidence,
  type IsoDate,
  type KnownStatus,
  type PeerSignals,
  type RuleId,
  type StatusClaim,
} from './types';

/** Thresholds from REQUIREMENTS R4.3. */
export const THRESHOLDS = {
  recentMonths: 12,
  staleMonths: 24,
  downGraceDays: 90,
} as const;

/** Rule order is part of the contract (design.md): the first match wins. */
export const RULE_ORDER: readonly RuleId[] = [
  'announcement_acquired',
  'announcement_shutdown',
  'app_delisted',
  'app_recent_version',
  'app_stale_version',
  'app_no_rule',
  'repo_archived',
  'repo_stale',
  'repo_recent_commit',
  'repo_no_rule',
  'site_down_stale',
  'site_for_sale_stale',
  'site_down_recent',
  'site_for_sale_recent',
  'site_cross_domain_redirect',
  'site_parked',
  'site_repo_archived',
  'site_recent_change',
  'site_stale',
  'no_rule',
];

const EVIDENCE_KIND_ORDER: Record<Evidence['kind'], number> = {
  announcement: 0,
  snapshot: 1,
  commit: 2,
  app_store: 3,
  post: 4,
  rdap: 5,
  dns_check: 6,
  http_check: 7,
};

export function sortEvidence(items: readonly Evidence[]): Evidence[] {
  return [...items].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      EVIDENCE_KIND_ORDER[a.kind] - EVIDENCE_KIND_ORDER[b.kind] ||
      a.url.localeCompare(b.url) ||
      (a.note ?? '').localeCompare(b.note ?? ''),
  );
}

function known(
  status: KnownStatus,
  rule: RuleId,
  explanation: string,
  evidence: readonly Evidence[],
  closure?: ClosureRange,
): StatusClaim {
  const sorted = sortEvidence(evidence);
  if (sorted.length === 0) {
    // Runtime guard for the invariant the types already enforce.
    return { status: 'unknown', rule: 'no_rule', explanation: 'No dated evidence was found.', evidence: [] };
  }
  const [first, ...rest] = sorted;
  return closure
    ? { status, rule, explanation, evidence: [first, ...rest], closure }
    : { status, rule, explanation, evidence: [first, ...rest] };
}

function unknown(rule: RuleId, explanation: string, evidence: readonly Evidence[]): StatusClaim {
  return { status: 'unknown', rule, explanation, evidence: sortEvidence(evidence) };
}

/** Closure range: never starts before the last sign of life, never ends before it starts (Req 3). */
export function closureRange(lastAlive: IsoDate | undefined, end: IsoDate): ClosureRange {
  const start = lastAlive ?? end;
  return { lastAlive: start, start, end: end < start ? start : end };
}

function byDateThenUrl<T extends { date: IsoDate; url: string }>(items: readonly T[] | undefined): T[] {
  return [...(items ?? [])].sort((a, b) => a.date.localeCompare(b.date) || a.url.localeCompare(b.url));
}

function waybackUrl(s: PeerSignals): string {
  return s.wayback?.lastLiveUrl ?? 'https://web.archive.org/';
}

/**
 * Decides a peer's status from its signals (REQUIREMENTS R4.3, R20.3).
 * Pure: `now` is injected and list-valued signals are sorted, so the result does
 * not depend on input order (property P7).
 */
export function decideStatus(s: PeerSignals, now: IsoDate): StatusClaim {
  const ev: Evidence[] = [];
  const announcements = byDateThenUrl(s.announcements);
  const firstPost = byDateThenUrl(s.posts)[0];
  if (firstPost) {
    ev.push({ kind: 'post', date: firstPost.date, url: firstPost.url, source: firstPost.source, note: firstPost.title ?? 'Launch post' });
  }

  // 1–2. Announcements.
  const acquisition = announcements.find((a) => a.kind === 'acquisition');
  if (acquisition) {
    ev.push({ kind: 'announcement', date: acquisition.date, url: acquisition.url, source: acquisition.source, note: 'Acquisition announcement' });
    return known('acquired', 'announcement_acquired', 'A linked announcement says it was acquired.', ev);
  }
  const shutdown = announcements.find((a) => a.kind === 'shutdown');
  if (shutdown) {
    ev.push({ kind: 'announcement', date: shutdown.date, url: shutdown.url, source: shutdown.source, note: 'Shutdown announcement' });
    const lastAlive = maxDate(s.wayback?.lastLive, s.repo?.lastCommit, s.app?.lastVersion);
    return known('closed', 'announcement_shutdown', 'A linked announcement says it shut down.', ev, closureRange(lastAlive, shutdown.date));
  }

  if (s.kind === 'app') return decideApp(s, now, ev);
  if (s.kind === 'repo') return decideRepo(s, now, ev);
  return decideSite(s, now, ev);
}

function decideApp(s: PeerSignals, now: IsoDate, ev: Evidence[]): StatusClaim {
  const app = s.app;
  if (!app) return unknown('app_no_rule', 'No App Store data was checked.', ev);
  if (app.lastVersion) {
    ev.push({ kind: 'app_store', date: app.lastVersion, url: app.url, source: 'App Store', note: 'Latest version released' });
  }
  if (!app.listedToday && app.knownFromOtherSource) {
    ev.push({ kind: 'app_store', date: now, url: app.url, source: OWN_CHECK_SOURCE, note: 'No longer returned by the iTunes lookup' });
    return known('closed', 'app_delisted', 'The app is no longer listed in the App Store.', ev, closureRange(app.lastVersion, now));
  }
  if (!app.listedToday) {
    return unknown('app_no_rule', 'The app is not listed and was only known from App Store search.', ev);
  }
  if (app.lastVersion) {
    const months = ageInMonths(app.lastVersion, now);
    if (months <= THRESHOLDS.recentMonths) {
      return known('active', 'app_recent_version', 'A new App Store version was released in the last 12 months.', ev);
    }
    if (months > THRESHOLDS.staleMonths) {
      return known('inactive', 'app_stale_version', 'No new App Store version in more than 24 months.', ev, closureRange(app.lastVersion, now));
    }
  }
  return unknown('app_no_rule', 'The latest App Store version is between 12 and 24 months old.', ev);
}

function pushRepo(s: PeerSignals, now: IsoDate, ev: Evidence[]) {
  const repo = s.repo;
  if (!repo) return;
  if (repo.lastCommit) {
    ev.push({ kind: 'commit', date: repo.lastCommit, url: repo.url, source: 'GitHub', note: repo.archived ? 'Last push; repository archived' : 'Last push' });
  } else if (repo.archived) {
    ev.push({ kind: 'commit', date: now, url: repo.url, source: 'GitHub', note: 'Repository archived (checked today)' });
  }
}

function decideRepo(s: PeerSignals, now: IsoDate, ev: Evidence[]): StatusClaim {
  const repo = s.repo;
  if (!repo) return unknown('repo_no_rule', 'No repository data was checked.', ev);
  pushRepo(s, now, ev);
  if (repo.archived) {
    return known('inactive', 'repo_archived', 'The repository is archived.', ev, closureRange(repo.lastCommit, now));
  }
  if (repo.lastCommit) {
    const months = ageInMonths(repo.lastCommit, now);
    if (months > THRESHOLDS.staleMonths) {
      return known('inactive', 'repo_stale', 'No commit in more than 24 months.', ev, closureRange(repo.lastCommit, now));
    }
    if (months <= THRESHOLDS.recentMonths) {
      return known('active', 'repo_recent_commit', 'A commit was pushed in the last 12 months.', ev);
    }
  }
  return unknown('repo_no_rule', 'The last commit is between 12 and 24 months old.', ev);
}

function decideSite(s: PeerSignals, now: IsoDate, ev: Evidence[]): StatusClaim {
  const { http, dns, wayback } = s;
  if (dns) {
    ev.push({
      kind: 'dns_check',
      date: dns.checkedAt,
      url: OWN_CHECK_URL,
      source: OWN_CHECK_SOURCE,
      note: dns.resolves === null ? 'DNS check failed' : dns.resolves ? 'Domain resolves' : `Domain does not resolve${dns.rcode !== undefined ? ` (rcode ${dns.rcode})` : ''}`,
    });
  }
  if (http) {
    ev.push({
      kind: 'http_check',
      date: http.checkedAt,
      url: OWN_CHECK_URL,
      source: OWN_CHECK_SOURCE,
      note: http.responds ? `Responds with HTTP ${http.statusCode ?? '?'}${http.finalUrl ? ` (${http.finalUrl})` : ''}` : `No response: ${http.error ?? 'connection failed'}`,
    });
  }
  if (wayback?.lastLive) {
    ev.push({ kind: 'snapshot', date: wayback.lastLive, url: waybackUrl(s), source: 'Wayback Machine', note: 'Last live capture' });
  }
  if (wayback?.lastChange && wayback.lastChange !== wayback.lastLive) {
    ev.push({ kind: 'snapshot', date: wayback.lastChange, url: waybackUrl(s), source: 'Wayback Machine', note: 'Last content change' });
  }
  pushRepo(s, now, ev);

  if (!http) return unknown('no_rule', 'The site was not checked today.', ev);

  const lastLive = wayback?.lastLive;
  const staleCapture = lastLive !== undefined && ageInDays(lastLive, now) > THRESHOLDS.downGraceDays;
  const lastAlive = maxDate(lastLive, s.repo?.lastCommit);
  const down = !http.responds && (dns?.resolves === false || Boolean(http.error));

  if (down && staleCapture) {
    return known('closed', 'site_down_stale', 'The site does not respond today and its last live capture is more than 90 days old.', ev, closureRange(lastAlive, http.checkedAt));
  }
  if (http.forSaleRedirect && staleCapture) {
    return known('closed', 'site_for_sale_stale', 'The domain redirects to a domain marketplace and its last live capture is more than 90 days old.', ev, closureRange(lastAlive, http.checkedAt));
  }
  if (down) return unknown('site_down_recent', 'The site does not respond today, but it was captured live in the last 90 days or never.', ev);
  if (http.forSaleRedirect) return unknown('site_for_sale_recent', 'The domain is for sale, but it was captured live in the last 90 days or never.', ev);
  if (http.crossDomainRedirect) return unknown('site_cross_domain_redirect', 'The site redirects to another domain.', ev);
  if (http.parked) {
    return known('inactive', 'site_parked', 'The domain shows a parked-domain page.', ev, closureRange(lastAlive, http.checkedAt));
  }
  // An archived repo only says the site stopped when the site itself shows no recent change: one archived
  // app among many that link to a living site is not the site's death (door43.org, live run of Nov 9).
  const siteChangedRecently = wayback?.lastChange !== undefined && ageInMonths(wayback.lastChange, now) <= THRESHOLDS.recentMonths;
  if (s.repo?.archived && !siteChangedRecently) {
    return known('inactive', 'site_repo_archived', 'The site responds, but its repository is archived.', ev, closureRange(lastAlive, http.checkedAt));
  }

  const latestActivity = maxDate(s.repo?.lastCommit, wayback?.lastChange);
  if (latestActivity) {
    const months = ageInMonths(latestActivity, now);
    if (months <= THRESHOLDS.recentMonths) {
      return known('active', 'site_recent_change', 'The site responds, and it had a commit or a content change in the last 12 months.', ev);
    }
    if (months > THRESHOLDS.staleMonths) {
      return known('inactive', 'site_stale', 'The site responds, but nothing changed in more than 24 months.', ev, closureRange(latestActivity, http.checkedAt));
    }
  }
  return unknown('no_rule', 'The site responds, but no dated change in the last 12 months was found.', ev);
}
