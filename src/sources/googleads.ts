/**
 * Google Ads Transparency Center through the BigQuery public dataset (growth-signals G4).
 * Covers ads shown in the European Economic Area and Turkey. Needs a Google Cloud project and an
 * OAuth access token (made outside src/, see scripts/google-token.ts). Every query is dry-run first and
 * skipped when it would scan more than `maxGb`; `maximumBytesBilled` enforces the same cap on the real run.
 */
import { SourceError, type SourceContext } from './context';

export interface AdvertiserAds {
  advertiserId: string;
  name: string;
  /** The developer name it matched. */
  matched: string;
  ads: number;
  formats: string[];
  regions: string[];
  firstShown?: string;
  lastShown?: string;
  url: string;
}

const TABLE = '`bigquery-public-data.google_ads_transparency_center.creative_stats`';
const SQL = `SELECT advertiser_id, ANY_VALUE(advertiser_disclosed_name) AS name, ANY_VALUE(advertiser_legal_name) AS legal,
  COUNT(DISTINCT creative_id) AS ads, ARRAY_AGG(DISTINCT ad_format_type IGNORE NULLS) AS formats,
  ARRAY_AGG(DISTINCT r.region_code IGNORE NULLS) AS regions,
  CAST(MIN(r.first_shown) AS STRING) AS first_shown, CAST(MAX(r.last_shown) AS STRING) AS last_shown
FROM ${TABLE}, UNNEST(region_stats) AS r
WHERE EXISTS (SELECT 1 FROM UNNEST(@names) AS n WHERE STARTS_WITH(LOWER(advertiser_disclosed_name), n) OR STARTS_WITH(LOWER(advertiser_legal_name), n))
GROUP BY advertiser_id
LIMIT 50`;

/** "Life.Church", "CBN, Inc." → "life.church", "cbn": legal suffixes dropped so the legal name still matches. */
export const advertiserKey = (developer: string) =>
  developer.toLowerCase().replace(/[,.]?\s+(?:inc|llc|ltd|limited|gmbh|s\.?a\.?|s\.?l\.?|co|corp|corporation)\.?$/i, '').trim();

type BqValue = { v: unknown };
type BqResponse = { totalBytesProcessed?: string; jobComplete?: boolean; rows?: Array<{ f: BqValue[] }>; error?: { message?: string } };

async function bq(ctx: SourceContext, project: string, token: string, body: Record<string, unknown>): Promise<BqResponse> {
  const res = await ctx.fetch(`https://bigquery.googleapis.com/bigquery/v2/projects/${encodeURIComponent(project)}/queries`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': ctx.userAgent },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as BqResponse;
  if (!res.ok) throw new SourceError('google_ads', `BigQuery ${res.status}: ${(data.error?.message ?? '').slice(0, 140)}`, res.status);
  return data;
}

export async function advertiserAds(developers: readonly string[], auth: { project: string; token: string; maxGb: number }, ctx: SourceContext): Promise<{ results: AdvertiserAds[]; scannedGb: number }> {
  const names = [...new Set(developers.map(advertiserKey).filter((n) => n.length >= 3))];
  if (!names.length) return { results: [], scannedGb: 0 };
  const params = { useLegacySql: false, parameterMode: 'NAMED', queryParameters: [{ name: 'names', parameterType: { type: 'ARRAY', arrayType: { type: 'STRING' } }, parameterValue: { arrayValues: names.map((value) => ({ value })) } }] };
  const dry = await bq(ctx, auth.project, auth.token, { query: SQL, dryRun: true, ...params });
  const scannedGb = Number(dry.totalBytesProcessed ?? 0) / 1e9;
  if (scannedGb > auth.maxGb) throw new SourceError('google_ads', `the query would scan ${scannedGb.toFixed(0)} GB, over the ${auth.maxGb} GB cap (BQ_MAX_GB)`);
  const r = await bq(ctx, auth.project, auth.token, { query: SQL, timeoutMs: 90_000, maximumBytesBilled: String(Math.ceil(auth.maxGb * 1e9)), ...params });
  if (r.jobComplete === false) throw new SourceError('google_ads', 'BigQuery did not finish in 90 s');
  const list = (v: unknown) => (Array.isArray(v) ? v.map((x) => String((x as BqValue).v)) : []);
  const results = (r.rows ?? []).map(({ f }) => {
    const [id, name, legal, ads, formats, regions, first, last] = f.map((x) => x.v);
    const lower = `${String(name ?? '').toLowerCase()} ${String(legal ?? '').toLowerCase()}`;
    return {
      advertiserId: String(id),
      name: String(name ?? legal ?? ''),
      matched: names.find((n) => lower.includes(n)) ?? '',
      ads: Number(ads ?? 0),
      formats: list(formats),
      regions: list(regions).slice(0, 12),
      firstShown: first ? String(first).slice(0, 10) : undefined,
      lastShown: last ? String(last).slice(0, 10) : undefined,
      url: `https://adstransparency.google.com/advertiser/${String(id)}?region=anywhere`,
    };
  });
  return { results, scannedGb };
}
