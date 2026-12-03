---
name: dig-a-market
description: Run a new Idea Graveyard analysis for an idea or an app (optionally with its site, pitch deck and known competitors) and read the result.
---
# Dig a market

Use this when `list_cases` has no case for the product, or the case is older than a month.

1. **Describe the idea the way users search for it**: product type, main feature and audience, 3 to 8 words (e.g. "Bible stories for kids", "privacy-friendly web analytics"). Keep brand names out of the idea; they go in `competitors`.
2. **Gather what describes the product**, and ask the user before using each:
   - its public site (`url`), e.g. from the README or the store listing in the repository;
   - a pitch deck if there is one (PDF, PPTX or DOCX, e.g. `design/pitch-deck/`). It is read on this machine and with Workers AI only;
   - up to 5 competitors the user already knows (`competitors`). They are searched by name and always counted.
   The case is saved locally and never published.
3. **Start it:** `dig(idea, case, url?, deck_path?, competitors?, apps: true)`. `case` is a short slug, e.g. `my-app-2026-11`. Growth signals are on by default (`growth: false` skips them). It returns a job id.
4. **Wait politely.** A dig takes 3 to 7 minutes, and growth signals add 3 to 6 more, mostly pacing for the Wayback Machine and the App Store. Call `dig_status(job)` every 30 to 60 seconds and tell the user the stage.
5. **When it is done**, open it with `get_case(case)` and continue with the skill `review-against-market`.

If it fails, say which source failed (from the error) and offer to retry later; do not fill the gap with guesses.
