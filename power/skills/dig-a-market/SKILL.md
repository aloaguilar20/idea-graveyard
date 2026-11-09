---
name: dig-a-market
description: Run a new Idea Graveyard analysis for an idea or an app (optionally with its pitch deck) and read the result.
---
# Dig a market

Use this when `list_cases` has no case for the product, or the case is older than a month.

1. **Describe the idea the way users search for it**: product type, main feature and audience, 3 to 8 words, no brand names (e.g. "Bible stories for kids", "privacy-friendly web analytics").
2. **Find the pitch deck if there is one** (PDF, PPTX or DOCX in the repository, e.g. `design/pitch-deck/`). Ask the user before using it. It is read on this machine and with Workers AI only; the case is saved locally and never published.
3. **Start it:** `dig(idea, case, deck_path?, apps: true)`. `case` is a short slug, e.g. `my-app-2026-11`. It returns a job id.
4. **Wait politely.** A dig takes 3 to 7 minutes, mostly pacing for the Wayback Machine and the App Store. Call `dig_status(job)` every 30 to 60 seconds and tell the user the stage.
5. **When it is done**, open it with `get_case(case)` and continue with the skill `review-against-market`.

If it fails, say which source failed (from the error) and offer to retry later; do not fill the gap with guesses.
