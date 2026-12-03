# Revisión crítica: análisis de Biblicuentos

9 de noviembre de 2026 · Documento interno

Revisa lo que Idea Graveyard entregó para "Bible stories for kids" (con el pitch deck de Biblicuentos) y lo compara con el nicho real en la App Store.

- **Hechos** con fuente: iTunes Search API, `lookup` y el RSS de reseñas de iTunes, consultados el 9 de noviembre de 2026.
- **Opiniones** marcadas con 🔮.

Datos crudos:
- `public/demo/bible-stories-kids.json` (la misma corrida, hecha desde la CLI). Removed on Nov 13, 2026 in favor of `public/demo/biblicuentos.json`; the reviewed run is in git history (commit 32652348).
- Scripts en `/tmp/niche-*.mjs` (no versionados).

---

## 1. Resumen

1. **La herramienta buscó en el lugar equivocado.** De 60 productos encontrados, quedaron 3 en la tasa base, y el que más pesa no es una app para niños. Ninguna de las **71 apps de Biblia para niños** que existen en la App Store entró en el análisis.
2. **El nicho existe y está concentrado.**
   - Dos apps gratuitas, financiadas por ministerios, tienen el 76 % de las calificaciones en EE. UU.: Superbook (CBN) y Bible App for Kids (Life.Church).
   - 33 apps nuevas salieron en 2025 y 2026; solo 2 pasan de 100 calificaciones.
3. **Lo que más critican los padres es pagar.** De 125 reseñas recientes de 3 estrellas o menos, 32 hablan de pagos, del muro de pago tras la primera historia o de cobros después de cancelar. Las dos líderes gratuitas no tienen ninguna queja de ese tipo.
4. **Desaprovechamos datos que ya bajamos**: idiomas, calificaciones por país, apps sin actualizar, reseñas y los competidores que el propio deck nombra.
5. Con fuentes permitidas y gratuitas, la herramienta puede dar un análisis útil para este caso. Pero el modo para apps de consumo cambia la forma de buscar; no es un ajuste de parámetros.

---

## 2. Qué entregó la herramienta (hechos)

| Dato | Valor | Fuente |
|---|---|---|
| Términos usados | `bible stories`, `stories`, `bible`, `kids` | propuesta automática |
| Términos marcados como muy amplios | 3 de 4 (`stories`: 3.678 en Show HN; `bible`: 211; `kids`: 919) | `report.terms` |
| Productos encontrados | 60 | `report.funnel` |
| Juzgados de otra idea 🔮 | 37 | relevancia por IA |
| Apps solo de App Store, fuera de la tasa | 20 | `funnel.appSearchOnly` |
| En la tasa base | 3 (biblestories.org, door43.org, kiku-jw.github.io), todos activos | `report.cohort` |
| Acciones sugeridas | 0 · table stakes: 0 · nota de mercado: no | `report.benchmark` |
| Costo de IA | 105 neuronas | `coverage.ai` |

Las 20 apps elegidas fueron: YouTube Kids, Bluey, PBS KIDS, My Talking Tom, ReelShort, DramaBox, WEBTOON, Wattpad y Bible (Life.Church, la general). Ninguna es una app de historias bíblicas para niños.

🔮 De los 3 productos de la tasa base, door43.org es una plataforma abierta de traducción bíblica (unfoldingWord), no un producto para niños. La IA lo aceptó porque el texto con el que coincidió era el de un repositorio para niños que enlaza ahí.

---

## 3. Qué le falta y por qué falló

### 3.1 Fuentes que no corresponden al nicho
Show HN y GitHub sirven para herramientas de desarrolladores y SaaS. Una app de Biblia para niños se lanza en la App Store y en Google Play, no en Hacker News.
- 37 de 60 resultados eran de otra idea: APIs de la Biblia, alkitab, bases de datos bíblicas, juegos.
- La tasa base salió de los productos que esas fuentes encuentran, no del mercado del deck.

### 3.2 Términos amplios que igual se usan
- `proposeTerms` partió la idea en palabras sueltas (`stories`, `bible`, `kids`).
- La herramienta las marca como muy amplias (`tooBroad`) solo después de buscar, y las usa igual.
- Nunca probó las frases que usan los padres: "bible for kids", "kids bible", "children's bible", "bible app for kids".

### 3.3 El tope de 20 apps elige mal
`runAnalysis` ordena las apps por cuántos términos coinciden y luego por número de reseñas, y corta en 20.
- Con términos amplios gana lo masivo: YouTube Kids tiene 2,7 M de calificaciones.
- Ninguna de las 71 apps del nicho entró. La relevancia se juzga después del corte, cuando el nicho ya quedó afuera.

### 3.4 Las apps quedan fuera de la tasa base por regla
`appSearchOnly` excluye a toda app encontrada solo en la App Store, porque la tienda lista apps vivas (sesgo de supervivencia). La regla es correcta para la tasa de muerte. Pero deja dos huecos:
- **Listada no significa viva.** 11 de las 71 apps del nicho no tienen versión nueva hace más de 24 meses. Por ejemplo, *Bible Stories Collection* (id 640501665) no se actualiza desde mayo de 2020. La regla `app_stale_version` ya existe, pero estas apps no entran a ningún conteo.
- **Sin cohorte no hay comparación.** Para un producto que es una app, el benchmark solo puede salir de apps.

### 3.5 El deck se leyó, pero no se usó para comparar
- **Prueba social mal leída.** "33.3M families with children under 18 (US Census)" quedó como `user_counts`, pero es tamaño de mercado. Con eso, la pantalla diría que Biblicuentos ya tiene prueba social.
- **Competidores ignorados.** El deck nombra competidores (Hallow aparece en la cita rechazada) y no los usamos como semillas.
- **Comparaciones sin hacer.** El precio ($19.99 al año, freemium) y el público (3 a 12 años 🔮) no se compararon con nadie, porque no hubo pares con datos.

---

## 4. Qué desaprovechamos de lo que ya trae

| Dato | ¿Lo bajamos? | ¿Lo usamos? | Qué diría en este caso |
|---|---|---|---|
| Calificaciones por país (`lookup?country=`) | Sí, en US | No | El nicho en MX es 18 veces más chico en calificaciones que en US: 2.001 contra 36.565 |
| Nombre localizado por tienda | No (descartado en `toApp`) | No | "Biblia App para Niños" y "Biblia de Superlibro" ya ocupan el español en MX |
| `languageCodesISO2A` | No (descartado) | No | 21 de 71 declaran español. Ojo: Bible App for Kids declara solo EN y tiene nombre en español en MX, así que el campo es poco confiable |
| Fecha de la última versión | Sí | Solo para el estado, y la app queda excluida | 11 apps sin versión nueva hace más de 24 meses ("Fading") |
| Fecha de lanzamiento | Sí | Solo en lifelines, y las apps no salen | 36 de 71 apps salieron en 2025 o 2026: oleada reciente |
| `userRatingCountForCurrentVersion`, notas de versión | No (descartado) | No | Ritmo de actualización |
| `contentAdvisoryRating` | No | No | Todas 4+, salvo Sam (9+) |
| `sellerUrl` | Sí | Solo para leer precios de apps "same idea" activas | Página de precios de Minno, Evergrace o I Read |
| Descripción | Sí | Hechos de página | Quién menciona suscripción, audio u offline |
| Reseñas (RSS de iTunes, permitido) | No | No | La sección 5.3: el hallazgo más útil para el founder |

---

## 5. El nicho real: lo que el análisis debió mostrar

Nicho: 71 apps que mencionan niños o familia y Biblia o fe en el nombre o la descripción. Salen de 11 búsquedas en US, MX, ES y BR (iTunes Search API, 9 de noviembre de 2026). De esas, 60 son de historias o aprendizaje; quedan fuera los juegos de palabras, trivias y libros para colorear.

### 5.1 Quién está

| App (id) | Desarrollador | Calif. US | Calif. MX | Lanzada | Última versión | Idiomas declarados |
|---|---|---|---|---|---|---|
| Superbook Kids Bible (606378030) | CBN (ministerio) | 18.349 | 963 | mar 2013 | 28 oct 2026 | 23, con ES y PT |
| Bible App for Kids (668692393) | Life.Church (ministerio) | 9.531 | 880 | nov 2013 | 6 oct 2026 | EN (nombre en ES en MX) |
| Bible for kids Bedtime stories (1606903165) | Karaleuski Stanislau | 1.890 | 32 | feb 2022 | 6 nov 2026 | EN, ES, PT, RU |
| Minno – Kids Bible Videos (705286113) | Winsome Truth | 1.744 | — | oct 2013 | 6 nov 2026 | EN |
| God for Kids (1063358442) | Scripture Union | 1.331 | — | feb 2016 | 6 ene 2026 | 6, con PT |
| Bible Stories in English New (1139430785) | Tatsiana Shukalovich | 1.044 | 49 | sep 2016 | 25 jun 2026 | EN, ES, PT |
| SunScool (959883048) | Nikolay Abkairov | 759 | — | abr 2015 | 19 ago 2026 | 21, con ES y PT |
| Sam: Bible Bedtime Stories (6749544775) | Book Vitals | 312 | — | sep 2025 | 27 oct 2026 | EN |
| I Read: The Bible app for kids (1632203665) | Sierra Chica Software | 217 | 23 | ago 2022 | 16 sep 2026 | 18, con ES y PT |
| Evergrace (1441711044) | Evergrace & Co | 114 | — | ago 2019 | 5 nov 2026 | EN |

Observaciones:
- **Concentración.** Superbook y Bible App for Kids suman el 76 % de las calificaciones de EE. UU. en historias y aprendizaje (27.880 de 36.565). Las dos son gratuitas y las financian ministerios.
- **Oleada reciente.** 33 de las 60 se lanzaron en 2025 o 2026. Solo 2 pasan de 100 calificaciones: Sam (312) y BibleBuddy Kids (125). No es una tasa de muerte: las que ya desaparecieron no se ven.
- **Español.** En MX, las dos líderes concentran 1.843 de 2.001 calificaciones del nicho. La primera app nativa en español, *Conocimiento Bíblico*, tiene 24. La cuota de iPhone en MX es baja, así que esto no mide demanda.
- **Nombre.** "Biblicuentos" no aparece como app en las búsquedas de US, MX ni ES.

### 5.2 Precios

La API de búsqueda no trae los precios de las compras dentro de la app. Solo una app del nicho cobra la descarga: *Bible Stories: The Creation*, $1.49.

Los precios de suscripción que vimos los reportan usuarios en reseñas, sin verificar:
- **Minno:** "$69 or $10 a month" (reseña del 20 de mayo de 2026).
- **Sam:** cobros de "$50" (reseña del 10 de julio de 2026).

Biblicuentos planea $19.99 al año, según su deck.

### 5.3 Lo que critican los padres

Base: 519 reseñas recientes de 10 apps (RSS de iTunes, US y MX, las más recientes). 125 tienen 3 estrellas o menos. Los temas se contaron por palabras clave, una cuenta gruesa.

| Tema en reseñas de 3★ o menos | Reseñas | Dónde se concentra |
|---|---|---|
| Pagar o muro de pago | 32 | Sam 10/16, Bedtime stories 9/19, Minno 5/8, I Read 5/12. **Superbook 0/21, Bible App for Kids 0/14** |
| Voz o audio | 10 | repartido |
| Login o cuenta | 9 | Superbook ("remove the sign in feature"), Minno |
| Fidelidad al texto | 9 | todas en *Bible Stories in English New*: "not from the REAL BIBLE", "misquote the Bible" |
| Offline o datos | 7 | Sam |
| Edad o contenido gráfico | 6 | Bible App for Kids: "Graphic content warning", "nightmares" |
| IA | 4 | Bedtime stories: "not correct with the Bible and it sounded like AI" (12 de abril de 2026) |

Citas que resumen los temas principales:
- **Muro tras la primera historia:** "One episode then bam gotta pay" (Bible for kids Bedtime stories, 10 de abril de 2026); "you have to pay for each section after the first 3!" (I Read, 26 de octubre de 2025).
- **Confianza en el cobro:** 9 de las 16 reseñas bajas de Sam mencionan la cancelación; la mayoría habla de cobros después de cancelar, entre el 15 de mayo y el 16 de agosto de 2026.
- **Calificación histórica engañosa:** Sam tiene 4,74 de promedio, pero 16 de sus 19 reseñas recientes tienen 3 estrellas o menos. El promedio esconde la tendencia.

### 5.4 Lectura para Biblicuentos 🔮

Esto es opinión, no evidencia directa. Son los rasgos que tienen en común las apps de este nicho, no una predicción:
- **Compite contra lo gratis.** Las dos líderes no cobran y no reciben quejas de pago. Un freemium de $19.99 al año entra donde el reclamo más común es "God's word should be free" (Minno, 20 de mayo de 2026). Qué se regala y cuándo aparece el muro importa más que el precio.
- **"Fiel al texto" responde a una queja real**, pero las quejas de fidelidad están en una sola app. Las ilustraciones con IA tienen un riesgo documentado ("sounded like AI"), con una sola reseña. La muestra es chica.
- **De 3 a 12 años es un rango amplio.** Las quejas de contenido gráfico vienen de padres de niños de 4 años.
- **El español no está vacío.** Superbook y Bible App for Kids ya tienen nombre en español en MX. El hueco, si existe, es una app nativa en español y no traducida.
- **No medimos Android.** En Latinoamérica es probablemente la plataforma principal, así que el nicho real en MX es mayor que lo que muestra la App Store.

---

## 6. Potencialidades extras (fuentes permitidas)

| Idea | Fuente | Costo | Qué agrega |
|---|---|---|---|
| **Modo app de consumo** | iTunes Search con varias frases y tiendas | 0, unas 12 llamadas | El nicho real, en lugar de Show HN y GitHub |
| **Relevancia antes del tope** | Workers AI sobre nombre, género y primeras líneas de 100 a 200 apps | unas 50 neuronas | El nicho no queda fuera por popularidad |
| **"Fading" para apps listadas** | `lastVersionAt`, ya lo tenemos | 0 | Una tasa de apps listadas sin actualizar, con la advertencia de supervivencia |
| **Reseñas como evidencia** | RSS de reseñas de iTunes (`itunes.apple.com`, permitido) | 2 llamadas por app | "Qué critican los usuarios" con citas y fechas; alimenta las acciones sugeridas |
| **Tendencia de calificación** | promedio histórico contra reseñas recientes | 0 | Alerta temprana, como el caso de Sam |
| **Mapa de mercados (R23)** | `lookup` por país, nombres localizados, World Bank | ya planeado (1.6h) | Responde "¿hay hueco en español?" |
| **Semillas del deck** | competidores nombrados en el deck | 0 | Pares seguros; si no están en `lookup`, se detecta su retiro (`app_delisted`) |
| **Historia propia** | guardar `lookup` semanal en KV | bajo | La única forma honesta de ver morir apps (Crew, fase 2) |
| **Podcasts del nicho** | iTunes Search `entity=podcast` (misma API) | 0 | Canal y demanda de contenido |
| **YouTube** | YouTube Data API (clave gratis, cuota) | 0 | Canales como Superbook; requiere decidir la clave |

Google Play no tiene API pública de búsqueda y su web está prohibida (hook), así que queda como hueco declarado en la cobertura.

---

## 7. Propuesta priorizada (no implementada)

| # | Cambio | Esfuerzo | Por qué primero |
|---|---|---|---|
| 1 | Modo app: frases en inglés y en el idioma del deck, varias tiendas, relevancia antes del tope, bloquear términos sueltos amplios | M | Sin esto, el caso de la demo da "Too few cases" |
| 2 | Cohorte de apps listadas con "Fading" y su advertencia, separada de la tasa de muerte | S | Reglas que ya existen; da comparación sin inventar muertes |
| 3 | Reseñas: temas con citas y fechas, y una acción sugerida del tipo "where survivors' users complain" | M | El hallazgo más útil para el founder |
| 4 | Deck: no contar tamaño de mercado como prueba social; usar los competidores nombrados como semillas | S | Error visible hoy en la UI |
| 5 | Mapa de mercados (1.6h) con nombres localizados | M | Ya planeado; Biblicuentos es el caso ideal |

---

## 8. Cobertura de esta revisión

- **Revisado:**
  - iTunes Search (11 búsquedas, 4 tiendas).
  - `lookup` de 10 apps.
  - RSS de reseñas: las 50 más recientes por tienda (US y MX), 519 en total.
  - La corrida de la herramienta del 9 de noviembre.
- **No revisado:**
  - Google Play.
  - Precios de compras dentro de la app.
  - Páginas de precios de los vendedores.
  - YouTube.
  - Descargas (no hay fuente pública).
  - Apps retiradas de la tienda (invisibles en la búsqueda).
- **Limitaciones:**
  - Los temas de reseñas se contaron por palabras clave: es una cuenta aproximada, no una clasificación.
  - El filtro del nicho (palabras clave en nombre y descripción) puede incluir o dejar fuera algunas apps.
