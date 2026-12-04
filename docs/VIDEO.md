# Idea Graveyard: the submission video (Remotion)

Version 1.0 · Nov 13, 2026 · Roadmap task E.2. Read with [ROADMAP.md](./ROADMAP.md) ("Hackathon readiness review") and [UX_UI.md](./UX_UI.md).

The video is what most judges will judge. It must tell one story in under 3 minutes, show the product working on a public URL, prove the Frankenstein stitching, and make Kiro visible. It is built with **Remotion** so every number on screen comes from the same report the app shows, and so it can be re-rendered when a case changes.

## Rules it must meet (REQUIREMENTS §13, §12 0d)

- Under 3 minutes, on YouTube, in English.
- **No third-party music and no third-party brands without permission.** Use no music, or music the author made. Real product names may appear as data (they are in the report with a source), but never their logos, icons or screenshots of their pages in the foreground. The ghost iframe shows a real site: record it only for a closed product, small, or blurred.
- Every number on screen comes from a saved case, not typed by hand (product rule: no evidence, no display).
- Recorded on the **public URL** (roadmap N.1), not localhost.

## The story (one sentence per beat)

> Before you build it, see who already tried. We stitch sources that were never meant to work together into one dated record per product, put yours next to the survivors, and hand the evidence to the agent that builds your app.

## Storyboard (target 2:50)

`[R]` = a Remotion scene rendered from case data. `[S]` = a screen recording of the app (an `<OffthreadVideo>` clip inside Remotion). Voice-over is the author's own voice.

| Time | Beat | Shown | Voice-over |
|---|---|---|---|
| 0:00–0:08 | Title card | `[R]` "Idea Graveyard" over the night field; under it the stitched sources fade in one by one, joined by the dashed seam: Hacker News ┄ GitHub ┄ Wayback ┄ DNS ┄ App Store ┄ Reviews ┄ Workers AI. Small line: "Kiroween 2026 · Frankenstein" | "Every founder asks the same question too late: who tried this before, and what happened to them?" |
| 0:08–0:22 | The graveyard moment | `[S]` landing → open the case **with real closures** (ai-bedtime-stories, roadmap N.10). The 3D field rises, candles and stones. Headline: "8 of 19 are gone." | "Nineteen products tried AI bedtime stories. Eight are gone. Half were last seen alive about a year after launch." |
| 0:22–0:45 | How a fate is proven | `[S]` click a stone → the record drawer: dated rows Show HN → GitHub archived → last Wayback capture → domain no longer exists, joined by dashed seams. Then `[R]` zoom on the seams with each source labeled. | "No guesses. Four sources that were never meant to work together, stitched into one record. Every date is a link. The status comes from written rules, never from the AI." |
| 0:45–0:55 | Trust | `[S]` How we know → the struck-through AI quote. `[R]` callout: "The AI read it. The code checked it. It wasn't on the page." | "The AI only reads. When it invents a quote, the code throws it away, and shows you." |
| 0:55–1:20 | Your product, in your market | `[S]` dig form: paste biblicuentos.com, add **Theo** under "Competitors you already know", press Dig; live progress (cut to 6 s). Then the finished Biblicuentos case: "40 apps do this already. The top two hold 62% of all ratings." | "Now my own app, Biblicuentos. I paste its site, name the rival I worry about, and dig." |
| 1:20–1:45 | Where you stand | `[S]` chapter 02: pick a claim, the panel shows who says it in their own words; price ladder "You ask $4.99 a month". `[R]` overlay of the key strip numbers. | "Claim by claim, against the most-rated apps: what they say, what I say, and where we differ." |
| 1:45–2:05 | What their users say | `[S]` chapter 03: "27 of 84 unhappy reviews mention paying or the paywall", pick the theme, the quotes, then the check "Your page already answers this". | "Eighty-four unhappy reviews of my competitors. The loudest complaint is the paywall, and my page already answers it. That is my edge." |
| 2:05–2:20 | What to try | `[S]` chapter 05: move 1 with its fraction, test and measure; mark it "Testing". | "Then a short plan: each move with its count, a cheap test, and how to measure it. Tests, not promises." |
| 2:20–2:42 | Into the repo, with Kiro | `[S]` Kiro in the app's repository with the Idea Graveyard Power: the agent calls `compare_apps` and `complaints`, cites `[app:…]` ids, and proposes one small paywall change with its test (roadmap N.2). Quick cut of `.kiro/`: specs, steering, hooks, agents. | "And the evidence goes where the product is built. Kiro reads the market through our MCP, cites every fact, and proposes a change I can test. Kiro also built this: specs, steering, hooks that block forbidden sources, and property tests on every rule." |
| 2:42–2:50 | Close | `[R]` the field again, the line "Every claim from a dated source. No predictions." and the public URL | "Idea Graveyard. Before you build it, see who already tried." |

Cut rule: if it runs long, shorten 0:55–1:20 (the live dig) first. Never cut the record drawer or the Kiro beat.

## Built (Dec 4)

The video is in `video/` (Remotion 4, its own `package.json`), 2:48, 1920×1080, in five chapters: the question, the graveyard, my launch, into my repo, built with Kiro. The story is told from the founder's side (Biblicuentos is the author's app): exhaustive market research in minutes, used to fix the product before launch, then the same evidence in the repository through the **Kiro Power**.

- **Voice:** AI voice (Gemini TTS, voice Elio), one clip per beat (`scripts/voice.py`). Each beat lasts as long as its clip; `src/voice.json` holds where the voice speaks, so captions and on-screen cues (`cueAt`) follow the real audio.
- **Real footage:** `scripts/record.mjs` records the deployed app with Chrome: a real live dig (sped up 14×, labelled), the field and a death certificate, and the AI quote caught on "How we know". Text slides built in Remotion carry the numbers; screenshots with camera moves fill the rest.
- **Data, not typed numbers:** `scripts/snapshot.mjs` checks every number said against the saved cases, reads the real `.kiro` files and `power/`, and calls the real MCP server. Output: `src/generated.ts`.
- **No music, no third-party logos.** App names appear only as data.

| File | What it is |
|---|---|
| `video/src/script.ts` | Single source: each beat's voice-over, chapter, what the screen shows, camera moves |
| `video/src/Submission.tsx` | Beats with crossfades, captions that follow the voice, chapter bar, grain |
| `video/src/scenes/` | Slides (`Slides.tsx`, `Power.tsx`, `Mcp.tsx`, `Kiro.tsx`), title, close, `Shot.tsx` for screenshots and recordings |
| `video/src/Thumbnail.tsx` | YouTube thumbnail |
| [`docs/VOICE_SCRIPT.md`](./VOICE_SCRIPT.md) | The voice-over with times, generated from `script.ts` |

```bash
npm run build && npm run deploy          # in the repo root
cd video && npm install
npm run record                           # screen recordings of the deployed app (a live dig takes 2 to 7 min)
npm run voice                            # needs GEMINI_API_KEY in the root .env (gitignored) and ffmpeg
npm run render                           # out/idea-graveyard.mp4
npm run thumbnail                        # out/thumbnail.png
```

## Remotion project (plan)

Keep it in its own folder so the app's bundle and dependencies stay untouched.

```bash
npx create-video@latest video   # pick the blank TypeScript template
cd video && npx remotion studio  # preview
npx remotion render Submission out/submission.mp4
```

Check before starting (versions change): the current Remotion docs for `create-video`, and **Remotion's license**. It is free for individuals and very small companies and needs a paid company license above that; confirm the author qualifies.

Structure:

```
video/
  src/Root.tsx            <Composition id="Submission" fps={30} width={1920} height={1080} durationInFrames={30 * 170} />
  src/Submission.tsx      one <Sequence> per storyboard beat, timings from the table above
  src/scenes/Title.tsx    stitched-sources title card
  src/scenes/Seams.tsx    record rows and their seams, from a ReportPeer
  src/scenes/KeyStrip.tsx numbers of a chapter, from the report
  src/scenes/Field3D.tsx  the 3D field, frame-driven (see below)
  src/data.ts             loads ../public/demo/<slug>.json and runs buildReport from ../src/core/report
  public/clips/*.mp4      screen recordings of the public URL
```

- **Data, not typed numbers.** `src/data.ts` imports the saved case and the pure `buildReport` from `src/core/report.ts` (no network, no clock), so "8 of 19", "62%", "27 of 84" are the app's own numbers. If a case is re-dug, re-render.
- **The 3D field in Remotion.** Use `@remotion/three` (`ThreeCanvas`). `GraveyardScene` animates with `requestAnimationFrame` and `performance.now()`; Remotion needs every frame to be a pure function of the frame number. Add a frame-driven entry (e.g. `renderAt(seconds)` that sets the camera, the rise and the flicker from a time value) and call it with `useCurrentFrame() / fps`. Do not render the app's scene in real time inside the video.
- **Screen recordings.** Record at 1920×1080 in a clean browser profile (no extensions, no bookmarks bar), dark system theme, 100% zoom, the cursor visible. Place them with `<OffthreadVideo src={staticFile('clips/…')} />` and trim with `<Sequence>`. Zoom into a detail with `interpolate()` on a scale, not by re-recording.
- **Type and color.** Same tokens as the app (`src/ui/theme.css`): night `#0b0d11`, bone `#ece6d6`, candle `#f2b04a`, ember `#e0715a`, Cormorant Garamond for titles, Inter for text, JetBrains Mono for dates.
- **Captions.** Burn in English captions from the voice-over script (judges often watch muted).
- **Audio.** Author's voice, recorded close to the mic, no music unless the author made it. A low room tone under the title card is enough.

## What makes the case a winner (opinion, Nov 13)

1. **One story, told by the data.** Each beat answers the next question a founder has: who tried → how do we know → where do I stand → what do my rivals' users hate → what do I test → how does my agent use it. No feature tour.
2. **Open with deaths.** The Biblicuentos niche is nearly all alive; the graveyard moment needs the case with closures (N.10). Switch to Biblicuentos for "where you stand".
3. **Show the seams.** The Frankenstein category is the stitched record: name each source on screen, and show the dashed seam where one ends and the next begins.
4. **Show the AI being caught.** It is the strongest trust moment and almost nobody else will have it.
5. **Show it working live, briefly.** A real dig with a named competitor (Theo), cut to a few seconds; then the finished case.
6. **End in the repo.** The MCP and the Power turn an analysis into a code change; that is what separates this from a dashboard.
7. **Say Kiro out loud, with files.** Specs, steering, hooks, custom agents, property tests, MCP, Power: each one for a second, with its path on screen.

## Checklist before upload

- [ ] Public URL works; the cases shown are the committed ones
- [ ] Under 3:00 on the YouTube player
- [ ] No third-party logos, icons, music; ghost iframe small or blurred
- [ ] Captions burned in, English
- [ ] Every number on screen is in the report (spot-check five)
- [ ] The Kiro beat shows real files from `.kiro/` and `power/`
- [ ] Description links the repo, the public URL and the Kiro write-up
