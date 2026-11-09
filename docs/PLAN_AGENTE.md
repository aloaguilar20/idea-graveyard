# Plan: conversar con los datos y agentizar Idea Graveyard

9 de noviembre de 2026 · Documento interno · **Solo plan, sin implementar**

## 1. Qué se quiere

1. **Preguntarle al análisis**, por ejemplo: "¿Por qué Minno cobra y Superbook no?", "¿Qué dicen los padres de las apps con audio?", "¿Mi precio está bien?".
2. **Pedir investigación adicional**, por ejemplo: "Busca 'cuentos bíblicos' en Colombia", "Lee 500 reseñas de Superbook y dime qué cambió desde la versión 3.0", "Mira si Bible App for Kids está en el top de Education en MX".
3. **Usarlo desde donde se trabaja la app** (Kiro, Claude Code), no solo desde la web.

## 2. La regla que no cambia

Un agente que conversa puede inventar. Mantenemos lo que ya hace el motor:

- **Cada afirmación del agente cita un hecho del análisis o de una herramienta**, con su id. El código comprueba la cita, como ya hace con las citas de página. Si no la encuentra, la frase se marca 🔮 o se quita.
- **El agente no decide estados ni números.** Las herramientas devuelven hechos con fecha; el agente los explica.
- **Tono:** el mismo hook de palabras prohibidas y el lenguaje de observación ("7 de 7 dicen…", nunca "vas a tener éxito").
- **Costo con tope por conversación**, visible para el usuario.
- **Solo fuentes permitidas:** las herramientas reutilizan la API de pasos, que ya valida dominios, `robots.txt` y el ritmo de Wayback.

## 3. Una sola capa de herramientas, tres formas de usarla

```
src/agent/tools.ts   (definición + handler, usa la interfaz Steps que ya existe)
   ├── MCP local (stdio)        → Kiro, Claude Code, en el repo de tu app
   ├── MCP remoto (/mcp)        → cualquier cliente MCP, desde el Worker
   └── Chat en la web           → BYOK OpenRouter, o Workers AI
```

### Herramientas

| Herramienta | Qué hace | Fuente | Ya existe |
|---|---|---|---|
| `get_report(case)` | Resumen del caso: titular, nicho, acciones sugeridas, cobertura | report | sí |
| `compare(case, app_ids?)` | Filas de la tabla comparativa con precios, modelo y rasgos | report | sí |
| `quotes(case, trait \| theme, app?)` | Citas exactas detrás de un rasgo o una queja | report | sí |
| `search_store(phrase, store)` | Apps de una frase en una tienda, con su posición | iTunes Search | sí (`appsStep`) |
| `get_app(id, stores)` | Ficha, calificaciones por tienda, versión, idiomas | iTunes lookup | sí |
| `get_reviews(id, store, pages≤5, theme?)` | Reseñas recientes, por tema y versión | RSS de reseñas | sí (1 página; ampliar) |
| `get_chart(store, genre, list)` | Top grossing, free o paid del género | RSS de charts | sí |
| `read_page(url)` | Lee una página permitida (robots.txt, sin dominios prohibidos) | página | sí (`readStep`) |
| `history(url)` | Capturas y cambios en Wayback | Wayback CDX | sí |
| `brief(case)` | El brief en markdown para el agente de código | report | sí |

Cada resultado trae `source`, `url`, `date` e `id`, para que el agente lo cite y el código lo compruebe.

## 4. Opciones evaluadas

| Opción | Qué es | Pros | Contras | Esfuerzo |
|---|---|---|---|---|
| **A. MCP local (stdio)** | `npx idea-graveyard-mcp` en `.kiro/settings/mcp.json` o en Claude Code | El agente trabaja en tu repo y consulta el mercado; sin servidor nuevo; muestra MCP, steering y Power de Kiro (criterio del hackathon) | Hay que instalarlo; corre con tu red | S–M |
| **B. MCP remoto en el Worker** | `/mcp` con `createMcpHandler` del Agents SDK, sin estado y sin Durable Object ([docs](https://developers.cloudflare.com/agents/guides/remote-mcp-server)) | Una URL para cualquier cliente MCP; reutiliza las rutas y validaciones | Hay que autenticarlo (clave o OAuth) y limitar el uso, porque cada llamada gasta nuestras cuotas gratis | M |
| **C. Chat en la web con BYOK OpenRouter** | El usuario pega su clave; el ciclo del agente corre en su navegador y llama a nuestras rutas `/api/step/*` | La clave no pasa por nuestro servidor; el usuario elige modelo y paga su uso; OpenRouter permite exigir proveedores sin retención de datos (`zdr`, `data_collection: deny`) ([OpenRouter ZDR](https://openrouter.ai/docs/guides/features/zdr)) | Los modelos gratis tienen límites (20 por minuto y 50 por día sin créditos comprados) ([OpenRouter](https://openrouter.zendesk.com/hc/en-us/articles/39501163636379-OpenRouter-Rate-Limits-What-You-Need-to-Know?)); la calidad del agente depende del modelo que elija el usuario | M |
| **D. Chat con Workers AI (gratis)** | El mismo ciclo en el Worker con Gemma 4, que tiene function calling ([Google](https://ai.google.dev/gemma/docs/capabilities/text/function-calling-gemma4)) | Gratis, sin clave, todo en Cloudflare | Comparte las 10.000 neuronas diarias con los análisis; un modelo de 4B parámetros activos razona menos en conversaciones largas | M |

### Recomendación

1. **Primero A (MCP local) más la capa de herramientas.** Es lo que pediste ("llevar a Claude Code o Kiro donde uno trabaja la app"), cuesta poco y se ve bien en el hackathon: un Kiro Power que empaqueta el MCP con un steering de "cómo usar la evidencia".
2. **Después C (BYOK OpenRouter) en la web, con D como respaldo.** Sin clave usa Workers AI con un tope bajo; con clave usa el modelo que el usuario elija, con `zdr` activado por defecto.
3. **B (MCP remoto) al final**, cuando haya deploy y una forma de limitar el uso por usuario.

## 5. Cómo se vería el chat

```
Tú: ¿Mi precio de $19.99/año está bien frente a estas apps?

Agente: Lo que vimos publicado:
  · Minno: $10.99/mes o $69.99/año [store text, Minno, 9 nov 2026]
  · Bible App for Kids y Superbook: gratis, sin precio en su descripción [compare]
  · 17 de 70 reseñas bajas hablan de pagar [voice.paywall]
  Tu plan anual queda por debajo del de Minno. 🔮 Que las dos líderes sean gratis
  sugiere probar qué das sin pagar antes que el precio en sí.
  ¿Leo 250 reseñas más de Minno para ver si las quejas son por el precio o por el muro?

[Investigación: get_reviews(705286113, us, 5) · 5 llamadas · $0.0004]
```

- Cada corchete es un enlace al hecho.
- La línea 🔮 es opinión.
- La investigación adicional se pide y se muestra con su costo antes de gastar.

## 6. Riesgos

| Riesgo | Mitigación |
|---|---|
| El agente inventa | Verificar las citas en código; respuesta sin citas = 🔮; nunca da estados ni números propios |
| Costo descontrolado | Tope por conversación y por día; mostrar el costo de cada investigación antes de correrla |
| Abuso de nuestras cuotas gratis (MCP remoto) | Clave por usuario y rate limiter; las cuotas de iTunes y Wayback se comparten |
| Privacidad del deck | BYOK con `zdr`; el deck no sale del navegador salvo a `/api/deck`, que no lo guarda |
| Prompt injection desde páginas leídas | El contenido de herramientas es dato, no instrucción; el system prompt lo dice y las herramientas devuelven texto marcado como fuente |

## 7. Orden y tamaño

| # | Pieza | Esfuerzo |
|---|---|---|
| 1 | `src/agent/tools.ts`: herramientas sobre `Steps` y `Report`, con ids citables | M |
| 2 | MCP local (stdio) más un Kiro Power con steering de evidencia | S |
| 3 | Verificador de citas para respuestas del agente (reutiliza `containsQuote` y ids) | S |
| 4 | Chat en la web: ciclo del agente en el navegador, BYOK OpenRouter, respaldo con Workers AI | M |
| 5 | MCP remoto `/mcp` con autenticación y límites | M |

## 8. Decisiones que necesito

1. ¿Empezamos por el MCP local más el Power de Kiro (mi recomendación) o por el chat en la web?
2. Para el chat: ¿solo BYOK (cada usuario paga su modelo) o también la opción gratis con Workers AI y un tope bajo?
3. ¿El agente puede lanzar investigaciones por su cuenta dentro de un tope, o siempre pide permiso antes de cada una?
