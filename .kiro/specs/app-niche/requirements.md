# Requirements: app-niche

For consumer apps (Biblicuentos and similar), the analysis must come from the App Store niche, not from Show HN and GitHub. Source: `docs/ANALISIS_BIBLICUENTOS.md` (manual review of Nov 9, 2026), REQUIREMENTS R20, R22, R23.

Only allowed sources: iTunes Search API, iTunes lookup and the iTunes customer-reviews RSS (all on `itunes.apple.com`). No apps.apple.com pages, no Google Play (hook-blocked; stated as a coverage gap).

## Requirement 1: Niche search (fixes "0 of 71 niche apps")
1.1 WHEN the App Store is included, THE system SHALL search the App Store with app phrases derived from the idea: the topic alone and, if the idea names an audience (kids, children, family, toddlers, teens, parents), "<topic> for <audience>", "<audience> <topic>" and the shorter head forms ("bible for kids", "kids bible").
1.2 THE system SHALL search each phrase in several storefronts (default `us`, `mx`, `es`, `br`) and merge results by app id, keeping per-store ratings and the localized name.
1.3 THE system SHALL also search competitor names given by the user or found in the pitch deck (Req 5.2), as seeds.
1.4 THE system SHALL judge relevance (same idea / adjacent / unrelated) for all app candidates BEFORE capping, and cap by relevance first, then by ratings. Default cap: 40 apps.
1.5 Proposed search terms SHALL NOT include a single word when the idea yields two or more phrases (validation: "stories", "bible", "kids" each flagged too broad).

## Requirement 2: Keep the app fields we already download
2.1 THE app record SHALL keep: declared languages, content rating, version, ratings for the current version, and per-store ratings and names.

## Requirement 3: Listed-app niche (survivorship stated)
3.1 THE report SHALL describe the same-idea apps as their own group: listed and updated in the last 12 months (Active), listed with no update in more than 24 months (Inactive, shown as "Fading"), in between (Unknown).
3.2 THE report SHALL show rating concentration (share of the two most-rated apps in the main store), launches per year and how many of them reached 100 ratings, and the apps with a localized name per store.
3.3 THE report SHALL say, wherever this group appears, that apps removed from the store are not visible, so the group is not a death rate.
3.4 Apps stay out of the base rate (R5 unchanged).

## Requirement 4: What users complain about
4.1 THE system SHALL read the most recent customer reviews (RSS, up to 50 per store, stores `us` and the second store of the run) for up to 10 same-idea apps, most-rated first.
4.2 THE system SHALL count, among reviews with 3 stars or less, the themes: paying/paywall, billing after cancel, bugs, login/account, faithfulness/accuracy, AI, ads, age fit, audio/voice, offline. Counting is by fixed patterns (deterministic); a review can count in several themes.
4.3 Each theme SHALL show its count, the apps where it concentrates, and up to 3 quotes with app, store, date and stars. The counts SHALL never exceed the number of low reviews read (property).
4.4 THE system SHALL flag an app whose recent reviews are mostly 3 stars or less while its lifetime average is 4.5 or more ("rating trend"), with both numbers.
4.5 A theme with at least 8 low reviews across at least 2 apps SHALL become a move, with the counts, the quotes as supporters, our suggestion (labeled) and a measure.

## Requirement 5: Pitch deck
5.1 Market-size statements (census, TAM/SAM/SOM, "our estimate", population, "families with children") SHALL NOT count as social proof.
5.2 THE deck reader SHALL extract competitor names the deck mentions, each with a quote checked against the deck.

## Requirement 6: API and UI
6.1 New steps `/api/step/apps` and `/api/step/reviews`, each under 50 outbound requests, with input validation.
6.2 Graveyard: when the base rate has fewer than 8 cases and the app niche exists, the app niche leads: its sentence, lifelines of the top apps (launch → latest version) and the survivorship note.
6.3 What to do: a "What their users complain about" card, and moves from Req 4.5.
6.4 Coverage names the stores and the review sample; Google Play is listed as not covered.
