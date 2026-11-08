---
inclusion: fileMatch
fileMatchPattern: 'src/{ui,pages}/**'
---

# UX/UI Rules

The design north star is `docs/UX_UI.md`. Follow it; if a change would contradict it, update the document deliberately in the same change and say so.

#[[file:docs/UX_UI.md]]

Checklist for every UI change:
- Status is shown with icon + text, never color alone. Use the vocabulary table in section 2 ("Inactive", "Closed"; "tombstone"/"ghost" only in titles and decoration).
- Never write "copy", "copied", "will succeed", "will fail", "chance of success" or "probability".
- Every claim on screen links to its evidence. No invented numbers, no placeholder stats.
- Fewer than 8 known cases → counts only, no percentages.
- AI opinions are marked 🔮 in the `spectral` color and kept apart from facts.
- Text colors come from the token table in section 5.1; `dim` is never used for text.
- Keyboard: everything reachable, visible focus ring, `Esc` closes panels and returns focus.
- Respect `prefers-reduced-motion`.
