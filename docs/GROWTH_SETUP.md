# Growth signals: setup

The review pace, ad tags and campaign pages need no keys and run in every dig with "Also search the App Store".
Three optional sources need keys. They run from the CLI only (`npm run dig`, `npm run growth`), and the keys
stay in `.env`, which is never committed. Without a key, the source shows as "skipped" in the Compare page.

## YouTube Data API (5 minutes)
1. Open the Google Cloud console and create a project (or reuse one).
2. APIs & Services → Library → enable **YouTube Data API v3**.
3. APIs & Services → Credentials → Create credentials → **API key**. Restrict it to "YouTube Data API v3".
4. In `.env`: `YOUTUBE_API_KEY=...`

Quota: 10 000 units per day; each app costs 101 (one search, one videos call), so a dig of 10 apps uses about 1 000.

## Podcast Index (5 minutes)
1. Sign up at https://api.podcastindex.org/signup with your email.
2. Copy the API key and secret from the confirmation.
3. In `.env`: `PODCASTINDEX_KEY=...` and `PODCASTINDEX_SECRET=...`

## Google Ads Transparency Center via BigQuery (about 20 minutes)
Covers ads shown in the European Economic Area and Turkey (so Spain, not Mexico or the US).
1. In the same Google Cloud project: APIs & Services → Library → enable **BigQuery API**. The BigQuery sandbox
   needs no card; queries are free up to 1 TB per month.
2. IAM & Admin → Service accounts → Create service account (e.g. `idea-graveyard-bq`), role **BigQuery Job User**.
3. Open the account → Keys → Add key → JSON. Save the file **outside the repository**, e.g. `~/.config/idea-graveyard/bq.json`.
4. In `.env`:
   ```
   GOOGLE_APPLICATION_CREDENTIALS=/Users/<you>/.config/idea-graveyard/bq.json
   BQ_MAX_GB=100
   ```
   `GOOGLE_CLOUD_PROJECT` is optional (defaults to the key's project).

Every query is dry-run first. If it would scan more than `BQ_MAX_GB`, it is skipped and the reason is shown;
`maximumBytesBilled` enforces the same cap on the real query.

## Run
- New dig: `npm run dig -- "<idea>" --apps [--url https://your-site]` (all sources).
- Add growth signals to a saved case without re-running the dig: `npm run growth -- <slug>`.
- Only the keyed sources (keeps the review pace and tags already saved): `npm run growth -- <slug> --keyed-only`.
