# Idea Graveyard: roadmap

Versión 1.0 · 7 de noviembre de 2026 · Reemplaza a `IMPLEMENTATION_ROADMAP.md` (recuperable en el commit `ccbcbb05`)

Sale de [REQUIREMENTS.md](./REQUIREMENTS.md) v0.2 y de [UX_UI.md](./UX_UI.md). Fecha límite: **viernes 4 de diciembre de 2026, 2:00 p. m. (PT)**. Quedan 27 días.

**Regla de puertas:** una fase empieza solo cuando la anterior cumple su "listo cuando". Si una fase se atrasa, lo que se mueve es la siguiente, no la semana de entrega.

| Fase | Fechas | Resultado |
|---|---|---|
| F0. Cimientos | sáb 7 – lun 9 nov | Repo entregable, build en verde, Worker vacío desplegado |
| F1a. Núcleo y fuentes | mar 10 – mié 18 nov | Análisis real desde la CLI, con benchmark, playbook y PBT en verde |
| F1b. UI y despliegue | jue 19 – mar 24 nov | MVP público con 3 demos, incluido el playbook |
| F2. Kiro y extras | mié 25 – dom 29 nov | MCP, Power, app de Crew e informe Séance |
| Entrega | lun 30 nov – vie 4 dic | Video, write-up, blog y post |
| F3. Expansión | Solo si F2 está lista; si no, después del hackathon | Modos, verticales, 3D, Tauri |

---

## Tareas del autor (fuera del código)

| Tarea | Fecha límite | Por qué |
|---|---|---|
| Publicar la página de la app nueva de Biblicuentos | dom 22 nov | Para analizarla por URL en la demo. Si no, se usa R2.8 y se adelanta el pitch deck (2.4a) |
| ~~Confirmar Plausible como caso exitoso~~ ✅ 8 nov | — | Escenario 3 |
| Definir el criterio de marcas en el video | antes de E.2 | REQUIREMENTS §12, 0d |

## F0. Cimientos · 7 – 9 nov

**Avance al 7 nov:** 0.1 ✅ · 0.2 ✅ créditos recibidos · 0.3 ✅ salvo OAuth de Cloudflare y `app-store` · 0.4 ✅ · 0.5 ✅ · 0.6 ✅ (bundle inicial 54 KB gzip; `EvidenceStrengthBadge` pasa a 1.15) · 0.7 ✅ en dry-run; el KV se crea en 1.7 y el primer `wrangler deploy` se hace en 1.21, con la UI nueva (decisión del 7 nov) · 0.8 ✅ (ver `docs/demo-validation.md`; ajustes aplicados en REQUIREMENTS v0.4)

| # | Tarea | Listo cuando |
|---|---|---|
| 0.1 | Agregar `LICENSE` (MIT) | GitHub muestra "MIT license" en el About |
| 0.2 | Pedir los créditos de Kiro en el formulario | Formulario enviado (límite: 1 dic, 12:00 p. m. PT) |
| 0.3 | Pegar la configuración de [MCP_SETUP.md](./MCP_SETUP.md) y probar cada servidor | Cada servidor responde una llamada real o queda desactivado con nota |
| 0.4 | Arreglar los hooks: el JSON quedó inválido al comentarlo con `'''`. Rehacer con `createHook`: `PreToolUse` de dominios prohibidos y `PostFileSave` en `src/core/**`. El `Stop` vuelve en F1a, cuando el PBT real esté en verde | Los hooks cargan sin error y no bloquean al agente |
| 0.5 | Alinear el steering con la realidad: quitar de `evidence-rules.md` el hook PostToolUse que no existe; agregar `tech.md`, `structure.md` y `ux.md` (`fileMatch: src/ui/**`, con `#[[file:docs/UX_UI.md]]`) | El steering solo describe cosas que existen |
| 0.6 | Arreglar el build: tipos de Node, crear `EvidenceStrengthBadge`, sacar el 3D del bundle inicial | `npm run build` en verde |
| 0.7 | Worker de Cloudflare con Hono y assets estáticos (`wrangler.jsonc`), KV para caché y binding de rate limiting | `wrangler deploy` publica la SPA y `GET /api/health` responde |
| 0.8 | Validar pares a mano con las 3 demos: ¿Show HN y GitHub dan al menos 8 pares relevantes por caso? | Tabla con resultados en `docs/demo-validation.md`. Si falla, se ajusta R3 antes de F1a |

## F1a. Núcleo y fuentes · 10 – 18 nov

Specs de Kiro: `evidence-core`, `peer-discovery`, `survivor-evolution`, `page-facts`, `market-benchmark`. Cada una con requerimientos EARS copiados de REQUIREMENTS, diseño y tareas.

| # | Tarea | Requerimientos | Listo cuando |
|---|---|---|---|
| 1.1 | Tipos del modelo de datos en `src/core/types.ts`, con `StatusClaim` que no admite evidencia vacía salvo `unknown` | §10 | El compilador rechaza un estado sin evidencia |
| 1.2 | Reglas de estado y rango de cierre en `src/core/status.ts` | R4 | Casos de `bedtime-ai.nokk.io` y `storybooks.app` reproducidos con datos grabados |
| 1.3 | Tasa base y cobertura en `src/core/baseRate.ts` y `coverage.ts` | R5, R9 | Con menos de 8 casos no hay porcentajes |
| 1.4 | Diff de capturas en `src/core/changes.ts` | R6.2–R6.4 | Cambios con dos capturas fechadas y enlazadas |
| 1.5 | Términos deterministas en `src/core/terms.ts` | R1.2 | 3 a 6 términos por idea |
| 1.6 | Adaptadores en `src/sources/` con `fetch` inyectado: HN Algolia, GitHub, Wayback CDX y capturas `id_`, HTTP, DNS (DoH), RDAP | R3, R4.6 | Cada adaptador probado con respuestas grabadas, sin red |
| 1.6a ✅ 8 nov | Adaptador de páginas (home y precios, con `robots.txt`), de iTunes Search y la cadena de precios para apps (R22.1b), migrando `app-store-analyzer.ts` al núcleo; arreglar sus 4 tests y los textos que suenan a predicción | R2.1, R20 | Precios de los pares activos de las 3 demos extraídos o marcados "no public pricing" |
| 1.6b ✅ 8 nov | Capa de IA en `src/ai/`: Workers AI (decisión del 8 nov), medidor de costo, tope por análisis y tope diario, y respaldo por patrones | R13 | Costo real registrado; con la IA apagada el análisis termina igual |
| 1.6c ✅ 8 nov | Hechos de página con fragmento de origen, en el usuario y en cada par activo | R2.4–R2.6 | Cada hecho muestra el texto del que sale |
| 1.6d ✅ 8 nov | Canales de lanzamiento (Show HN, App Store) y señales de visibilidad | R6.5, R8 | Conteos por canal con fuente |
| 1.6f ✅ 8 nov | Relevancia con IA (`same idea` / `adjacent` / `unrelated`, 🔮) en una sola llamada, con respaldo de 2 términos | R3.6–R3.8 | En el caso de la Biblia infantil, los repos de "story bible" para novelistas quedan como `unrelated` |
| 1.6h | Mapa de mercados: `lookup` por país en 20 tiendas, normalización con el Banco Mundial, observaciones para el playbook | R23 | Caso Biblia infantil con el mapa y la advertencia de cuota de iPhone |
| 1.6i ✅ 9 nov | Lectura de la última captura de los cerrados (precio y hechos) | R22.3 | El benchmark muestra un contraste activos contra cerrados en precio o en entrada gratis |
| 1.6g | Producto self-reported: formulario (R2.7) y "Ask your coding agent" (R2.8) con el esquema `idea-graveyard/self-reported@1`, validación y filtro de secretos | R2.7, R2.8 | El prompt corrido en el repo de Biblicuentos devuelve un JSON válido sin secretos, y sus brechas se calculan |
| 1.6e ✅ 8 nov | Benchmark, brechas y playbook en `src/core/benchmark.ts` y `playbook.ts` | R14, R22 | Playbook de las 3 demos con cada recomendación enlazada a sus pares |
| 1.7 ◐ 8 nov: interfaz de caché y caché en archivos para la CLI; falta KV en el Worker | Caché en KV y límite de 1 solicitud por segundo a Wayback | NF-Caché, NF-Fuentes | Segunda ejecución sin llamadas a Wayback |
| 1.8 | PBT de las 11 propiedades (REQUIREMENTS §9) sobre `src/core/` | §9 | Propiedades en verde; borrar `tests/pbt/evidence-business-rules.test.ts` |
| 1.9 | Script de CLI `npm run dig -- "<idea>"` que genera `public/demo/<slug>.json` | R12.2 | Las 4 demos generadas con datos reales |
| 1.10 | Agentes `forensic` y `devils-advocate` funcionando con los MCP reales (Wayback, HN) sobre las demos | §9 | Informe de refutación por demo; los estados refutados bajan a `unknown` |
| 1.11 | ~~Hook `Stop` con el PBT del núcleo~~ Descartado el 8 nov: basta el hook al guardar `src/core` y `src/sources` | §9 | — |

**Control del miércoles 18 de noviembre:** si el benchmark completo no funciona con las 3 demos, F1b arranca con precio y canales, y mensaje y público se terminan antes del 24 (REQUIREMENTS §11).

## F1b. UI y despliegue · 19 – 24 nov

Spec de Kiro: `graveyard-ui`, con [UX_UI.md](./UX_UI.md) como diseño.

| # | Tarea | Referencia | Listo cuando |
|---|---|---|---|
| 1.12 | Tokens de color, tipografía y movimiento en Tailwind | UX_UI §5 | Contrastes de la tabla 5.1 aplicados |
| 1.13 | Landing con 3 demos | UX_UI §4.1 | Una demo abre en menos de 1 s |
| 1.14 | `SearchRitual` | UX_UI §4.2 | Chips editables con conteos reales |
| 1.15 | `GraveyardGrid`, `Tombstone`, filtros y frase de tasa base | UX_UI §4.3 | Aparición progresiva con contador real |
| 1.16 | `PeerDetail`, `EvidenceList`, `GhostFrame` y "Not a peer" con "Undo" | UX_UI §4.4, R3.5, R7 | Descartar un par recalcula todo |
| 1.17 | `SeanceTimeline` con `BeforeAfterSlider` | UX_UI §4.5, R6 | Diff literal y slider con teclado |
| 1.18 | `CoronersNotes` | UX_UI §4.6, R9 | Visible en resultados y demos |
| 1.18b | `MarketMap`: mapa del mundo interactivo (SVG con `d3-geo` y un TopoJSON de países de dominio público, cargado aparte del bundle inicial) con tabla accesible equivalente | UX_UI §4.9, R23 | Navegable con teclado; la advertencia se ve junto al mapa |
| 1.18a | `Playbook`, `GapList` y `SurvivorsLedger`, reutilizando `AppStoreComparison` | UX_UI §4.7, R22 | Cada recomendación y cada celda abre su fuente |
| 1.19 | API del Worker: `/api/peers`, `/api/status`, `/api/changes`, `/api/benchmark` | §7 | Análisis en vivo de punta a punta |
| 1.20 | Agente `ux-critic` y hook de tono en `src/ui/**` | UX_UI §9 | Capturas a 1440×900 y 390×844 revisadas, axe sin violaciones serias |
| 1.21 | Despliegue público | NF-Disponibilidad | URL pública sin login, Lighthouse móvil: Performance ≥ 85, Accessibility ≥ 95 |

**Puerta F1:** URL pública con 4 demos reales con playbook, análisis en vivo funcionando, costo de IA visible y PBT en verde.

## F2. Kiro y extras · 25 – 29 nov

Specs de Kiro: `graveyard-mcp`, `crew-watch`, `seance-report`. Orden por valor para la entrega: primero lo que suma al criterio de Kiro y al video.

| # | Tarea | Requerimientos | Listo cuando |
|---|---|---|---|
| 2.1 | Endpoint `/mcp` en el Worker con `find_peers`, `check_status`, `survivor_changes`, `benchmark` y `coverage` | R16.1 | Kiro lo usa como MCP remoto desde este mismo repo |
| 2.1b | ✅ 9 nov: MCP local por stdio (`mcp/`, 12 herramientas con hechos citables, `dig` en segundo plano). Adelantado a F1 | R16.1 | Probado con un cliente MCP real (`scripts/mcp-smoke.ts`) |
| 2.2 | ✅ 9 nov: Kiro Power `idea-graveyard` (`power/`: plugin.json y skills `review-against-market`, `dig-a-market`; `npm run power:build`) | R16.2 | Falta probarlo instalado en `biblicuentos-app` |
| 2.3 | App de Kiro Crew `graveyard-watch` en repo aparte: tarea semanal, skill y página del dashboard | R10 | Un aviso real generado por un cambio |
| 2.4 | Informe Séance de un par cerrado | R15 | Página compartible con fantasma y posteriores |
| 2.4a | Subir pitch deck (PDF o PPTX) | R2.9 | Hechos con su diapositiva de origen. **Pasa a F1b si la página de Biblicuentos no está publicada el 22 nov** |
| 2.5 | Términos sugeridos, relevancia y resumen de cambios como opinión (🔮) | R1.2, R3.6, R6.6 | Las sugerencias se ven distintas de los hechos |
| 2.6 | Product Hunt API en canales, si dan permiso | R8.1 | Canal con fuente |
| 2.7 | Volver a revisar la competencia | REQUIREMENTS §3 | Tabla actualizada |

**Puerta F2:** MCP, Power y Crew funcionando. Lo que no llegue se declara como "next" en la entrega, no se muestra como hecho.

## Entrega · 30 nov – 4 dic

| # | Tarea | Listo cuando |
|---|---|---|
| E.1 | Congelar funciones el lunes 30; solo arreglos | — |
| E.2 | Video de menos de 3 min en YouTube: problema (20 s), demo según el camino de UX_UI §3 (90 s), cómo se usó Kiro (55 s), cierre (15 s). Sin música ni marcas de terceros | Video público |
| E.3 | Descripción con una sección por criterio de juicio | Texto en inglés |
| E.4 | Write-up de Kiro: IDE, CLI, Web y Crew; specs; hooks; steering; agentes; MCP; PBT; powers, con ejemplos concretos del repo | Cada punto enlaza a un archivo de `.kiro/` |
| E.5 | Blog en una plataforma externa que mencione Kiroween 2026 | URL publicada |
| E.6 | Post que empiece con `#KiroweenHackathon26` | URL publicada |
| E.7 | Revisar la lista de reglas (REQUIREMENTS §13) | Todo marcado |
| E.8 | Enviar antes del jueves 3 de diciembre por la noche, con un día de margen | Envío confirmado |
| E.9 | **Pendiente, al final y solo si conviene:** publicar el MCP en npm (`idea-graveyard-mcp`, nombre libre el 9 nov) y en el registro oficial (`io.github.aloaguilar20/idea-graveyard`, con `mcpName` y `server.json`); Power instalable desde la URL de GitHub con `npx`. Hasta entonces el MCP es local y gratis para el hackathon: corre en la máquina de quien lo usa, con sus fuentes gratuitas y sus propias claves | Decisión tomada después del envío |

## F3. Expansión

Solo si la puerta F2 se cumple antes del 29 de noviembre. Si no, pasa a después del hackathon. Orden sugerido:

1. Vertical de open source (R18), porque usa fuentes que ya existen (GitHub).
2. Modos quick, report, deep y coaching (R17), reutilizando `CoachingInterface`.
3. Cementerio 3D como vista alternativa (R19.1), reutilizando `GraveyardView3D`.
4. Curvas de interés con vistas de Wikipedia (R19.2).
5. Vertical de consolas (R18.2).
6. Tauri y versión en español (R21).

---

## Registro de cambios

- **9 nov 2026:** categoría Frankenstein. Nuevas tareas 1.6h (mapa de mercados, R23), 1.6i (lectura de cerrados en Wayback, R22.3) y 1.18b (componente de mapa). La interfaz con "costuras" visibles queda sujeta a aprobar el mock.
- **8 nov 2026 (b):** cadena de precios para apps (R22.1b) y exclusión de las páginas de `apps.apple.com` y `play.google.com` (R22.1c, también en el hook).
- **8 nov 2026:** R2.8 (prompt para el agente de código) en F1, R2.9 (pitch deck) en F2 con puerta el 22 nov, Plausible como caso exitoso de otra industria, tareas del autor.
- **7 nov 2026 (d):** decisión A (relevancia con IA en F1, tareas 1.6f). Demos: uptime monitoring, AI bedtime stories, app de Biblicuentos en desarrollo (self-reported, tarea 1.6g) y un producto exitoso del nicho.
- **7 nov 2026 (c):** validación con datos reales (0.8). Cambian R3.2, R4.3, R5.5, R20.3, R22.1a y NF-Fuentes. Demos para el video: uptime monitoring (cementerio), AI bedtime stories (playbook), soferbible.app ("your product").
- **7 nov 2026 (b):** benchmark de mercado y playbook (R22) completos en F1, con sus dependencias: IA con tope (R13), hechos de página (R2.4–R2.6), canales (R8), comparación (R14) y App Store como fuente (R20). F1 se alarga al 24 de noviembre y F2 se reduce.
- **7 nov 2026:** roadmap nuevo a partir de REQUIREMENTS v0.2. Limpieza del repo (ver el commit de limpieza).
