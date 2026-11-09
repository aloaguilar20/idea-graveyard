#!/usr/bin/env python3
"""
UI mocks v3, built only from the report the UI will read:
  public/demo/ai-bedtime-stories.report.json  (npm run report -- ai-bedtime-stories)
Output: docs/mocks/mock-1-start.html, mock-2-graveyard.html, mock-3-moves.html
"""
import json, os, re
from datetime import date
from html import escape as e

ROOT = os.path.dirname(os.path.abspath(__file__))
R = json.load(open(os.path.join(ROOT, '..', '..', 'public', 'demo', 'ai-bedtime-stories.report.json')))
TODAY = date.fromisoformat(R['analyzedAt'])
B = R['benchmark']
peers = {p['id']: p for p in R['peers']}
cohort = [peers[i] for i in R['cohort']['ids']]
cohort.sort(key=lambda p: p.get('launchedAt') or '9')
alive = [p for p in cohort if p['status'] == 'active']
gone = [p for p in cohort if p['status'] in ('closed', 'inactive')]
assert len(alive) == R['cohort']['active'] and len(gone) == R['cohort']['gone']

C = dict(night='#0E1013', crypt='#171A1F', line='#2A2F37', bone='#ECE6D6', mist='#B4BBC4', stone='#8D96A1',
         candle='#F2B04A', ember='#E0715A', spectral='#B9A7F0', link='#9CC3F5', moss='#7FB38A')
SERIF = "'Cormorant Garamond',Georgia,serif"
SANS = "Inter,system-ui,-apple-system,'Segoe UI',sans-serif"
MONO = "'JetBrains Mono',ui-monospace,monospace"

def host(url):
    m = re.search(r'web\.archive\.org/web/\d+(?:id_|if_)?/(?:https?://)?([^/]+)', url)
    if m: return m.group(1).replace('www.', '')
    m = re.match(r'https?://([^/]+)', url)
    return (m.group(1) if m else url).replace('www.', '')

def when(url):
    m = re.search(r'web\.archive\.org/web/(\d{8})', url)
    if m:
        d = date(int(m.group(1)[:4]), int(m.group(1)[4:6]), int(m.group(1)[6:8]))
        return f'Wayback capture, {d.strftime("%b %-d, %Y")}'
    return f'live page, {TODAY.strftime("%b %-d, %Y")}'

def clean_quote(q):
    q = re.sub(r'\s+', ' ', q).strip()
    return q

def months(a, b):
    ya, ma, da = map(int, a[:10].split('-')); yb, mb, db = map(int, b[:10].split('-'))
    return round((yb - ya) * 12 + (mb - ma) + (db - da) / 30.44, 1)

def money(cur, v):
    sym = {'USD': '$', 'EUR': '€', 'GBP': '£'}.get(cur, cur + ' ')
    return f'{sym}{v:g}' if float(v).is_integer() else f'{sym}{v:.2f}'

CSS = f'''
*{{box-sizing:border-box}}
body{{margin:0;background:#07080a;padding:24px;font-family:{SANS};color:{C['bone']};font-size:16px}}
.wrap{{background:{C['night']};max-width:1240px;margin:0 auto;border-radius:12px;padding:28px 40px 34px;
  background-image:radial-gradient(ellipse at 50% 115%,rgba(180,187,196,.07),transparent 60%)}}
a{{color:{C['link']};text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(156,195,245,.4)}}
a:focus-visible,button:focus-visible,input:focus-visible{{outline:2px solid {C['candle']};outline-offset:3px;border-radius:4px}}
button{{font:inherit;cursor:pointer}}
.nav{{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-bottom:16px;border-bottom:1px solid {C['line']};flex-wrap:wrap}}
.brand{{font-family:{SERIF};font-size:26px;font-weight:600}}
.tabs{{display:flex;gap:6px;flex-wrap:wrap}}
.tab{{background:none;border:0;color:{C['mist']};padding:6px 10px;font-size:15px}}
.tab[aria-current=page]{{color:{C['candle']};box-shadow:inset 0 -2px 0 {C['candle']}}}
.kicker{{font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:{C['mist']}}}
h1{{font-family:{SERIF};font-weight:600;font-size:46px;line-height:1.08;margin:10px 0 12px;max-width:940px}}
h2{{font-family:{SERIF};font-weight:600;font-size:28px;line-height:1.15;margin:6px 0 8px}}
.lede{{font-size:18px;line-height:1.55;max-width:860px}}
.muted{{color:{C['mist']}}} .mono{{font-family:{MONO}}}
.card{{background:{C['crypt']};border:1px solid {C['line']};border-radius:12px}}
.btn{{display:inline-block;border:1px solid {C['line']};background:{C['crypt']};color:{C['bone']};border-radius:999px;padding:8px 16px;font-size:15px;text-decoration:none}}
.btn.primary{{background:{C['candle']};color:{C['night']};border-color:{C['candle']};font-weight:600}}
.tag{{display:inline-block;font-family:{MONO};font-size:13px;color:{C['bone']};border:1px dashed {C['ember']};border-radius:5px;padding:1px 7px;white-space:nowrap}}
.badge{{display:inline-block;font-size:13px;border-radius:999px;padding:3px 10px;font-weight:600}}
.grid2{{display:grid;grid-template-columns:1.5fr 1fr;gap:22px}}
.mocknote{{margin-top:22px;font-size:13px;color:{C['stone']}}}
.only-mobile{{display:none}}
@media (max-width:900px){{
  body{{padding:0}} .wrap{{border-radius:0;padding:20px 18px 26px}}
  h1{{font-size:34px}} h2{{font-size:24px}} .lede{{font-size:17px}}
  .grid2{{grid-template-columns:1fr}} .only-desktop{{display:none}} .only-mobile{{display:block}}
}}
'''

def page(title, active, body):
    tabs = [('Dig', 'mock-1-start.html'), ('Graveyard', 'mock-2-graveyard.html'), ('What to do', 'mock-3-moves.html')]
    nav = ''.join(f'<a class="tab" href="{h}" {"aria-current=page" if t == active else ""} style="text-decoration:none">{t}</a>' for t, h in tabs)
    nav += f'<span class="tab" style="color:{C["stone"]}">Market map · soon</span>'
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Inter:wght@400;500;600&family=JetBrains+Mono&display=swap" rel="stylesheet">
<style>{CSS}</style></head><body><main class="wrap"><nav class="nav" aria-label="Main"><div class="brand">Idea Graveyard</div><div class="tabs">{nav}</div></nav>{body}</main></body></html>'''

TOMB = lambda x, y, s, fill: f'<path d="M{x-6*s:.1f},{y:.1f} v{-9*s:.1f} a{6*s:.1f},{6*s:.1f} 0 0 1 {12*s:.1f},0 v{9*s:.1f} z" fill="{fill}"/>'
CANDLE = lambda x, y: (f'<rect x="{x-3:.1f}" y="{y-6:.1f}" width="6" height="10" rx="1" fill="{C["bone"]}"/>'
                       f'<path d="M{x:.1f},{y-15:.1f} q4,5 0,8 q-4,-3 0,-8z" fill="{C["candle"]}"/>')

# ================================================================ 1 · Dig (entry + live progress)
terms = R['terms']
cov = R['coverage']
src_rows = [
    ('Hacker News', 'a forum, since 2007', f'{sum(t.get("showHnTotal") or 0 for t in terms)} Show HN posts matched', 'done'),
    ('GitHub', 'code', f'{sum(t.get("githubTotal") or 0 for t in terms):,} repositories matched', 'done'),
    ('App Store', 'an app store', f'{sum(t.get("appStoreTotal") or 0 for t in terms)} apps matched', 'done'),
    ('Wayback Machine', 'a 30-year web archive', 'last signs of life · 12 of 40 checked', 'running'),
    ('DNS + HTTP', 'a heartbeat, today', '12 of 40 checked', 'running'),
    ('Workers AI', 'reads, never decides', 'waiting: sorts same idea from look-alikes', 'waiting'),
]
def src_row(name, era, what, state):
    col = {'done': C['candle'], 'running': C['bone'], 'waiting': C['stone']}[state]
    mark = {'done': '✓', 'running': '…', 'waiting': '·'}[state]
    return (f'<li style="display:grid;grid-template-columns:26px 190px 1fr;gap:10px;align-items:baseline;padding:11px 0;border-top:1px dashed {C["ember"] if state!="waiting" else C["line"]}">'
            f'<span style="color:{col};font-weight:600">{mark}</span><span style="color:{col}">{name}<br><span class="muted" style="font-size:14px">{era}</span></span>'
            f'<span class="mono" style="font-size:14px;color:{C["mist"] if state=="waiting" else C["bone"]}">{what}</span></li>')
term_chips = ''.join(f'<span style="display:inline-flex;gap:8px;align-items:center;border:1px solid {C["line"]};border-radius:999px;padding:6px 12px;font-family:{MONO};font-size:14px">{e(t["term"])} <span class="muted">{t.get("showHnTotal", 0)} on Show HN</span> <button aria-label="Remove {e(t["term"])}" style="background:none;border:0;color:{C["mist"]};padding:0">×</button></span>' for t in terms)
body1 = f'''
<section style="margin-top:34px;max-width:900px">
  <div class="kicker">Who tried this before, and what happened to them?</div>
  <h1>Describe your idea or paste your product's URL.</h1>
  <form style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap" onsubmit="return false">
    <label for="idea" class="muted" style="position:absolute;left:-9999px">Idea or URL</label>
    <input id="idea" value="AI bedtime stories for kids" style="flex:1;min-width:260px;background:{C['crypt']};border:1px solid {C['line']};border-radius:10px;padding:14px 16px;color:{C['bone']};font-size:18px">
    <button class="btn primary" type="submit">Dig ▸</button>
  </form>
  <div style="margin-top:10px;font-size:15px" class="muted">Or open a finished case: <a href="mock-2-graveyard.html">AI bedtime stories</a> · <a href="#">Uptime monitoring</a> · <a href="#">Kids Bible apps</a> · <a href="#">Privacy analytics</a> · <a href="#">My product isn't public yet</a></div>
  <div style="margin-top:22px;display:flex;gap:8px;flex-wrap:wrap" aria-label="Search terms, editable">{term_chips}<button class="btn" style="padding:6px 12px">+ term</button></div>
</section>
<section class="grid2" style="margin-top:28px">
  <div class="card" style="padding:18px 22px">
    <h2>Digging · 1 min 10 s so far</h2>
    <div class="muted" style="font-size:15px">Six sources that were never meant to work together, stitched into one record per product.</div>
    <ul style="list-style:none;padding:0;margin:12px 0 0">{''.join(src_row(*r) for r in src_rows)}</ul>
  </div>
  <div class="card" style="padding:18px 22px">
    <div class="kicker" style="color:{C['candle']}">First results</div>
    <h2>{cov['peersFound']} products matched. Checking which are still alive.</h2>
    <ol style="padding-left:20px;line-height:1.9;font-size:15px;margin:10px 0 0">
      <li><span class="mono">storybooks.app</span> · <span style="color:{C['candle']}">still running</span> · launched Jun 2023</li>
      <li><span class="mono">soozie.xyz</span> · <span class="muted">closed · last seen Jul 2024</span></li>
      <li><span class="mono">fantasaur.com</span> · <span style="color:{C['candle']}">still running</span> · launched Sep 2023</li>
      <li class="muted">9 more being checked…</li></ol>
    <div style="margin-top:14px;font-size:14px" class="muted">A full dig takes 2 to 4 minutes, mostly waiting politely for the Wayback Machine. You can leave and come back with the same link.</div>
  </div>
</section>
<div class="mocknote">MOCK v3 · term counts and source totals are real (report of {R['analyzedAt']}); the in-progress numbers (12 of 40, 1 min 10 s) illustrate a moment of the live run.</div>'''

# ================================================================ 2 · Graveyard
gone_life = sorted(months(p['launchedAt'], p['closure']['lastAlive']) for p in gone if p['kind'] != 'repo' and p.get('closure'))
mid = gone_life[len(gone_life) // 2]
launched23 = [p for p in cohort if (p.get('launchedAt') or '').startswith('2023')]
alive23 = [p for p in launched23 if p['status'] == 'active']

W, X0, X1, ROWH, TOP = 820, 236, 780, 30, 46
m0 = lambda iso: (int(iso[:4]) - 2023) * 12 + int(iso[5:7]) - 1 + int(iso[8:10]) / 31
span = m0(TODAY.isoformat()) + 1.5
x = lambda iso: X0 + m0(iso) / span * (X1 - X0)
rows = []
for i, p in enumerate(cohort):
    y = TOP + i * ROWH
    focus = p['id'] == 'bedtime-ai.nokk.io'
    name = p['id'].replace('repo:', '')[:26] + (' (repo)' if p['kind'] == 'repo' else '')
    a = p['status'] == 'active'
    rows.append(f'<text x="{X0-14}" y="{y+5}" text-anchor="end" font-family="{MONO}" font-size="14" font-weight="{600 if focus else 400}" fill="{C["bone"] if (a or focus) else C["mist"]}">{e(name)}</text>')
    x0 = x(p['launchedAt'])
    if a:
        x1 = x(TODAY.isoformat())
        rows.append(f'<line x1="{x0:.1f}" y1="{y}" x2="{x1:.1f}" y2="{y}" stroke="{C["candle"]}" stroke-width="4" stroke-linecap="round"/>')
        rows.append(CANDLE(x1 + 11, y + 3))
    else:
        xd = x(p['closure']['lastAlive'])
        rows.append(f'<line x1="{x0:.1f}" y1="{y}" x2="{xd:.1f}" y2="{y}" stroke="{C["stone"]}" stroke-width="4" stroke-linecap="round"/>')
        rows.append(f'<line x1="{xd:.1f}" y1="{y}" x2="{x(TODAY.isoformat()):.1f}" y2="{y}" stroke="{C["stone"]}" stroke-width="1.5" stroke-dasharray="2 5" opacity=".5"/>')
        rows.append(TOMB(xd, y + 6, 1.15, C['stone']))
    if focus:
        rows.append(f'<rect x="8" y="{y-13}" width="{W-14}" height="26" rx="6" fill="none" stroke="{C["bone"]}" stroke-width="1.2"/>')
H = TOP + len(cohort) * ROWH + 6
years = ''.join(f'<line x1="{x(f"{yr}-01-01"):.1f}" y1="24" x2="{x(f"{yr}-01-01"):.1f}" y2="{H}" stroke="{C["line"]}"/><text x="{x(f"{yr}-01-01")+4:.1f}" y="20" font-size="14" fill="{C["mist"]}" font-family="{MONO}">{yr}</text>' for yr in (2023, 2024, 2025, 2026))
tx = x(TODAY.isoformat())
svg = f'''<svg viewBox="0 0 {W} {H+4}" width="100%" role="img" aria-labelledby="tl-title" style="max-width:{W}px"><title id="tl-title">Lifelines of {len(cohort)} products, from launch to today or to their last live capture. Data table below.</title>
{years}<line x1="{tx:.1f}" y1="24" x2="{tx:.1f}" y2="{H}" stroke="{C['candle']}" stroke-dasharray="3 4"/><text x="{tx-6:.1f}" y="20" text-anchor="end" font-size="14" fill="{C['candle']}" font-family="{MONO}">today</text>
{''.join(rows)}</svg>'''

def life_text(p):
    if p['status'] == 'active': return f'running since {date.fromisoformat(p["launchedAt"]).strftime("%b %Y")}'
    return f'last seen alive {date.fromisoformat(p["closure"]["lastAlive"]).strftime("%b %Y")} · lived {months(p["launchedAt"], p["closure"]["lastAlive"]):g} months'
mobile_list = ''.join(f'<li style="padding:10px 0;border-top:1px solid {C["line"]}"><span class="mono" style="font-size:15px">{e(p["id"].replace("repo:",""))}</span><br>'
                      f'<span style="font-size:14px;color:{C["candle"] if p["status"]=="active" else C["mist"]}">{"Still running" if p["status"]=="active" else p["status"].capitalize()}</span> <span class="muted" style="font-size:14px">· {life_text(p)}</span></li>' for p in cohort)

nk = peers['bedtime-ai.nokk.io']
EV = {'post': ("Launched on Show HN: \u201cTonight's Bedtime Story \u2013 AI generated stories with images and audio\u201d.", 'Hacker News'),
      'commit': ('Last code pushed. The repository was later archived.', 'GitHub'),
      'snapshot': ('Last time the site was captured alive.', 'Wayback Machine'),
      'dns_check': ('The domain no longer resolves.', 'DNS, checked today')}
seam = lambda i: f'<div aria-hidden="true" style="height:12px;margin-left:44px;border-left:2px dashed {C["ember"]}"></div>' if i else ''
evs = [x for x in nk['evidence'] if x['kind'] in EV]
cert = ''.join(seam(i) + f'<div style="display:grid;grid-template-columns:96px 1fr;gap:12px;align-items:baseline"><div class="mono" style="font-size:14px;color:{C["ember"] if ev["kind"]=="dns_check" else C["mist"]}">{date.fromisoformat(ev["date"]).strftime("%b %-d, %Y")}</div>'
               f'<div style="font-size:15px;line-height:1.45">{EV[ev["kind"]][0]} <span class="tag">{EV[ev["kind"]][1]}</span></div></div>' for i, ev in enumerate(evs))
nk_life = months(nk['launchedAt'], nk['closure']['lastAlive'])
later = [l.replace('repo:', '') for l in nk['laterPeers']]
ai_notes = cov['ai']['notes']

body2 = f'''
<div style="margin-top:26px" class="kicker">AI bedtime stories for kids · {len(cohort)} products with a known fate · analyzed {TODAY.strftime("%b %-d, %Y")}</div>
<h1>{len(gone)} of {len(cohort)} are gone. Half of those were last seen alive within about {round(mid)} months of launch.</h1>
<div class="lede"><b style="color:{C['candle']}">{len(alive)} are still running.</b> The shortest life was {gone_life[0]:g} months, the longest {gone_life[-1]:g}. Of the {len(launched23)} launched in 2023, {len(alive23)} are still here.</div>
<div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn primary" href="mock-3-moves.html">What should I do with this? ▸</a><a class="btn" href="#">Compare my product</a></div>

<section class="grid2" style="margin-top:26px">
  <div class="card" style="padding:16px 18px 10px">
    <h2 style="font-size:24px">Lifelines, from launch to last sign of life</h2>
    <div class="only-desktop">{svg}
      <div class="muted" style="font-size:14px;display:flex;gap:20px;flex-wrap:wrap;padding:4px 0 6px">
        <span><svg width="22" height="10" aria-hidden="true"><line x1="1" y1="5" x2="21" y2="5" stroke="{C['candle']}" stroke-width="4"/></svg> still running</span>
        <span><svg width="22" height="10" aria-hidden="true"><line x1="1" y1="5" x2="21" y2="5" stroke="{C['stone']}" stroke-width="4"/></svg> alive until its last capture</span>
        <span><svg width="22" height="10" aria-hidden="true"><line x1="1" y1="5" x2="21" y2="5" stroke="{C['stone']}" stroke-width="1.5" stroke-dasharray="2 4"/></svg> closed somewhere between that capture and today</span></div>
    </div>
    <ol class="only-mobile" style="list-style:none;padding:0;margin:0">{mobile_list}</ol>
    <a href="#" style="font-size:14px">See this as a table</a>
  </div>
  <div class="card" style="padding:18px 20px">
    <div class="kicker" style="color:{C['ember']}">Death certificate</div>
    <h2 style="font-size:30px;margin-bottom:2px">bedtime-ai.nokk.io</h2>
    <div class="muted" style="font-size:15px;margin-bottom:14px">Lived {nk_life:g} months · closed between {date.fromisoformat(nk['closure']['lastAlive']).strftime("%b %Y")} and {TODAY.strftime("%b %Y")}</div>
    {cert}
    <div style="margin-top:14px;font-size:15px;line-height:1.5;border-top:1px solid {C['line']};padding-top:12px"><span class="muted">Four sources that were never meant to work together agree on one story.</span> After it stopped, {len(later)} similar ideas launched: {', '.join(f'<a href="#">{e(l)}</a>' for l in later[:3])} and {len(later)-3} more.</div>
    <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="{nk['ghost']['url']}">See its ghost (Nov 2025 capture) ↗</a><button class="btn">Not a peer</button></div>
  </div>
</section>

<section class="card" style="margin-top:22px;padding:16px 20px;display:grid;grid-template-columns:1fr 1fr;gap:20px">
  <div><div class="kicker">How we know</div>
    <div style="font-size:15px;line-height:1.55;margin-top:6px">{cov['peersFound']} products matched; {cov['peersFound'] - len(cohort)} are not shown here: {R['counts']['adjacent'] + R['counts']['unrelated']} were judged a different idea, {R['counts']['unknown']} have no clear fate, and the rest are apps found only through App Store search, which only lists live apps. Every status is decided by written rules, not by the AI.</div></div>
  <div style="border-left:2px dashed {C['spectral']};padding-left:18px"><div class="kicker" style="color:{C['spectral']}">The AI was caught once</div>
    <div style="font-size:15px;line-height:1.55;margin-top:6px">The AI sorted products by idea and read promises from their pages. Once, it quoted a sentence that is not on the page. The code rejected it. <span class="muted">Cost of this dig: {cov['ai']['neurons']:.0f} neurons, ${cov['ai']['costUsd']:.4f} of a ${cov['ai']['capUsd']:.2f} cap.</span></div></div>
</section>
<div class="mocknote">MOCK v3 · every product, date and count comes from public/demo/ai-bedtime-stories.report.json ({TODAY}). "{ai_notes[0] if ai_notes else ''}"</div>'''

# ================================================================ 3 · What to do
moves = B['moves']
pc = B['priceComparison']
not_sep = [t for t in B['traits'] if t['trait'] in ('public_price', 'free_entry', 'free_trial', 'social_proof') and t['activeWithData'] and t['closedWithData']]
LABEL = {'public_price': 'Showing a price', 'free_entry': 'A free way in', 'free_trial': 'A free trial', 'social_proof': 'Social proof (testimonials, user counts)'}
BADGE = {'differentiator': ('Separates survivors', C['candle'], C['night']), 'small_sample': ('Pattern · small sample', 'transparent', C['candle']),
         'gap': ('Your gap', C['ember'], C['night']), 'survivor_trait': ('What survivors do', 'transparent', C['bone']), 'table_stakes': ("Expected · don't skip", 'transparent', C['mist'])}

def price_chart():
    P0, P1, PW = 120, 640, 690
    mx = max([x['monthly'] for x in pc['alive'] + pc['closed']] + [16])
    px = lambda v: P0 + v / mx * (P1 - P0)
    ticks = ''.join(f'<line x1="{px(v):.0f}" y1="34" x2="{px(v):.0f}" y2="126" stroke="{C["line"]}"/><text x="{px(v):.0f}" y="146" text-anchor="middle" font-size="14" fill="{C["mist"]}" font-family="{MONO}">{money(pc["currency"], v)}</text>' for v in range(0, int(mx) + 1, 4))
    lo, hi = pc['alive'][0]['monthly'], pc['alive'][-1]['monthly']
    band = f'<rect x="{px(lo)-10:.0f}" y="46" width="{px(hi)-px(lo)+20:.0f}" height="30" rx="15" fill="{C["candle"]}" opacity=".12"/>'
    dots = ''.join(f'<circle cx="{px(x["monthly"]):.1f}" cy="{61 + (7 if i % 2 else -7)}" r="7" fill="{C["candle"]}" stroke="{C["crypt"]}" stroke-width="2"/>' for i, x in enumerate(pc['alive']))
    tombs = ''.join(TOMB(px(x['monthly']), 116, 1.4, C['stone']) for x in pc['closed'])
    return (f'<svg viewBox="0 0 {PW} 156" width="100%" role="img" aria-label="Monthly entry price in {pc["currency"]}: survivors {", ".join(money(pc["currency"], x["monthly"]) for x in pc["alive"])}; closed {", ".join(money(pc["currency"], x["monthly"]) for x in pc["closed"])}.">'
            f'{ticks}{band}<text x="{P0-14}" y="66" text-anchor="end" font-size="15" fill="{C["candle"]}">Still running</text>'
            f'<text x="{P0-14}" y="114" text-anchor="end" font-size="15" fill="{C["mist"]}">Closed</text>{dots}{tombs}</svg>')

def sources(sup, limit=4):
    out = []
    for s in sup[:limit]:
        q = clean_quote(s['note'])
        q = re.sub(r'^[^A-Z$€£]*', '', q)[:90]
        out.append(f'<li style="padding:6px 0"><a href="{s["url"]}">{e(host(s["url"]))}</a> <span style="font-size:15px">\u201c{e(q.strip())}\u2026\u201d</span> <span class="muted" style="font-size:13px">· {when(s["url"])}</span></li>')
    return f'<ul style="list-style:none;padding:0;margin:8px 0 0">{"".join(out)}</ul>'

cards = []
for i, mv in enumerate(moves, 1):
    lab, bg, fg = BADGE[mv['strength']]
    extra = ''
    if mv['id'] == 'price_range':
        left = '; '.join(f'{x["peerId"]} ({x["reason"]})' for x in pc['leftOut'])
        extra = price_chart() + f'<div class="muted" style="font-size:14px">Monthly entry plan in {pc["currency"]}; yearly plans shown per month. Left out: {e(left)}.</div>'
    supp = '' if mv['id'] == 'free_entry' else f'<div class="kicker" style="margin-top:14px">Where we read it</div>{sources(mv["supporters"])}'
    if mv['id'] == 'free_entry':
        pr_sup = [s for s in moves[0]['supporters'] if s['peerId'] in {x['peerId'] for x in mv['supporters']}] if moves and moves[0]['id'] == 'price_range' else []
        supp = f'<div class="kicker" style="margin-top:14px">Where we read it</div>{sources(pr_sup) if pr_sup else ""}<div class="muted" style="font-size:14px">and trydreamtime.com (priced in GBP).</div>'
    big = i == 1
    cards.append(f'''<article class="card" style="padding:{22 if big else 18}px 24px;{"border-color:"+C['candle'] if big else ""}">
  <div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div class="kicker">Move {i}</div>
    <span class="badge" style="background:{bg};color:{fg};border:1px solid {fg if bg=='transparent' else bg}">{lab}</span></div>
  <h2 style="font-size:{32 if big else 25}px">{e(mv['title'])}</h2>
  <p style="font-size:16px;line-height:1.55;margin:6px 0 10px">{e(mv['why'])}</p>
  {extra}
  <div style="margin-top:12px;padding:12px 16px;border-radius:8px;background:rgba(242,176,74,.07);border-left:3px solid {C['candle']}">
    <div class="kicker" style="color:{C['candle']}">How to test it this week <span style="text-transform:none;letter-spacing:0;color:{C['mist']}">· our suggestion</span></div>
    <div style="font-size:16px;line-height:1.5;margin-top:4px">{e(mv['howToTest'])}</div></div>
  {supp}
</article>''')

ns_rows = ''.join(f'<li style="display:grid;grid-template-columns:1fr 110px 110px;gap:8px;padding:8px 0;border-top:1px solid {C["line"]};font-size:15px"><span>{LABEL[t["trait"]]}</span><span style="color:{C["candle"]}">{t["activeHave"]} of {t["activeWithData"]} alive</span><span class="muted">{t["closedHave"]} of {t["closedWithData"]} closed</span></li>' for t in not_sep)

body3 = f'''
<div style="margin-top:26px" class="kicker">What to do · AI bedtime stories for kids · from {len(alive)} survivors and {len(gone)} closed products</div>
<h1>In this market, little separates the survivors from the dead. Price is the clearest pattern.</h1>
<div class="lede">We read the pages of the {len(alive)} products still running and the last captures of the {len(gone)} that closed. Most habits, they shared. Here is what is worth trying first, and how to test it cheaply.</div>
<section class="grid2" style="margin-top:26px;align-items:start">
  <div style="display:flex;flex-direction:column;gap:18px">{''.join(cards)}</div>
  <div style="display:flex;flex-direction:column;gap:18px">
    <div class="card" style="padding:18px 22px;border-color:{C['candle']}">
      <div class="kicker" style="color:{C['candle']}">Make it about your product</div>
      <div style="font-size:17px;line-height:1.5;margin-top:6px">Add your page or describe it. We'll show where you stand on each move against these {len(cohort)}, and the moves become your gaps.</div>
      <div style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap"><a class="btn primary" href="#">Paste your URL</a><a class="btn" href="#">My product isn't public yet</a></div>
    </div>
    <div class="card" style="padding:18px 22px">
      <div class="kicker">Did not separate them</div>
      <div class="muted" style="font-size:14px;margin-top:4px">Common to the living and the dead, so they don't explain who lasted.</div>
      <ul style="list-style:none;padding:0;margin:10px 0 0">{ns_rows}</ul>
    </div>
    <div class="card" style="padding:18px 22px">
      <div class="kicker">How to read this</div>
      <div style="font-size:15px;line-height:1.55;margin-top:6px">A case-control comparison, the method epidemiologists use to compare people who got sick with people who didn't. It shows what survivors had in common, not what kept them alive. "Launched on Show HN" is left out on purpose: we found most of these products by searching Show HN.</div>
    </div>
  </div>
</section>
<div class="mocknote">MOCK v3 · moves, counts, quotes and prices come from public/demo/ai-bedtime-stories.report.json ({TODAY}). "How to test it" is a suggestion written by the engine's templates, labeled as such.</div>'''

for name, title, active, body in [('mock-1-start.html', 'Dig', 'Dig', body1), ('mock-2-graveyard.html', 'Graveyard', 'Graveyard', body2), ('mock-3-moves.html', 'What to do', 'What to do', body3)]:
    open(os.path.join(ROOT, name), 'w').write(page(f'Idea Graveyard · {title}', active, body))
for old in ('mock-graveyard.html', 'mock-survivors.html'):
    p = os.path.join(ROOT, old)
    if os.path.exists(p): os.remove(p)
print('ok', len(cohort), 'cohort', len(alive), 'alive', len(gone), 'gone', 'median life', mid, gone_life, 'moves', [m['id'] for m in moves])
