#!/usr/bin/env node

/**
 * ============================================================================
 * HOOK: Block Prohibited Data Sources (PreToolUse)
 * ============================================================================
 * 
 * PROPÓSITO:
 * Bloquear intentos de acceso a dominios prohibidos ANTES de que la herramienta
 * se ejecute. Esto previene violaciones de términos de servicio.
 * 
 * CÓMO FUNCIONA:
 * 1. Kiro detecta que vas a usar web_fetch o execute_bash
 * 2. ANTES de ejecutar, Kiro ejecuta este script (PreToolUse)
 * 3. El script recibe por stdin un JSON con el contexto
 * 4. El script analiza si la URL/comando contiene dominios prohibidos
 * 5. El script retorna un exit code:
 *    - exit 0  = PERMITIR (continúa con la herramienta)
 *    - exit 2  = BLOQUEAR (cancela la herramienta y muestra error al agente)
 *    - otro    = Error silencioso (no bloquea)
 * 
 * DOMINIOS PROHIBIDOS:
 * - devpost.com      → Sus términos prohíben scraping
 * - producthunt.com  → Solo API con permiso, no web scraping
 * - reddit.com       → API muy restrictiva/cara
 * - twitter.com/x.com → API cara y con límites estrictos
 * ============================================================================
 */

// Lista de dominios completamente prohibidos
const PROHIBITED_DOMAINS = [
  'devpost.com',
  'producthunt.com', // Excepto vía API oficial
  'reddit.com',
  'twitter.com',
  'x.com'
];

// Patrones regex para detección más sofisticada
const PROHIBITED_PATTERNS = [
  /devpost\.com/i,
  /producthunt\.com\/(?!api)/i, // Permite /api/, bloquea todo lo demás
  /reddit\.com/i,
  /twitter\.com/i,
  /x\.com/i
];

async function main() {
  try {
    // ========================================================================
    // PASO 1: Leer el contexto que Kiro envía por stdin
    // ========================================================================
    const input = await readStdin();
    const context = JSON.parse(input);
    
    /* 
     * Ejemplo de lo que recibimos en 'context':
     * {
     *   "tool": {
     *     "name": "web_fetch",
     *     "arguments": {
     *       "url": "https://devpost.com/hackathons",
     *       "mode": "full"
     *     }
     *   },
     *   "session": { ... },
     *   "user": { ... }
     * }
     */
    
    const toolName = context.tool?.name;
    const toolArgs = context.tool?.arguments || {};
    
    // ========================================================================
    // PASO 2: ¿Es una herramienta que hace requests web?
    // ========================================================================
    // Solo nos importan herramientas que pueden acceder a la web
    if (!['web_fetch', 'execute_bash'].includes(toolName)) {
      // No es web, permitir sin revisar
      process.exit(0);
    }
    
    // ========================================================================
    // PASO 3: Extraer la URL dependiendo de la herramienta
    // ========================================================================
    let url = '';
    
    if (toolName === 'web_fetch') {
      // Caso 1: web_fetch tiene la URL directamente
      url = toolArgs.url || '';
    } 
    else if (toolName === 'execute_bash') {
      // Caso 2: execute_bash puede tener curl/wget en el comando
      const command = toolArgs.command || '';
      
      // Buscar patrones como: curl "https://example.com" o wget 'https://...'
      const urlMatch = command.match(/(?:curl|wget|fetch)\s+['"]?(https?:\/\/[^\s'"]+)['"]?/i);
      
      if (urlMatch) {
        url = urlMatch[1];
      }
    }
    
    // Si no hay URL, permitir (no hay nada que validar)
    if (!url) {
      process.exit(0);
    }
    
    // ========================================================================
    // PASO 4: Validar contra patrones prohibidos
    // ========================================================================
    const isProhibited = PROHIBITED_PATTERNS.some(pattern => pattern.test(url));
    
    if (isProhibited) {
      // ========================================================================
      // BLOQUEAR: Exit code 2 cancela la herramienta
      // ========================================================================
      
      // El mensaje en stderr se muestra al agente
      console.error(JSON.stringify({
        blocked: true,
        error: 'Prohibited data source',
        message: `Access to ${extractDomain(url)} is blocked due to terms of service restrictions.`,
        url: url,
        prohibited_domains: PROHIBITED_DOMAINS,
        reason: 'This domain prohibits data extraction or has restrictive API terms.',
        see_docs: 'docs/REQUIREMENTS.md section 8 - Fuentes de datos'
      }));
      
      // Exit 2 = BLOQUEAR la ejecución de la herramienta
      process.exit(2);
    }
    
    // ========================================================================
    // PERMITIR: Exit code 0
    // ========================================================================
    process.exit(0);
    
  } catch (error) {
    // ========================================================================
    // ERROR: No bloqueamos si hay un error en el hook
    // ========================================================================
    // Esto previene que un bug en el hook rompa todo el sistema
    console.error('Hook error (not blocking):', error.message);
    process.exit(0); // Permitir por defecto en caso de error
  }
}

// ============================================================================
// UTILIDADES
// ============================================================================

/**
 * Lee todo el contenido de stdin (entrada estándar)
 * Kiro envía el contexto como JSON por stdin
 */
async function readStdin() {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.on('data', chunk => data += chunk);
    process.stdin.on('end', () => resolve(data));
    process.stdin.on('error', reject);
  });
}

/**
 * Extrae el dominio de una URL
 */
function extractDomain(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

// ============================================================================
// EJECUCIÓN
// ============================================================================
main();
