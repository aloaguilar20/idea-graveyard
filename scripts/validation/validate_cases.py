#!/usr/bin/env python3
"""
Task 0.8 (docs/ROADMAP.md): manual validation of peer discovery and status rules
with real data, before building src/core and src/sources.

Throwaway research script. It mirrors REQUIREMENTS v0.3 (R3, R4.3, R20, R22)
so we can see whether the sources give enough relevant peers per case.

Usage:  python3 scripts/validation/validate_cases.py [case_slug ...]
Output: scripts/validation/out/<slug>.json (summary, committed)
        scripts/validation/out/raw/ (raw responses, gitignored)
"""
import json, os, re, sys, time, socket, urllib.parse, urllib.request, ssl
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, 'out')
RAW = os.path.join(OUT, 'raw')
os.makedirs(RAW, exist_ok=True)

UA = 'IdeaGraveyard/0.1 (research validation; +https://github.com/aloaguilar20)'
NOW = datetime.now(timezone.utc)
MAX_PEERS = 40

CASES = {
    'ai-bedtime-stories': {
        'idea': 'AI bedtime stories for kids',
        'terms': ['bedtime stories', 'kids stories', 'children stories AI', 'story generator kids'],
        'mobile': True,
    },
    'bible-study-apps': {
        'idea': 'Bible study app',
        'terms': ['bible app', 'bible study', 'scripture app', 'bible AI'],
        'mobile': True,
    },
    'kids-bible-stories-app': {
        'idea': 'Illustrated Bible stories app for kids (Biblicuentos, mobile version in progress)',
        'terms': ['bible stories', 'children bible', 'kids bible', 'bible stories kids app'],
        'mobile': True,
    },
    'uptime-monitoring': {
        'idea': 'Uptime monitoring and status pages for developers',
        'terms': ['uptime monitoring', 'status page', 'website monitoring', 'downtime alerts'],
        'mobile': False,
    },
}

PROHIBITED = ['devpost.com', 'producthunt.com', 'reddit.com', 'redd.it', 'twitter.com', 'x.com']
NOT_A_PRODUCT = ['youtube.com', 'youtu.be', 'medium.com', 'news.ycombinator.com', 'docs.google.com',
                 'drive.google.com', 'imgur.com', 'linkedin.com', 'facebook.com', 'instagram.com',
                 'tiktok.com', 'loom.com', 'substack.com', 'dev.to', 'gist.github.com', 'notion.site',
                 'apps.apple.com', 'play.google.com', 'itunes.apple.com', 'chrome.google.com',
                 'github.com', 'gitlab.com', 'npmjs.com', 'pypi.org', 'huggingface.co']
MULTI_TENANT = ['github.io', 'vercel.app', 'netlify.app', 'herokuapp.com', 'pages.dev', 'workers.dev',
                'replit.app', 'repl.co', 'glitch.me', 'web.app', 'firebaseapp.com', 'fly.dev', 'onrender.com',
                'js.org', 'lovable.app', 'streamlit.app', 'streamlitapp.com', 'gumroad.com', 'carrd.co', 'notion.site',
                'framer.website', 'webflow.io', 'bubbleapps.io', 'softr.app', 'super.site', 'wixsite.com']
TWO_PART_TLDS = ['co.uk', 'com.au', 'co.jp', 'com.br', 'co.in', 'com.mx', 'co.nz', 'org.uk']
DOMAIN_MARKETS = ['hugedomains.com', 'atom.com', 'expireddomains.com', 'dan.com', 'sedo.com', 'afternic.com',
                  'godaddy.com', 'namecheap.com', 'squadhelp.com', 'undeveloped.com', 'brandbucket.com', 'parkingcrew.net']
PARKING = ['domain is for sale', 'buy this domain', 'this domain may be for sale', 'parked free',
           'hugedomains', 'sedo.com', 'dan.com', 'afternic', 'domain parking', 'godaddy.com/domainsearch']

_last_wayback = [0.0]


def host_matches(host, domain):
    return host == domain or host.endswith('.' + domain)


def registrable(host):
    host = host.lower().split(':')[0].rstrip('.')
    if host.startswith('www.'):
        host = host[4:]
    parts = host.split('.')
    for mt in MULTI_TENANT:
        if host.endswith('.' + mt):
            return '.'.join(parts[-(len(mt.split('.')) + 1):])
    for t in TWO_PART_TLDS:
        if host.endswith('.' + t):
            return '.'.join(parts[-3:])
    return '.'.join(parts[-2:])


def product_host(host):
    """R3.2 adjusted: group by host minus www/app/m, so subdomain products stay separate."""
    host = host.lower().split(':')[0].rstrip('.')
    for p in ('www.', 'app.', 'm.'):
        if host.startswith(p) and host.count('.') >= 2:
            host = host[len(p):]
    return host


def get(url, headers=None, timeout=15, raw_name=None, method='GET', max_bytes=400_000):
    """Returns (status, final_url, body_text, error)."""
    req = urllib.request.Request(url, method=method, headers={'User-Agent': UA, **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=ssl.create_default_context()) as r:
            body = r.read(max_bytes).decode('utf-8', 'replace')
            status, final = r.status, r.geturl()
    except urllib.error.HTTPError as e:
        try:
            body = e.read(max_bytes).decode('utf-8', 'replace')
        except Exception:
            body = ''
        status, final = e.code, e.geturl() if hasattr(e, 'geturl') else url
    except Exception as e:  # DNS, TLS, timeout, refused
        return None, url, '', f'{type(e).__name__}: {str(e)[:120]}'
    if raw_name:
        with open(os.path.join(RAW, raw_name), 'w') as f:
            f.write(body)
    return status, final, body, None


def get_json(url, headers=None, raw_name=None):
    status, _, body, err = get(url, headers=headers, raw_name=raw_name, max_bytes=5_000_000)
    if err or status != 200:
        return None, err or f'HTTP {status}'
    try:
        return json.loads(body), None
    except Exception as e:
        return None, f'bad json: {e}'


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:60]


# ---------------------------------------------------------------- discovery

def search_hn(term, case):
    q = urllib.parse.quote(term)
    data, err = get_json(f'https://hn.algolia.com/api/v1/search?query={q}&tags=show_hn&hitsPerPage=50',
                         raw_name=f'{case}__hn__{slug(term)}.json')
    if err:
        return [], {'source': 'hn', 'term': term, 'error': err}
    hits = []
    for h in data['hits']:
        if h.get('url'):
            hits.append({'source': 'show_hn', 'term': term, 'url': h['url'], 'title': h.get('title'),
                         'date': h.get('created_at'), 'points': h.get('points'),
                         'evidence_url': f"https://news.ycombinator.com/item?id={h['objectID']}"})
    return hits, {'source': 'hn', 'term': term, 'nbHits': data.get('nbHits'), 'with_url': len(hits)}


def search_github(term, case, token):
    q = urllib.parse.quote(f'{term} in:name,description')
    headers = {'Accept': 'application/vnd.github+json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    data, err = get_json(f'https://api.github.com/search/repositories?q={q}&sort=stars&order=desc&per_page=30',
                         headers=headers, raw_name=f'{case}__gh__{slug(term)}.json')
    if err:
        return [], {'source': 'github', 'term': term, 'error': err}
    hits = []
    for r in data.get('items', []):
        hits.append({'source': 'github', 'term': term, 'url': r.get('homepage') or r['html_url'],
                     'repo': r['full_name'], 'title': f"{r['full_name']}: {(r.get('description') or '')[:100]}",
                     'date': r.get('created_at'), 'stars': r.get('stargazers_count'),
                     'pushed_at': r.get('pushed_at'), 'archived': r.get('archived'),
                     'evidence_url': r['html_url']})
    return hits, {'source': 'github', 'term': term, 'total_count': data.get('total_count')}


def search_itunes(term, case):
    q = urllib.parse.quote(term)
    data, err = get_json(f'https://itunes.apple.com/search?term={q}&entity=software&limit=25',
                         raw_name=f'{case}__itunes__{slug(term)}.json')
    if err:
        return [], {'source': 'itunes', 'term': term, 'error': err}
    hits = []
    for a in data.get('results', []):
        hits.append({'source': 'itunes', 'term': term, 'url': a.get('trackViewUrl'), 'app_id': a.get('trackId'),
                     'title': a.get('trackName'), 'developer': a.get('artistName'), 'date': a.get('releaseDate'),
                     'last_version': a.get('currentVersionReleaseDate'), 'price': a.get('price'),
                     'rating': a.get('averageUserRating'), 'reviews': a.get('userRatingCount'),
                     'iap_mentioned': 'in-app purchase' in (a.get('description') or '').lower(),
                     'evidence_url': a.get('trackViewUrl')})
    return hits, {'source': 'itunes', 'term': term, 'resultCount': data.get('resultCount')}


def group_peers(hits):
    peers, dropped = {}, {'prohibited': 0, 'not_a_product': 0}
    for h in hits:
        if h['source'] == 'itunes':
            key = f"app:{h['app_id']}"
        else:
            host = urllib.parse.urlparse(h['url']).hostname or ''
            if any(host_matches(host, d) for d in PROHIBITED):
                dropped['prohibited'] += 1
                continue
            is_repo_page = host_matches(host, 'github.com') and h['source'] == 'github'
            if not is_repo_page and any(host_matches(host, d.rstrip('/')) for d in NOT_A_PRODUCT):
                dropped['not_a_product'] += 1
                continue
            key = f"repo:{h['repo'].lower()}" if is_repo_page else product_host(host)
        p = peers.setdefault(key, {'key': key, 'hits': [], 'terms': set()})
        p['hits'].append(h)
        p['terms'].add(h['term'])
    out = sorted(peers.values(), key=lambda p: (-len(p['terms']), -len(p['hits'])))
    for p in out:
        p['terms'] = sorted(p['terms'])
    return out, dropped


# ---------------------------------------------------------------- status checks

def dns_check(host):
    data, err = get_json(f'https://cloudflare-dns.com/dns-query?name={urllib.parse.quote(host)}&type=A',
                         headers={'accept': 'application/dns-json'})
    if err:
        return {'ok': None, 'error': err}
    return {'ok': data.get('Status') == 0 and bool(data.get('Answer')), 'rcode': data.get('Status')}


def http_check(url):
    status, final, body, err = get(url, timeout=12, max_bytes=60_000)
    host0 = registrable(urllib.parse.urlparse(url).hostname or '')
    host1 = registrable(urllib.parse.urlparse(final).hostname or '')
    low = body.lower()
    return {'responds': status is not None, 'status': status, 'error': err, 'final_url': final,
            'cross_domain_redirect': status is not None and host0 != host1,
            'parked': any(s in low for s in PARKING),
            'for_sale_redirect': any(host_matches(urllib.parse.urlparse(final).hostname or '', d) for d in DOMAIN_MARKETS),
            'html': body}


WAYBACK_STATS = {'cache': 0, 'live': 0, 'refused': 0}


def wayback_cdx(target):
    """Cached like KV will be in production (24 h here), with one backoff retry."""
    cache = os.path.join(RAW, f'cdx__{slug(target)}.json')
    if os.path.exists(cache) and time.time() - os.path.getmtime(cache) < 86400:
        try:
            WAYBACK_STATS['cache'] += 1
            return parse_cdx(json.load(open(cache)))
        except Exception:
            pass
    for attempt in range(2):
        r = _wayback_live(target)
        if 'error' not in r or attempt == 1:
            break
        time.sleep(8)
    WAYBACK_STATS['refused' if 'error' in r else 'live'] += 1
    return r


def parse_cdx(data):
    rows = data[1:] if data else []
    if not rows:
        return {'captures': 0}
    ts = lambda r: datetime.strptime(r[0][:14], '%Y%m%d%H%M%S').replace(tzinfo=timezone.utc)
    return {'captures': len(rows), 'first_200': ts(rows[0]).date().isoformat(),
            'last_200': ts(rows[-1]).date().isoformat(), 'last_change': ts(rows[-1]).date().isoformat(),
            'first_ts': rows[0][0], 'last_ts': rows[-1][0]}


def _wayback_live(target):
    wait = 1.5 - (time.time() - _last_wayback[0])
    if wait > 0:
        time.sleep(wait)
    _last_wayback[0] = time.time()
    url = (f'https://web.archive.org/cdx/search/cdx?url={urllib.parse.quote(target)}&output=json'
           f'&fl=timestamp,statuscode,digest&collapse=digest&filter=statuscode:200')
    data, err = get_json(url, raw_name=f'cdx__{slug(target)}.json')
    if err:
        return {'error': err}
    return parse_cdx(data)


def months_ago(iso):
    if not iso:
        return None
    d = datetime.fromisoformat(iso.replace('Z', '+00:00'))
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return (NOW - d).days / 30.44


def decide_status(peer):
    """R4.3 and R20.3, applied by hand-written code. Returns (status, rule, evidence list)."""
    ev = []
    h0 = peer['hits'][0]
    if h0['source'] == 'itunes':
        mo = months_ago(h0.get('last_version'))
        ev.append({'type': 'app_store', 'date': (h0.get('last_version') or '')[:10], 'url': h0['evidence_url'],
                   'note': f"last version {(h0.get('last_version') or '')[:10]}"})
        if mo is not None and mo <= 12:
            return 'active', 'App Store version in last 12 months', ev
        if mo is not None and mo > 24:
            return 'inactive', 'No App Store version in 24+ months', ev
        return 'unknown', 'App Store version 12-24 months old', ev

    gh = next((h for h in peer['hits'] if h['source'] == 'github'), None)
    if gh:
        ev.append({'type': 'commit', 'date': (gh.get('pushed_at') or '')[:10], 'url': gh['evidence_url'],
                   'note': f"last push {(gh.get('pushed_at') or '')[:10]}, archived={gh.get('archived')}"})
    for h in peer['hits']:
        if h['source'] == 'show_hn':
            ev.append({'type': 'post', 'date': (h.get('date') or '')[:10], 'url': h['evidence_url'], 'note': 'Show HN'})
            break

    if peer['key'].startswith('repo:'):
        mo = months_ago(gh.get('pushed_at')) if gh else None
        if gh and gh.get('archived'):
            return 'inactive', 'Repository archived', ev
        if mo is not None and mo > 24:
            return 'inactive', 'Last commit 24+ months ago', ev
        if mo is not None and mo <= 12:
            return 'active', 'Commit in last 12 months (repo only, no site)', ev
        return 'unknown', 'Repo with commit 12-24 months ago', ev

    http, dns, wb = peer['http'], peer['dns'], peer['wayback']
    ev.append({'type': 'dns_check', 'date': NOW.date().isoformat(), 'url': 'Idea Graveyard check',
               'note': f"resolves={dns.get('ok')} rcode={dns.get('rcode')}"})
    ev.append({'type': 'http_check', 'date': NOW.date().isoformat(), 'url': 'Idea Graveyard check',
               'note': f"status={http['status']} error={http['error']} final={http['final_url']}"})
    if wb.get('captures'):
        ev.append({'type': 'snapshot', 'date': wb['last_200'],
                   'url': f"https://web.archive.org/web/{wb['last_ts']}/{peer['probe_url']}", 'note': 'last 200 capture'})
    last200_mo = months_ago(wb.get('last_200'))
    change_mo = months_ago(wb.get('last_change'))
    commit_mo = months_ago(gh.get('pushed_at')) if gh else None

    if not http['responds'] and (dns.get('ok') is False or http['error']):
        if last200_mo is not None and last200_mo * 30.44 > 90:
            return 'closed', 'Does not resolve or refuses connections, last live capture 90+ days old', ev
        return 'unknown', 'Down today but captured recently (or never captured)', ev
    if http.get('for_sale_redirect'):
        if last200_mo is None or last200_mo * 30.44 > 90:
            return 'closed', f"Domain redirects to a domain marketplace ({urllib.parse.urlparse(http['final_url']).hostname})", ev
        return 'unknown', 'Domain for sale, but captured live recently', ev
    if http['cross_domain_redirect'] and 'apps.apple.com' in (http['final_url'] or ''):
        return 'unknown', 'Redirects to App Store listing (check with iTunes lookup, R20.3)', ev
    if http['cross_domain_redirect']:
        return 'unknown', f"Redirects to another domain ({http['final_url']})", ev
    if http['parked']:
        return 'inactive', 'Parked domain page', ev
    if gh and gh.get('archived'):
        return 'inactive', 'Responds, repository archived', ev
    if (commit_mo is not None and commit_mo <= 12) or (change_mo is not None and change_mo <= 12):
        return 'active', 'Responds, and a commit or Wayback content change in last 12 months', ev
    if (commit_mo is not None and commit_mo > 24) or (change_mo is not None and change_mo > 24):
        return 'inactive', 'Responds, no commit or content change in 24+ months', ev
    return 'unknown', 'Responds, but no dated change in the last 12 months found', ev


PRICE_RE = re.compile(r'(?:[$€£]\s?\d{1,4}(?:[.,]\d{2})?)(?:\s*(?:/|per)\s*(?:mo|month|yr|year|user))?', re.I)


def pricing_probe(base_url, home_html):
    """R22: can we read prices? Try /pricing, then a 'pricing' link on the home page."""
    candidates = [urllib.parse.urljoin(base_url, '/pricing')]
    m = re.search(r'href="([^"]*pric[^"]*)"', home_html or '', re.I)
    if m:
        candidates.append(urllib.parse.urljoin(base_url, m.group(1)))
    for c in dict.fromkeys(candidates):
        status, final, body, err = get(c, timeout=12, max_bytes=300_000)
        if status == 200:
            text = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', body, flags=re.S | re.I)
            text = re.sub(r'<[^>]+>', ' ', text)
            prices = sorted(set(p.strip() for p in PRICE_RE.findall(text)))[:8]
            free = bool(re.search(r'\bfree (plan|tier|trial|forever)\b|\bstart for free\b|\btry (it )?free\b', text, re.I))
            return {'url': final, 'prices': prices, 'free_signal': free, 'readable': bool(prices)}
    return {'url': None, 'prices': [], 'free_signal': None, 'readable': False}


def title_of(html):
    m = re.search(r'<title[^>]*>(.*?)</title>', html or '', re.S | re.I)
    return re.sub(r'\s+', ' ', m.group(1)).strip()[:120] if m else None


# ---------------------------------------------------------------- main

def load_env():
    env = {}
    p = os.path.join(ROOT, '..', '..', '.env')
    if os.path.exists(p):
        for line in open(p):
            if '=' in line and not line.lstrip().startswith('#'):
                k, v = line.strip().split('=', 1)
                env[k] = v
    return env


def run_case(slug_, case, token):
    t0 = time.time()
    log = {'slug': slug_, 'idea': case['idea'], 'run_at': NOW.isoformat(), 'queries': []}
    hits = []
    for term in case['terms']:
        for fn in (lambda: search_hn(term, slug_), lambda: search_github(term, slug_, token)):
            h, q = fn()
            hits += h
            log['queries'].append(q)
        if case['mobile']:
            h, q = search_itunes(term, slug_)
            hits += h
            log['queries'].append(q)
        time.sleep(0.5)

    peers, dropped = group_peers(hits)
    log['dropped'] = dropped
    log['peers_found'] = len(peers)
    log['capped'] = len(peers) > MAX_PEERS
    web = [p for p in peers if not p['key'].startswith('app:')][:MAX_PEERS]
    apps = [p for p in peers if p['key'].startswith('app:')][:MAX_PEERS // 2]

    results = []
    for p in web + apps:
        h0 = p['hits'][0]
        if not p['key'].startswith(('app:', 'repo:')):
            site = next((h['url'] for h in p['hits'] if h['source'] != 'github' or 'github.com' not in h['url']), h0['url'])
            p['probe_url'] = site
            host = urllib.parse.urlparse(site).hostname
            p['dns'] = dns_check(host)
            p['http'] = http_check(site)
            p['wayback'] = wayback_cdx(product_host(host))
        status, rule, ev = decide_status(p)
        results.append({
            'key': p['key'], 'title': h0.get('title'), 'url': h0.get('url'), 'sources': sorted({h['source'] for h in p['hits']}),
            'terms': p['terms'], 'status': status, 'rule': rule, 'evidence': ev,
            'launch': min((h.get('date') or '9999')[:10] for h in p['hits']),
            'home_title': title_of(p.get('http', {}).get('html')) if 'http' in p else None,
            'wayback': p.get('wayback'), 'http_status': p.get('http', {}).get('status'),
            'app': {k: h0.get(k) for k in ('price', 'rating', 'reviews', 'developer')} if h0['source'] == 'itunes' else None,
            'stars': next((h.get('stars') for h in p['hits'] if h['source'] == 'github'), None),
            'hn_points': next((h.get('points') for h in p['hits'] if h['source'] == 'show_hn'), None),
            '_home_html': p.get('http', {}).get('html'), '_probe': p.get('probe_url'),
        })
        print(f"  {status:8} {p['key'][:40]:40} {rule}", flush=True)

    # R22 probe: pricing readability on up to 5 active websites
    probes = []
    for r in [r for r in results if r['status'] == 'active' and r['_probe']][:5]:
        pr = pricing_probe(r['_probe'], r['_home_html'])
        probes.append({'key': r['key'], **pr})
    for r in results:
        r.pop('_home_html', None)
        r.pop('_probe', None)

    counts = {}
    for r in results:
        counts[r['status']] = counts.get(r['status'], 0) + 1
    log.update({'checked': len(results), 'status_counts': counts, 'pricing_probes': probes,
                'peers': results, 'seconds': round(time.time() - t0, 1)})
    with open(os.path.join(OUT, f'{slug_}.json'), 'w') as f:
        json.dump(log, f, indent=2, default=str)
    return log


if __name__ == '__main__':
    token = load_env().get('GITHUB_TOKEN')
    for s in sys.argv[1:] or list(CASES):
        print(f'== {s}', flush=True)
        r = run_case(s, CASES[s], token)
        print('   wayback', WAYBACK_STATS)
        print(f"   found={r['peers_found']} checked={r['checked']} counts={r['status_counts']} in {r['seconds']}s")
