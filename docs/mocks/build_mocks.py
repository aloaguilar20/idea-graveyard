#!/usr/bin/env python3
"""Builds the two UI mocks (v2) from the real demo data. Output: docs/mocks/mock-*.html"""
import json, os
from datetime import date

ROOT = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(ROOT, '..', '..', 'public', 'demo', 'ai-bedtime-stories.json')))
TODAY = date(2026, 11, 9)

def m(iso):  # months since Jan 2023
    y, mo, dd = map(int, iso[:10].split('-'))
    return (y - 2023) * 12 + (mo - 1) + dd / 31

def months_between(a, b):
    return round(m(b) - m(a))

same = [p for p in d['peers'] if p.get('relevance') == 'same_idea' and p['kind'] == 'site' and p['claim']['status'] in ('active', 'closed')]
same.sort(key=lambda p: p.get('launchedAt') or '9')

C = dict(night='#0E1013', crypt='#171A1F', line='#262B33', bone='#ECE6D6', mist='#A8B0BA', stone='#8D96A1',
         candle='#F2B04A', ember='#E0715A', spectral='#B9A7F0', link='#9CC3F5', moss='#7FB38A')
SERIF = "'Cormorant Garamond',Georgia,serif"
SANS = "Inter,system-ui,-apple-system,'Segoe UI',sans-serif"
MONO = "'JetBrains Mono',ui-monospace,monospace"

TOMB = lambda x, y, s=1, fill=C['stone']: f'<path d="M{x-6*s},{y} v{-9*s} a{6*s},{6*s} 0 0 1 {12*s},0 v{9*s} z" fill="{fill}"/>'
CANDLE = lambda x, y: (f'<rect x="{x-3}" y="{y-6}" width="6" height="10" rx="1" fill="{C["bone"]}"/>'
                       f'<path d="M{x},{y-15} q4,5 0,8 q-4,-3 0,-8z" fill="{C["candle"]}"/>'
                       f'<circle cx="{x}" cy="{y-10}" r="9" fill="{C["candle"]}" opacity=".12"/>')

def page(title, body):
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{title}</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Inter:wght@400;500;600&family=JetBrains+Mono&display=swap" rel="stylesheet">
<style>
body{{margin:0;background:#07080a;padding:24px;font-family:{SANS};color:{C['bone']}}}
.wrap{{background:{C['night']};max-width:1240px;margin:0 auto;border-radius:12px;padding:30px 40px 34px;
  background-image:radial-gradient(ellipse at 50% 120%,rgba(168,176,186,.07),transparent 60%)}}
a{{color:{C['link']};text-decoration:none}} a:hover{{text-decoration:underline}}
.nav{{display:flex;justify-content:space-between;align-items:center;padding-bottom:16px;border-bottom:1px solid {C['line']}}}
.brand{{font-family:{SERIF};font-size:25px;font-weight:600;letter-spacing:.01em}}
.tabs{{display:flex;gap:26px;font-size:14px;color:{C['mist']}}} .tabs .on{{color:{C['candle']};box-shadow:0 2px 0 {C['candle']}}}
.kicker{{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:{C['mist']}}}
h1{{font-family:{SERIF};font-weight:600;font-size:44px;line-height:1.1;margin:10px 0 12px;max-width:900px}}
.lede{{font-size:17px;line-height:1.55;color:{C['bone']};max-width:820px}}
.muted{{color:{C['mist']}}} .small{{font-size:13px}} .mono{{font-family:{MONO}}}
.card{{background:{C['crypt']};border:1px solid {C['line']};border-radius:10px}}
.pill{{display:inline-block;border:1px solid {C['line']};border-radius:999px;padding:4px 11px;font-size:13px;color:{C['mist']}}}
.src{{display:inline-block;font-family:{MONO};font-size:11px;color:{C['mist']};border:1px dashed {C['ember']};border-radius:4px;padding:1px 6px;margin-left:6px}}
.mocknote{{margin-top:22px;font-size:12px;color:{C['stone']}}}
</style></head><body><div class="wrap">{body}</div></body></html>'''

def nav(active):
    tabs = ''.join(f'<span class="{"on" if t == active else ""}">{t}</span>' for t in ["Graveyard", "Survivors", "Market map", "Séance"])
    return f'<div class="nav"><div class="brand">Idea Graveyard</div><div class="tabs">{tabs}</div></div>'

# ---------------------------------------------------------------- Mock 1: timeline of lives
closed = [p for p in same if p['claim']['status'] == 'closed']
lifespans = sorted(months_between(p['launchedAt'], p['claim']['closure']['lastAlive']) for p in closed)
med = lifespans[len(lifespans) // 2]

W, X0, X1 = 720, 190, 700
scale = (X1 - X0) / (m(TODAY.isoformat()) - 0 + 1.5)
x = lambda iso: X0 + m(iso) * scale
rows, ROWH, TOP = [], 26, 44
for i, p in enumerate(same):
    y = TOP + i * ROWH
    c = p['claim']
    x0 = x(p['launchedAt'])
    alive = c['status'] == 'active'
    focus = p['id'] == 'bedtime-ai.nokk.io'
    label_col = C['bone'] if alive else C['mist']
    rows.append(f'<text x="{X0-12}" y="{y+4}" text-anchor="end" font-family="{MONO}" font-size="12" fill="{C["candle"] if focus else label_col}">{p["id"][:24]}</text>')
    if alive:
        x1 = x(TODAY.isoformat())
        rows.append(f'<line x1="{x0}" y1="{y}" x2="{x1}" y2="{y}" stroke="{C["candle"]}" stroke-width="3" stroke-linecap="round" opacity=".85"/>')
        rows.append(f'<circle cx="{x0}" cy="{y}" r="3.5" fill="{C["candle"]}"/>')
        rows.append(CANDLE(x1 + 10, y + 3))
    else:
        cl = c['closure']
        xd, xe = x(cl['lastAlive']), x(cl['end'])
        rows.append(f'<line x1="{x0}" y1="{y}" x2="{xd}" y2="{y}" stroke="{C["stone"]}" stroke-width="3" stroke-linecap="round"/>')
        rows.append(f'<rect x="{xd}" y="{y-3}" width="{max(0,xe-xd)}" height="6" fill="url(#fog)"/>')
        rows.append(f'<circle cx="{x0}" cy="{y}" r="3.5" fill="{C["stone"]}"/>')
        rows.append(TOMB(xd, y + 5, 1.05, C['ember'] if focus else C['stone']))
        if focus:
            rows.append(f'<rect x="{X0-178}" y="{y-11}" width="{xe-X0+190}" height="22" rx="5" fill="none" stroke="{C["candle"]}" stroke-width="1.2"/>')
H = TOP + len(same) * ROWH + 16
years = ''.join(f'<line x1="{x(f"{yr}-01-01")}" y1="22" x2="{x(f"{yr}-01-01")}" y2="{H-10}" stroke="{C["line"]}"/>'
                f'<text x="{x(f"{yr}-01-01")+4}" y="18" font-size="12" fill="{C["mist"]}" font-family="{MONO}">{yr}</text>' for yr in (2023, 2024, 2025, 2026))
today_x = x(TODAY.isoformat())
svg1 = f'''<svg viewBox="0 0 {W+30} {H}" width="100%" role="img" aria-label="Timeline of {len(same)} AI bedtime story products: when each launched and, for the closed ones, when it was last seen alive.">
<defs><linearGradient id="fog"><stop offset="0" stop-color="{C['ember']}" stop-opacity=".45"/><stop offset="1" stop-color="{C['ember']}" stop-opacity="0"/></linearGradient></defs>
{years}<line x1="{today_x}" y1="22" x2="{today_x}" y2="{H-10}" stroke="{C['candle']}" stroke-dasharray="2 4" opacity=".6"/>
<text x="{today_x-4}" y="18" text-anchor="end" font-size="12" fill="{C['candle']}" font-family="{MONO}">today</text>
{''.join(rows)}</svg>'''

nokk = next(p for p in d['peers'] if p['id'] == 'bedtime-ai.nokk.io')
src_label = {'Hacker News': 'Hacker News', 'GitHub': 'GitHub', 'Wayback Machine': 'Wayback', 'Idea Graveyard check': 'DNS · today'}
event_text = {
    'post': 'Launched on Show HN: "Tonight\'s Bedtime Story – AI generated stories with images and audio".',
    'commit': 'Last code pushed. The repository was later archived.',
    'snapshot': 'Last time the site was seen alive.',
    'dns_check': 'The domain no longer resolves.',
}
events = [e for e in nokk['claim']['evidence'] if e['kind'] in event_text]
obit = ''.join(
    f'<div style="display:grid;grid-template-columns:92px 1fr;gap:12px;padding:10px 0;border-top:1px solid {C["line"]}">'
    f'<div class="mono small" style="color:{C["ember"] if e["kind"]=="dns_check" else C["mist"]}">{date.fromisoformat(e["date"]).strftime("%b %d, %Y")}</div>'
    f'<div style="font-size:14px;line-height:1.45">{event_text[e["kind"]]}<span class="src">{src_label.get(e["source"], e["source"])}</span></div></div>'
    for e in events)
later = ['hushwillow.com', 'trydreamtime.com', 'repo:theapo/aistories']

body1 = f'''{nav("Graveyard")}
<div style="margin-top:26px" class="kicker">AI bedtime stories for kids · {len(same)} public products traced since 2023</div>
<h1>Half of the AI bedtime-story apps that closed were gone within {med} months.</h1>
<div class="lede">Of the {len(same)} with a known fate, <b style="color:{C['candle']}">{sum(p['claim']['status']=='active' for p in same)} are still running</b> and <b>{len(closed)} have closed</b>. The shortest lived 1 month, the longest 23. Of the 5 launched in 2023, 3 are still running today.</div>
<div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
  <span class="pill">Price, free trial and pitch of the survivors →</span><span class="pill">Where similar apps are popular →</span>
</div>

<div style="display:grid;grid-template-columns:1.55fr 1fr;gap:22px;margin-top:26px">
  <div class="card" style="padding:16px 18px 6px">
    <div style="display:flex;justify-content:space-between;align-items:baseline">
      <div style="font-family:{SERIF};font-size:21px">Lives, from launch to last sign of life</div>
      <div class="small muted">sorted by launch</div></div>
    {svg1}
    <div class="small muted" style="padding:2px 0 12px;display:flex;gap:18px;flex-wrap:wrap">
      <span><span style="display:inline-block;width:18px;height:3px;background:{C['candle']};vertical-align:middle"></span> still running</span>
      <span><span style="display:inline-block;width:18px;height:3px;background:{C['stone']};vertical-align:middle"></span> lived · ends at its last live capture</span>
      <span><span style="display:inline-block;width:18px;height:6px;background:linear-gradient(90deg,rgba(224,113,90,.45),transparent);vertical-align:middle"></span> closed somewhere in this range</span>
    </div>
  </div>

  <div class="card" style="padding:18px 20px">
    <div class="kicker" style="color:{C['ember']}">Death certificate</div>
    <div style="font-family:{SERIF};font-size:28px;margin:6px 0 2px">bedtime-ai.nokk.io</div>
    <div class="small muted">Lived 23 months · closed between Nov 2025 and Nov 2026</div>
    <div style="margin-top:14px">{obit}</div>
    <div style="margin-top:10px;font-size:14px;line-height:1.45;border-top:1px solid {C['line']};padding-top:12px">
      <span class="muted">After it stopped, similar ideas kept coming:</span> {', '.join(f'<a href="#">{l}</a>' for l in later)} <span class="muted">and 2 more.</span></div>
    <div style="margin-top:14px;display:flex;gap:10px"><span class="pill" style="color:{C['bone']}">See its ghost (last capture) ↗</span><span class="pill">Not a peer</span></div>
  </div>
</div>

<div style="margin-top:22px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap" class="small muted">
  <div>Every date above comes from a source you can open: Hacker News, GitHub, the App Store, the Wayback Machine, or our own DNS and HTTP check today. The AI only sorted which products are the same idea.</div>
  <div class="mono">How we know · 60 found · 6 unknown · 35 other ideas hidden →</div>
</div>
<div class="mocknote">MOCK v2 · every product, date and lifespan comes from public/demo/ai-bedtime-stories.json (analysis of Nov 9, 2026). Shown: same-idea websites with a known fate; repos, apps and unknowns are in "How we know".</div>'''

# ---------------------------------------------------------------- Mock 2: findings, not a table
alive_prices = [('storybooks.app', 4.99), ('oscarstories.com', 4.08), ('fantasaur.com', 4.95), ('storybee.app', 7.0), ('trydreamtime.com', 7.0, '£')]
dead_prices = [('bedtimestories.pro', 9.95, 'lived 1 month'), ('crazystory.xyz', 14.99, 'lived 11 months')]
PX0, PX1, PW = 120, 640, 690
px = lambda v: PX0 + (v / 16) * (PX1 - PX0)
ticks = ''.join(f'<line x1="{px(v)}" y1="40" x2="{px(v)}" y2="132" stroke="{C["line"]}"/><text x="{px(v)}" y="192" text-anchor="middle" font-size="12" fill="{C["mist"]}" font-family="{MONO}">${v}</text>' for v in (0, 4, 8, 12, 16))
band = f'<rect x="{px(4.08)}" y="54" width="{px(7)-px(4.08)}" height="30" rx="15" fill="{C["candle"]}" opacity=".10"/>'
adots = ''.join(f'<circle cx="{px(v[1])}" cy="{69 + (7 if i % 2 else -7)}" r="6" fill="{C["candle"]}" stroke="{C["crypt"]}" stroke-width="2"/>' for i, v in enumerate(alive_prices))
ddots = ''.join(TOMB(px(v), 128, 1.3) for _, v, _ in dead_prices)
dlabels = ''.join(f'<text x="{px(v)}" y="{146 + 14*i}" text-anchor="{"middle" if i == 0 else "end"}" font-size="11" fill="{C["mist"]}" font-family="{MONO}">{n} · {note}</text>' for i, (n, v, note) in enumerate(dead_prices))
svg2 = f'''<svg viewBox="0 0 {PW} 200" width="100%" role="img" aria-label="Monthly entry price: five products still running charge between 4.08 and 7 per month; two closed products charged 9.95 and 14.99.">
{ticks}{band}
<text x="{PX0-12}" y="74" text-anchor="end" font-size="13" fill="{C['candle']}">Still running</text>
<text x="{PX0-12}" y="124" text-anchor="end" font-size="13" fill="{C['mist']}">Closed</text>
{adots}{ddots}{dlabels}
<text x="{px(5.5)}" y="46" text-anchor="middle" font-size="12" fill="{C['candle']}" font-family="{MONO}">$4.08 – $7</text></svg>'''

def picto(have, total, alive):
    out = []
    for i in range(total):
        filled = i < have
        if alive:
            out.append(f'<svg width="24" height="30" viewBox="0 0 24 30"><rect x="8.5" y="12.5" width="7" height="14" rx="1.5" fill="{C["bone"] if filled else "none"}" stroke="{C["bone"] if filled else C["stone"]}" stroke-width="1.2"/>'
                       + (f'<path d="M12,2 q5,6 0,9 q-5,-3 0,-9z" fill="{C["candle"]}"/>' if filled else '') + '</svg>')
        else:
            out.append(f'<svg width="24" height="30" viewBox="0 0 24 30"><path d="M5,27 v-14 a7,7 0 0 1 14,0 v14 z" fill="{C["stone"] if filled else "none"}" stroke="{C["stone"]}" stroke-width="1.2"/></svg>')
    return ''.join(out)

body2 = f'''{nav("Survivors")}
<div style="margin-top:26px" class="kicker">What the survivors did · AI bedtime stories for kids</div>
<h1>The survivors charge less, and more of them let you try first.</h1>
<div class="lede">We compared the 9 products still running with the 6 that closed, using what their own pages said, live or in their last capture. Two differences stand out. Everything else, they had in common.</div>

<div style="display:grid;grid-template-columns:1.25fr 1fr;gap:22px;margin-top:26px">
  <div class="card" style="padding:18px 20px">
    <div class="kicker" style="color:{C['candle']}">Finding 1 · Price</div>
    <div style="font-family:{SERIF};font-size:26px;margin:6px 0 4px">Every survivor with a public price charges $7 a month or less.</div>
    <div class="small muted">From $4.08 to $7 (one in pounds, £7). The two closed products with a monthly price charged $9.95 and $14.99.</div>
    {svg2}
    <div class="small" style="line-height:1.6">
      <span class="muted">Read on their pages:</span> <a href="#">storybooks.app</a> "Storyteller $4.99 / month" · <a href="#">fantasaur.com</a> "7 days free, then $4.95 USD/month" · <a href="#">storybee.app</a> "$7 / month" · <a href="#">oscarstories.com</a> "$49 / year · $4.08 / month" · <a href="#">trydreamtime.com</a> "£7 / month"<br>
      <span class="muted">Closed, from their last capture:</span> <a href="#">bedtimestories.pro</a> "Premium $9.95 per month" (Oct 2025) · <a href="#">crazystory.xyz</a> "Popular Creator $14.99 / month" (Feb 2026)</div>
    <div style="margin-top:10px;padding:8px 12px;border-radius:6px;background:rgba(224,113,90,.08);font-size:13px">
      <b>Small sample:</b> 5 prices against 2. This is what they had in common, not proof that price kept them alive. Two more closed products are left out: one charged $7 once, and one showed $89 without saying for how long.</div>
  </div>

  <div style="display:flex;flex-direction:column;gap:22px">
    <div class="card" style="padding:18px 20px">
      <div class="kicker" style="color:{C['candle']}">Finding 2 · Free trial</div>
      <div style="font-family:{SERIF};font-size:24px;margin:6px 0 10px">A third of the survivors offer a free trial. Only one of the closed did.</div>
      <div style="display:flex;align-items:center;gap:10px"><div class="small" style="width:86px;color:{C['candle']}">3 of 9 alive</div><div>{picto(3, 9, True)}</div></div>
      <div style="display:flex;align-items:center;gap:10px;margin-top:4px"><div class="small muted" style="width:86px">1 of 6 closed</div><div>{picto(1, 6, False)}</div></div>
      <div class="small muted" style="margin-top:6px">Filled = offers a free trial.</div>
      <div class="small" style="margin-top:8px"><a href="#">fantasaur.com</a> "7 days free" · <a href="#">storybooks.app</a> "Try Free for 7 Days" · <a href="#">trydreamtime.com</a></div>
    </div>
    <div class="card" style="padding:16px 20px">
      <div class="kicker">Common to the living and the dead</div>
      <div style="font-size:14px;line-height:1.55;margin-top:6px">Showing a price (5 of 9 alive, 4 of 6 closed) and offering some free way in (3 of 5, 3 of 4). Expected in this market, so they don't explain who lasted.</div>
    </div>
    <div class="card" style="padding:16px 20px;border-color:{C['candle']}">
      <div class="kicker" style="color:{C['candle']}">For your product</div>
      <div style="font-size:15px;line-height:1.5;margin-top:6px">Add your page, or describe it, to see where you stand on price and trial against these 15.</div>
      <div style="margin-top:10px;display:flex;gap:10px;flex-wrap:wrap"><span class="pill" style="color:{C['bone']}">Paste your URL</span><span class="pill">My product isn't public yet</span></div>
    </div>
  </div>
</div>

<div style="margin-top:20px" class="small muted">Method: a case-control comparison, the way epidemiologists compare people who got sick with people who didn't. "Launched on Show HN" is left out on purpose: we found most of these products by searching Show HN. · <span class="mono">See the evidence: 15 products, every quote and link →</span></div>
<div class="mocknote">MOCK v2 · prices and quotes are real (public/demo/ai-bedtime-stories.json, Nov 9, 2026). The price comparison between living and closed products is not computed by the engine yet: it needs a new "price level" trait before this screen can be built.</div>'''

open(os.path.join(ROOT, 'mock-graveyard.html'), 'w').write(page('Mock 1 · Graveyard', body1))
open(os.path.join(ROOT, 'mock-survivors.html'), 'w').write(page('Mock 2 · Survivors', body2))
print('ok', len(same), 'rows', 'median', med, lifespans)
