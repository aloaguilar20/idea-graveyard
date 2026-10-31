# Idea Graveyard: requerimientos y base

Versión 0.1 · 30 de octubre de 2026 · Kiroween 2026 (entregas hasta el 4 de diciembre de 2026, 2:00 p. m., hora del Pacífico)

**En una frase:** escribes una idea, o pegas la dirección de un producto que ya existe, y la herramienta reúne a sus pares, vivos y muertos. Muestra, con evidencia, cómo les fue, qué cambiaron los que sobrevivieron y por dónde llegaron a su público. Solo analiza: no hace predicciones absolutas.

Este documento es la base para empezar a trabajar con Kiro. Las specs de Kiro se escribirán a partir de la sección 5, cuyos requerimientos ya usan el formato EARS que Kiro procesa. Los materiales de la entrega van en inglés, como exigen las reglas.

---

## 1. Principios

1. **Sin evidencia no se muestra.** Cada estado (vivo o muerto), cada fecha, cada cambio y cada canal llevan su fuente. Una afirmación sin fuente no se dibuja. Es la regla que Sofer aplica a sus citas, llevada a las ideas.
2. **Analizar, no predecir.** Se habla en tasas base y observaciones ("de 23 intentos, 4 siguen vivos"), nunca en promesas ("vas a tener éxito"). Las correlaciones se presentan como "en común tenían", no como "por eso vivieron".
3. **Hechos separados de opiniones.** Lo que se extrae (un precio, una fecha) va aparte de lo que la IA interpreta (un mensaje que parece confuso), y esto último va marcado como opinión.
4. **Cobertura a la vista.** Cada resultado dice qué fuentes se revisaron y qué no se pudo saber.
5. **Para uso propio primero.** El primer usuario es el autor, con sus proyectos (Sofer, Biblicuentos). Si no le sirve a él, no se presenta.
6. **Liviana y barata.** Se consulta cuando se pide, con caché limitado; nada de procesos en segundo plano sin límite. El costo de cada análisis se mide y tiene tope.
7. **Solo fuentes autorizadas.** Se usan solo fuentes cuyos términos lo permiten (sección 8). Devpost y la web de Product Hunt quedan fuera.

---

## 2. Usuarios y casos de uso

| Usuario | Situación | Qué se lleva |
|---|---|---|
| **El autor, como founder** (usuario principal) | Tiene ideas y productos en marcha (soferbible.app, Biblicuentos) | Comparación con sus pares y cómo llegaron a su público los que sobrevivieron |
| Builders independientes y founders en etapa temprana | "¿Esto ya existe? ¿Por qué no funcionó? ¿Cómo lo lanzo?" | Grupo de pares, tasa base y manual de lanzamiento |
| Quien ya tiene un producto con poca tracción | "¿Qué hacen distinto los que sí crecieron?" | Comparación lado a lado y evolución de los sobrevivientes |

**Escenarios:**
1. **Idea → pares.** "Cuentos bíblicos ilustrados con IA para niños" → 23 intentos encontrados, cada uno vivo o muerto con evidencia, la tasa base, qué tenían en común los que sobrevivieron y por dónde llegaron a su público.
2. **Página → comparación.** `soferbible.app` → los hechos de la página, sus pares (apps de estudio bíblico, vivas y muertas), la tabla comparativa y la evolución de los sobrevivientes en Wayback.
3. **Vigilancia.** Guardas una idea, y un agente de Kiro Crew avisa cada semana si murió alguien, si entró un competidor o si cambió el interés.

---

## 3. Competencia y diferencia

| Producto | Qué hace | Qué le falta frente a esta propuesta |
|---|---|---|
| [Startups.RIP](https://hunted.space/product/startups-rip) (abril de 2026) | Más de 1 700 startups de YC muertas, con un post-mortem y un plan de reconstrucción escritos por IA | Parte de un muerto, no de tu idea. Las causas las **genera** la IA. No hay vivos que comparar |
| [Loot Drop](https://korben.info/en/loot-drop-startup-graveyard.html) | Más de 1 200 startups muertas, con un puntaje de oportunidad | Puntaje opaco, sin comparación con los vivos |
| [IdeaProof](https://ideaproof.io/startup-failure-database/methodology) | Más de 1 000 casos con niveles de evidencia | Es una base de fracasos, no un análisis de tu producto frente a sus pares |
| StartupDeath (Product Hunt) | Agentes de IA que "matan tu idea en 30 segundos", más un cementerio público | Opinión de la IA, no evidencia contada |
| [VCBacked Startup Graveyard](https://www.vcbacked.co/blog/startup-graveyard-report), Failory, CB Insights | Listas de startups cerradas | Solo startups con inversión, sin análisis por idea |
| Visualping, Ahrefs Page Inspect, [Apify Wayback tracker](https://apify.com/ryanclinton/wayback-machine-search), Crayon, Klue | Vigilar cambios en las páginas de competidores | Necesitas saber de antemano a quién vigilar. No arman el grupo de pares ni distinguen vivos de muertos |

**La diferencia, en cuatro puntos:**
1. **Se parte de tu idea o tu producto**, no de un archivo de muertos.
2. **Vivos y muertos comparados en pares:** la misma idea con destinos distintos, al estilo de un estudio de casos y controles. Corrige el sesgo de supervivencia.
3. **La evolución de los que sobrevivieron:** qué cambiaron en su página (mensaje, precio, público) y cuándo, con capturas de Wayback como prueba.
4. **Evidencia contada, no generada:** cada vínculo tiene fecha y fuente, y la cobertura queda a la vista.

> Pendiente: confirmar que ninguna de estas herramientas parte de una idea o una página para armar pares vivos y muertos. Startups.RIP anunció un chat que todavía no funcionaba.

---

## 4. Alcance

### Versión del hackathon (MVP)
- **Dos entradas:** una idea en texto o la dirección de un producto.
- **Grupo de pares:** de 10 a 40 intentos, con estado y evidencia.
- **Tasa base**, solo con un mínimo de casos.
- **Comparación lado a lado** del producto frente a vivos y muertos.
- **Evolución de 2 o 3 sobrevivientes** en Wayback: cambios con fecha.
- **Canales de lanzamiento** de los sobrevivientes, con fuente.
- **Panel de cobertura.**
- **Agente de vigilancia en Kiro Crew**, en un repo aparte, para el premio a la mejor app de Crew.

### Después del hackathon
- Curvas de demanda, oferta y habilitador completas (en el MVP, como mucho una curva).
- Paquetes por área: open source, ensayos clínicos, ministerios.
- Cuentas, equipos y análisis guardados.
- Una versión en español.

### Fuera de alcance
- Puntajes de "probabilidad de éxito".
- Extraer datos de Devpost, de la web de Product Hunt, de Reddit o de X.
- Datos privados o de pago (Crunchbase, SimilarWeb).

---

## 5. Requerimientos funcionales (formato EARS)

### R1. Entrada por idea
- R1.1 WHEN el usuario envía una idea en texto, THE System SHALL proponer de 3 a 6 términos de búsqueda y mostrarlos para que el usuario los edite antes de buscar.
- R1.2 IF la idea es demasiado amplia (más de 200 coincidencias en la primera fuente), THEN THE System SHALL sugerir cómo acotarla en vez de buscar.

### R2. Entrada por página
- R2.1 WHEN el usuario envía una dirección, THE System SHALL leer la página pública respetando su `robots.txt` y extraer estos **hechos**: promesa principal, público al que se dirige, precio, idioma, acción principal que pide y prueba social.
- R2.2 THE System SHALL marcar como **opinión** cualquier lectura interpretativa de la página y mostrarla separada de los hechos.
- R2.3 IF la página no se puede leer, THEN THE System SHALL decirlo y seguir con la entrada por idea, a partir del título de la página.

### R3. Grupo de pares
- R3.1 THE System SHALL buscar intentos parecidos en las fuentes autorizadas (sección 8) y guardar, por cada uno, la fuente donde se encontró.
- R3.2 THE System SHALL mostrar por qué cada intento se considera un par: los términos y el texto que coinciden.
- R3.3 WHEN el usuario descarta un par, THE System SHALL quitarlo y recalcular todo lo que depende de él.

### R4. Estado: vivo o muerto
- R4.1 THE System SHALL asignar a cada intento uno de estos estados: `activo`, `inactivo`, `cerrado`, `adquirido` o `desconocido`.
- R4.2 THE System SHALL respaldar cada estado distinto de `desconocido` con al menos una evidencia fechada: la última captura en Wayback, el último commit, una página de cierre o un anuncio.
- R4.3 IF no hay evidencia, THEN THE System SHALL asignar `desconocido` y no mostrar lápida.
- R4.4 THE System SHALL estimar la fecha de muerte como un rango (la última señal de vida y la primera señal de muerte), no como un día exacto.

### R5. Tasa base
- R5.1 WHEN el grupo tiene al menos 8 intentos con estado conocido, THE System SHALL mostrar la tasa base: cuántos siguen activos, la vida mediana y la distribución de causas conocidas.
- R5.2 IF hay menos de 8, THEN THE System SHALL mostrar "muy pocos casos para concluir" en lugar de porcentajes.
- R5.3 THE System SHALL redactar la tasa base como descripción del pasado ("de N intentos, M siguen vivos"), nunca como probabilidad para el usuario.

### R6. Comparación lado a lado
- R6.1 WHEN hay una página del usuario (R2), THE System SHALL mostrar una tabla de su producto contra los vivos y los muertos: promesa, público, precio, canales y tiempo en el mercado.
- R6.2 THE System SHALL redactar las diferencias como observaciones contadas ("8 de 10 vivos ofrecen prueba gratis; tu página no").

### R7. Evolución de los que sobrevivieron
- R7.1 THE System SHALL elegir hasta 3 sobrevivientes con capturas suficientes en Wayback y mostrar sus cambios en el tiempo: titular, precio, público y acción principal.
- R7.2 THE System SHALL fechar cada cambio con dos capturas, la de antes y la de después, y enlazar ambas.
- R7.3 WHERE haya señales de crecimiento (menciones en Hacker News, estrellas en GitHub), THE System SHALL mostrarlas en la misma línea de tiempo sin afirmar causalidad.

### R8. Canales de lanzamiento
- R8.1 THE System SHALL identificar el primer canal visible de cada sobreviviente: Show HN, Product Hunt (vía su API), una comunidad, contenido o una alianza, cada uno con su fuente.
- R8.2 THE System SHALL resumir los canales del grupo ("5 de 7 vivos se lanzaron en comunidades de nicho") y enlazar los relatos de los founders sin copiarlos.

### R9. Cobertura
- R9.1 THE System SHALL mostrar debajo de cada resultado: fuentes revisadas, intentos encontrados, intentos con estado probado, causas conocidas y desconocidas, y costo del análisis.

### R10. Vigilancia (Kiro Crew, repo aparte)
- R10.1 WHEN el usuario guarda una idea, THE Crew agent SHALL revisarla cada semana y avisar solo si cambió algo: un par nuevo, un cambio de estado o un salto de interés.
- R10.2 THE Crew agent SHALL aplicar la misma regla de evidencia que la app.

### R11. Tono
- R11.1 THE System SHALL usar `inactivo` y `cerrado` dentro de la app; "cementerio" y "lápida" quedan para la estética y el video.
- R11.2 THE System SHALL describir los vínculos entre intentos como "idea similar anterior", nunca como "copia".

---

## 6. Requerimientos no funcionales

| Área | Requerimiento |
|---|---|
| Evidencia | 0 afirmaciones sin fuente en la interfaz. Lo verifican las propiedades de PBT y un hook (sección 9) |
| Costo | Tope por análisis, por ejemplo USD 0,25 en llamadas al modelo de IA, medido y mostrado en la cobertura |
| Tiempo | Los primeros resultados en menos de 20 s; el análisis completo en menos de 2 min, mostrándose a medida que avanza |
| Caché | Respuestas de las fuentes guardadas hasta 7 días, con un tamaño máximo. Los análisis de la demo, precargados |
| Fuentes | Respetar los términos y límites de cada una: `User-Agent` identificable y menos de 1 solicitud por segundo a Wayback |
| Disponibilidad | La app gratis y accesible para los jueces hasta el 29 de enero de 2027 |
| Idioma | Interfaz y entrega en inglés. El español, después |
| Accesibilidad | Teclado completo, contraste AA, uso táctil |
| Privacidad | No guardar las ideas del usuario sin que lo pida. Sin rastreo de terceros |
| Licencia | Repo público en GitHub, licencia MIT o Apache-2.0 visible y `/.kiro` incluido en el repo |

---

## 7. Modelo de datos (borrador)

- **Query:** una idea o una dirección, con sus términos de búsqueda editados por el usuario y la fecha.
- **Attempt:** un par encontrado: nombre, dirección, fuentes donde apareció y por qué coincide.
- **Evidence:** fuente (dirección), fecha de captura, tipo (`snapshot`, `commit`, `post`, `announcement`) y extracto breve.
- **StatusClaim:** un intento, su estado, su rango de fechas y su evidencia (al menos una salvo en `desconocido`).
- **PageFacts:** los hechos extraídos de una página, con la captura de la que salen.
- **Opinion:** el texto interpretativo, marcado como tal, con la evidencia que lo sostiene.
- **Change:** un intento, el campo que cambió, la captura de antes, la de después y el texto anterior y nuevo.
- **Channel:** un intento, el tipo de canal, la fecha y la evidencia.
- **SignalSeries:** una fuente, un término y la serie de puntos en el tiempo.
- **Coverage:** fuentes revisadas, conteos, desconocidos y costo.

**Invariante central:** ninguna `StatusClaim`, `Change` ni `Channel` existe sin `Evidence`.

---

## 8. Fuentes de datos

| Fuente | Para qué | Acceso | Términos y límites | Estado |
|---|---|---|---|---|
| **Wayback Machine** (CDX y Availability) | Capturas, fecha de muerte, evolución de páginas | Público, sin clave | No hay una política numérica publicada. Bloquea con error 429 el tráfico masivo (aviso del 15 de septiembre de 2026, citado por terceros). Ir despacio y con caché | ✅ |
| **Hacker News** (API de Algolia) | Show HN, lanzamientos, reacciones, avisos de cierre | Público | Unas 10 000 solicitudes por hora por IP (de memoria; verificar) | ✅ |
| **GitHub REST** | Repos, último commit, estrellas, archivados | Token gratis | 5 000 solicitudes por hora con token | ✅ |
| **Vistas de Wikipedia** (Wikimedia REST) | Interés por un concepto desde 2015 | Público, con `User-Agent` | Normalizar por la caída de tráfico humano de 2025 | ✅ |
| **Product Hunt API v2** | Lanzamientos y votos | Token | **No se permite uso comercial por defecto.** Hay que escribir a hello@producthunt.com. Para un proyecto abierto sin cobro probablemente sirve, pero hay que confirmarlo | ⚠️ |
| **Bluesky** (AT Protocol) | Menciones desde 2023 | Público | Abierto | ✅ |
| **OpenAlex** | Publicaciones por año | Público | Gratis, se pide incluir un correo en las solicitudes | ✅ (para después) |
| **Common Crawl** | Descubrir dominios y páginas | Público | Términos de uso abiertos | ⚠️ pesado para el MVP |
| **Tranco** | Ranking de popularidad de dominios | Público | Pensado para investigación; verificar sus términos | ⚠️ |
| **iTunes Search API** | Apps: reseñas, fecha de lanzamiento | Público | Revisar sus términos antes de usarla | ⚠️ |
| Devpost | Proyectos de hackathon | — | **Sus términos prohíben extraer datos** y es el administrador del hackathon | ❌ |
| Web de Product Hunt, Reddit, X, TikTok | — | — | Prohíben extraer datos, o la API es cara o cerrada | ❌ |
| Google Trends | Búsquedas | API en alfa, con solicitud | La alternativa no oficial está prohibida por las reglas | ⚠️ pedir acceso, sin depender de ella |

---

## 9. Plan de uso de Kiro

**La historia para la entrega:** *la regla del producto es la regla del proceso.* Lo que la app exige (sin evidencia no se muestra), Kiro lo hace cumplir mientras se construye.

| Herramienta | Uso concreto |
|---|---|
| **Steering** (`.kiro/steering/`) | `product.md` (principios de la sección 1), `tech.md` (stack y límites de costo), `structure.md`, `evidence-rules.md` (modo `always`) y `tone.md` (modo `fileMatch` para los textos de la interfaz) |
| **Specs** | Una por bloque: `peer-discovery`, `status-evidence`, `page-facts`, `survivor-evolution`, `launch-channels`, `coverage`. Requerimientos de la sección 5 en EARS → diseño → tareas |
| **Property-based testing** (solo en el IDE) | Ver las propiedades al final de esta sección |
| **Hooks** (`.kiro/hooks/*.json`) | `PostFileSave`: tests del módulo tocado. `PreToolUse`: **bloquea solicitudes a dominios prohibidos** (devpost.com, la web de producthunt.com, reddit.com), así la regla de fuentes también se impone por código. `Stop`: PBT de evidencia más el control de costo |
| **Agentes personalizados** (`.kiro/agents/`) | `forensic` (busca evidencia de estado), `gravedigger` (confirma rangos de muerte en Wayback), `devils-advocate` (intenta refutar cada estado y cada canal; si lo logra, el dato baja a `desconocido`), `channel-cartographer` (canales de lanzamiento) |
| **MCP** | Servidores para Wayback (existe `mcp-wayback-machine` en npm; evaluarlo o escribir uno propio), Hacker News, GitHub y Wikipedia. Usarlos durante el desarrollo y también dentro de la app |
| **Power propio** | `evidence-ledger`: un *power* compartible (`plugin.json` + `skills/` + `mcp.json`) que empaqueta las reglas de evidencia y los MCP de fuentes, para que otros proyectos lo reutilicen |
| **Kiro Crew** | El agente de vigilancia semanal (R10), en un repo aparte, para el premio a la mejor app de Crew |
| **IDE, CLI y Web** | IDE para specs y PBT; CLI para los scripts de fuentes y los análisis de la demo; Web para revisar las specs en la nube. Documentar las diferencias, que las reglas piden |

**Propiedades para PBT:**
- Para todo análisis generado, toda `StatusClaim` distinta de `desconocido` tiene al menos una `Evidence` con fecha.
- Si hay menos de 8 casos conocidos, nunca se muestra un porcentaje.
- Quitar un par y volver a agregarlo deja el análisis igual.
- Para todo `Change`, la fecha de la captura anterior es menor que la de la posterior.
- La fecha de muerte estimada nunca es anterior a la última señal de vida.
- Ningún texto de la interfaz contiene "copia" ni "copied" aplicado a un intento.

> Pendiente de verificar en la documentación de Kiro: qué es exactamente una "Kiro Crew app" para el premio (la página de Crew no lo define) y en qué lenguajes funciona el PBT.

---

## 10. Arquitectura y servicios sugeridos

| Pieza | Opción recomendada | Alternativa | Por qué |
|---|---|---|---|
| Frontend | Vite + React + TypeScript | Next.js | Mismo stack que Sofer, ya conocido |
| Backend | **Cloudflare Workers** | AWS Lambda | El dominio de Sofer ya corre en Workers; barato y con caché integrado |
| Base de datos | **Cloudflare D1** (SQLite) | DynamoDB | Consultas indexadas con poca memoria, como en Sofer |
| Archivos (capturas) | Cloudflare R2 | S3 | Sin costo por salida de datos |
| Capturas de pantalla | Cloudflare Browser Rendering | Playwright en Lambda | Para mostrar el antes y el después de cada cambio |
| Modelo de IA | **Claude vía Amazon Bedrock** | API de Anthropic | Bedrock es de AWS, el patrocinador. Con tope de costo por análisis |
| Diferencias de texto | `diff-match-patch` o similar | — | Determinista: los cambios se detectan por código y la IA solo los resume |
| Gráficos | Visx o D3 | Chart.js | La línea de tiempo con lápidas necesita control fino |

**Regla de diseño:** todo lo que se puede decidir con código (estados, fechas, diferencias, conteos) se decide con código. La IA solo resume y clasifica, y su salida pasa por la regla de evidencia.

---

## 11. Plan de cinco semanas

| Semana | Fechas | Meta | Listo cuando |
|---|---|---|---|
| 0 | 30 oct – 1 nov | **Validación a mano** con soferbible.app y Biblicuentos. Pedir los créditos de Kiro | Unos 8 pares por caso, cambios claros en Wayback en 2 sobrevivientes y la tabla armada. Si no sale, replantear |
| 1 | 2 – 8 nov | Repo, steering, specs, hooks, MCP de Wayback y Hacker News | R3 y R4 funcionando en la CLI |
| 2 | 9 – 15 nov | Grupo de pares, estados, tasa base y PBT | R3 a R5 con propiedades en verde |
| 3 | 16 – 22 nov | Entrada por página, comparación y evolución de sobrevivientes | R2, R6 y R7 en la interfaz |
| 4 | 23 – 29 nov | Canales, cobertura, diseño, agente de Crew y despliegue | R8 a R10, app pública |
| 5 | 30 nov – 4 dic | Video, texto de la entrega (una sección por criterio), blog y post en redes | Entregado antes del 4 de diciembre a las 2:00 p. m., hora del Pacífico |

**Fechas fijas de las reglas:** pedir los créditos de Kiro antes del 1 de diciembre (mejor en la semana 0) y canjearlos antes del 4 de diciembre.

---

## 12. Riesgos

| Riesgo | Mitigación |
|---|---|
| No hay suficientes pares con evidencia | Se mide en la semana 0. Si falla, se reduce a la entrada por página con menos pares |
| Wayback limita o bloquea | Caché, menos de 1 solicitud por segundo y análisis de la demo precargados |
| La IA inventa estados o canales | Hooks y PBT de evidencia, más el agente abogado del diablo |
| Muestras chicas o correlaciones engañosas | R5.2 y lenguaje de observación |
| Product Hunt no autoriza su API | Prescindir de ella: Hacker News y GitHub cubren a builders |
| Costo de la IA durante el juicio, hasta enero | Tope por análisis, caché y límite diario |
| Competencia que salga en noviembre | Revisar la sección 3 en la semana 4 |

---

## 13. Lista de las reglas

- [ ] Todo el código, nuevo desde el 30 de octubre. Declarar cualquier trabajo previo (ideas de Sofer, sin su código)
- [ ] Repo público en GitHub con licencia visible y `/.kiro` fuera de `.gitignore`
- [ ] App funcionando y gratis para los jueces hasta el 29 de enero de 2027
- [ ] Video de menos de 3 minutos en YouTube, sin marcas ni música de terceros; nombres de startups solo como texto
- [ ] Todo en inglés
- [ ] Una categoría: **Frankenstein** (casos y controles + Wayback + GitHub + Hacker News + IA)
- [ ] Premios extra: Best Startup (Sofer, con LinkedIn y soferbible.app), Kiro Crew, Best Demo, blog y redes (con `#KiroweenHackathon26` al inicio)
- [ ] Explicación del uso de Kiro: IDE, CLI, Web y Crew; agentes; hooks; specs; steering; MCP; PBT; powers
- [ ] Solo fuentes de datos autorizadas (sección 8)

---

## 14. Sistema Agéntico Avanzado

### Arquitectura de Agentes

El sistema utiliza un **modelo agéntico multistep** como orquestador central, con agentes especializados para cada fase:

#### **Agente Central: `mvp-evaluator`**

Modelo agéntico completo (Claude via Bedrock) con capacidades:
- **Tool calling**: 8+ herramientas especializadas
- **Razonamiento multistep**: Puede iterar su análisis basándose en hallazgos
- **Modos de operación**: report (automático), coaching (conversacional), quick, deep

**Tools disponibles:**

```typescript
// Inspection Tools
screenshot-analyzer: Captura y analiza diseño visual de páginas
page-scraper: Extrae hechos estructurados (headline, CTA, precio, social proof)
pricing-detector: Analiza estrategia de pricing vs peers
social-proof-scanner: Detecta y valida elementos de credibilidad

// Discovery Tools
competitor-fetcher: Recupera análisis de pares (con caché)
wayback-timeline: Obtiene evolución histórica desde Wayback Machine

// Analysis Tools
survivor-pattern-analyzer: Identifica patrones en peers exitosos
gap-identifier: Detecta brechas entre tu producto y survivors

// Evidence Tools
evidence-validator: Valida calidad de evidencia (fuentes, fechas)
```

#### **Agentes Especializados (vía MCP)**

```
Phase 1: Discovery
├─ forensic: Busca evidencia de estado (vivo/muerto)
├─ gravedigger: Confirma rangos de muerte en Wayback
└─ peer-discovery: Encuentra intentos similares

Phase 2: Analysis
├─ market-context: Investiga ecosistema y eventos externos
├─ deep-autopsy: Extrae lecciones de post-mortems y commits
├─ survivor-pattern: Analiza qué tenían en común los exitosos
└─ devils-advocate: Intenta refutar cada claim (QA de evidencia)

Phase 3: Synthesis
├─ idea-amplifier: Genera sugerencias basadas en patrones
├─ playbook-generator: Crea manual de ejecución personalizado
├─ timing-oracle: Analiza si idea está temprana/a tiempo/tarde
└─ channel-cartographer: Mapea canales de lanzamiento efectivos
```

### Modos de Operación

```typescript
type AnalysisMode = 
  | "report"    // Análisis completo automático (10-15 min, $0.25-0.50)
  | "coaching"  // Conversacional e iterativo (5-20 min, variable)
  | "quick"     // Solo facts + base rate (3-5 min, $0.10)
  | "deep"      // Report + hypothesis testing (15-25 min, $0.75)
```

#### **Report Mode Flow:**
1. Inspection → 2. Peer Discovery → 3. Historical Analysis → 4. Comparative Analysis → 5. Synthesis

#### **Coaching Mode Flow:**
```
1. Quick page inspection
2. Ask user main concern
3. Execute specific tools based on response
4. Present findings with evidence
5. Iterate based on user questions (max 5-10 turns)
6. Generate summary
```

---

## 15. Sistema de Vertical Packs (Framework Expandible)

### Concepto: "Graveyard-as-a-Service"

El sistema puede analizar **cualquier producto/concepto con lifecycle documentado**, no solo software. Cada "vertical" es un paquete que define:

```typescript
interface VerticalPack {
  id: string;
  name: string;
  attemptDefinition: {
    what: string;           // "A gaming console", "An EV model"
    lifespan: { min, max }; // años típicos
    successMetrics: string[];
  };
  dataSources: DataSource[];     // Fuentes específicas de la industria
  statusStates: StatusStates;     // Estados específicos
  agents: AgentConfigs;           // Agentes especializados
  ui: UICustomization;            // Terminología y visualizaciones
}
```

### Verticals Implementados

#### **1. Software/Startups** (Default)
- **Fuentes:** Wayback, Hacker News, GitHub, Product Hunt
- **Métricas:** users, revenue, github_stars, funding
- **Estados:** active, shut_down, acquired, pivoted, open_sourced

#### **2. Gaming Consoles**
- **Fuentes:** Wikipedia, VGChartz, IGN, retail APIs
- **Métricas:** units_sold, exclusive_titles, market_share
- **Estados:** in_production, discontinued, limited_edition, revision
- **Agentes custom:** Analiza launch lineup, price drops timeline, exclusive strategy

#### **3. Mobile Phones**
- **Fuentes:** GSMArena, StatCounter, manufacturer sites
- **Métricas:** units_shipped, os_update_support, secondary_market_value
- **Estados:** in_production, discontinued, carrier_exclusive

#### **4. Electric Vehicles**
- **Fuentes:** EV Database, NHTSA (recalls), EPA (range)
- **Métricas:** units_sold, range, charging_network, recalls
- **Estados:** in_production, discontinued, recall_status, vaporware

#### **5. Open Source Projects**
- **Fuentes:** GitHub, npm, PyPI, Libraries.io
- **Métricas:** stars, forks, downloads, contributors
- **Estados:** actively_maintained, archived, looking_for_maintainer

### Extensibilidad

Cada vertical se implementa como un módulo independiente:

```
/src/verticals/
  ├─ software/
  │   ├─ config.ts
  │   ├─ agents/
  │   └─ sources/
  ├─ gaming-consoles/
  ├─ mobile-phones/
  ├─ electric-vehicles/
  └─ open-source/
```

**Pitch para el hackathon:** "No es solo una herramienta, es un **framework** para analizar el lifecycle de cualquier producto en cualquier industria basándose en evidencia histórica."

---

## 16. MCP Servers para UI/UX

### Servidores MCP Necesarios

```json
{
  "mcpServers": {
    "puppeteer-screenshots": {
      "command": "npx",
      "args": ["-y", "@executeautomation/mcp-server-puppeteer"]
    },
    "figma": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-figma"],
      "env": {
        "FIGMA_API_KEY": "${FIGMA_API_KEY}"
      }
    },
    "wayback": {
      "command": "npx",
      "args": ["-y", "mcp-wayback-machine"]
    },
    "hackernews": {
      "command": "npx",
      "args": ["-y", "@amithraravi/mcp-server-hackernews"]
    },
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": {
        "GITHUB_TOKEN": "${GITHUB_TOKEN}"
      }
    }
  }
}
```

### Uso de Puppeteer MCP para Screenshots

El agente `mvp-evaluator` puede ejecutar:
```typescript
// Via MCP tool calling
await mcp.puppeteer.screenshot({
  url: "https://soferbible.app",
  viewport: { width: 1920, height: 1080 },
  fullPage: true
});

// Comparar con snapshot de Wayback
await mcp.wayback.getSnapshot({
  url: "https://soferbible.app",
  timestamp: "20230615"
});
```

### Uso de Figma MCP para Mocks

Durante el desarrollo, el agente puede:
1. Leer diseños de Figma como referencia
2. Generar componentes React basados en los diseños
3. Validar que implementación coincida con diseño

---

## 17. Requerimientos Funcionales Adicionales

### R12. Evaluación de MVP
- R12.1 WHEN el usuario envía una URL, THE mvp-evaluator agent SHALL inspect la página usando screenshot-analyzer, page-scraper, pricing-detector y social-proof-scanner
- R12.2 THE mvp-evaluator SHALL operate en modo multistep, pudiendo ejecutar tools secuencialmente basándose en hallazgos previos
- R12.3 THE System SHALL extract y mostrar facts separados de opinions, con cada opinion respaldada por facts
- R12.4 THE mvp-evaluator SHALL compare los facts del usuario contra survivor facts usando gap-identifier tool

### R13. Modos de Análisis
- R13.1 THE System SHALL ofrecer 4 modos: quick, report, deep y coaching
- R13.2 WHEN modo = coaching, THE System SHALL engage conversacionalmente, haciendo máximo max_coaching_turns preguntas iterativas
- R13.3 WHEN modo = report, THE System SHALL ejecutar análisis completo automáticamente
- R13.4 THE System SHALL mostrar el costo estimado y duración antes de iniciar cada análisis

### R14. Settings Personalizables
- R14.1 THE System SHALL permitir al usuario configurar: preferred_mode, report_depth, focus_on areas, min_evidence_quality, max_cost_per_analysis
- R14.2 WHEN show_speculative_insights = true, THE System SHALL marcar claramente insights especulativos con indicador 🔮
- R14.3 THE System SHALL validar que max_cost_per_analysis >= costo mínimo del modo seleccionado

### R15. Visualizaciones Innovadoras
- R15.1 THE System SHALL ofrecer una vista "3D Graveyard" navegable usando Three.js/React-Three-Fiber
- R15.2 THE System SHALL mostrar cambios de survivors usando before/after slider interactivo con screenshots de Wayback
- R15.3 THE System SHALL implementar evidence strength indicator (💎💎💎 strong, 💎💎 moderate, 💎 weak, 🔮 speculative)
- R15.4 THE System SHALL usar Puppeteer MCP para capturar screenshots en tiempo real

### R16. Coaching Conversacional
- R16.1 WHEN modo = coaching, THE mvp-evaluator SHALL iniciar con quick inspection y preguntar por la mayor preocupación del usuario
- R16.2 THE mvp-evaluator SHALL ejecutar tools específicos basándose en la respuesta del usuario
- R16.3 THE System SHALL mostrar evidencia en un "Evidence Canvas" simultáneamente con el chat
- R16.4 THE mvp-evaluator SHALL poder iterar hasta max_coaching_turns veces o hasta que usuario finalice

### R17. Aplicación Multiplataforma
- R17.1 THE System SHALL implementar web app como plataforma primaria (Vite + React + Three.js)
- R17.2 THE System SHALL ofrecer desktop app usando Tauri con caché local de snapshots
- R17.3 THE desktop app SHALL incluir "Surveillance Dashboard" que muestra alerts de ideas vigiladas
- R17.4 THE desktop app SHALL permitir análisis paralelos de múltiples ideas

### R18. Vertical Packs
- R18.1 THE System SHALL implementar arquitectura de vertical packs donde cada industria es un módulo independiente
- R18.2 THE System SHALL lanzar con 2 verticals: Software (completo) y Gaming Consoles (demo)
- R18.3 WHEN se selecciona un vertical, THE System SHALL adaptar terminología, fuentes de datos y agentes especializados
- R18.4 THE System SHALL permitir crear nuevos verticals mediante configuración JSON sin cambiar código core

---

## 18. Preguntas Abiertas

1. ¿Participas solo o en equipo (máximo 3 personas)?
2. ¿Te inscribiste en Kiroween 2025? Eso habilita el premio Ghost of Kiroween Past, de USD 2 000.
3. ¿Despliegue en Cloudflare, que ya conoces, o en AWS, que es el patrocinador?
4. ¿Escribir a Product Hunt para pedir permiso de usar su API?
5. ¿Nombre definitivo? (Idea Graveyard, Prior Life, Necropsy)
6. **NUEVO:** ¿Qué vertical demostrar además de Software? (Gaming Consoles tiene datos ricos y es visual)

---

## Fuentes

- [Reglas oficiales de Kiroween 2026](https://kiroween.devpost.com/rules), leídas el 30 de octubre de 2026
- Documentación de Kiro: [agentes personalizados](https://kiro.dev/docs/custom-agents/), [powers](https://kiro.dev/docs/powers/), [PBT y corrección](https://kiro.dev/docs/specs/correctness/), [hooks](https://kiro.dev/docs/hooks/), [Crew](https://kiro.dev/docs/crew/)
- [Kiro: specs, PBT y Crew (developertoolkit.ai)](https://developertoolkit.ai/en/comparison/kiro/)
- [Startups.RIP (Feedbagel)](https://feedbagel.com/post/startupsrip-ai-generated-post-mortems-and-rebuild-playbooks-for-1700-failed-yc-s) · [Startups.RIP en Product Hunt (hunted.space)](https://hunted.space/product/startups-rip)
- [Loot Drop (Korben)](https://korben.info/en/loot-drop-startup-graveyard.html) · [IdeaProof, metodología](https://ideaproof.io/startup-failure-database/methodology) · [VCBacked Startup Graveyard](https://www.vcbacked.co/blog/startup-graveyard-report)
- [Seguimiento de historia de sitios con Wayback (Apify)](https://apify.com/ryanclinton/wayback-machine-search) · [Alternativas a Wayback (Visualping)](https://visualping.io/blog/best-wayback-machine-alternatives)
- [Product Hunt API v2](https://www.producthunt.com/v2/docs) · [Wayback APIs (Internet Archive)](https://archive.org/help/wayback_api.php) · [mcp-wayback-machine (npm)](https://npmjs.com/package/mcp-wayback-machine) · [Límites de Wayback en 2026 (blog)](https://www.kunalganglani.com/blog/wayback-machine-rate-limiting-mini-wayback.md)
