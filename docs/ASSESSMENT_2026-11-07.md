# Evaluación del proyecto · 7 de noviembre de 2026

Evaluación de Idea Graveyard frente a las reglas de Kiroween 2026, hecha antes de reescribir los requerimientos. Sirve como línea base: qué había, qué fallaba y por qué se cambió el plan.

Snapshot del código evaluado: commit `ccbcbb05` ("chore: snapshot before re-planning and cleanup"). Todo lo que se borró después se puede recuperar desde ese commit.

---

## 1. Hallazgos verificados

| Área | Hallazgo | Cómo se verificó | Riesgo |
|---|---|---|---|
| Licencia | No existe `LICENSE`, aunque el README lo enlaza | `ls LICENSE*` | Descalificación: las reglas piden que la licencia se vea en el About de GitHub |
| Build | `npm run build` falla con unos 17 errores de TypeScript: falta `EvidenceStrengthBadge`, faltan los tipos de Node para `Buffer`, `skyColor` no existe en drei y hay imports sin usar | `npm run build` | Sin URL funcional para los jueces |
| Datos | La app usa datos mock. La única llamada real es a iTunes (`app-store-analyzer.ts`). No hay backend, ni Bedrock, ni llamadas a Wayback desde la app | `grep fetch/axios` en `src/` | "Must function as depicted in the video" |
| PBT | 47 de 48 tests pasan y 1 falla (`evidence.test.ts`, propiedad 2). Ningún test importa código de `src/`: prueban funciones escritas dentro del propio test | `vitest run tests/pbt` e imports | Un juez técnico lo ve como un test que se prueba a sí mismo |
| Specs | No existe `.kiro/specs/` | `find .kiro` | El write-up pide explicar el desarrollo guiado por specs |
| Hooks | Hay 2 hooks reales (PreToolUse para dominios, Stop con PBT). El hook de Stop corría un PBT en rojo al final de cada turno del agente | `.kiro/hooks/` | Bloqueaba al agente |
| Steering vs. realidad | `evidence-rules.md` describe un hook PostToolUse con `devils-advocate` que no existe | Lectura | Incoherencia visible para los jueces |
| Agentes | 4 agentes en `.kiro/agents/` que usan herramientas inexistentes (`wayback-cdx`, `gap-identifier`, `pricing-detector`) | Lectura | Agentes decorativos |
| Propias reglas | El home muestra "15 attempts, 53% survival" sin fuente. El mock de coaching usa `reddit-post.png`, una fuente prohibida | Puppeteer y código | Contradice la tesis "sin evidencia no se muestra" |
| Verticales | Dos configs de 78 líneas (software y consolas). El resto son carpetas vacías y no hay un motor que las use | `wc -l` | El "framework" todavía no existe |
| UI | La UI "Executive" carga casi sin estilos: header sin maquetar, logo "IG" suelto, botones genéricos en azul corporativo. No tiene nada de Halloween | Captura con Puppeteer a 1440×900 | Stage One ("fits the theme") y criterio Design |
| MCP | Puppeteer funciona. Playwright falla porque falta Chromium (`PLAYWRIGHT_BROWSERS_PATH=0`). El de Hacker News (`mcp-server-hackernews` 0.0.1) no expuso herramientas | Llamadas reales | Menos autonomía para el agente |
| Historial | 3 commits, unas 5 800 líneas en `src/` y `tests/` | `git log`, `wc` | — |

## 2. Puntaje estimado por criterio (de 10)

| Criterio | Hoy | Potencial | Comentario |
|---|---|---|---|
| Potential Impact | 5 | 8 | El problema es real ("¿esto ya se intentó?"). Todo depende de que los pares sean buenos |
| Technological Implementation | 3 | 9 | Faltan specs, hay pocos hooks reales y el PBT no toca código real |
| Design | 2 | 8 | Falta el tema y la UI se ve sin terminar |
| Innovation | 5 | 8 | Hay competencia (Startups.RIP, Loot Drop, StartupDeath). Lo distinto es comparar vivos contra muertos y mostrar, con Wayback, qué cambiaron los sobrevivientes |
| Presentation | — | 8 | La evolución en Wayback se ve muy bien en video |

Son estimaciones del evaluador (opinión), no una predicción de resultado.

## 3. Concepto

- **Fortaleza:** la regla "sin evidencia no se muestra" es poco común en esta categoría de productos y se puede demostrar en código (PBT y hooks). La historia "la regla del producto es la regla del proceso" sirve para el criterio de Kiro.
- **Debilidad principal: el alcance.** El documento v0.1 pedía 5 verticales, Tauri, 4 modos, coaching, App Store, 3D, más de 12 agentes y Crew, con 27 días disponibles. La meta de la semana 1 (R3 y R4 en la CLI) no estaba cumplida.
- **Hueco técnico:** el documento asumía que los MCP corren dentro de la app (`await mcp.puppeteer.screenshot(...)`). Los MCP corren en Kiro durante el desarrollo, no en un Worker de Cloudflare. La app necesita sus propios clientes de fuentes.
- **Hueco de datos:** Wayback no busca por texto. Para encontrar pares a partir de una idea hace falta otra fuente: Show HN vía Algolia y la búsqueda de GitHub.

## 4. Categoría

| Categoría | Encaje | Nota |
|---|---|---|
| Frankenstein | Débil | Juntar varias APIs no es "seemingly incompatible" |
| **Resurrection** | **Bueno, si se agrega una función literal** | Reconstruir el "fantasma" de un producto muerto desde Wayback y mostrar con evidencia qué pasó con los intentos posteriores. Recomendada |
| Costume Contest | Bueno, si se apuesta fuerte por la UI | Compatible con Resurrection en estética, pero solo se puede elegir una categoría |
| Skeleton Crew | Solo si el núcleo se separa en 2 apps reales | Duplica el trabajo |

## 5. Plataforma

La web app debe ser la base, porque los jueces necesitan una URL. Lo innovador está en lo que la rodea:
1. Web app en Cloudflare con análisis de demo precargados.
2. Un MCP o Kiro Power "graveyard check" que revisa la idea antes de escribir una spec en Kiro. Integra el producto en el flujo de Kiro.
3. Una app de Kiro Crew para la vigilancia semanal. Según la [documentación de Crew](https://kiro.dev/docs/crew/), una app puede aportar agentes, skills, servidores MCP, tareas cron y páginas del dashboard.
4. Tauri pasa a una fase posterior: no suma puntos en el juicio.

## 6. Decisiones del 7 de noviembre (del usuario)

- No se recorta nada todavía. Se trabaja **por fases**, con un producto alcanzable primero.
- Despliegue en **Cloudflare**.
- Los requerimientos se reescriben y se crea un documento de UX/UI que pasa a ser la referencia de diseño.
- La configuración MCP va en un documento aparte; el usuario la pega en `mcp.json`.
- Después se borra lo que no sirve.

## 7. Fuentes consultadas

- Reglas de Kiroween 2026 (texto completo provisto por el usuario el 7 de noviembre de 2026)
- [Kiro Crew: documentación](https://kiro.dev/docs/crew/) y [repositorio KiroCrew](https://github.com/kirodotdev/KiroCrew)
- [Kiro: configuración MCP](https://kiro.dev/docs/mcp/configuration/) (soporta servidores remotos con `url` y `headers`)
- Evidencia local: `npm run build`, `vitest run tests/pbt`, capturas con Puppeteer y `git log`
