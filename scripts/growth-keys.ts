/**
 * Keys for the keyed growth sources, from .env (growth-signals G4–G6). Node only: the Google token is
 * signed here with the service-account key, so no private key code ships in src/ or the Worker.
 */
import { createSign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import type { GrowthKeys } from '../src/analysis/keyed';

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

/** OAuth access token for BigQuery from a service-account JSON key (JWT bearer grant, 1 hour). */
async function googleToken(keyPath: string): Promise<{ token: string; project: string }> {
  const key = JSON.parse(readFileSync(keyPath, 'utf8')) as { client_email: string; private_key: string; project_id: string; token_uri?: string };
  const now = Math.floor(Date.now() / 1000);
  const aud = key.token_uri ?? 'https://oauth2.googleapis.com/token';
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/bigquery', aud, iat: now, exp: now + 3600 }));
  const sig = b64url(createSign('RSA-SHA256').update(`${head}.${claims}`).sign(key.private_key));
  const res = await fetch(aud, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claims}.${sig}` }) });
  const data = (await res.json()) as { access_token?: string; error_description?: string };
  if (!data.access_token) throw new Error(`Google token: ${data.error_description ?? res.status}`);
  return { token: data.access_token, project: key.project_id };
}

export async function loadGrowthKeys(env: Record<string, string>, log: (s: string) => void = console.log): Promise<GrowthKeys> {
  const keys: GrowthKeys = {};
  if (env.YOUTUBE_API_KEY) keys.youtubeKey = env.YOUTUBE_API_KEY;
  if (env.PODCASTINDEX_KEY && env.PODCASTINDEX_SECRET) keys.podcastIndex = { key: env.PODCASTINDEX_KEY, secret: env.PODCASTINDEX_SECRET };
  const path = env.GOOGLE_APPLICATION_CREDENTIALS;
  if (path) {
    if (!existsSync(path)) log(`GOOGLE_APPLICATION_CREDENTIALS points to a missing file: ${path}`);
    else {
      try {
        const t = await googleToken(path);
        keys.bigQuery = { ...t, project: env.GOOGLE_CLOUD_PROJECT || t.project, maxGb: Number(env.BQ_MAX_GB || 100) };
      } catch (e) {
        log(`Google Ads skipped: ${(e as Error).message}`);
      }
    }
  }
  return keys;
}
