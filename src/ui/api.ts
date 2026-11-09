/** Browser side of the step API (worker/index.ts). Same `Steps` interface the CLI uses locally. */
import type { Steps, ProvidedProduct } from '../analysis/orchestrator';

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
  relevance: (idea, items, budgetUsd) => postWithRetry('/api/step/relevance', { idea, items, budgetUsd }),
  read: (target, budgetUsd) => postWithRetry('/api/step/read', { target, budgetUsd }),
  ghost: (target, budgetUsd) => postWithRetry('/api/step/ghost', { target, budgetUsd }),
  user: (url, budgetUsd) => postWithRetry('/api/step/user', { url, budgetUsd }),
  apps: (phrases, store, seeds) => postWithRetry('/api/step/apps', { phrases, store, seeds }),
  reviews: (appIds, stores) => postWithRetry('/api/step/reviews', { appIds, stores }),
  charts: (store, genreIds) => postWithRetry('/api/step/charts', { store, genreIds }),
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
