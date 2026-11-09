# ¿Podemos hacer algo como AppKittie, o mejor?

9 de noviembre de 2026 · Documento interno

## 1. Qué es AppKittie

| Aspecto | Lo que ofrece | Fuente |
|---|---|---|
| Datos | Ingresos y descargas estimados de millones de apps iOS y Android | [appkittie-reviews.com](https://appkittie-reviews.com/) |
| Crecimiento | "Growth windows", estimaciones actualizadas a diario | [GitHub AppKittie](https://github.com/AppKittie/aso-mcp-skills) |
| Anuncios | Creativos de Meta y Apple Search Ads, creadores de TikTok e Instagram | [appkittie-reviews.com](https://appkittie-reviews.com/) |
| ASO | Palabras clave en las que rankea cada app | ídem |
| Otros | Pantallas de onboarding, reseñas por API, servidor MCP para agentes | [Apify](https://apify.com/appkittie/appkittie-reviews), [GitHub](https://github.com/AppKittie/aso-mcp-skills) |
| Precio | Pago, con prueba de 3 días | [Creators Toolbox](https://creatorstoolbox.com/tools/appkittie) |
| Uso típico | Buscar apps que ya ganan y copiarlas ("clone them 1:1") | [bswen](https://docs.bswen.com/blog/2026-03-26-profitable-apps-to-clone/) |

No encontré su metodología publicada. En la industria, las estimaciones de descargas e ingresos salen de modelos entrenados con datos de apps que comparten sus cifras, más señales públicas como los rankings de categoría y de ingresos ([AppTweak](https://www.apptweak.com/en/aso-blog/app-download-revenue-estimates), [Apptopia](https://help.apptopia.com/knowledge/how-do-you-calculate-your-downloads-and-revenue-estimates)).

## 2. Lo que no podemos copiar, y por qué

- **Estimaciones de descargas e ingresos.** Sin datos de apps que compartan sus cifras, no se pueden calibrar. La regla "descargas = calificaciones × N" varía demasiado según la fuente. Las respuestas públicas van de 20 a 1.000 descargas por calificación ([Quora](https://www.quora.com/Is-there-any-reasonable-way-to-guess-how-many-downloads-an-iOS-app-has-in-iTunes)), así que da números sin respaldo. Choca con "sin evidencia, no se muestra".
- **Anuncios fuera de la UE.** La API del Meta Ad Library es gratis, pero fuera de la UE y el Reino Unido solo devuelve anuncios políticos o de temas sociales ([adspo](https://adspo.co/blog/meta-ad-library-api), [gethookd](https://www.gethookd.ai/learn/how-to-use-meta-ad-library-api-access-token-generation-documentation/)). Para MX o EE. UU. vuelve vacía. Apple Search Ads no publica datos de competidores.
- **Google Play.** No tiene API pública de búsqueda y su web está bloqueada por nuestro hook.

## 3. Lo que sí podemos hacer gratis, con fuentes permitidas

Todo está en `itunes.apple.com`, el mismo host que ya usamos y que permite el hook. Lo probé hoy:

| Señal | Fuente (probada el 9 nov 2026) | Qué da | Tipo |
|---|---|---|---|
| Rankings por género y país | `itunes.apple.com/{cc}/rss/topgrossingapplications/genre={id}/json`, también `topfree` y `toppaid` | Top grossing en Book (US) hoy: Audible, GoodNovel, Shonen Jump, AnyStories, **Scroll The Bible** | Hecho con fecha |
| Rankings globales | `rss.marketingtools.apple.com/api/v2/{cc}/apps/top-free/{n}/apps.json` (generador oficial de Apple, [Performance Partners](https://performance-partners.apple.com/tools)) | Top free y top paid | Hecho con fecha |
| Ficha | `itunes.apple.com/lookup` | Calificaciones, versión, fecha de versión, idiomas, edad, 8 capturas de pantalla | Hecho |
| Reseñas | RSS `customerreviews`, páginas 1 a 10 (la 11 da 400) | Hasta 500 reseñas por app y tienda, con estrellas, versión y fecha | Hecho (lo que escribe el usuario) |
| Orden en búsqueda | Search API, posición de cada app por frase y tienda | "En MX, 'biblia para niños': Superbook #2" | Hecho (orden de la API, no necesariamente igual al de la tienda) |
| Visión | Workers AI; Gemma 4 acepta imágenes ([changelog](https://developers.cloudflare.com/changelog/product-group/ai/index.md)) | Leer el paywall o los planes que muestran las capturas | 🔮 salvo que el precio aparezca también en texto |

### Cómo se convierten en las señales de AppKittie, sin estimar

| AppKittie | Nuestra versión | Ventaja |
|---|---|---|
| Ingresos estimados | **Escalera de evidencia de ingresos**: aparece en top grossing de su género y país (fecha), lista precios de suscripción (cita), sus reseñas hablan de cobros (conteo) | Cada escalón tiene fuente; nada inventado |
| Descargas estimadas | **Velocidad de calificaciones**: diferencia entre dos `lookup` con fecha ("+812 calificaciones en US en 7 días") | Es un conteo, no un modelo; se lee como "visibilidad" |
| Growth windows | **Historial de rankings**: entrada y salida del top 100 por género y país | Fechas exactas |
| Keywords | **Posición por frase y tienda** en la Search API, con fecha | Ya lo calculamos sin guardarlo |
| Onboarding | **Capturas + visión**, marcado 🔮 | Barato; sin descargar la app |
| Reseñas | Ya hecho; se puede escalar a 500 por tienda y cruzar con la versión ("las quejas de pago subieron desde la 1.32") | Lo que AppKittie vende por API |
| Solo ganadores | **También los muertos**: un `lookup` periódico de cada id visto detecta la fecha en que una app deja de estar listada | **Nadie más lo muestra**; es nuestra identidad |

## 4. "O mejor": lo que AppKittie no hace

1. **El cementerio de apps.** AppKittie muestra lo que gana hoy, lo que lleva a imitar a los sobrevivientes sin ver a los que murieron haciendo lo mismo. Con un `lookup` semanal guardado, podemos fechar cada retiro de la tienda y comparar vivos contra muertos en apps, no solo en webs. Es el mismo método de caso-control del producto.
2. **Evidencia en vez de estimación.** Cada número enlaza a su fuente y su fecha.
3. **Del dato a la acción.** AppKittie da tableros; nosotros damos acciones sugeridas con prueba barata y medida, como las que ya salen de las reseñas.
4. **Gratis y abierto**, con un servidor MCP para agentes (fase 2) que solo devuelve hechos citados.

## 5. Cómo construirlo dentro de nuestros límites

Un snapshot periódico **acotado**:
- solo para los nichos que alguien guardó (watchlist, fase 2 / Crew);
- con un tope, por ejemplo 20 nichos de 40 apps;
- sin "rastrear todo".

Así respeta la regla de producto "sin procesos de fondo sin límite".

| Pieza | Plan gratis | Cálculo |
|---|---|---|
| Cron Trigger semanal | hasta 15 min de CPU por invocación de cron ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/index.md)) | 800 apps en lotes de 100 por `lookup`: 8 llamadas por tienda |
| D1 para series de tiempo | 100.000 filas escritas por día, 5 GB ([D1 pricing](https://developers.cloudflare.com:8443/d1/platform/pricing/)) | 800 apps × 4 tiendas = 3.200 filas por semana |
| KV, solo caché | 1.000 escrituras por día en el plan gratis ([blog de Cloudflare](https://blog.cloudflare.com:2087/ja-jp/workers-kv-free-tier)) | No sirve para series; D1 sí |
| Rankings | 1 llamada por género y país | 10 géneros × 4 países × 3 listas = 120 por semana |
| Reseñas | 10 páginas por app y tienda, pausadas | Solo para las 10 primeras de cada nicho |

Tablas mínimas: `app_snapshot(app_id, store, date, ratings, rating, version, version_date, listed)`, `chart_snapshot(store, genre, list, date, rank, app_id)` y `review(app_id, store, id, date, stars, version, text)`.

## 6. Orden propuesto

| # | Pieza | Esfuerzo | Depende de |
|---|---|---|---|
| 1 | Posición por frase y tienda (ya la tenemos al buscar; solo hay que guardarla y mostrarla) | S | — |
| 2 | Rankings del género en la consulta en vivo (top grossing y top free del género de las apps del nicho) | S | — |
| 3 | Reseñas: hasta 5 páginas, quejas por versión | S | — |
| 4 | Capturas + visión para leer el paywall 🔮 | M | — |
| 5 | D1 + cron semanal para la watchlist: velocidad de calificaciones, retiros con fecha, historial de rankings | M | Fase 2 (watchlist) |
| 6 | Cementerio de apps: caso-control de apps retiradas contra vivas | M | 5, con algunas semanas de datos |

Los pasos 1 a 3 se pueden hacer en este ciclo de F1 sin infraestructura nueva. Los pasos 5 y 6 son el "mejor que AppKittie", pero necesitan acumular datos. Conviene encender el cron cuanto antes (con algunas semanas antes del 4 de diciembre ya hay historia), aunque la UI llegue después.

## 7. Decisiones que necesito

1. ¿Encendemos ya el snapshot semanal acotado en D1? Se adelanta parte de la fase 2.
2. ¿La visión sobre capturas entra en F1, marcada 🔮, o se queda para después?
