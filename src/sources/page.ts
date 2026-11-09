import { htmlToText } from '../core/prices';
import type { SourceContext } from './context';
import { createRobotsCache } from './robots';

export interface PageRead {
  requestedUrl: string;
  /** Where the text came from: the live page or a Wayback capture. */
  via: 'live' | 'wayback';
  url: string;
  status?: number;
  title?: string;
  description?: string;
  h1?: string;
  text: string;
  html: string;
  links: Array<{ href: string; label: string }>;
}

export type PageFailure = { requestedUrl: string; reason: 'robots_disallow' | 'unreachable' | 'not_html' | 'http_error'; status?: number };

const MAX_HTML = 600_000;

function attr(html: string, re: RegExp): string | undefined {
  const m = re.exec(html);
  return m ? htmlToText(m[1]).slice(0, 300) || undefined : undefined;
}

export function parseHtml(html: string, baseUrl: string): Pick<PageRead, 'title' | 'description' | 'h1' | 'text' | 'links'> {
  const links: PageRead['links'] = [];
  for (const m of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const href = new URL(m[1], baseUrl).toString();
      if (/^https?:/.test(href)) links.push({ href, label: htmlToText(m[2]).slice(0, 80) });
    } catch {
      /* ignore bad hrefs */
    }
    if (links.length >= 300) break;
  }
  return {
    title: attr(html, /<title[^>]*>([\s\S]*?)<\/title>/i),
    description:
      attr(html, /<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) ??
      attr(html, /<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i) ??
      attr(html, /<meta[^>]+property=["']og:description["'][^>]*content=["']([^"']*)["']/i),
    h1: attr(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i),
    text: htmlToText(html),
    links,
  };
}

/**
 * Reads a public page, respecting robots.txt (R2.1). If the live page is unreachable or
 * returns an error, falls back to the latest Wayback capture (R22.1b step 3). Wayback is
 * an authorized source; robots.txt of the original site still applies to live reads only.
 */
export function createPageReader(ctx: SourceContext) {
  const robotsAllowed = createRobotsCache(ctx);

  async function fetchHtml(url: string): Promise<{ status: number; finalUrl: string; html: string } | null> {
    try {
      const res = await ctx.fetch(url, { redirect: 'follow', headers: { 'User-Agent': ctx.userAgent, Accept: 'text/html' } });
      const type = res.headers.get('content-type') ?? '';
      if (type && !type.includes('html')) return { status: -1, finalUrl: res.url || url, html: '' };
      return { status: res.status, finalUrl: res.url || url, html: (await res.text()).slice(0, MAX_HTML) };
    } catch {
      return null;
    }
  }

  // One read per URL per analysis: pricing and page facts share the same home pages.
  const cache = new Map<string, Promise<PageRead | PageFailure>>();
  function read(url: string, opts: { allowWayback?: boolean } = {}): Promise<PageRead | PageFailure> {
    const key = `${url}|${opts.allowWayback !== false}`;
    if (!cache.has(key)) cache.set(key, readUncached(url, opts));
    return cache.get(key)!;
  }

  async function readUncached(url: string, opts: { allowWayback?: boolean } = {}): Promise<PageRead | PageFailure> {
    if (!(await robotsAllowed(url))) return { requestedUrl: url, reason: 'robots_disallow' };
    const live = await fetchHtml(url);
    if (live && live.status >= 200 && live.status < 300 && live.html) {
      return { requestedUrl: url, via: 'live', url: live.finalUrl, status: live.status, html: live.html, ...parseHtml(live.html, live.finalUrl) };
    }
    if (opts.allowWayback !== false) {
      const stamp = ctx.today.replace(/-/g, '');
      const wb = await fetchHtml(`https://web.archive.org/web/${stamp}id_/${url}`);
      if (wb && wb.status === 200 && wb.html) {
        return { requestedUrl: url, via: 'wayback', url: wb.finalUrl, status: wb.status, html: wb.html, ...parseHtml(wb.html, url) };
      }
    }
    if (!live) return { requestedUrl: url, reason: 'unreachable' };
    if (live.status === -1) return { requestedUrl: url, reason: 'not_html' };
    return { requestedUrl: url, reason: 'http_error', status: live.status };
  }

  /**
   * R22.3: a page as Wayback captured it at (or near) a timestamp. Wayback is the source here,
   * so the original site's robots.txt does not apply; the caller paces these requests.
   */
  function readArchived(url: string, timestamp: string): Promise<PageRead | PageFailure> {
    const key = `wb|${timestamp}|${url}`;
    if (!cache.has(key)) {
      cache.set(
        key,
        (async () => {
          const wb = await fetchHtml(`https://web.archive.org/web/${timestamp}id_/${url}`);
          if (wb && wb.status === 200 && wb.html) {
            return { requestedUrl: url, via: 'wayback' as const, url: `https://web.archive.org/web/${timestamp}/${url}`, status: 200, html: wb.html, ...parseHtml(wb.html, url) };
          }
          return { requestedUrl: url, reason: wb ? ('http_error' as const) : ('unreachable' as const), status: wb?.status };
        })(),
      );
    }
    return cache.get(key)!;
  }

  return { read, readArchived };
}

export const isPageRead = (r: PageRead | PageFailure): r is PageRead => 'text' in r;
