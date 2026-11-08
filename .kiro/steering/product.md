---
inclusion: always
---

# Product Principles - Idea Graveyard

## Core Rules

1. **No evidence, no display.** Every status (alive or dead), every date, every change, and every channel must cite its source. A claim without a source is not shown.

2. **Analyze, don't predict.** Speak in base rates and observations ("of 23 attempts, 4 remain active"), never in promises ("you will succeed"). Present correlations as "they had in common," not as "that's why they survived."

3. **Facts separated from opinions.** What is extracted (a price, a date) goes separately from what the AI interprets (a message that seems confusing), and the latter is marked as opinion.

4. **Coverage visible.** Every result states which sources were reviewed and what could not be determined.

5. **Lightweight and cheap.** Query when requested, with limited cache; no unbounded background processes. The cost of each analysis is measured and capped.

6. **Only authorized sources.** Use only sources whose terms permit it. Devpost and Product Hunt website are excluded.

## Evidence Standards

- Every `StatusClaim` (except `unknown`) MUST have at least one `Evidence` with a date
- Every `Change` MUST link to before/after Wayback snapshots
- Every `Channel` MUST cite the original source (HN post, blog, etc.)
- Speculative insights MUST be marked with 🔮 indicator
- Evidence strength: 💎💎💎 (3+ sources), 💎💎 (2 sources), 💎 (1 source)

## Cost Controls

- Default AI cap per analysis: $0.25 USD (R13), plus a global daily cap stored in KV
- When a cap is hit, the analysis continues without AI and Coverage says what was skipped
- Analysis modes (quick, report, deep, coaching) are phase 3; don't build them before phases 1 and 2 ship

## Tone & Language

- Use "inactive" and "closed" in the app; "graveyard" and "tombstone" for marketing
- Describe links between attempts as "similar idea" never as "copy"
- Write in observation language: "8 of 10 survivors offered free trial; your page doesn't"
- Never predict: "you will succeed" → "survivors shared these 4 traits"
