# Idea Graveyard: UX y UI

Versión 1.1 · 9 de noviembre de 2026 · Referencia de diseño ("el norte")

**2.7 (27 Nov): "scare me, then make it easy".** Judge feedback (Kiro UX) asked for a little mischief and for always knowing what to tap next. The mischief comes from the data, not from a mascot, and this changes the tone line of §1 on purpose.
- **The omen** (landing, under the idea field): as soon as the terms have their Show HN counts, the largest one is shown as one sentence, "At least 137 Show HN posts match “habit tracker”.", with "Press Dig to see how many of them are still alive." and a link to that search on Hacker News. The largest count is a floor for distinct posts, so the sentence says "at least". With no posts it says so and points to step 4. Until the counts arrive, or when the idea came from a page or deck, the plain next-step hint is shown instead.
- **Epitaphs** (the record of a closed or inactive site): a tombstone with the years from launch to last sign of life and, when the engine read one, the product's last words: the promise quoted from its last readable Wayback capture, with the capture's date and link (`epitaph()` in `src/ui/case/story.ts`). Apps get no tombstone: they are listed, so "Fading" is not a death.
- **Nudges** (`src/ui/components/Nudge.tsx`, lines in `src/ui/nudges.ts`): one plain, dry line and the next action, only where the user waits, is lost or hits an error: the live dig (what is happening now with the real counts, then a patience line), dig and page-read errors (with "Dig again", "Describe it instead" or "Open a finished case"), and a web case with nothing found ("Nobody is buried here…", with "Dig again with other words").
- **Dead links** (`#/case/<unknown>`, a live result whose tab closed, a case that fails to load) show a tombstone with the link's epitaph and two ways out.
- **The howl** (verdict, every case with reviews): under the lede, the loudest thing competitors' users wrote: from the complaint theme with the most unhappy reviews, its lowest-rated quote of 25 to 140 characters, with the stars, the app, the date and the review feed, and a link "30 of 91 unhappy reviews are about paying or the paywall ▸" to Their users (`loudestQuote()` in `story.ts`).
- **Still listed** (the record of a Fading app): a stone that says how many years the app has gone without an update, from its App Store listing, and that the store still lists it (`silence()` in `story.ts`). Shown from 2 years.
- **Next up** (the end of every chapter but the last, `NextUp` in `bits.tsx`): the next chapter's number and name and one line of what it holds, with its own number when there is one ("30 of 91 unhappy reviews are about…", "First test: …"). A 16,000 px case on desktop and 29,000 on mobile is read one chapter at a time without the bar.
- The verdict's 3D field sits further right on desktop (`shift` 0.15) and the veil covers the copy column, so the far year labels no longer run under the kicker and the headline.
- Rules: no line states a status, date or count that is not passed in from the report, the progress or a source; errors are announced (`role="alert"`), the rotating patience line is not.

**2.0 (12 Nov): "the case file".** The case is no longer four step pages; it is one story on one page (`src/ui/case/`), and this replaces §3 and the layouts of §4.3–§4.7 on purpose. The rules of §1, §2, §5 and §7 stand.
- **Verdict** (top of `#/case/<slug>`): the field in 3D behind the one-sentence answer, then up to 5 numbers to leave with and three beats (what happened → where you stand → what to try first), each linking to the chapter that proves it.
- **The 3D field** (`src/ui/scene/GraveyardScene.ts`, three.js loaded on demand, outside the initial bundle): time runs left to right; a candle is a product still running (taller = more ratings), a stone one that stopped, a faint stone one whose fate is not proven; the line on the ground is launch → last sign of life; a ring at "today" is your product when it is not listed yet. Hover names it, click opens its record. It is one image to assistive tech: the same products are keyboard-reachable rows in the lifelines chart. Static under `prefers-reduced-motion`; without WebGL the page reads the same. This supersedes "Cementerio 3D, F3, never the default" in §4.8.
- **Chapters**, in a sticky bar with scroll-spy: 01 The field (lifelines, who holds the ratings, entrants per year, store by store) · 02 Where you stand (gaps / shared / only you, claim by claim with the exact words, price ladder, ages, one line per app) · 03 Their users (complaint themes scaled to the total, whether your page already answers each, unhappy share per app) · 04 How they grow (monthly reviews with every dated signal pinned to its month) · 05 Your plan · 06 How we know (where all found products went, the stitched sources, what the AI was caught misquoting). Old links `/compare` and `/moves` still resolve.
- **Record** (§4.4) is a side panel again, opened from the 3D field, a lifeline, or any table row; `Esc` closes and focus returns.
- **Your plan**: open moves first, each with its counted fraction, test and measure, and a status (To do / Testing / Decided) kept in this browser (`localStorage`, nothing is sent); findings your page already answers are listed apart as confirmations; the brief, the agent prompt, the MCP tools and "copy plan as checklist" sit beside it.
- Landing: the backdrop is the featured case's real lifelines drawn as the same field.

**2.1 (12 Nov): two materials, one idea per screen.**
- Each chapter is a sheet laid over the one before (rounded top, shadow), so the change of chapter is a change of material, not a divider. **Night** is the graveyard: verdict, the field, their users (ember tint), the plan (candle tint). **Paper** is the case file you read: where you stand, how they grow, how we know. Paper tokens are redefined on `.band.paper` (accent `#8A5200`, 5:1 on paper); every text color passes AA in both.
- One idea and one visual per screen; detail opens on demand (`More`): 8 lifelines, the differences in the claim matrix, 3 complaint themes, 3 growing apps, and the full app table are shown first.
- The verdict leads with your edge when your page already answers the loudest complaints; a growth move says "a habit, not a proven result" when none of the apps showing it is rising. Each move shows how much it stands on.
- The plan keeps To do / Testing / Kept / Dropped with a note and a date (this browser only), copies as a checklist, and prints the case.
- The comparison chapter appears only with 5 or more listed apps (or your product); web-led cases show lifespan numbers instead.
- During a live dig the landing's field is built as each fate is decided. The 3D scene names nothing in place (names collided with the headline); hover and the lifelines name each product.

**2.2 (13 Nov): one system for every chapter.** Every chapter of a case is built from the same three pieces in `src/ui/case/bits.tsx`; a new chapter or section uses them instead of a new layout:
- `KeyStrip`: the chapter's numbers, first.
- A list you choose from (`PickRow`: rank, name with a line under it, a bar, the value) next to a `Detail` panel that sticks while the list scrolls. Every named app row highlights the same app across the charts and the 3D field (`hot` state in `CasePage`) and opens its record on click.
- `More`: anything long opens on demand.
- The dig form takes "Competitors you already know" (up to 5 store names, always counted, marked "You named …" when the AI disagreed), one-click "Try it live" examples, and an opt-in "Also measure how they grow".

**2.6 (16 Nov): known attempts the AI names.** The field card also names up to 8 products the AI knows tried the idea, with a separate question for the ones that closed. Each is found and checked like a competitor you named (its own domain only; a platform such as github.com is looked up by name). They are drawn in the field and listed in Where you stand labeled "named by AI 🔮", with their evidence, and grouped apart under "Not counted here": the AI chose them, so they never enter the rate. The form's step 4 says which ones will be checked; How we know says which were added and which were not found.

**2.5 (14 Nov): the field card and Where you stand for the web.**
- Step 4 is filled in by the AI's field card (`src/ai/field.ts`): what the product is, the kinds of alternatives a buyer weighs, and up to 6 terms from different years. It is applied without asking, shown in `spectral` with 🔮; each term carries its Show HN count before the dig, and a term with no posts is left out and named. "How we know" repeats what the AI proposed and what the code dropped.
- Each product gets two AI readings: same idea (the rate and the graveyard, as before) and alternative a buyer weighs (only Where you stand). Both are opinions shown on the product.
- **Where you stand for web products** (`src/core/webCompare.ts`, `StandWeb.tsx`): your page next to the living same-idea products and the alternatives, claim by claim (price, free way in, free trial, main button, social proof), each cell the page's own words with its link or "no data". A difference is shown only when at least 3 products make the claim and at least half of those with data do. Built from the same `KeyStrip`, `PickRow` and `Detail` pieces.

**2.4 (13 Nov): the dig form as numbered steps.** This replaces the flat form of 1.2 and the checkboxes of 2.2 on purpose: a live test put the user's own site (kiro.dev) among the competitors, because "Your product" sat below the 3D legend and the inputs looked like chips.
- **1 · Your idea, or your product's address** stays in the hero, with "Try it live" examples. It is the only required step.
- Below the hero, one sheet per step, each with its number, its title, whether it is needed ("optional", "filled in for you") and one line on what it changes: **2 · Your product** (site or pitch deck), **3 · Competitors you already know** (a real input with an Add button; your own site is refused there with a note pointing to step 2), **4 · How we'll search** (the terms with an Add button, then one line per source).
- **App Store is decided, not asked** (`src/core/appChoice.ts`): included when your page links to an app or mentions a phone platform, left out when it does neither, included when no page was read; the line shows the reason and one link changes it.
- **How they grow is not asked before the dig.** A live case shows "How they grow · not measured yet" in place of the chapter, with what it adds, how long it takes (3 to 6 minutes) and a button; the chapter appears when it finishes. The CLI and the MCP still measure it during the dig.
- The form ends with a one-line summary of what will run and the Dig button.

**2.3 (13 Nov): products that are not apps.** Without the App Store, "Competitors you already know" takes sites (`cursor.com`) or names (looked up as their own Show HN post or GitHub repository; a name with neither is listed under "How we know" as not added). "How they grow" also works for sites: the bars count Hacker News stories linking to each site per month, and the chapter, the verdict numbers and the record say so ("linked more often on Hacker News"), never "reviews". Dated ad tags and campaign pages are read the same way as for apps. "Try it live" adds a developer-tool example (AI code editor, with Cursor and Zed).

1.1: contrato de datos (§4.0), filas de cerrados, notas de sesgo, estados de precio, modo en vivo, mapa de mercados (§4.9) y Séance bloqueada por la tarea 1.4. Categoría: Frankenstein.

1.2 (9 nov): la UI real sigue los mocks v3 (`docs/mocks/`), que cambian tres pantallas de este documento a propósito:
- **Dig** (reemplaza §4.1 y §4.2): idea, chips de términos editables, "Your product · optional" con URL pública o pitch deck (PDF, PPTX, DOCX) y progreso en vivo por fuente con conteos reales. Las pestañas "Ask your coding agent" y "Fill it in" quedan pendientes.
- **Graveyard** (reemplaza la cuadrícula de lápidas de §4.3): titular contado ("8 of 19 are gone…"), lifelines de lanzamiento a última señal de vida y, al lado, el **death certificate** (§4.4 como tarjeta, no panel lateral): evidencia con etiqueta de fuente y costuras punteadas entre fuentes, fantasma en iframe opcional, intentos posteriores y "Not a peer" con Undo. Los no contados se listan por motivo bajo "Not counted here".
- **What to do** (reemplaza el ledger de §4.7): moves por horizonte (this week / next / stop) con esfuerzo, prueba sugerida marcada "our suggestion", medida y fuentes con fecha de lectura; "Did not separate them" (table stakes), nota de mercado 🔮 como opinión y "How to read this" (caso-control). El ledger en tabla queda fuera de F1.
- **How we know** (§4.6) une embudo, fuentes, costo y las citas de la IA rechazadas (tachadas).

1.5 (12 Nov): "How they grow" adds "Who covers them on YouTube": the YouTube videos already found, grouped by channel (independent channels first, then the apps' own), with the apps each covers, videos, views, paid marks, dates and the most-viewed video. A tile counts the apps covered by independent channels, and Your plan adds "Write to the channels that already cover apps like yours" when there is at least one.

1.4 (12 Nov): "How they grow" is its own step (`#/case/<slug>/grow`) between Compare and What to try, and What to try adds up to 3 moves from it (own YouTube channel, podcasts, pages for churches, a capped ad test), each counting the apps that show the habit and saying whether they are rising.

1.3 (11 Nov): Compare adds "How they grow" (growth-signals spec): 24 monthly bars of written reviews per app (hatched where the feed does not reach), a "Rising" mark with its counts, and dated promotion signals (ad tags, campaign pages, Google Ads, YouTube, podcasts) with source and link, plus a table version and the sources checked. Signals are observations next to the pace, never causes.

Este documento manda sobre cualquier decisión de interfaz. Si una pantalla, un componente o un texto lo contradice, se cambia la pantalla o se cambia este documento a propósito, nunca en silencio. Reemplaza a `UI_UX_DESIGN.md`, `UI_2026_IMPROVEMENTS.md` y `AUTOCRITIQUE_2026.md` (recuperables en el commit `ccbcbb05`).

Requerimientos relacionados: [REQUIREMENTS.md](./REQUIREMENTS.md). Las fases ([F1], [F2], [F3]) son las mismas.

---

## 1. Idea central

**"A forensic séance."** Un cementerio de noche donde cada lápida es un producto real y cada epitafio es una evidencia con fecha y enlace. La estética de Halloween no decora: explica. Lo que está en pie es lo que sigue vivo; lo que es piedra es lo que cerró; lo que es niebla es lo que no sabemos.

Tres reglas que ordenan todo:

1. **La evidencia es la protagonista.** El tema crea el ambiente, pero la fecha, la fuente y el enlace siempre son lo más legible de la pantalla.
2. **El tema codifica significado.** Cada elemento espeluznante corresponde a un dato: vela = activo, lápida = cerrado, niebla = desconocido, fantasma = última captura viva. Nada aparece solo por adorno.
3. **Primero la respuesta, después el detalle.** En la primera pantalla de resultados se lee una frase ("Of 23 attempts, 4 are still active") antes que cualquier gráfico.

**Tone:** gothic and serious where the evidence is, like a coroner's file; a little dry mischief where the user waits, gets lost or hits an error, and in the data itself (the omen, epitaphs; 2.7), always ending in the next action. No cartoon skulls, blood or sound. A judge must be able to trust what they see.

---

## 2. Vocabulario

| Concepto | En la interfaz (estado, datos) | En títulos, estética y video |
|---|---|---|
| Producto parecido | "similar idea", "peer" | "attempt" |
| Estado `active` | "Active" | "Still standing" |
| Estado `inactive` | "Inactive" | "Fading" |
| Estado `closed` | "Closed" | "Tombstone", "laid to rest" |
| Estado `acquired` | "Acquired" | "Passed on" |
| Estado `unknown` | "Unknown" | "In the fog" |
| Última captura viva | "Last live capture" | "Ghost" |
| Evolución de sobrevivientes | "Changes over time" | "Séance" |
| Panel de cobertura | "Coverage" | "Coroner's notes" |
| Benchmark de los activos | "Market benchmark" | "The survivors' ledger" |
| Recomendaciones | "Playbook" | "What the survivors did" |
| Rango de cierre | "Closed between X and Y" | — |

Prohibido en toda la interfaz: "copy", "copied", "will succeed", "will fail", "chance of success", "probability". Lo revisa un hook (REQUIREMENTS §9).

---

## 3. Recorrido del usuario [F1]

```
1. Landing ──► 2. Ritual (editar términos) ──► 3. Graveyard (resultados)
                                                   │
        ┌────────────────────┬─────────────────────┼──────────────────────┐
        ▼                    ▼                     ▼                      ▼
 4. Peer detail       5. Séance (cambios)   7. Survivors' ledger   6. Coroner's notes
 (lápida abierta,     (antes / después      y Playbook (precio,    (cobertura, siempre
  fantasma, evidencia) de sobrevivientes)    canales, brechas)      visible abajo)
```

| Paso | El usuario quiere | La pantalla responde | Requerimientos |
|---|---|---|---|
| 1. Landing | Saber qué es y probarlo ya | Una pregunta grande, un campo y 3 demos de un clic | R1, R2, R12 |
| 2. Ritual | Controlar qué se busca | Los términos como chips editables, con un contador de coincidencias por término | R1.1, R1.3 |
| 3. Graveyard | La respuesta | Frase de tasa base, cementerio de pares y cobertura | R3, R4, R5, R9 |
| 4. Peer detail | Creer o descartar un par | Estado, regla aplicada, evidencia, rango de cierre y fantasma | R3.4, R3.5, R4, R7 |
| 5. Séance | Ver qué cambiaron los vivos | Línea de tiempo y antes/después del titular y el precio | R6 |
| 6. Coroner's notes | Saber qué no se revisó | Fuentes revisadas y fallidas, conteos y costo | R9 |
| 7. Survivors' ledger y Playbook | Saber cómo fortalecer la idea | Benchmark de precio, mensaje, canales y visibilidad; activos contra cerrados; tus brechas; hasta 5 recomendaciones con respaldo | R2.4, R8, R14, R20, R22 |

**Camino de la demo (video):** landing → clic en una demo → cementerio aparece lápida por lápida → abrir un par cerrado y ver su fantasma → abrir la Séance de un sobreviviente y arrastrar el antes/después → abrir el Playbook y mostrar una brecha con sus pares de respaldo → bajar a Coroner's notes. Debe caber en unos 90 segundos del video.

---

## 4. Pantallas

### 4.0 Contrato de datos

La UI solo lee el **report** (`src/core/report.ts`, esquema `idea-graveyard/report@1`), construido con `buildReport()` desde un análisis guardado (`public/demo/*.json`) o, más adelante, desde la API. Ningún componente lee campos internos del motor. Si a una pantalla le falta un dato, se agrega al report, no se calcula en el componente.

Campos que usa cada pantalla: `headline` y `counts` (4.3), `peers[]` con `status`, `evidence`, `evidenceStrength`, `closure`, `ghost`, `laterPeers`, `relevance`, `price`, `facts`, `launch`, `visibility` (4.3, 4.4, 4.7), `benchmark` y `notes` (4.7), `coverage` (4.6).

Los números, textos y estados de los bocetos son ilustrativos. Los únicos datos reales son los de `bedtime-ai.nokk.io` en 4.4, tomados de la prueba manual del 7 de noviembre de 2026 (REQUIREMENTS R4.3). En la app solo aparecen datos con evidencia.

### 4.1 Landing [F1]

```
┌───────────────────────────────────────────────────────────────────┐
│  🪦 Idea Graveyard                                  How it works   │
│                                                                   │
│            Who tried this before?                                 │
│            Describe an idea or paste a product URL.               │
│   ┌───────────────────────────────────────────────┐ ┌──────────┐  │
│   │ e.g. AI bedtime stories for kids              │ │ Dig up ▸ │  │
│   └───────────────────────────────────────────────┘ └──────────┘  │
│                                                                   │
│   Or open a finished case:                                        │
│   [ AI bedtime stories ]  [ Bible study apps ]  [ Dev tools ]     │
│                                                                   │
│   Every status is backed by a dated source. No predictions.       │
│          ·  niebla animada lenta al pie, siluetas de lápidas  ·   │
└───────────────────────────────────────────────────────────────────┘
```

- Un solo campo para idea o URL; el sistema detecta cuál es.
- Enlace secundario "My product isn't public yet": abre un panel con pestañas.
  - **Ask your coding agent** (primera, R2.8): el prompt en un bloque con botón "Copy prompt", una línea que explica que solo sale el JSON revisado ("Your code never leaves your machine; you review the answer before pasting it") y un área para pegar la respuesta. Al pegar se muestra cada hecho con su archivo de origen y lo que se descartó.
  - **Fill it in** (R2.7): formulario corto (promesa, público, plataforma, precio y modelo previstos, canal previsto).
  - **Upload pitch deck** (R2.9, fase 2): PDF o PPTX hasta 10 MB.
  - Los datos llevan la etiqueta "Self-reported · from your repo / by you / from pitch deck" en todas las pantallas.
- Las demos son la entrada principal para los jueces: cargan en menos de 1 segundo.
- Sin "Sign In", sin estadísticas inventadas y sin "Settings" en F1.

### 4.2 Ritual: editar términos [F1]

```
   Searching for:  ( bedtime stories × ) ( kids × ) ( AI stories × ) ( + add )
                     39 on Show HN        137          49
   Sources: Show HN · GitHub                       [ Begin the dig ▸ ]
```

- Cada chip muestra cuántas coincidencias tiene, para que el usuario vea si un término es demasiado amplio (R1.3).
- Si un término pasa de 200 coincidencias, el chip se marca y aparece una sugerencia para acotarlo.
- En F2, los términos sugeridos por IA llevan 🔮 hasta que el usuario los acepta.

### 4.3 Graveyard: resultados [F1]

```
┌───────────────────────────────────────────────────────────────────┐
│  "AI bedtime stories for kids"                                    │
│  Of 18 attempts with a known status, 7 are still active.          │
│  Median lifespan of closed attempts: 1.4 years.   3 in the fog.   │
│                                                                   │
│  [ All 21 ] [ Still standing 7 ] [ Fading 4 ] [ Closed 7 ] [ ? 3 ]│
│                                                                   │
│   🕯️ storybooks.app     🪦 bedtime-ai.nokk.io   🪦 ...    ░ ... ░  │
│   Active                 Closed                  ...       Unknown │
│   Launched Jun 2023      Nov 2025 – Nov 2026                       │
│   💎💎💎                  💎💎                                       │
│                                                                   │
│  ── Coroner's notes ───────────────────────────────────────────── │
│  Checked: Show HN ✓  GitHub ✓  Wayback ✓  HTTP ✓  DNS ✓  RDAP ✗   │
│  21 attempts · 18 with proven status · 3 unknown · AI cost $0.00  │
└───────────────────────────────────────────────────────────────────┘
```

- **La frase de tasa base va primero**, en tipografía grande. Con menos de 8 casos conocidos dice "Too few cases to conclude" y no hay porcentajes (R5.2).
- **Disposición:** una cuadrícula de lápidas, no un 3D. En escritorio, 4 columnas; en móvil, 1. El orden es por fecha de lanzamiento, para que se lea como una historia.
- **Aparición:** las tarjetas aparecen a medida que llegan sus estados (R9), con un contador real: "Checking 12 of 21…". Nunca un spinner sin número.
- **Filtros** por estado, con el conteo en cada uno.
- **Apps:** las apps encontradas solo por búsqueda en la App Store se muestran como velas (siempre están vivas) con la etiqueta "App Store", pero no cuentan en la tasa base. La nota de `report.notes` lo explica debajo de la frase.
- **Tu producto** (si entraste por URL) aparece fijo al inicio con un borde distinto y la etiqueta "Your product", fuera de la tasa base.
- **Relevancia (🔮):** la IA clasifica cada par como "Same idea", "Adjacent" o "Unrelated" con una frase de motivo. Por defecto se ven solo los "Same idea"; los otros dos están en un filtro aparte ("Show 12 adjacent / unrelated"). La etiqueta va en color `spectral` con 🔮, porque es opinión. El usuario puede mover un par entre grupos y todo se recalcula.
- **Descartar un par:** botón "Not a peer" en la tarjeta y en el detalle. Todo se recalcula y aparece "Undo" durante 5 segundos (R3.5).

### 4.4 Peer detail [F1]

Panel lateral en escritorio, pantalla completa en móvil.

```
┌──────────────────────────────────────────────┐
│ 🪦 bedtime-ai.nokk.io            Not a peer ✕ │
│ Closed · between 10 Nov 2025 and 7 Nov 2026   │
│ Rule: domain does not resolve today and the   │
│ last live capture is older than 90 days.      │
│                                               │
│ Why it's a peer                               │
│ Matches "bedtime stories": "Tonight's Bedtime │
│ Story – AI generated stories…" (Show HN)      │
│                                               │
│ Evidence                              💎💎     │
│ 2024-01-04  First live capture   web.archive… │
│ 2023-12-30  Show HN post         news.yc…     │
│ 2025-11-10  Last live capture    web.archive… │
│ 2026-11-07  DNS check: SERVFAIL  Idea Graveyd │
│                                               │
│ Ghost ───────────────────────────────────────│
│ ┌──────────────────────────────────────────┐ │
│ │  (última captura viva, en iframe, con    │ │
│ │   filtro sepia y opacidad 85 %)          │ │
│ └──────────────────────────────────────────┘ │
│ Open in Wayback ↗                            │
│                                               │
│ Similar ideas, later                          │
│ 🕯️ hushwillow.com · launched Jul 2026 · Active│
└──────────────────────────────────────────────┘
```

- **La regla aplicada se muestra en una frase.** Es lo que vuelve creíble el estado.
- **Evidencia en lista cronológica**, con fecha en monoespaciada, tipo y enlace. Cada fila abre la fuente en una pestaña nueva.
- **Fantasma** (R7): iframe de `web.archive.org/web/<timestamp>if_/<url>` con tratamiento visual de fantasma. Si el iframe no carga, se muestra solo el enlace.
- **Unknown:** sin lápida ni fantasma. Se dice qué se revisó y por qué no alcanzó.

### 4.5 Séance: cambios de los sobrevivientes [F1]

> **Bloqueada hasta la tarea 1.4** (diff de capturas en `src/core/changes.ts`). No se construye con datos de ejemplo.

```
┌───────────────────────────────────────────────────────────────────┐
│ Séance · storybooks.app · 9 captures, 4 changes                   │
│                                                                   │
│ 2023 ●────────●──────────────●──────────●───── 2026               │
│      Jun 2023 Feb 2024       Nov 2024   Apr 2026                  │
│                                                                   │
│ Headline changed · Feb 2024 → Nov 2024                            │
│ − "AI-generated bedtime stories for kids"                          │
│ + "Personalized stories that grow with your child"                 │
│ Before ↗ web.archive.org/web/2024…   After ↗ web.archive.org/…    │
│                                                                   │
│ ┌────────────── before ──────────┃────────── after ─────────────┐ │
│ │                                ┃                              │ │
│ └────────────────────────────────┃──────────────────────────────┘ │
│                         (arrastrable, teclado ← →)                │
└───────────────────────────────────────────────────────────────────┘
```

(Los textos del ejemplo son ilustrativos; en la app solo aparecen textos extraídos de capturas reales.)

- **El diff literal manda.** Texto anterior y nuevo, con los dos enlaces (R6.4). En F2 se agrega debajo un resumen de una línea con 🔮.
- **Antes/después visual:** dos iframes de Wayback, o capturas de pantalla en F2, con el `BeforeAfterSlider` existente. El slider se mueve con el teclado.
- Hitos de la línea de tiempo: un punto por captura muestreada y un punto resaltado por cambio. En F2 se agregan los posts de HN y las estrellas de GitHub, sin flechas de causalidad.

### 4.6 Coroner's notes [F1]

Siempre al pie de los resultados y del informe; no se puede ocultar.

- Fuentes revisadas con ✓, fallidas con ✗ y el motivo ("Wayback: rate limited, 4 peers not checked").
- Conteos: pares encontrados, con estado probado, desconocidos, descartados por el usuario.
- Costo de IA (USD 0,00 en F1) y fecha del análisis. En las demos, "Precomputed on 2026-11-…" con "Re-run live".

### 4.7 Survivors' ledger y Playbook [F1]

Pestaña junto a "Graveyard" en los resultados. Tres bloques, de arriba abajo.

```
┌───────────────────────────────────────────────────────────────────┐
│ Graveyard │ Séance │ ▸ Survivors' ledger │                        │
│                                                                   │
│ PLAYBOOK · What the survivors did                                 │
│ 1  Free tier                                                      │
│    5 of 6 active peers have a free tier. 1 of 7 closed peers had  │
│    one. Your page: no free tier.                                  │
│    Consider testing a free tier.   storybooks.app ↗ fantasaur ↗ … │
│ 2  Launch channel                                                 │
│    4 of 6 active peers launched on Show HN. …                     │
│                                                                   │
│ YOUR GAPS                                                         │
│ Pricing on home page    You: no   ·  Active: 5 of 6               │
│ Social proof            You: none ·  Active: 4 of 6 (testimonials)│
│                                                                   │
│ LEDGER                     Price        Model      Launch   HN pts│
│ 🕯️ storybooks.app          $7.99/mo     freemium   Show HN   112  │
│ 🕯️ …                                                              │
│ 🪦 bedtime-ai.nokk.io      —            free       Show HN    14  │
│ Median entry price (active): $7.99/mo · range $4.99–$14.99        │
└───────────────────────────────────────────────────────────────────┘
```

- **El playbook va primero**, porque responde la pregunta del usuario. Cada recomendación tiene la observación contada, el contraste con los cerrados, tu brecha y los pares que la respaldan como enlaces.
- **La acción se redacta como prueba** ("Consider testing…"), nunca como promesa. Las recomendaciones sin evidencia directa llevan 🔮 en color `spectral` y se ocultan si el usuario desactiva lo especulativo.
- **Tus brechas** solo aparecen si entraste con URL. Si entraste con una idea, el bloque se llama "Launch playbook" y no tiene brechas (R22.6).
- **Notas de método** (`report.notes`), siempre visibles bajo el benchmark: por ejemplo, que "launched on Show HN" describe cómo se encontraron los pares y por eso no se recomienda (R22.5a).
- **Estados del precio:** precio con su cita y enlace · "Free" · "Free download + in-app purchases · price not public" · "No public price". Un precio hallado con IA lleva 🔮 junto a la cita verificada.
- **Filas de cerrados:** sus precios y hechos salen de la última captura en Wayback (R22.3) y se marcan "as of <fecha de la captura>". Si no hay dato, la fila muestra lo que sí existe: vida (de lanzamiento a última señal), canal, puntos en HN y el enlace al fantasma.
- **Ledger:** tabla de activos arriba y cerrados abajo, separados por una línea. Cada celda abre su fuente (la página de precios, la captura o el post). "—" significa sin dato, con tooltip que dice qué se buscó.
- **Hechos de página:** al abrir una fila se ven los hechos con el fragmento de origen a la izquierda y las opiniones 🔮 en una columna aparte (R2.4, R2.5).
- **Pocos casos:** con menos de 8 casos, solo conteos ("3 of 5"), sin porcentajes ni medianas destacadas.
- En móvil, el ledger se muestra como tarjetas, una por par.

### 4.9 Market map [F1] (R23)

Pestaña "Market map" junto al ledger. Es la pieza de otra tecnología: un mapa del mundo interactivo, no una tabla más.

- Coropleta en tonos de `candle`: calificaciones de las apps de la misma idea por millón de usuarios de internet. Gris para "ninguna app disponible".
- Un punto `moss` sobre los países donde al menos una de esas apps tiene nombre localizado, y un anillo vacío donde ninguna lo tiene: es el hueco de idioma.
- Al pasar o enfocar un país: las apps disponibles, sus calificaciones, el nombre en esa tienda y la fecha de la medición.
- Debajo, siempre visible: "Ratings depend on iPhone share, which varies by country; this is not a measure of demand." y las fuentes (iTunes Search API, World Bank, año).
- Tabla equivalente para lectores de pantalla y teclado (los países son focusables en el orden de la tabla).
- Las observaciones del mapa entran al playbook con el mismo formato que el resto.

### 4.8 Pantallas de fases siguientes

| Pantalla | Fase | Nota |
|---|---|---|
| Informe Séance de un par cerrado | F2 | Una página para compartir, con el fantasma, la línea de tiempo y los intentos posteriores |
| Watchlist (guardar idea) | F2 | Lleva a la app de Crew; en la web solo se ve la lista y el último aviso |
| Coaching (chat + evidencia) | F3 | Reutiliza `CoachingInterface` con evidencia real |
| Cementerio 3D | F3 | Vista alternativa activada con un botón; nunca la vista por defecto |
| Selector de vertical | F3 | Reutiliza `VerticalSelector` |
| Modo claro "Lights on" | F3 | Para imprimir informes |

---

## 5. Sistema visual

### 5.1 Color

Fondo nocturno, texto color hueso y un único acento cálido (la vela) reservado para lo que sigue vivo. Contrastes calculados con la fórmula de WCAG 2.x sobre el fondo `night`.

| Token | Hex | Uso | Contraste sobre `night` |
|---|---|---|---|
| `night` | `#0E1013` | Fondo | — |
| `crypt` | `#171A1F` | Superficies, tarjetas | — |
| `bone` | `#ECE6D6` | Texto principal | 15,3:1 |
| `mist` | `#A8B0BA` | Texto secundario | 8,7:1 |
| `stone` | `#8D96A1` | Estado `inactive` y `closed` | 6,4:1 |
| `candle` | `#F2B04A` | Estado `active`, acento, botón principal | 10,1:1 |
| `moss` | `#7FB38A` | Estado `acquired` | 7,9:1 |
| `ember` | `#E0715A` | Rangos de cierre, errores | 6,1:1 |
| `spectral` | `#B9A7F0` | Opiniones de IA (🔮) | 8,9:1 |
| `link` | `#9CC3F5` | Enlaces a evidencia | 10,5:1 |
| `dim` | `#6E7781` | Solo bordes y decoración | 4,2:1: **no usar para texto** |

- El botón principal es `candle` con texto `night` (10,1:1).
- El estado nunca se comunica solo con color: siempre ícono más etiqueta.

### 5.2 Tipografía

| Rol | Fuente | Uso |
|---|---|---|
| Títulos y epitafios | Cormorant Garamond 600 (Google Fonts, licencia OFL) | Pregunta de la landing, nombre del par en la lápida, frase de tasa base |
| Texto e interfaz | Inter 400/500/600 | Todo lo demás |
| Evidencia | JetBrains Mono 400 | Fechas, URLs, dominios, reglas, conteos |

Escala fluida con `clamp()` (se conserva de la versión anterior). Texto mínimo de 16 px en cuerpo y 14 px en monoespaciada.

### 5.3 Íconos de estado

| Estado | Ícono | Forma de la tarjeta |
|---|---|---|
| `active` | 🕯️ vela encendida (SVG con brillo suave) | Tarjeta erguida con borde superior `candle` |
| `inactive` | Lápida con musgo | Tarjeta con textura de piedra y opacidad 90 % |
| `closed` | Lápida | Tarjeta en forma de lápida (arco superior), rango de cierre grabado |
| `acquired` | Lápida con flecha de traspaso | Borde `moss` |
| `unknown` | Contorno punteado entre niebla | Sin lápida (R4.4), borde `dim` punteado |

Fuerza de la evidencia, junto a cada estado: 💎💎💎 (3 o más fuentes), 💎💎 (2), 💎 (1), siempre con texto accesible ("Strong evidence: 3 sources").

### 5.4 Movimiento

- Niebla: un gradiente que se desplaza lentamente en la landing y al pie de los resultados. Nada de partículas en el contenido.
- Aparición de lápidas: subida de 8 px y fundido en 200 ms, escalonado 40 ms, solo cuando llega el dato.
- Vela: parpadeo de brillo muy leve, 3 s por ciclo.
- Con `prefers-reduced-motion`, todo queda estático salvo los cambios de estado.
- Sin sonido.

### 5.5 Rendimiento

- JavaScript inicial por debajo de 200 KB comprimido. Three.js solo se carga en la vista 3D (F3).
- Texturas como CSS o SVG, sin imágenes pesadas.
- Lighthouse en móvil: Performance ≥ 85 y Accessibility ≥ 95 antes de grabar el video.

---

## 6. Estados de la interfaz

| Situación | Qué se ve |
|---|---|
| Análisis en vivo (2 a 3 min) | La API trabaja como un trabajo con progreso: primero devuelve los pares, después estados, relevancia, precios y hechos, en ese orden. Cada etapa reemplaza contornos por datos. Se puede salir y volver con el mismo enlace |
| Cargando pares | "Digging through Show HN and GitHub…" con conteo real de resultados |
| Cargando benchmark | "Reading 4 of 9 pricing pages…" con conteo real; el playbook aparece cuando termina |
| Cargando estados | Lápidas de contorno que se llenan al llegar su estado; contador "Checking 12 of 21" |
| Sin resultados | "No attempts found for these terms." más los términos usados y el botón para editarlos |
| Idea muy amplia | El chip afectado se marca y aparece una sugerencia para acotar |
| Fuente caída | Aviso en Coroner's notes; el resto sigue (R9.2) |
| Menos de 8 casos | "Too few cases to conclude", sin porcentajes |
| Página del usuario ilegible | "We couldn't read that page. Describe it in a sentence instead." |
| Tope de IA alcanzado | Ledger con lo extraído por patrones; Coroner's notes dice qué quedó sin leer |
| Límite de uso alcanzado | "Live digs are paused for now. Try a finished case." con las demos |

---

## 7. Accesibilidad

- Todo se usa con teclado: cuadrícula con flechas, `Enter` abre el detalle, `Esc` lo cierra y el foco vuelve a la tarjeta.
- Foco visible con anillo `candle` de 2 px.
- Contraste AA en todo el texto (tabla 5.1).
- Iframes de Wayback con `title` descriptivo y enlace alternativo.
- Cada lápida es un botón con nombre accesible: "bedtime-ai.nokk.io, Closed between November 2025 and November 2026, 2 sources".
- Objetivos táctiles de al menos 44 × 44 px.

---

## 8. Componentes

| Componente | Estado actual | Plan |
|---|---|---|
| `BeforeAfterSlider.tsx` | Existe (164 líneas, con mocks) | Reutilizar con iframes reales y control por teclado [F1] |
| `GraveyardView3D.tsx` | Existe, no compila (`skyColor`) | Se conserva para F3, fuera del bundle inicial |
| `CoachingInterface.tsx` | Existe, con mocks y una imagen de Reddit | Se conserva para F3; quitar la referencia a Reddit |
| `VerticalSelector.tsx` | Existe | F3 |
| `AppStoreComparison.tsx` | Borrado el 8 nov (dependía de un analizador con datos de ejemplo) | Lo reemplaza `SurvivorsLedger` [F1] |
| `AnalysisReport.tsx` | Existe, con mocks | Se reemplaza por `GraveyardGrid` y `CoronersNotes` [F1] |
| `SearchRitual` | Nuevo | Chips de términos con conteos [F1] |
| `Tombstone` | Nuevo | Tarjeta por par, una variante por estado [F1] |
| `GraveyardGrid` | Nuevo | Cuadrícula, filtros, frase de tasa base [F1] |
| `PeerDetail` | Nuevo | Panel con regla, evidencia, fantasma e intentos posteriores [F1] |
| `EvidenceList` | Nuevo | Lista cronológica con fecha, tipo, fuente y enlace [F1] |
| `EvidenceStrengthBadge` | Importado pero inexistente | Crear [F1] |
| `SeanceTimeline` | Nuevo | Línea de tiempo y diff de cambios [F1] |
| `CoronersNotes` | Nuevo | Cobertura [F1] |
| `GhostFrame` | Nuevo | Iframe de Wayback con tratamiento de fantasma [F1] |
| `Playbook` | Nuevo | Recomendaciones con observación, contraste, brecha y respaldo [F1] |
| `GapList` | Nuevo | Brechas del usuario contra los activos [F1] |
| `SurvivorsLedger` | Nuevo | Tabla o tarjetas del benchmark, con cada celda enlazada a su fuente [F1] |

---

## 9. Cómo se verifica

- **Revisión visual:** capturas con el MCP de Chrome DevTools o Puppeteer a 1440×900 y 390×844 en cada pantalla de la sección 4, comparadas con este documento por el agente `ux-critic`.
- **Accesibilidad:** axe-core sin violaciones serias ni críticas, y Lighthouse Accessibility ≥ 95.
- **Tono:** hook que busca las palabras prohibidas de la sección 2 en `src/ui/**`.
- **Evidencia:** ningún componente recibe una `StatusClaim` sin `Evidence` (los tipos lo impiden y PBT lo comprueba en el núcleo).
