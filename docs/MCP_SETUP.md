# Servidores MCP

Versión 2.0 · 7 de noviembre de 2026

Estos servidores son para **desarrollar con Kiro** (investigar fuentes, auditar la UI, desplegar). La app desplegada no depende de ellos: tiene sus propios adaptadores en `src/sources/` (REQUIREMENTS §7).

Hay dos archivos, porque **`.kiro/` se publica en GitHub** (lo exigen las reglas):

| Archivo | Qué va | Secretos |
|---|---|---|
| `.kiro/settings/mcp.json` (workspace, público) | Servidores sin claves o con OAuth | Nunca |
| `~/.kiro/settings/mcp.json` (usuario, privado) | Servidores que necesitan token | Sí |

Kiro combina los dos; si un nombre se repite, gana el workspace.

---

## 1. Workspace: `.kiro/settings/mcp.json`

Reemplaza el contenido actual por esto:

```json
{
  "mcpServers": {
    "wayback": {
      "command": "npx",
      "args": ["-y", "mcp-wayback-machine"],
      "disabled": false
    },
    "hackernews": {
      "command": "npx",
      "args": ["-y", "@devabdultech/hn-mcp-server"],
      "disabled": false
    },
    "chrome-devtools": {
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp@latest", "--headless", "--isolated"],
      "disabled": false
    },
    "puppeteer": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-puppeteer"],
      "disabled": false
    },
    "a11y": {
      "command": "npx",
      "args": ["-y", "a11y-mcp"],
      "disabled": false
    },
    "cloudflare-docs": {
      "url": "https://docs.mcp.cloudflare.com/mcp",
      "disabled": false
    },
    "cloudflare-bindings": {
      "url": "https://bindings.mcp.cloudflare.com/mcp",
      "disabled": false
    },
    "cloudflare-observability": {
      "url": "https://observability.mcp.cloudflare.com/mcp",
      "disabled": false
    },
    "app-store": {
      "command": "node",
      "args": ["mcp-servers/app-store/index.js"],
      "disabled": true
    }
  }
}
```

## 2. Usuario: `~/.kiro/settings/mcp.json`

Agrega esto. Cambia `YOUR_GITHUB_PAT` por un token *fine-grained* de solo lectura sobre repositorios públicos, y para el repo propio, con permiso de issues y pull requests.

```json
{
  "mcpServers": {
    "github": {
      "url": "https://api.githubcopilot.com/mcp/",
      "headers": {
        "Authorization": "Bearer YOUR_GITHUB_PAT"
      },
      "disabled": false
    }
  }
}
```

---

## 3. Para qué sirve cada uno y estado

Probado el 7 de noviembre de 2026 con una llamada real a cada servidor.

| Servidor | Prueba | Resultado | Para qué | Fase |
|---|---|---|---|---|
| `wayback` | `search_archives` sobre `storybooks.app` con `statuscode:200` y `collapse=digest` | ✅ 3 capturas desde el 1 jun 2023. ⚠️ `check_archive_status` falla con un error de esquema (`years.2023` llega como lista); no usarla | Investigar capturas y armar las demos; contraste con `src/sources/wayback` | F0–F2 |
| `hackernews` | `search` "Show HN bedtime stories" | ✅ fantasaur.com, bedtime-ai.nokk.io, hushwillow.com | Show HN mientras se afinan los términos (R1, R3) | F0–F2 |
| `github` (usuario) | `get_me` | ✅ autenticado como `aloaguilar20` | Issues, PRs y releases; repos de pares | F0–F3 |
| `chrome-devtools` | `new_page` en example.com | ✅ | Capturas, consola, red y rendimiento; agente `ux-critic` | F1–F3 |
| `puppeteer` | Capturas de la UI anterior | ✅ | Capturas rápidas; respaldo | F1–F3 |
| `a11y` | `audit_webpage` en example.com con `wcag2aa` | ✅ 0 violaciones, 3 reglas pasan | Auditoría axe-core (UX_UI §7 y §9) | F1–F3 |
| `cloudflare-docs` | Búsqueda sobre SPA con assets estáticos | ✅ | Documentación de Workers, KV, D1, R2 | F0–F2 |
| `cloudflare-bindings` | — | ❌ No expone herramientas: falta iniciar sesión con OAuth | Crear KV, D1 y R2 desde Kiro | F0–F2 |
| `cloudflare-observability` | — | ❌ Igual: falta OAuth | Logs del Worker desplegado | F1–F3 |
| `app-store` | — | ⏸️ Sigue con `"disabled": true` | iTunes Search API para pares de apps móviles (R20, R22) | F1 |
| `playwright` | — | Quitado: faltaba Chromium y duplica a `chrome-devtools` | — | — |

**Pendiente del usuario:**
- En el panel de MCP de Kiro, conectar `cloudflare-bindings` y `cloudflare-observability` para que abra el inicio de sesión de Cloudflare.
- Cambiar `app-store` a `"disabled": false` cuando empiece la tarea 1.6a.

## 4. En fases siguientes

| Servidor | Fase | Nota |
|---|---|---|
| `graveyard` (propio) | F2 | El endpoint `/mcp` del Worker (R16.1). Se agrega como `{"url": "https://<tu-worker>.workers.dev/mcp"}` |
| Figma | Opcional | Solo si se diseña en Figma |

## 5. Comprobación después de pegar

1. Abre el panel de MCP de Kiro y confirma que cada servidor aparece conectado.
2. Pídeme: "lista las herramientas de cada MCP". Pruebo una llamada real por servidor y te digo cuál falla.
3. Si `a11y` o `hackernews` no arrancan, se desactivan y se anota aquí; ninguno bloquea la fase 1.

## Fuentes

- [Kiro: configuración MCP](https://kiro.dev/docs/mcp/configuration/) · [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) · [GitHub MCP Server](https://github.com/github/github-mcp-server) · [MCP de Cloudflare](https://developers.cloudflare.com/agents/model-context-protocol/) · [hn-mcp](https://github.com/devabdultech/hn-mcp) · [a11y-mcp](https://github.com/priyankark/a11y-mcp)
- Versiones en npm el 7 de noviembre de 2026: `chrome-devtools-mcp` 1.12.0, `mcp-wayback-machine` 3.7.1, `@devabdultech/hn-mcp-server` 1.2.2, `a11y-mcp` 1.1.1

---

## Anexo: el MCP propio de Idea Graveyard y su Kiro Power (9 nov 2026)

Lo de arriba son los MCP que usamos para **desarrollar**. Este es el MCP que Idea Graveyard **ofrece** a quien construye una app: el agente (Kiro, Claude Code, Claude Desktop) pone el modelo y la suscripción del usuario, y el servidor pone hechos de mercado con fecha y fuente. No necesita API key de modelo.

### Herramientas

| Herramienta | Qué devuelve | Red |
|---|---|---|
| `list_cases`, `get_case` | Casos guardados: titular, nicho, tu producto, acciones sugeridas, brechas y diferencias | No |
| `compare_apps`, `trait_quotes` | Tabla contra tu app y citas exactas de cada rasgo | No |
| `complaints`, `market_brief` | Quejas de reseñas con citas; el brief en markdown | No |
| `search_app_store`, `get_app` | Búsqueda por frase y tienda; ficha con rasgos y precios declarados | iTunes, en caché 7 días |
| `get_reviews`, `get_chart` | Hasta 250 reseñas recientes con conteo por versión; rankings de Apple | iTunes, con pausas |
| `dig`, `dig_status` | Análisis completo como trabajo de fondo (3 a 7 min); el caso se guarda en `.cache/cases/` (gitignored) | Todas las fuentes del motor |

Cada respuesta trae `facts` con `id`, `source`, `date` y `url`; el skill del Power exige citarlos como `[id]`.

### Instalar

```bash
npm run power:build        # genera idea-graveyard-power/ (gitignored), portable; con -- --link también lee este repo (casos privados y .env)
```

- **Kiro:** panel Powers → Add Custom Power → Import power from a folder → `idea-graveyard-power` (carpeta visible en la raíz del repo; Kiro nombra el Power como la carpeta). Se activa con palabras como "competitors", "paywall", "pricing", "app store", "market brief".
- **Claude Code:** el comando que imprime `power:build` (`claude mcp add idea-graveyard -e IDEA_GRAVEYARD_HOME=… -- node …/idea-graveyard-mcp.mjs`).
- **Sin Power:** en `.kiro/settings/mcp.json` del repo de la app, `"command": "node", "args": ["…/idea-graveyard-mcp.mjs"], "env": {"IDEA_GRAVEYARD_HOME": "…/idea-graveyard"}`.

Lee `CONTACT_EMAIL` y, si existen, `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_AI_TOKEN` (para leer decks y juzgar relevancia) desde el `.env` de Idea Graveyard. Sin claves de Cloudflare funciona igual, con las reglas de respaldo.

### Probar

```bash
npx tsx scripts/mcp-smoke.ts          # cliente MCP real por stdio contra el bundle
npx tsx scripts/mcp-smoke.ts --dig    # además, un dig completo como trabajo de fondo
```

Resultado del 9 nov 2026: 12 herramientas; los casos responden en menos de 15 ms; `get_reviews` 1,5 s; un `dig` sin App Store terminó y su caso se abrió con `get_case`.

### Lo que aprendimos al instalarlo en Kiro (9 nov 2026)

El cargador de Agent Plugins de Kiro (leído en la extensión `kiro.kiro-agent`) es estricto con el `mcp.json` del Power:
- **Por servidor solo acepta `type`, `command`, `args`, `env` y `cwd`.** Cualquier otro campo, como `autoApprove`, hace que **descarte el servidor sin avisar**. Por eso el Power se instaló con sus skills pero sin herramientas.
- `command` debe ser un nombre simple (`node`) o empezar con `./`. En `args` y `cwd` expande `${PLUGIN_ROOT}`, la carpeta instalada.
- Arranca el servidor con `cwd` en la carpeta del Power y le pasa `PLUGIN_ROOT` y `PLUGIN_DATA` (una carpeta de datos propia). `env` no puede redefinirlas. No hay `${workspaceFolder}`.
- El nombre del Power es el de la carpeta importada.

`scripts/build-power.mjs` falla si el servidor lleva un campo no permitido, para que no vuelva a pasar.
