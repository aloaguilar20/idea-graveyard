# Growth signals: review pace and how competitors advertise

Status: approved by the user on Nov 11, 2026 (sources 0, 1, 2, 4, 5a, 5b; Meta Ad Library excluded).

## Why
The Biblicuentos analysis showed a concentrated niche where new apps rarely gain traction. The founder's
question is how the apps that did grow got their users. This spec adds dated, sourced observations of
growth and promotion. It never claims that a channel caused growth.

## Requirements

- G1 Review pace. For up to 10 same-idea apps (the 6 most-rated plus up to 4 launched in the last 3 years),
  read the iTunes customer-reviews RSS (up to 10 pages of 50) for the last 24 months in the main store and
  count written reviews per month.
  - G1.1 Months older than what the feed returns are "not visible", never zero.
  - G1.2 An app is "rising" when its last 3 full months have at least 6 reviews and at least as many as the
    6 months before (the monthly rate doubled), and those 6 months are visible.
  - G1.3 The chart says that it counts written reviews in the feed, not ratings or downloads.
- G2 Ad tags. Read the developer site home (robots.txt respected) and detect ad and attribution tags:
  Meta pixel, TikTok pixel, Google Ads tag, Snap pixel, Pinterest tag, AppsFlyer, Adjust, Branch,
  and Google Tag Manager (marked as a container that can load others). Each with the matched snippet.
  - G2.1 For the same site, read one Wayback capture per year for the last 3 years and date when each tag
    first appears ("seen in the capture of <date>, not in <date>").
- G3 Campaign pages. From the Wayback CDX index of the site, list paths that look like campaigns
  (promo, landing, referral, ambassador, affiliate, churches, influencers, podcast, gift) with first-seen date.
- G4 Google Ads (CLI only, key needed). Query the BigQuery public dataset
  `bigquery-public-data.google_ads_transparency_center.creative_stats` by advertiser name: ads, formats,
  first and last shown. Dry-run first and skip when the scan exceeds the configured cap. Coverage: EEA and Turkey only.
- G5 YouTube (CLI only, key needed). Videos from the last 24 months whose title or description names the app:
  views, date, channel, and paid product placement (API flag or "#ad"/"sponsored"/"patrocinado" in the description).
- G6 Podcast Index (CLI only, key needed). Episodes that name the app, with date and feed.
- G7 Every signal has a date when known, a link and the source. Signals are observations; the UI and brief
  say "seen together", never "because".
- G8 Fewer than 8 apps: counts only, no percentages (evidence rule 2).
- G9 Coverage lists each growth source as checked, failed (with reason) or skipped (no key).
- G10 `npm run growth -- <slug>` adds G1–G6 to a saved demo without re-running the dig.
