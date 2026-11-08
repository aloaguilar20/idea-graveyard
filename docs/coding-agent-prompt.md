# Coding-agent prompt (R2.8) · draft v1

This is the text the app shows under **"My product isn't public yet → Ask your coding agent"**. The user copies it into the AI coding tool that already has access to their private repo (Kiro, Claude Code, Cursor, Copilot…), reviews the JSON it returns, and pastes it back into Idea Graveyard.

Design rules:
- The agent reads the repo; Idea Graveyard never does. Only the reviewed JSON leaves the user's machine.
- The prompt asks for product facts, never code, secrets, customer data or internal URLs.
- Every field must point to where it came from (file path or "not found"), so the facts stay checkable, the same rule as the rest of the app.
- Output is validated against the schema below. Anything outside the schema is dropped.
- In the app these facts are labeled **"Self-reported · from your repo"**.

---

## Prompt shown to the user

```text
You are helping me describe my product for a market comparison tool called Idea Graveyard.
Read this repository and answer ONLY with the JSON object below. Do not run code, do not
call external services, and do not include any of the following, even partially:
source code, API keys, tokens, passwords, environment values, customer or user data,
internal hostnames, IP addresses, or private URLs.

Rules:
- Use only what the repository states (README, docs, marketing copy, app store metadata,
  pricing config, onboarding text, i18n strings). Do not guess.
- For every field, set "source" to the repo-relative file path where you found it,
  or set the value to null and "source" to "not found".
- Keep every text value under 200 characters.
- If the repo contains several products, describe only the main one.

Return exactly this shape:

{
  "schema": "idea-graveyard/self-reported@1",
  "product_name":     { "value": "", "source": "" },
  "one_line_promise": { "value": "", "source": "" },
  "target_audience":  { "value": "", "source": "" },
  "platforms":        { "value": ["web" | "ios" | "android" | "desktop" | "cli" | "api"], "source": "" },
  "pricing_model":    { "value": "free" | "freemium" | "free_trial" | "paid" | "subscription" | "in_app_purchases" | null, "source": "" },
  "entry_price":      { "value": { "amount": 0, "currency": "", "period": "month" | "year" | "one_time" | null } | null, "source": "" },
  "primary_cta":      { "value": "", "source": "" },
  "social_proof":     { "value": ["testimonials" | "user_counts" | "logos" | "ratings" | "press"], "source": "" },
  "planned_launch_channel": { "value": "", "source": "" },
  "languages":        { "value": [""], "source": "" },
  "stage":            { "value": "idea" | "building" | "private_beta" | "public_beta" | "launched", "source": "" }
}

After the JSON, write one line: "Review before pasting: I included no code, secrets or user data."
```

---

## What the app does with it

1. Parses the first JSON object in the pasted text and validates it against `idea-graveyard/self-reported@1`. Unknown keys and over-long values are dropped and listed.
2. Rejects the paste if it looks like it contains secrets (patterns for `sk-`, `ghp_`, `github_pat_`, `AKIA`, private keys, `.env`-style `KEY=value` lines) and asks the user to remove them.
3. Shows the facts with their `source` path as "Self-reported · from your repo". The repo paths are shown to the user only and are not sent anywhere.
4. Uses them exactly like R2.7 facts for gaps (R22.4). Does not store them unless the user saves the analysis.

Open question for later (phase 2): the Kiro Power `graveyard-check` (R16.2) can run this inside Kiro and call the Idea Graveyard MCP directly, skipping copy and paste.
