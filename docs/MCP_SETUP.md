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
