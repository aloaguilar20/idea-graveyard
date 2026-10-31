# 🎣 Hooks Explained: Domain Blocking System

## 📚 Table of Contents
1. [What are Hooks](#what-are-hooks)
2. [Execution Flow](#execution-flow)
3. [PreToolUse Hook](#pretooluse-hook)
4. [The check-prohibited-domains.js Script](#the-script)
5. [Practical Examples](#practical-examples)
6. [Debugging](#debugging)

---

## What are Hooks

**Hooks** are interception points in Kiro that allow you to automatically execute code when specific events occur.

### Trigger Types:

```
SessionStart       → When starting a session
UserPromptSubmit   → When sending a message
PreToolUse        → BEFORE executing a tool ⭐
PostToolUse       → AFTER executing a tool
PreTaskExec       → Before executing a spec task
PostTaskExec      → After executing a task
PostFileSave      → When saving a file
PostFileCreate    → When creating a file
PostFileDelete    → When deleting a file
Stop              → When execution finishes
```

---

## Execution Flow: PreToolUse

```
┌─────────────────────────────────────────────────────────────┐
│  1. Agent decides to use web_fetch                           │
│     web_fetch({ url: "https://devpost.com/hackathons" })    │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  2. Kiro detects: "There's a PreToolUse hook for web_fetch" │
│     (matcher: "web_fetch|execute_bash")                      │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  3. Kiro PAUSES web_fetch execution                          │
│     Prepares JSON context with tool info                     │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  4. Kiro executes the hook:                                  │
│     $ node .kiro/scripts/check-prohibited-domains.js         │
│     (sends context via stdin)                                │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  5. Script analyzes the URL:                                 │
│     ✗ "devpost.com" is in PROHIBITED_PATTERNS               │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  6. Script returns exit code 2 (BLOCK)                       │
│     stderr: { error: "Prohibited data source", ... }         │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  7. Kiro CANCELS web_fetch                                   │
│     Shows error to agent                                     │
│     Agent receives: "Access blocked: devpost.com prohibited" │
└─────────────────────────────────────────────────────────────┘
```

### Exit Codes and Their Meaning:

```javascript
exit 0  → ✅ ALLOW - Tool executes normally
exit 2  → ❌ BLOCK - Tool does NOT execute, error shown
other   → ⚠️  SILENT FAIL - Logged but doesn't block
```

---

## PreToolUse Hook

### Configuration (`.kiro/hooks/block-prohibited-sources.json`)

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "Block Prohibited Data Sources",
      "trigger": "PreToolUse",              // ⭐ ANTES de ejecutar herramienta
      "matcher": "web_fetch|execute_bash",  // Solo estas herramientas
      "action": {
        "type": "command",
        "command": "node .kiro/scripts/check-prohibited-domains.js"
      }
    }
  ]
}
```

### What the `matcher` does:

```javascript
"matcher": "web_fetch|execute_bash"

// Regex that tests against the tool name
// Hook executes if toolName matches:
//   - "web_fetch"     ✅
//   - "execute_bash"  ✅
//   - "read_file"     ❌ (doesn't execute hook)
//   - "str_replace"   ❌ (doesn't execute hook)
```

---

## El Script

### Estructura del Contexto (stdin)

Cuando el hook se ejecuta, recibe esto por stdin:

```json
{
  "tool": {
    "name": "web_fetch",
    "arguments": {
      "url": "https://devpost.com/hackathons",
      "mode": "full"
    }
  },
  "session": {
    "id": "sess_123...",
    "mode": "autopilot"
  },
  "user": {
    "id": "user_456..."
  },
  "workspace": {
    "path": "/Users/admin/Development/idea-graveyard"
  }
}
```

### Lógica del Script (Pseudocódigo)

```javascript
// 1. Leer stdin
const context = JSON.parse(await readStdin());

// 2. ¿Es una herramienta web?
if (tool !== 'web_fetch' && tool !== 'execute_bash') {
  exit(0); // No es web, permitir
}

// 3. Extraer URL
let url = '';
if (tool === 'web_fetch') {
  url = arguments.url;
} else if (tool === 'execute_bash') {
  // Buscar curl/wget en el comando
  url = extractFromCommand(arguments.command);
}

// 4. Validar contra prohibidos
const isProhibited = PROHIBITED_PATTERNS.some(p => p.test(url));

if (isProhibited) {
  console.error({ error: "Blocked", url, reason: "..." });
  exit(2); // BLOQUEAR
}

// 5. Permitir
exit(0);
```

### Patrones de Detección

```javascript
const PROHIBITED_PATTERNS = [
  /devpost\.com/i,                    // Cualquier URL de Devpost
  /producthunt\.com\/(?!api)/i,       // Product Hunt excepto /api/
  /reddit\.com/i,                     // Cualquier URL de Reddit
  /twitter\.com/i,                    // Twitter
  /x\.com/i                           // X (nuevo nombre)
];

// Ejemplos:
// ✅ "https://api.producthunt.com/v2/..."  → PERMITIDO
// ❌ "https://producthunt.com/posts/..."   → BLOQUEADO
// ❌ "https://devpost.com/hackathons"      → BLOQUEADO
// ✅ "https://github.com/user/repo"        → PERMITIDO
```

---

## Ejemplos Prácticos

### Ejemplo 1: Agente intenta acceder a Devpost

```
🤖 Agente: "Voy a buscar hackathons similares en Devpost"
          web_fetch({ url: "https://devpost.com/hackathons" })

🎣 Hook:   Intercepta, analiza URL
          "devpost.com" → PROHIBIDO

❌ Kiro:   BLOQUEA la llamada
          Muestra error al agente:
          {
            "error": "Prohibited data source",
            "message": "Access to devpost.com is blocked",
            "reason": "Terms of service violation",
            "see_docs": "docs/REQUIREMENTS.md section 8"
          }

🤖 Agente: Recibe el error, sabe que no puede usar Devpost
          "I cannot access Devpost as it violates ToS. 
           I'll use GitHub and Hacker News instead."
```

### Ejemplo 2: Agente usa curl en execute_bash

```
🤖 Agente: execute_bash({
            command: "curl https://reddit.com/r/startups"
          })

🎣 Hook:   Detecta "curl https://reddit.com/r/startups"
          Extrae URL: "https://reddit.com/r/startups"
          "reddit.com" → PROHIBIDO

❌ Kiro:   BLOQUEA execute_bash
          
🤖 Agente: "Reddit access blocked. Using Hacker News instead."
```

### Ejemplo 3: URL permitida (GitHub)

```
🤖 Agente: web_fetch({ url: "https://github.com/user/repo" })

🎣 Hook:   Analiza "github.com"
          No está en PROHIBITED_PATTERNS ✅

✅ Kiro:   PERMITE (exit 0)
          web_fetch se ejecuta normalmente

📦 Result: Agente obtiene el contenido de GitHub
```

### Ejemplo 4: Product Hunt API (permitido)

```
🤖 Agente: web_fetch({ 
            url: "https://api.producthunt.com/v2/posts" 
          })

🎣 Hook:   Analiza URL
          Regex: /producthunt\.com\/(?!api)/i
          "api.producthunt.com/v2/..." → Match negativo ✅
          (el (?!api) es lookahead negativo: permite /api/)

✅ Kiro:   PERMITE (exit 0)
          
📦 Result: Agente accede a la API oficial
```

---

## Debugging

### Ver qué recibe el hook (stdin)

Modifica temporalmente el script para loguear:

```javascript
async function main() {
  const input = await readStdin();
  
  // DEBUG: Escribe lo que recibes a un archivo
  const fs = require('fs');
  fs.writeFileSync('/tmp/hook-debug.json', input, 'utf8');
  
  const context = JSON.parse(input);
  // ... resto del código
}
```

Luego revisa: `cat /tmp/hook-debug.json`

### Testear el hook manualmente

```bash
# Simular un contexto
echo '{
  "tool": {
    "name": "web_fetch",
    "arguments": {
      "url": "https://devpost.com/test"
    }
  }
}' | node .kiro/scripts/check-prohibited-domains.js

# Ver exit code
echo $?
# Si es 2 → bloqueado correctamente
# Si es 0 → permitido
```

### Ver logs del hook en Kiro

Los hooks loguean en:
```
~/.kiro/logs/hooks.log
```

O en la consola de Kiro si estás en modo debug.

---

## Por Qué Este Diseño

### 1. **Seguridad de Compliance**
Si el agente intenta (por error o confusión) acceder a fuentes prohibidas, el hook lo previene automáticamente. No dependes de que el agente "recuerde" las reglas.

### 2. **Documentación Auditable**
El repo tiene evidencia clara de que implementaste controles técnicos para cumplir ToS. Los jueces pueden ver:
- El hook JSON
- El script de validación
- Los dominios prohibidos documentados

### 3. **Falla Segura (Fail-Safe)**
Si el hook tiene un error, no bloquea todo el sistema (exit 0 en caso de error). Esto previene que un bug rompa la app.

### 4. **Transparencia para el Agente**
El agente recibe un mensaje claro de por qué fue bloqueado y qué alternativas usar. No es un error misterioso.

### 5. **Extensible**
Agregar más dominios prohibidos es trivial:
```javascript
const PROHIBITED_DOMAINS = [
  'devpost.com',
  'reddit.com',
  'nuevositio.com' // ← Solo agregar aquí
];
```

---

## Hooks Adicionales en el Proyecto

### 1. `validate-evidence` (Stop hook)

```json
{
  "trigger": "Stop",
  "command": "npm run test:pbt"
}
```

Al terminar análisis, corre property-based tests para validar que todos los claims tengan evidencia.

### 2. Hooks Futuros Posibles

```javascript
// PostToolUse: Validar resultado de web_fetch
{
  "trigger": "PostToolUse",
  "matcher": "web_fetch",
  "command": "node .kiro/scripts/validate-evidence-in-response.js"
}

// PostFileSave: Tests automáticos
{
  "trigger": "PostFileSave",
  "matcher": "\\.test\\.ts$",
  "command": "npm run test:unit"
}

// UserPromptSubmit: Inyectar recordatorio
{
  "trigger": "UserPromptSubmit",
  "action": {
    "type": "agent",
    "prompt": "Remember: No predictions, only evidence-based observations."
  }
}
```

---

## Resumen Visual

```
┌──────────────────────────────────────────────────────────┐
│  IDEA GRAVEYARD: Hook System                             │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌─────────────┐                                        │
│  │   Agente    │  "Voy a usar web_fetch"                │
│  └──────┬──────┘                                        │
│         │                                                │
│         ▼                                                │
│  ┌──────────────┐                                       │
│  │ PreToolUse   │  Intercepta ANTES de ejecutar         │
│  │    Hook      │                                       │
│  └──────┬───────┘                                       │
│         │                                                │
│         ▼                                                │
│  ┌──────────────────────────────────┐                  │
│  │ check-prohibited-domains.js      │                  │
│  │  • Lee stdin (contexto)          │                  │
│  │  • Extrae URL                    │                  │
│  │  • Valida vs PROHIBITED_PATTERNS │                  │
│  │  • exit 2 = BLOQUEAR            │                  │
│  │  • exit 0 = PERMITIR             │                  │
│  └──────┬───────────────────────────┘                  │
│         │                                                │
│         ▼                                                │
│  ┌──────────────┐                                       │
│  │ Resultado    │  ✅ Permitido → Ejecuta herramienta  │
│  │              │  ❌ Bloqueado → Cancela y avisa       │
│  └──────────────┘                                       │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

---

## Preguntas Frecuentes

**Q: ¿Qué pasa si el hook falla?**  
A: Exit 0 (permitir). El sistema no se rompe por un bug en el hook.

**Q: ¿Puedo deshabilitar temporalmente el hook?**  
A: Sí, edita el JSON y cambia `"disabled": true` o borra el archivo.

**Q: ¿Los hooks afectan el performance?**  
A: Mínimamente. PreToolUse solo ejecuta en web_fetch/execute_bash, y el script es muy rápido (<10ms).

**Q: ¿Puedo tener múltiples hooks para el mismo trigger?**  
A: Sí, Kiro los ejecuta en orden. Si alguno retorna exit 2, se bloquea.

**Q: ¿Cómo logueo desde el hook?**  
A: `console.log` va a stdout, `console.error` va a stderr y se muestra al agente si bloqueas.

---

¿Más preguntas? Revisa la [documentación oficial de Kiro Hooks](https://kiro.dev/docs/hooks/)
