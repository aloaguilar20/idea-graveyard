/** Browser side of the step API (worker/index.ts). Same `Steps` interface the CLI uses locally. */
import type { Steps, ProvidedProduct } from '../analysis/orchestrator';
import type { UserOut } from '../analysis/steps';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new ApiError(data.message ?? `Request failed (${res.status})`, res.status);
  return data;
}

/** Retries once after a short wait on a rate limit, so a busy minute does not end the dig. */
async function postWithRetry<T>(path: string, body: unknown): Promise<T> {
  try {
    return await post<T>(path, body);
  } catch (e) {
    if (e instanceof ApiError && e.status === 429) {
      await new Promise((r) => setTimeout(r, 20_000));
      return post<T>(path, body);
    }
    throw e;
  }
}

export const remoteSteps: Steps = {
  search: (term, apps) => postWithRetry('/api/step/search', { term, apps }),
  check: (draft) => postWithRetry('/api/step/check', { draft }),
  relevance: (idea, items, budgetUsd, field) => postWithRetry('/api/step/relevance', { idea, items, budgetUsd, field }),
  field: (idea, pageText, budgetUsd) => postWithRetry('/api/step/field', { idea, pageText, budgetUsd }),
  read: (target, budgetUsd) => postWithRetry('/api/step/read', { target, budgetUsd }),
  ghost: (target, budgetUsd) => postWithRetry('/api/step/ghost', { target, budgetUsd }),
  user: (url, budgetUsd) => postWithRetry('/api/step/user', { url, budgetUsd }),
  apps: (phrases, store, seeds) => postWithRetry('/api/step/apps', { phrases, store, seeds }),
  reviews: (appIds, stores) => postWithRetry('/api/step/reviews', { appIds, stores }),
  charts: (store, genreIds) => postWithRetry('/api/step/charts', { store, genreIds }),
  velocity: (appId, store) => postWithRetry('/api/step/velocity', { appId, store }),
  adTrail: (target) => postWithRetry('/api/step/adtrail', { target }),
  named: (seeds, suggested) => postWithRetry('/api/step/named', { seeds, suggested }),
  links: (target) => postWithRetry('/api/step/links', { target }),
  counts: (terms) => postWithRetry('/api/step/counts', { terms }),
};

export interface DeckResult extends ProvidedProduct {
  label: 'your pitch deck';
  preview: string;
  rejected: Array<{ field: string; quote: string }>;
  /** 🔮 Suggested search description, from a checked deck quote. */
  idea?: { text: string; quote: string };
  competitors?: Array<{ name: string; quote: string }>;
  traits?: import('../core/appTraits').Traits;
}

export async function uploadDeck(file: File): Promise<DeckResult> {
  const form = new FormData();
  form.append('deck', file);
  const res = await fetch('/api/deck', { method: 'POST', body: form });
  const data = (await res.json().catch(() => ({}))) as DeckResult & { message?: string };
  if (!res.ok) throw new ApiError(data.message ?? `Upload failed (${res.status})`, res.status);
  return data;
}

/** "https://" added when missing, so "plausible.io" works. Returns null if it is not a web address. */
export function asUrl(raw: string): string | null {
  const t = raw.trim();
  if (!t || /\s/.test(t)) return null;
  const withScheme = /^https?:\/\//i.test(t) ? t : /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t) ? `https://${t}` : null;
  if (!withScheme) return null;
  try {
    return new URL(withScheme).toString();
  } catch {
    return null;
  }
}

/** Reads the user's own page before the dig (R2.1): facts, price, traits and a suggested idea. */
export function readProductPage(url: string): Promise<UserOut> {
  return post<UserOut>('/api/step/user', { url, budgetUsd: 0.1 });
}
