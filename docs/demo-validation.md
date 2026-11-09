# Validación de las demos (tarea 0.8)

7 de noviembre de 2026 · Script: `scripts/validation/validate_cases.py` · Resultados por caso: `scripts/validation/out/<caso>.json`

**Pregunta:** ¿Show HN, GitHub y App Store dan al menos 8 pares relevantes con estado probado por caso, aplicando la regla R4.3 tal cual?

**Respuesta corta:** sí en los 3 casos iniciales y en el caso 4 (§3b), agregado después. La regla de estado funciona, pero la validación encontró 6 problemas que hay que corregir en los requerimientos antes de F1a (sección 3). El caso de la Biblia tiene pocos cerrados relevantes y no sirve como "cementerio" en el video.

---

## 1. Método

1. Por caso, 4 términos, cada uno buscado por separado (R3.1a) en Show HN (Algolia, solo posts con URL), en GitHub (repos por estrellas) y, en los casos móviles, en la iTunes Search API.
2. Agrupación por producto: host sin `www.`/`app.`, un repo de GitHub sin sitio cuenta como su propio par, y una app por id.
3. Se descartan dominios prohibidos y URLs que no son productos (YouTube, Medium, App Store como enlace, etc.).
4. Hasta 40 sitios y repos y hasta 20 apps por caso. Para cada sitio: DNS sobre HTTPS, una solicitud HTTP de hoy y Wayback CDX (`statuscode:200`, `collapse=digest`).
5. Regla R4.3 en código, con dos ajustes que salieron de esta validación (sección 3, puntos 1 y 2).
6. Para 5 activos por caso: intento de leer precios en `/pricing` o en el enlace "pricing" de la home (R22).
7. Revisé a mano 4 cierres (bedtimefable.ai, doggobo.com, pingr.io, nines.ws) con `curl`: los 4 coinciden.

La relevancia de cada par (si de verdad es "la misma idea") la juzgué leyendo los títulos. Es **opinión mía**, no un dato medido.

## 2. Resultados

| Caso | Pares encontrados | Revisados | Activos | Inactivos | Cerrados | Desconocidos | Relevantes (opinión) | Cerrados relevantes (opinión) | ≥ 8 con estado |
|---|---|---|---|---|---|---|---|---|---|
| AI bedtime stories for kids | 273 | 40 sitios y repos + 20 apps | 16 + 19 apps | 2 + 1 app | 11 | 11 | ~32 de 40 sitios · ~11 de 20 apps | ~9 | ✅ |
| Bible study app | 201 | 40 + 20 apps | 28 + 20 apps | 2 | 3 | 7 | ~32 de 40 · 20 de 20 apps | ~1 | ✅ |
| Uptime monitoring for developers | 215 | 40 | 16 | 5 | 14 | 5 | ~37 de 40 | 14 | ✅ |

Ejemplos de evidencia real:
- `bedtimefable.ai`: el DNS responde NXDOMAIN hoy y la última captura 200 es del 16 de abril de 2026 → `closed`, entre abril y noviembre de 2026.
- `fyipe.com`: redirige a `hugedomains.com` → `closed` (dominio en venta).
- `storybooks.app`: responde y tiene cambios en Wayback en 2026 → `active`. Precio leído: "$4.99 / mo".

**Precios (R22):** se leyeron precios en 6 de los 15 activos probados. Los 9 restantes no tienen `/pricing`, lo cargan con JavaScript o no son el producto correcto (3 de los 15 eran pares irrelevantes: winebible.club, un libro en Gumroad y vect.pro). El patrón también recogió ruido ("$1,00").

**Términos:** Show HN da entre 6 y 387 resultados por término. "status page" (387) pasa el umbral de 200 de R1.3, así que la advertencia de "idea muy amplia" saltaría en ese caso.

## 3. Problemas encontrados y ajustes

| # | Problema | Evidencia | Ajuste | Dónde |
|---|---|---|---|---|
| 1 | Agrupar por dominio registrable junta productos distintos | `bedtime-ai.nokk.io` se revisaba como `nokk.io` y salía `unknown`; con el host sale `closed` | Agrupar por host sin `www.`, `app.` y `m.`. Lista de dominios multiusuario (`vercel.app`, `github.io`, `js.org`, `lovable.app`, `gumroad.com`, `streamlit.app`…) donde el subdominio es el producto | R3.2 ✏️ |
| 2 | Redirigir a una tienda de dominios no es "otro dominio" | 5 casos: fyipe.com, commonplaceapp.com, servitor.io, checkify.io, checkthe.website → hugedomains, atom.com, expireddomains | Redirección a un mercado de dominios = `closed` si la última captura viva tiene más de 90 días | R4.3 ✏️ |
| 3 | La App Store solo lista apps vivas | 59 de 60 apps salieron `active`. Las apps retiradas no aparecen en la búsqueda | Las apps encontradas por búsqueda entran al benchmark (R22), pero **no a la tasa base**. Una app solo cuenta como cerrada si la conocimos por otra fuente (por ejemplo, un Show HN que enlaza a la App Store) y ya no aparece en `lookup` | R5.4, R20 ✏️ |
| 4 | Wayback rechaza conexiones con ráfagas | En la segunda corrida, 31 de 160 consultas fallaron con "Connection refused" y 5 cierres se volvieron `unknown` | Caché obligatorio antes del primer análisis en vivo, 1,5 s entre solicitudes, un reintento con espera, y la cobertura dice cuántos pares quedaron sin revisar. Con caché, la tercera corrida no tuvo rechazos | NF-Fuentes, R9.2 ✏️ |
| 5 | Los pares irrelevantes contaminan el benchmark | "Bible" como metáfora: "Prompt Engineering Bible", "Wine Bible". Apps de meditación en el caso de cuentos. Repos de "story bible" para novelistas (§3b) | **Decisión A del 7 nov:** relevancia con IA en F1 como opinión 🔮, solo los `same idea` entran al benchmark y a la tasa base, con respaldo de 2 términos sin IA | R3.6–R3.8 ✏️ |
| 6 | Leer precios con patrones no alcanza | 6 de 15 | Ya está previsto: extracción con IA (R13) y captura de Wayback como respaldo. Agregar que un precio sin moneda ni periodo no cuenta | R22.1 ✏️ |

✏️ = aplicado en REQUIREMENTS v0.4.

Otros detalles del script que no afectan a los requerimientos: la búsqueda de GitHub devuelve JSON de más de 400 KB (había que leerla completa) y `check_archive_status` del MCP de Wayback falla (ver MCP_SETUP §3).

## 3b. Caso 4: app de Biblia infantil (Biblicuentos)

Términos: "bible stories", "children bible", "kids bible", "bible stories kids app".

- **Show HN casi no tiene nada:** 3, 2, 3 y 0 resultados. Este nicho no se lanza en Hacker News.
- **GitHub trae mucho ruido:** "story bible" es un término de escritores de ficción, así que más de la mitad de los 40 repos son herramientas para novelistas (opinión, por los títulos).
- **La App Store es la fuente real:** ~17 de 20 apps son relevantes (opinión). Todas son gratis (`price: 0`). Hay señales de visibilidad claras: Superbook Kids Bible con 18 350 reseñas (4,8), Bible App for Kids con 9 527 (4,7) y Bible Bff con 14 818 (4,8).
- **Estados:** 44 activos, 10 inactivos, 1 cerrado y 5 desconocidos. Casi no hay cementerio, porque la App Store solo lista apps vivas (§3, punto 3).

**Consecuencias:**
- Esta demo sirve para el **benchmark y el playbook**, no para el cementerio.
- La relevancia con IA (decisión A) es imprescindible: sin ella, el benchmark mezclaría apps de la Biblia para niños con herramientas para novelistas.
- La iTunes Search API no da los precios de las compras dentro de la app. Medición del 8 nov sobre 70 apps del nicho: la descripción trae precios en 13 (por ejemplo, Dwell: "$14.99", "$59.99"); el sitio del desarrollador (`sellerUrl`, presente en 56) dio precios en 10 de 53 solo con patrones (WindowSeat: "$9.99/mo", Faithful Kids: "$97 /year"). Hay ruido que necesita al modelo: subsplash.com es una plataforma, no la app. Decisión: búsqueda en cadena, R22.1b. Las páginas de `apps.apple.com` quedan fuera por los términos de Apple (R22.1c).

## 4. Recomendación para las demos y el video

| Caso | Mejor para | Por qué |
|---|---|---|
| **Uptime monitoring** | El cementerio y los fantasmas | 14 cerrados relevantes con evidencia clara, 4 de ellos con el dominio en venta. Es un mercado que los jueces técnicos conocen |
| **AI bedtime stories** | El playbook | Mezcla equilibrada (16 activos, 11 cerrados) y precios legibles en 3 de 5 activos |
| **App de Biblicuentos en desarrollo** (self-reported) | "Your product" y playbook | Decisión del 7 nov. Pares de la App Store con visibilidad clara (§3b). Sin cementerio |
| **Plausible Analytics** (por URL, otra industria) | Cómo se ve un sobreviviente | 2 855 versiones de su home en Wayback desde jul 2019 (CDX con `collapse=digest`), repo con 29 796 estrellas, precios en la home ($9, $14, $19). `plausible.io/pricing` da 404: el precio está en `/#pricing`, así que el adaptador de páginas debe buscar precios también en la home. "privacy analytics" da 397 resultados en Show HN (pasa el umbral de R1.3) |
| ~~Bible study / soferbible.app~~ | — | Descartado: ~1 cerrado relevante y sin capturas en Wayback |

Siguiente paso del roadmap: F1a (specs `evidence-core` y `peer-discovery`). Las respuestas grabadas en `scripts/validation/out/raw/` sirven de base para los fixtures de los adaptadores (tarea 1.6), copiando solo las que se usen.

## 5. Corrida con el código de producción (8 nov, tarea 1.6a)

`npm run dig` con páginas, App Store y cadena de precios (solo patrones, sin IA todavía):

| Caso | Precios encontrados | Ejemplos (fuente) |
|---|---|---|
| AI bedtime stories | 6 de 12 sitios activos, 0 de 1 app | storybooks.app $4.99/mo (enlace de precios), storybee.app $7/mo, trydreamtime.com £7/mo (home), oscarstories.com $4.08/mo (`/pricing`) |
| Biblia infantil | 0 de 4 sitios, 2 de 12 apps | Minno $10.99/mo y Bible Quiz $2.99/week (descripción de la App Store) |

La corrida encontró 4 errores de lectura de precios que ahora tienen su test con la frase real: código de moneda antes del periodo ("$4.95 USD/month"), decimales con espacios ("£ 9 . 99"), créditos por unidad que se tomaban como plan ("$0.50 / story") y dinero dentro de un cuento que se tomaba como precio ("ended up with $16").

En la Biblia infantil, las apps más grandes (Bible App for Kids, Superbook, YouVersion) son gratis de verdad, sin precio que encontrar. El resto necesita el paso con IA (R22.1b.4, tarea 1.6b). La tasa base de ese caso ("7 de 30 activos") está contaminada por repos de novelistas: depende de la relevancia con IA (tarea 1.6f).

## 6. Con IA (Workers AI, 8 nov, tareas 1.6b y 1.6f)

Caso Biblia infantil, mismos términos, con y sin IA:

| | Sin IA (regla de 2 términos) | Con IA (`gemma-4-26b`) |
|---|---|---|
| Tasa base | "Too few cases to conclude: 5 attempts" | "Of 14 attempts with a known status, 5 are still active" |
| Pares fuera de la misma idea | 35 (todo lo que coincide en 1 término) | 22 adjacent + 8 unrelated, cada uno con motivo |
| Ejemplos de `unrelated` | — | "Narrative development assistant for fiction writers", "Bible inspired clothing", "Search tool for ancient Tamil scripture" |
| Costo | 0 | 189 neurons (USD 0,0021); el plan gratuito da 10 000 por día |
| Tiempo | 33 s | 106 s |

**Hallazgo técnico:** Gemma 4 razona antes de responder. Con 60 pares gastó los 5 100 tokens de salida pensando, tardó 144 s y devolvió una respuesta vacía. Con `enable_thinking: false` (documentación de Workers AI) tarda 31 s, cuesta 71 neurons y devuelve JSON válido.

**Precios:** de 14 apps y sitios activos de la misma idea, ninguno publica precio en su descripción ni en su web; el paso con IA tampoco encontró ninguno, y no rechazó ninguno inventado. Las dos apps con precio de la corrida anterior (Minno, videos; Bible Quiz, trivia) quedaron como `adjacent`. Es un dato para el benchmark de Biblicuentos: "0 of 14 active kids Bible apps publish a price; 4 mention in-app purchases".

**Pendiente:** 106 s está dentro de los 2 minutos de R6, pero la relevancia tarda 30 s de una vez; en la UI conviene mostrar los pares antes de que llegue.

## 7. Hechos de página (8 nov, tarea 1.6c)

AI bedtime stories con IA: 9 activos de la misma idea (8 sitios y 1 app).

| Hecho | Con dato | Ejemplo (cita de la página) |
|---|---|---|
| Promesa | 9 de 9 | storybooks.app: "Turn your child into a remarkable reader with personalized stories" |
| Público (🔮 opinión) | 6 de 9 | storybee.app: "Parents of children aged …" |
| CTA | 7 de 9 | storybooks.app: "Try Free for 7 Days" · fantasaur.com: "Create a story" |
| Prueba social | 4 de 9 | oscarstories.com: testimonials, logos, user counts |
| Precio | 5 de 8 sitios | storybooks $4.99/mo, fantasaur $4.95/mo con prueba gratis, storybee $7/mo, oscarstories $4.08/mo, dreamtime £7/mo |

Se rechazó 1 hecho de la IA porque su cita no estaba en la página. Costo total de IA del análisis: 166 neurons (USD 0,0018). Tiempo: 156 s; Wayback respondió lento esta vez (algunos pares tardaron más de un minuto), así que pasó los 2 minutos de R6.

## 8. Benchmark y playbook (8 nov, tareas 1.6d y 1.6e)

AI bedtime stories, sin producto del usuario (playbook de lanzamiento):

| Rasgo | Activos | Cerrados o inactivos |
|---|---|---|
| Precio público | 5 de 9 | sin datos |
| Entrada gratis (plan gratis, freemium o prueba) | 3 de 5 | sin datos |
| Prueba gratis | 3 de 9 | sin datos |
| Prueba social | 3 de 9 | sin datos |
| Botón que invita a probar gratis | 1 de 7 | sin datos |
| Lanzado en Show HN | 8 de 10 | 6 de 8 |
| 10 o más puntos en HN | 2 de 8 | 0 de 6 |

Precio de entrada: mediana USD 4.97 al mes (de 4.08 a 7, 4 pares).

Playbook generado: 1) "3 of 5 active peers offer a free way in", 2) "5 of 9 active peers show a price on their site or store listing", cada una con sus pares de respaldo enlazados.

**Sesgo detectado:** la primera versión recomendaba "Consider launching on Show HN" porque 8 de 10 activos se lanzaron ahí. Pero los pares se encuentran buscando en Show HN, así que es circular. Se quitó del playbook (R22.5a) y queda solo como descripción.

**Pendiente:** los cerrados no tienen precios ni hechos (solo se leen las páginas de los activos), así que el contraste activos contra cerrados solo existe para el canal y los puntos en HN. Leer la última captura de Wayback de los cerrados (R22.3) queda para después.
