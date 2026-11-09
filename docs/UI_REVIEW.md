# Idea Graveyard: UI review

Reviewed Nov 9, 2026, against the running build at `http://localhost:8787` (desktop 1440×900, mobile at the browser's 500 px minimum width). Screens: Dig, Graveyard (`biblicuentos`, `ai-bedtime-stories`), Compare (`biblicuentos`), What to do (both cases). Reviewer stance: senior product designer and growth marketer judging a hackathon entry. No code was changed.

## Verdict

1. The evidence engine is the best thing here, and the `ai-bedtime-stories` death certificate is the one screen that sells the product in a single frame: dated rows from Hacker News, GitHub, Wayback Machine, DNS and HTTP, joined by dashed seams.
2. The founder case (`biblicuentos`) buries that strength under two near-identical 40-row tables, and it never shows a tombstone. The "graveyard" in the main case is a spreadsheet of apps that are all alive.
3. The landing is a form on an empty dark page. Nothing on it shows what you get, so a judge has no reason to click within 10 seconds.
4. Every screen opens with a strong headline. Below it, the story breaks: Compare's main gap (prayers) never becomes a move, the one move partly contradicts the founder's own deck, and counts disagree between sections.
5. Trust is high but noisy. Raw jargon ("rcode 2", "527 neurons", "Workers AI 429") and long footnotes cost readability without adding proof.

| Dimension | Score | One-line reason |
|---|---|---|
| 1. First impression / wow | 4/10 | Landing has no visual and no proof; the wow (death certificate) is two clicks deep and missing from the main case. |
| 2. Founder readability | 4/10 | Headlines are clear; the content under them is tables of 11+ columns, footnotes and method notes. |
| 3. Analysis flow | 5/10 | The question → evidence → action order exists, but tables repeat, numbers disagree and Compare does not feed What to do. |
| 4. Marketability | 4/10 | Strong headline numbers ("8 of 19 are gone") but no share card, no case cards on the landing, and the value proposition is generic. |
| 5. Modern look | 6/10 | Good type pairing (serif display + mono dates), restrained palette, lifelines chart. Dense tables, cramped mobile, unscaled bars. |
| 6. Frankenstein story | 6/10 | "Stitched from 4 sources … dashed lines mark where one source ends" is memorable, but it only appears inside one card on one case. |
| 7. Trust | 8/10 | Every row has a dated source link, 🔮 marks opinions, the rejected AI quote is shown struck through. Some numbers contradict each other. |

## Top 10 changes

Ordered by (impact on judges and founders) ÷ (effort).

### 1. Put the analysis inside the landing (Dig)

- **Problem:** The landing is a heading, an input and a text link list: "Or open a finished case: AI bedtime stories · Bible stories for kids (apps)". The right half of the 1440 px frame is empty. The orange line "Describe the idea in a few words, or start by adding your pitch deck below." shows before any input and reads like a validation error. Nothing shows what the output looks like.
- **Change:** Replace the text links with two or three **case cards** in a row under the input. Each card shows the case title, its real headline number in the display serif, a mini lifelines strip (8 to 19 thin bars, candles and stones), and the sources that fed it as small labels. Examples, using numbers already in the reports: "AI bedtime stories · **8 of 19 are gone**" and "Bible stories for kids · **40 listed apps; the top 2 hold 68% of ratings**". In the empty right column, show a static, cropped death certificate for `bedtime-ai.nokk.io` (the real rows: "Dec 30, 2023 Show HN … / Feb 9, 2025 repository archived / Nov 10, 2025 last live capture / Nov 9, 2026 domain does not resolve"). Make the orange hint muted gray until the user tries to submit with an empty field.
- **Effort:** M.
- **Rule kept:** No evidence, no display. Card numbers are read from the saved reports, never typed in by hand.

### 2. Lead the demo with the case that has deaths, and make the founder case public

- **Problem:** `biblicuentos` is the main case but is not on the landing (it is a local case built from a private deck), and its default tab is "App Store · 40", where nothing is dead. The tombstones only show up on "Web and code · 13", and those peers are mostly hobby repos ("ahadi- (repo)", "rbwk (repo)", "kidsenternal (repo)"). A judge who tries the app never sees the founder flow.
- **Change:** (a) Publish a founder case built from a **sample pitch deck** you own and list it on the landing as "With a founder's deck". (b) In the video and on the landing, show `ai-bedtime-stories` first for the graveyard moment, then switch to the founder case for Compare and What to do. (c) In the founder case, when the "Web and code" peers are mostly repos without a site, say so in one line above the lifelines ("10 of 13 are code repositories, not products with a site") instead of letting "2 of 13 are gone" sound like a market finding.
- **Effort:** S (an ordering change plus one CLI run on a sample deck).
- **Rule kept:** Coverage visible. Self-reported data keeps its "from your pitch deck" label.

### 3. Show the big table once (Graveyard and Compare)

- **Problem:** "The apps, side by side, with yours first" is a 40-row, 11-column table that appears in full on **both** Graveyard and Compare. On Compare it sits under a second matrix ("Your product next to the most-rated apps") that has the same data turned sideways. At 1440 px the Graveyard table cuts off at "Updated", so "Unhappy reviews", "Reviews / mo" and "Apple's charts" are hidden and the founder row is clipped mid-sentence ("Your deck says: ment…").
- **Change:** On Graveyard, drop the table. In its place, show three stat cards built from existing fields: "Most-rated: Bible Coloring Book for Kids, 19,445 ratings", "17 launched in 2025–2026; 1 has 100+ ratings", "Only listed app in Apple's charts: Minno, #81 Top grossing US". Add a link: "See all 40 next to yours →" to Compare. On Compare, keep the sideways matrix (You + 8 apps) and turn the long table into a collapsed "All 40 apps" section that shows 10 rows by default.
- **Effort:** S.
- **Rule kept:** Facts separated from opinions; every cell keeps its source link.

### 4. Make the trait chart the top of Compare

- **Problem:** The most useful visual in the product, "What the most-rated say they do, and what the rest do" (7 most-rated vs 33 others, with a ✓ where the deck says it), sits at the very bottom of a 4,500 px page, below two tables. The headline above it ("Most of the 7 most-rated apps say they offer prayers or devotionals; your deck doesn't.") points to evidence the reader cannot see.
- **Change:** Directly under the headline, put the trait chart with the founder's gaps first. Sort the rows into three groups: "They do it, you don't" (Prayers or devotionals 5 of 7; Videos 3 of 7; Games 3 of 7), "You both do it", and "Only you" (Mentions AI 0 of 7; Questions to talk about 0 of 7; Lifetime purchase 0 of 7). Mark gap rows with a left border in the warning color. Below it: the matrix, then the collapsed table, then "The market" and "Take it to your code".
- **Effort:** M.
- **Rule kept:** Fewer than 8 cases means counts only. The 7 most-rated stay "5 of 7", never "71%".

### 5. Scale the complaint bars to their real total (What to do)

- **Problem:** In "What their users complain about", the "17 of 70" bar fills the full width and "7 of 70" fills about 40%. The bars are scaled to the largest row, so 24% looks like 100%. This is the most screenshot-worthy section and it misleads at a glance.
- **Change:** Scale every bar to 70, the number of unhappy reviews read. Draw a faint full-width track to show the total. Next to the label, show which apps contribute, as small chips sized by count.
- **Effort:** S.
- **Rule kept:** Analyze, don't predict. The visual must match the counts.

### 6. Make the numbers agree across sections

- **Problem:** A judge who reads closely will find contradictions:
  - The lifelines say "Not counted here (43)"; Coroner's notes on the same page say "67 are not counted here".
  - The founder's price is "$19.99 / year · freemium" on What to do but "$4.99 / month · $19.99 / year · $49 once" on Compare.
  - Minno's price is listed twice: "$10.99 / month · $10.99 / month · $69.99 / year".
  - "Mi Biblia para Colorear: 0 · 4.0★" shows a star average with zero ratings.
  - `ai-bedtime-stories` shows the tab "App Store · 3" while the notes say "20 are apps found only through App Store search".
  - The same app has different denominators: SunScool is "1 of 16" unhappy reviews in the table and "1 of 1" in the complaints list.
  - Grammar: "1 have no clear fate".
- **Change:** Use one source of truth (`report`) for each number. Explain each denominator once ("1 of 16 reviews read had 3 stars or less"). Deduplicate prices by value. Show "no US ratings" instead of a star average when the count is 0. Pluralize correctly.
- **Effort:** S.
- **Rule kept:** No evidence, no display; trust.

### 7. Connect What to do to the founder's deck and to Compare's gaps

- **Problem:** The only move, "Give more away before the paywall", does not mention that the founder's deck already says "free forever, or a free tier" (✓ on Compare). The biggest gap on Compare ("prayers or devotionals", 5 of 7 most-rated) is not a move at all. The page says "One move is worth testing first", but there is no "next" or "stop" group, even though docs/UX_UI.md 1.2 specifies "this week / next / stop". The "How to read this" box mentions Show HN on an App Store case: "Most peers here were found by searching Show HN".
- **Change:** Add a "Where you stand" line to each move, read from the deck: "Your deck: free tier ✓. Test how much of it a family sees before the price." Add a "Next" group with moves taken from Compare's gap rows. Each needs its source count and a test: "5 of 7 most-rated list prayers or devotionals; your deck doesn't. Test: add one bedtime prayer to 3 stories; measure: share of families who open it in week 1." Mark the test "our suggestion". Show the Show HN note only when most peers came from Show HN.
- **Effort:** M.
- **Rule kept:** Every Recommendation links to peers with evidence, and its count matches its benchmark (property 9). Tests stay "our suggestion", with no promised outcome.

### 8. Make the stitching visible on every result (Frankenstein)

- **Problem:** The stitching story lives in one sentence inside one card: "Stitched from 4 sources … The dashed lines mark where one source ends and the next begins." The Coroner's notes show the sources as a flat row of checkmarks ("✓ Workers AI ✓ DNS ✓ GitHub …") with no counts, so the reader cannot tell what each source added.
- **Change:** Add a thin **"Stitched from" ribbon** under each headline. Each source is a node with what it contributed, joined by the same dashed seam used in the certificate: `Show HN 39 posts ┄ GitHub 21 repos ┄ Wayback 412 captures ┄ DNS/HTTP 19 checks today ┄ App Store 269 apps → 40 kept ┄ Reviews 340`. Fill it from `coverage`; the numbers above are placeholders. Clicking a node scrolls to Coroner's notes. Use the same ribbon as the video's title card.
- **Effort:** M.
- **Rule kept:** Coverage visible; only authorized sources (Google Play stays listed as "not covered").

### 9. Plain-language pass on evidence rows and notes

- **Problem:** Some text reads like log output: "Domain does not resolve (rcode 2)", "No response: fetch failed", "Cost: 527 neurons, $0.0058 of a $0.25 cap", "Workers AI: Workers AI 429: Capacity temporarily exceeded, please try again. (1 product not fully checked)" in a precomputed demo, and quotes cut mid-word ("— 2 mont", "Payment method req"). "A case-control comparison, the method epidemiologists use…" is the first line of a side card a founder reads.
- **Change:**
  - "Domain does not resolve (rcode 2)" → "Domain no longer exists". Keep the code in a tooltip.
  - "No response: fetch failed" → "Site doesn't answer".
  - "Cost: 527 neurons, $0.0058 of a $0.25 cap" → "AI cost: under 1¢ (cap 25¢)".
  - The 429 error → "AI was busy for 1 product; it was checked without AI." Better, re-run that demo.
  - Cut quotes at word boundaries.
  - "How to read this" → collapse to one line ("Survivors vs closed: what they had in common, not what kept them alive") with "Method ▸".
  - Rank review quotes by length and specificity, so "If this was a Jesus Christ game…" does not lead.
- **Effort:** S.
- **Rule kept:** Facts separated from opinions; quotes stay verbatim and only get shorter.

### 10. Add a share card per case and per certificate (Marketability)

- **Problem:** Nothing can be shared. The best frames (the death certificate, "8 of 19 are gone") have no link preview, no image and no copy button.
- **Change:** Add "Share" on the headline and on each death certificate. It copies a link to `#/case/<slug>?peer=<id>` and the Worker serves an Open Graph image: the headline sentence, the mini lifelines and the line "Every status from a dated source · Idea Graveyard". Render the image from report data only.
- **Effort:** M.
- **Rule kept:** No evidence, no display; tone ("inactive/closed" in the app, "tombstone" allowed in marketing copy).

Also worth doing (not top 10): on mobile, the nav wraps "Market map · soon" onto a second line, the side-by-side table scrolls horizontally inside a 426 px box (1,463 px wide), and the Graveyard page is 5,800 px tall. Turn table rows into one card per app below 640 px, and drop "Market map · soon" from the nav.

## Proposed analysis flow

1. **Dig (landing):** Ask "Who tried this before?", show two finished cases with their real headline numbers, and take an idea or a deck.
2. **Graveyard:** Answer in one sentence ("8 of 19 are gone"), show lifelines, and open one death certificate to show how a fate is proven.
3. **Compare:** Show where the founder stands: gaps first ("they do it, you don't"), then the matrix of the most-rated apps, with the full list collapsed.
4. **What to do:** Turn the strongest gaps and complaints into 1 to 3 moves, each with its source count, where the founder stands, a cheap test and a metric.
5. **How we know (footer on every screen):** Sources stitched, what was not covered, what the AI did and what it got caught on.

## 90-second demo path

| Time | Screen | What the viewer sees | Voice-over (example) |
|---|---|---|---|
| 0–8 s | Dig | Landing with the two case cards and the stitched-sources ribbon | "Before you build it, see who already did." |
| 8–25 s | Graveyard, `ai-bedtime-stories` | Headline "8 of 19 are gone", lifelines drawing | "Nineteen products tried AI bedtime stories. Eight are gone." |
| 25–45 s | Death certificate, `bedtime-ai.nokk.io` | Hover the dashed seams Show HN → GitHub → Wayback → DNS, then "See its ghost" | "Four sources that were never meant to work together. Each date is a link." |
| 45–50 s | Coroner's notes | The struck-through AI quote | "When the AI invents a quote, the code throws it away." |
| 50–70 s | Compare, founder case | Trait chart, gaps first: "Prayers or devotionals: 5 of 7 most-rated; your deck: no" | "Now my own deck, next to 40 live App Store apps." |
| 70–85 s | What to do | Move 1 with the complaints bar (17 of 70) and the test and metric | "One test this week, from 70 unhappy competitor reviews, with how to measure it." |
| 85–90 s | Any | Share card / ribbon | "Every claim from a dated source. No predictions." |

## Copy rewrites

**Landing**
- Eyebrow: keep "WHO TRIED THIS BEFORE, AND WHAT HAPPENED TO THEM?"
- H1: "Describe your idea. We'll find who tried it and what became of them." → **"Before you build it, see who already tried."**
- Sub: **"We find the products that tried your idea, check which are still running from dated sources (Hacker News, GitHub, the Wayback Machine, DNS and the App Store), and show what the survivors had in common."**
- Input placeholder: keep "e.g. AI bedtime stories for kids".
- Product box: "Add it and each move says where you stand against the products found." → **"Add your site or pitch deck to see yourself next to them."**
- Footer line: keep "Every status is backed by a dated source. We describe what happened; we don't predict."

**Graveyard**
- `biblicuentos`: "40 listed apps do this already. The two most-rated hold 68% of ratings." → **"40 apps already offer Bible stories for kids. The top two hold 68% of all ratings."**
- `ai-bedtime-stories`: "8 of 19 are gone. Half of the closed sites were last seen alive within about 13 months of launch." → **"8 of 19 AI bedtime-story products are gone. Half were last seen alive within about 13 months of launch."**
- Buttons: "What should I do with this? ▸" → **"What to try first ▸"**; "Compare with my app" → **"See me next to them"**.

**Compare**
- "Most of the 7 most-rated apps say they offer prayers or devotionals; your deck doesn't." → **"5 of the 7 most-rated apps offer prayers or devotionals. Your deck doesn't mention them."**
- Sub: "You say subscription, free trial, lifetime or one-time purchase; a third or fewer of the most-rated do." → **"Your pricing has four options; 2 of the 7 most-rated offer a subscription and none sell a lifetime plan."**

**What to do**
- `biblicuentos`: "70 unhappy reviews of 10 competitors point to what to try first." → **"First test: let families see more before the paywall. 17 of 70 unhappy competitor reviews mention paying."**
- `ai-bedtime-stories`: "Little on these pages separates the survivors from the closed. Price is the clearest pattern." → keep. It is honest and in observation language.

## What to cut or hide

- **Cut** the side-by-side table from Graveyard (it stays on Compare, collapsed to 10 rows).
- **Cut** "Market map · soon" from the nav. Unfinished items in a demo cost credibility.
- **Hide behind "Method ▸"**: "How to read this" (case-control text), the App Store search breakdown ("6 phrases and 5 named competitors … 28 never mention the topic"), and the long table footnote that starts "Prices: 'site' and 'store text' are…".
- **Hide behind a tooltip**: the per-store rating lines (MX/ES/BR counts) in table cells and in the certificate ("US 19,445 ratings · 4.45★ | MX 90 ratings · …"). Show US only, with "+3 stores".
- **Hide** "Listed as:" localized names in the certificate.
- **Remove** the raw "Workers AI 429" message from precomputed demos by re-running them, and replace "neurons" with cents.
- **Don't ship** `GraveyardView3D.tsx` in the demo path. The lifelines chart already does the job, and 3D would put the 200 KB budget at risk.
- **Keep, don't cut**: the struck-through AI quote, the dashed seams, "our suggestion" labels and 🔮 markers. Those are the trust story.
