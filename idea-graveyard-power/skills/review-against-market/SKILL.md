---
name: review-against-market
description: Review this app's store listing, onboarding, paywall, pricing and promotion against its market (including the products that closed), using Idea Graveyard's dated evidence, and propose small tests.
---
# Review this app against its market

You have the Idea Graveyard tools. They return **facts**, each with an `id`, a `source`, a `date` and often a `url`. Your job is to connect those facts with this repository.

## Rules
- **Cite every market claim as [id]** from a tool answer. Numbers come only from facts; never estimate downloads or revenue.
- Write what the evidence shows ("5 of 7 most-rated apps say they offer prayers [case:…:trait:devotional]"). Never promise results ("this will increase conversion").
- Mark anything that is your reading, not a fact, with 🔮.
- Ask before changing prices, payments, or anything users have already paid for.
- Do not copy competitors' text, art or content. The facts describe the market; they are not a template.
- Do not fetch apps.apple.com, play.google.com, producthunt.com, reddit.com, x.com or devpost.com. Use the tools.

## Steps
1. **Read the repository first.** Find the store listing (metadata, screenshots text), onboarding, paywall and pricing configuration, and the content format. Summarize what the product does today, with file paths.
2. **Open the case.** `list_cases`, then `get_case(case)`. If there is no case for this product, follow the skill `dig-a-market`.
3. **See who tried before.** `get_peers(case, status: "gone")` lists the products that closed or went inactive, with the rule and the dated evidence; `get_peers(case)` lists all same-idea products. Use it to say what the living and the dead had in common (the `playbook` facts in `get_case`), never why one died.
4. **Compare.** `compare_apps(case)` for prices, model, formats, ages, unhappy reviews and charts; `complaints(case)` for what users of competitors write; `trait_quotes(case, trait)` when you need the exact words.
5. **Look at how the top apps grow** before suggesting promotion: `get_growth(case)` gives review pace and dated signals (ad tags, campaign pages, Google Ads, YouTube creators, podcasts). They are habits seen near a rise, not causes.
6. **Research only what is missing.** Use `get_reviews`, `get_app`, `search_app_store` or `get_chart` to answer a specific question, and say why you ran it.
7. **Propose at most 5 changes**, smallest first. For each:
   - the facts it answers, cited as [id];
   - the change, with the files to touch;
   - a small test, and the metric to watch with a decision date;
   - what could make it the wrong move (🔮 if it is a judgment).
8. **Leave a trace.** If the user agrees, save `market_brief(case)` as `docs/market-brief.md`, so the evidence stays next to the code.
