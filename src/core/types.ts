/** Domain types for the evidence engine. See .kiro/specs/evidence-core/design.md. */

/** Calendar date, `YYYY-MM-DD`. */
export type IsoDate = string;

export type Status = 'active' | 'inactive' | 'closed' | 'acquired' | 'unknown';
export type KnownStatus = Exclude<Status, 'unknown'>;

export type NonEmpty<T> = readonly [T, ...T[]];

export type EvidenceKind =
  | 'snapshot'
  | 'commit'
  | 'post'
  | 'announcement'
  | 'http_check'
  | 'dns_check'
  | 'rdap'
  | 'app_store';

export interface Evidence {
  kind: EvidenceKind;
  date: IsoDate;
  /** Link to the source, or OWN_CHECK_URL for checks made by Idea Graveyard. */
  url: string;
  /** Human label: 'Wayback Machine', 'GitHub', 'Hacker News', 'App Store', 'Idea Graveyard check'. */
  source: string;
  note?: string;
}

export const OWN_CHECK_URL = 'idea-graveyard:check';
export const OWN_CHECK_SOURCE = 'Idea Graveyard check';

export interface ClosureRange {
  /** Latest sign of life. */
  lastAlive: IsoDate;
  start: IsoDate;
  end: IsoDate;
}

export type RuleId =
  | 'announcement_acquired'
  | 'announcement_shutdown'
  | 'app_recent_version'
  | 'app_stale_version'
  | 'app_delisted'
  | 'app_no_rule'
  | 'repo_archived'
  | 'repo_stale'
  | 'repo_recent_commit'
  | 'repo_no_rule'
  | 'site_down_stale'
  | 'site_for_sale_stale'
  | 'site_down_recent'
  | 'site_for_sale_recent'
  | 'site_cross_domain_redirect'
  | 'site_shutdown_notice'
  | 'site_parked'
  | 'site_repo_archived'
  | 'site_recent_change'
  | 'site_stale'
  | 'no_rule';

export type UnknownStatusClaim = {
  status: 'unknown';
  rule: RuleId;
  explanation: string;
  evidence: readonly Evidence[];
};

export type KnownStatusClaim = {
  status: KnownStatus;
  rule: RuleId;
  explanation: string;
  /** Never empty: the compiler rejects a known status without evidence. */
  evidence: NonEmpty<Evidence>;
  closure?: ClosureRange;
};

export type StatusClaim = UnknownStatusClaim | KnownStatusClaim;

export type PeerKind = 'site' | 'repo' | 'app';

/** Signals gathered by src/sources. All optional: missing means "not checked". */
export interface PeerSignals {
  kind: PeerKind;
  http?: {
    checkedAt: IsoDate;
    /** Any HTTP response (including 403 or a bot challenge). */
    responds: boolean;
    statusCode?: number;
    error?: string;
    /** Final URL after redirects. */
    finalUrl?: string;
    /** `<title>` of the final page, to tell a shutdown notice from a new home (atom.io → github.blog). */
    title?: string;
    /** The URL that was checked, before redirects. */
    requestedUrl?: string;
    crossDomainRedirect: boolean;
    forSaleRedirect: boolean;
    parked: boolean;
  };
  dns?: {
    checkedAt: IsoDate;
    /** null = the check itself failed. */
    resolves: boolean | null;
    rcode?: number;
  };
  wayback?: {
    captures: number;
    firstLive?: IsoDate;
    lastLive?: IsoDate;
    /** Date of the latest capture whose content differs from the previous one. */
    lastChange?: IsoDate;
    lastLiveUrl?: string;
  };
  repo?: {
    url: string;
    archived: boolean;
    lastCommit?: IsoDate;
  };
  app?: {
    url: string;
    /** Still returned by iTunes lookup today. */
    listedToday: boolean;
    lastVersion?: IsoDate;
    /** Known from a source other than App Store search (e.g. a Show HN link). */
    knownFromOtherSource: boolean;
  };
  announcements?: ReadonlyArray<{ kind: 'shutdown' | 'acquisition'; date: IsoDate; url: string; source: string }>;
  posts?: ReadonlyArray<{ date: IsoDate; url: string; source: string; title?: string }>;
}

export type Relevance = 'same_idea' | 'adjacent' | 'unrelated';

export interface Peer {
  /** Stable id: product host, `repo:<owner/name>` or `app:<id>`. */
  id: string;
  name: string;
  kind: PeerKind;
  url: string;
  launchedAt?: IsoDate;
  matchedTerms: readonly string[];
  /** Text that matched (R3.4), e.g. the Show HN title, with a link to where it was found. */
  match?: { text: string; url: string; source: string };
  /** AI opinion (R3.6). Missing when AI was unavailable and the fallback applied upstream. */
  relevance?: Relevance;
  relevanceReason?: string;
  /** 'ai' = model opinion (🔮); 'terms' = fallback rule R3.7. */
  relevanceBy?: 'ai' | 'terms';
  /** AI opinion (field card): a buyer would weigh it instead, even if it is a different kind of product. Never used for the base rate. */
  alternative?: boolean;
  /** Named by the AI as a known attempt (field card): shown with its evidence, never counted in the rate. */
  suggestedByAi?: boolean;
  /** R8.1: first visible launch channel, with its source. */
  launch?: { channel: 'show_hn' | 'app_store' | 'github'; date?: IsoDate; url: string };
  /** R6.5, R22.1: visibility signals, each from an API. */
  visibility?: { hnPoints?: number; githubStars?: number; appRating?: number; appReviews?: number };
  isUserProduct?: boolean;
  /** Found only through App Store search, which lists live apps only (R5.5). */
  appSearchOnly?: boolean;
  claim: StatusClaim;
}
