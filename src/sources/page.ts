import { hostOf, registrableDomain } from '../core/hosts';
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
  /** The text without <nav>, <header> and <footer>: menus say "Blog Stories", not what the product does. */
  mainText: string;
  html: string;
  links: Array<{ href: string; label: string }>;
}

export type PageFailure = { requestedUrl: string; reason: 'robots_disallow' | 'unreachable' | 'not_html' | 'http_error'; status?: number };

const MAX_HTML = 600_000;

function attr(html: string, re: RegExp): string | undefined {
  const m = re.exec(html);
  return m ? htmlToText(m[1]).slice(0, 300) || undefined : undefined;
}

export function parseHtml(html: string, baseUrl: string): Pick<PageRead, 'title' | 'description' | 'h1' | 'text' | 'mainText' | 'links'> {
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
    mainText: htmlToText(html.replace(/<(nav|header|footer)\b[\s\S]*?<\/\1>/gi, ' ')),
    links,
  };
}

const ABOUT_PRODUCT = /(feature|how[-_ ]it[-_ ]works|product|about|faq|why|tour|benefit|app\b|download|caracter|funciones|como[-_ ]funciona|acerca|nosotros|preguntas|descarga)/i;
const NOT_PRODUCT = /(blog|login|log in|sign ?in|sign ?up|register|privacy|terms|legal|cookie|careers|jobs|contact|status|docs?\b|changelog|press|\.pdf$|\.(png|jpe?g|svg|webp)$)/i;

/**
 * Same-site pages that describe the product (features, how it works, about, FAQ), best first.
 * Pricing pages are left to the price finder, which reads them anyway.
 */
export function productLinks(page: Pick<PageRead, 'url' | 'links'>, max = 3): string[] {
  const home = hostOf(page.url);
  if (!home) return [];
  const self = page.url.split('#')[0].replace(/\/$/, '');
  const out: string[] = [];
  for (const l of page.links) {
    const h = hostOf(l.href);
    if (!h || registrableDomain(h) !== registrableDomain(home)) continue;
    const clean = l.href.split('#')[0].split('?')[0].replace(/\/$/, '');
    const path = (() => {
      try {
        return new URL(clean).pathname;
      } catch {
        return '';
      }
    })();
    if (clean === self || path === '' || path === '/' || out.includes(clean)) continue;
    const hay = `${path} ${l.label}`;
    if (NOT_PRODUCT.test(hay) || /(pric|plans?\b)/i.test(hay) || !ABOUT_PRODUCT.test(hay)) continue;
    out.push(clean);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * App Store and Google Play ids linked from the page. Only the ids are taken from the hrefs: the
 * store web pages themselves are never fetched (R22.1c); the App Store id goes to the iTunes lookup API.
 */
export function storeLinks(links: ReadonlyArray<{ href: string }>): { appStore: number[]; googlePlay: string[] } {
  const appStore = new Set<number>();
  const googlePlay = new Set<string>();
  for (const { href } of links) {
    // Only /app/ links: developer pages (/developer/<name>/id<n>) carry ids too.
    const a = /^https?:\/\/(?:apps|itunes)\.apple\.com\/(?:[a-z]{2}\/)?app\/(?:[^/?#]+\/)?id(\d{6,12})\b/i.exec(href);
    if (a) appStore.add(Number(a[1]));
    const g = /^https?:\/\/play\.google\.com\/store\/apps\/details\?(?:[^#]*&)?id=([\w.]+)/i.exec(href);
    if (g) googlePlay.add(g[1]);
  }
  return { appStore: [...appStore].slice(0, 3), googlePlay: [...googlePlay].slice(0, 3) };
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
