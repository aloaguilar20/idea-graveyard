import type { Candidate } from '../core/discovery';
import { toIsoDate } from '../core/dates';
import { getJson, type SourceContext } from './context';

interface SearchResponse {
  total_count: number;
  items: Array<{
    full_name: string;
    html_url: string;
    description: string | null;
    homepage: string | null;
    stargazers_count: number;
    created_at: string;
    pushed_at: string | null;
    archived: boolean;
    fork?: boolean;
  }>;
}

export interface GithubResult {
  term: string;
  total: number;
  candidates: Candidate[];
}

function cleanHomepage(h: string | null): string | null {
  if (!h || !h.trim()) return null;
  const v = h.trim();
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

/** Repositories matching a term in name or description, most starred first (R3.1). */
export async function searchGithubRepos(term: string, ctx: SourceContext, perPage = 30): Promise<GithubResult> {
  const q = encodeURIComponent(`${term} in:name,description fork:false`);
  const url = `https://api.github.com/search/repositories?q=${q}&sort=stars&order=desc&per_page=${perPage}`;
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (ctx.githubToken) headers.Authorization = `Bearer ${ctx.githubToken}`;
  const data = await getJson<SearchResponse>(ctx, 'github', url, headers);
  const candidates: Candidate[] = data.items
    .filter((r) => !r.fork)
    .map((r) => ({
      source: 'github' as const,
      term,
      url: cleanHomepage(r.homepage) ?? r.html_url,
      title: `${r.full_name}: ${(r.description ?? '').slice(0, 120)}`,
      date: toIsoDate(r.created_at),
      sourceUrl: r.html_url,
      repo: {
        fullName: r.full_name,
        url: r.html_url,
        archived: r.archived,
        lastCommit: r.pushed_at ? toIsoDate(r.pushed_at) : undefined,
        stars: r.stargazers_count,
      },
    }));
  return { term, total: data.total_count, candidates };
}
