import { hostOf, isDomainMarketplace, looksParked, registrableDomain } from '../core/hosts';
import type { PeerSignals } from '../core/types';
import type { SourceContext } from './context';

export type HttpSignals = NonNullable<PeerSignals['http']>;
export type DnsSignals = NonNullable<PeerSignals['dns']>;

const MAX_BODY = 64 * 1024;

async function readSome(res: Response, max = MAX_BODY): Promise<string> {
  if (!res.body) return '';
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < max) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel().catch(() => undefined);
  const all = new Uint8Array(Math.min(size, max));
  let off = 0;
  for (const c of chunks) {
    const take = Math.min(c.length, all.length - off);
    all.set(c.subarray(0, take), off);
    off += take;
    if (off >= all.length) break;
  }
  return new TextDecoder().decode(all);
}

/** One HTTP request following redirects (R4.2). Any HTTP response counts as "responds". */
export async function checkSite(url: string, ctx: SourceContext): Promise<HttpSignals & { html?: string }> {
  const base = { checkedAt: ctx.today, crossDomainRedirect: false, forSaleRedirect: false, parked: false };
  let res: Response;
  try {
    res = await ctx.fetch(url, { redirect: 'follow', headers: { 'User-Agent': ctx.userAgent, Accept: 'text/html,*/*' } });
  } catch (e) {
    return { ...base, responds: false, error: (e as Error).message.slice(0, 120) };
  }
  const finalUrl = res.url || url;
  const fromHost = hostOf(url);
  const toHost = hostOf(finalUrl);
  const html = await readSome(res).catch(() => '');
  const title = /<title[^>]*>([^<]{1,300})<\/title>/i.exec(html)?.[1].replace(/\s+/g, ' ').trim() || undefined;
  return {
    ...base,
    responds: true,
    statusCode: res.status,
    finalUrl,
    title,
    requestedUrl: url,
    crossDomainRedirect: Boolean(fromHost && toHost && registrableDomain(fromHost) !== registrableDomain(toHost)),
    forSaleRedirect: Boolean(toHost && isDomainMarketplace(toHost)),
    parked: looksParked(html),
    html,
  };
}

interface DohResponse {
  Status: number;
  Answer?: unknown[];
}

/** DNS over HTTPS (A record). `resolves: null` means the check itself failed. */
export async function checkDns(host: string, ctx: SourceContext): Promise<DnsSignals> {
  try {
    const res = await ctx.fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`, {
      headers: { Accept: 'application/dns-json', 'User-Agent': ctx.userAgent },
    });
    if (!res.ok) return { checkedAt: ctx.today, resolves: null };
    const d = (await res.json()) as DohResponse;
    return { checkedAt: ctx.today, resolves: d.Status === 0 && Boolean(d.Answer?.length), rcode: d.Status };
  } catch {
    return { checkedAt: ctx.today, resolves: null };
  }
}
