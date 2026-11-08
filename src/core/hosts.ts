/** Host helpers and filters for peer discovery (REQUIREMENTS R3.1b, R3.2, R22.1c). */

export const PROHIBITED_DOMAINS = [
  'devpost.com',
  'producthunt.com',
  'reddit.com',
  'redd.it',
  'twitter.com',
  'x.com',
  'apps.apple.com',
  'play.google.com',
] as const;

/** URLs that point to content about a product, not to the product itself. */
const NOT_A_PRODUCT = [
  'youtube.com', 'youtu.be', 'vimeo.com', 'medium.com', 'substack.com', 'dev.to', 'hashnode.dev',
  'news.ycombinator.com', 'docs.google.com', 'drive.google.com', 'imgur.com', 'linkedin.com',
  'facebook.com', 'instagram.com', 'tiktok.com', 'loom.com', 'gist.github.com', 'github.com',
  'gitlab.com', 'bitbucket.org', 'npmjs.com', 'pypi.org', 'huggingface.co', 'itunes.apple.com',
  'chrome.google.com', 'chromewebstore.google.com', 'arxiv.org', 'wikipedia.org',
];

/** Hosts where each subdomain is a different product. */
export const MULTI_TENANT = [
  'github.io', 'vercel.app', 'netlify.app', 'herokuapp.com', 'pages.dev', 'workers.dev', 'replit.app',
  'repl.co', 'glitch.me', 'web.app', 'firebaseapp.com', 'fly.dev', 'onrender.com', 'js.org',
  'lovable.app', 'streamlit.app', 'streamlitapp.com', 'gumroad.com', 'carrd.co', 'notion.site',
  'framer.website', 'webflow.io', 'bubbleapps.io', 'softr.app', 'super.site', 'wixsite.com',
  'blogspot.com', 'wordpress.com', 'square.site', 'myshopify.com',
];

const TWO_PART_TLDS = ['co.uk', 'org.uk', 'ac.uk', 'com.au', 'co.jp', 'com.br', 'co.in', 'com.mx', 'co.nz', 'co.za', 'com.ar', 'com.co'];

export const DOMAIN_MARKETPLACES = [
  'hugedomains.com', 'atom.com', 'expireddomains.com', 'dan.com', 'sedo.com', 'afternic.com', 'godaddy.com',
  'namecheap.com', 'squadhelp.com', 'undeveloped.com', 'brandbucket.com', 'parkingcrew.net', 'bodis.com',
];

export const PARKING_PHRASES = [
  'domain is for sale', 'buy this domain', 'this domain may be for sale', 'parked free', 'domain parking',
  'this domain has expired', 'is available for purchase',
];

export function normalizeHost(host: string): string {
  return host.toLowerCase().split(':')[0].replace(/\.$/, '');
}

export function hostMatches(host: string, domain: string): boolean {
  const h = normalizeHost(host);
  return h === domain || h.endsWith(`.${domain}`);
}

export function hostOf(url: string): string | null {
  try {
    return normalizeHost(new URL(url).hostname);
  } catch {
    return null;
  }
}

export function registrableDomain(host: string): string {
  const h = normalizeHost(host).replace(/^www\./, '');
  const parts = h.split('.');
  for (const mt of MULTI_TENANT) {
    if (h.endsWith(`.${mt}`)) return parts.slice(-(mt.split('.').length + 1)).join('.');
  }
  for (const t of TWO_PART_TLDS) {
    if (h.endsWith(`.${t}`)) return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

/** R3.2: product identity is the host without www./app./m., so subdomain products stay separate. */
export function productHost(host: string): string {
  let h = normalizeHost(host);
  for (const prefix of ['www.', 'app.', 'm.']) {
    if (h.startsWith(prefix) && h.split('.').length > 2) h = h.slice(prefix.length);
  }
  return h;
}

export function isProhibited(host: string): boolean {
  return PROHIBITED_DOMAINS.some((d) => hostMatches(host, d));
}

export function isNotAProduct(host: string): boolean {
  return NOT_A_PRODUCT.some((d) => hostMatches(host, d));
}

export function isDomainMarketplace(host: string): boolean {
  return DOMAIN_MARKETPLACES.some((d) => hostMatches(host, d));
}

export function looksParked(body: string): boolean {
  const low = body.toLowerCase();
  return PARKING_PHRASES.some((p) => low.includes(p));
}
