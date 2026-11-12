# Idea Graveyard: requerimientos

Versión 0.4 · 7 de noviembre de 2026 (0.3: benchmark y playbook en fase 1 · 0.4: ajustes de la validación con datos reales, ver [demo-validation.md](./demo-validation.md) · 0.5: relevancia con IA en F1, producto sin página pública y demos nuevas · 0.6: prompt para el agente de código, pitch deck y Plausible como caso exitoso · 0.7: búsqueda de precios en cadena para apps · 0.8: IA con Cloudflare Workers AI en lugar de Bedrock · 0.9: Frankenstein, lectura de los cerrados en Wayback y mapa de mercados R23) · Kiroween 2026 (entrega hasta el viernes 4 de diciembre de 2026, 2:00 p. m., hora del Pacífico)

Reemplaza a la versión 0.1 del 30 de octubre (recuperable en el commit `ccbcbb05`). La evaluación que motivó el cambio está en [ASSESSMENT_2026-11-07.md](./ASSESSMENT_2026-11-07.md). El diseño está en [UX_UI.md](./UX_UI.md) y el plan de trabajo en [ROADMAP.md](./ROADMAP.md).

**En una frase:** escribes una idea o pegas la dirección de un producto, y la herramienta encuentra a quienes ya lo intentaron, vivos y muertos. Muestra con evidencia fechada cómo les fue y qué cambiaron los que sobrevivieron. Solo describe el pasado; no predice.

**Categoría:** Frankenstein (decisión del autor, 9 nov). La quimera: un método de la epidemiología (estudio de casos y controles), un archivo web de 30 años (Wayback), un foro (Hacker News), GitHub, la App Store, DNS y un modelo de IA abierto al que el código no le deja decidir nada.

Los textos internos van en español. Todo lo que ve el jurado (interfaz, video, descripción, write-up) va en inglés.

---

## 1. Principios

1. **Sin evidencia no se muestra.** Cada estado, fecha, cambio y canal lleva su fuente. Una afirmación sin fuente no se dibuja.
2. **Analizar, no predecir.** Se habla en tasas base y observaciones ("de 23 intentos, 4 siguen activos"), nunca en promesas. Las correlaciones se presentan como "tenían en común", no como "por eso sobrevivieron".
3. **Hechos separados de opiniones.** Lo extraído (un precio, una fecha) va aparte de lo interpretado por la IA, que se marca como opinión (🔮).
4. **Cobertura a la vista.** Cada resultado dice qué fuentes se revisaron y qué no se pudo saber.
5. **Lo que se puede decidir con código se decide con código.** Estados, fechas, diferencias y conteos son deterministas. La IA solo sugiere, resume y clasifica, y su salida pasa por la regla de evidencia.
6. **Liviana y barata.** Se consulta cuando se pide, con caché limitado. El costo de cada análisis se mide y tiene tope.
7. **Solo fuentes autorizadas** (§8). Devpost, la web de Product Hunt, Reddit y X quedan fuera.
8. **Por fases.** Cada fase termina en algo desplegado y demostrable. La siguiente empieza solo cuando la anterior cumple su criterio de "listo".

---

## 2. Usuarios y escenarios

| Usuario | Situación | Qué se lleva |
|---|---|---|
| El autor, como founder (usuario principal) | Tiene productos en marcha (soferbible.app, Biblicuentos) | Sus pares vivos y muertos y qué cambiaron los que siguen activos |
| Builders independientes y founders en etapa temprana | "¿Esto ya existe? ¿A quién le fue mal y cuándo?" | Grupo de pares, tasa base y evolución de los sobrevivientes |
| Quien tiene un producto con poca tracción | "¿Qué hacen distinto los que crecieron?" | Benchmark de precio, mensaje, canales y visibilidad, sus brechas y un playbook (R22) |
| Un desarrollador dentro de Kiro | Va a escribir una spec para una idea nueva | Revisión rápida de pares desde el MCP o el Power (fase 2) |

**Escenarios de la demo:**
1. **Idea → pares.** "AI illustrated Bible stories for kids" → pares encontrados, cada uno con estado y evidencia, tasa base y cobertura.
2. **Producto en desarrollo → pares y playbook.** La nueva app móvil de Biblicuentos: un repositorio de historias bíblicas para niños, ilustradas con IA pero fieles al texto bíblico (definición del autor, 8 nov). La prueba exacta se hace desde la UI cuando su web esté publicada; mientras tanto, los casos "AI bedtime stories" y "kids Bible stories" sirven de aproximación. Plan: publicar su página antes de la entrega y analizarla por URL. Respaldo, en este orden: los datos que devuelve el agente de código desde su repo privado (R2.8), el formulario a mano (R2.7) o el pitch deck (R2.9). Sus pares vienen sobre todo de la App Store.
3. **Un producto exitoso de otra industria, por URL.** Plausible Analytics (plausible.io): analítica web con privacidad. Muestra cómo se ve un sobreviviente con historia larga: 2 855 versiones distintas de su home en Wayback desde julio de 2019, repo con 29 796 estrellas y precios en la home ($9, $14, $19 el 8 nov 2026). Su nicho tiene muchos pares en Show HN ("privacy analytics": 397), así que también muestra el aviso de idea muy amplia (R1.3).
4. **Playbook.** Desde cualquiera de los dos escenarios anteriores: cuánto cobran los activos, cómo se lanzaron, qué tan visibles son, en qué se diferenciaban de los que cerraron y hasta 5 recomendaciones con sus pares de respaldo.
5. **Fantasma.** Abrir un par cerrado y ver su última página viva en Wayback, el rango de fecha de cierre y qué intentos parecidos llegaron después.
6. **Vigilancia** (fase 2). Guardas una idea y un agente de Kiro Crew avisa cada semana si algo cambió.

---

## 3. Competencia y diferencia

| Producto | Qué hace | Qué le falta frente a esta propuesta |
|---|---|---|
| [Startups.RIP](https://hunted.space/product/startups-rip) (abril de 2026) | Más de 1 700 startups de YC muertas, con post-mortem y plan de reconstrucción escritos por IA | Parte de un muerto, no de tu idea. Las causas las genera la IA. No hay vivos que comparar |
| [Loot Drop](https://korben.info/en/loot-drop-startup-graveyard.html) | Más de 1 200 startups muertas con un puntaje de oportunidad | Puntaje opaco, sin vivos |
| [IdeaProof](https://ideaproof.io/startup-failure-database/methodology) | Más de 1 000 casos con niveles de evidencia | Base de fracasos, no análisis de tu idea frente a sus pares |
| StartupDeath | Agentes de IA que "matan tu idea en 30 segundos" | Opinión de la IA, no evidencia contada |
| [VCBacked](https://www.vcbacked.co/blog/startup-graveyard-report), Failory, CB Insights | Listas de startups cerradas | Solo startups con inversión |
| Visualping, [Apify Wayback tracker](https://apify.com/ryanclinton/wayback-machine-search), Crayon, Klue | Vigilar cambios en páginas de competidores | Hay que saber de antemano a quién vigilar |

**La diferencia:**
1. Se parte de tu idea o tu producto, no de un archivo de muertos.
2. Vivos y muertos de la misma idea, comparados. Corrige el sesgo de supervivencia.
3. La evolución de los sobrevivientes: qué cambiaron en su página y cuándo, con capturas de Wayback como prueba.
4. Evidencia contada, no generada, con la cobertura a la vista.

> Pendiente (semana del 23 de noviembre): volver a revisar esta tabla por si aparece competencia nueva.

---

## 4. Fases y alcance

Nada del alcance original se descarta: lo que no entra en las fases 1 y 2 pasa a la fase 3. Las fechas están en [ROADMAP.md](./ROADMAP.md).

| Fase | Objetivo | Contenido | Requerimientos |
|---|---|---|---|
| **0. Cimientos** | Repo entregable y desplegable | Licencia, build en verde, Worker vacío en Cloudflare, limpieza, steering alineado | NF-Licencia, NF-Despliegue |
| **1. MVP "Who tried this before, and what worked?"** | Producto completo y demostrable: quién lo intentó, cómo le fue y qué hicieron los que siguen activos | Entrada por idea o URL, pares desde Show HN, GitHub y App Store, estado con evidencia, rango de cierre, tasa base, evolución de sobrevivientes, fantasma, hechos de página, canales, **benchmark de mercado y playbook completos**, IA con tope de costo, cobertura, UI de cementerio y demos precargadas | R1–R9, R11–R14, R20, R22 |
| **2. Alcance de Kiro y extras** | Lo que suma en el criterio de Kiro y en el video | Informe "Séance", MCP de Idea Graveyard, Kiro Power, app de Kiro Crew, sugerencias de IA para términos, relevancia y resumen de cambios | R1.2 (IA), R3.6, R6.6, R10, R15, R16 |
| **3. Expansión** | Solo si las fases 1 y 2 están listas; si no, después del hackathon | Modos (quick, report, deep, coaching), verticales (open source primero), cementerio 3D, curvas de interés, Tauri y versión en español | R17–R19, R21 |

**Fuera de alcance en todas las fases:** puntajes de "probabilidad de éxito", extraer datos de Devpost, de la web de Product Hunt, de Reddit o de X, y datos privados o de pago (Crunchbase, SimilarWeb).

---

## 5. Requerimientos funcionales (EARS)

La etiqueta **[F1]**, **[F2]** o **[F3]** indica la fase.

### R1. Entrada por idea [F1]
- R1.1 WHEN el usuario envía una idea en texto, THE System SHALL proponer de 3 a 6 términos de búsqueda y mostrarlos para que el usuario los edite antes de buscar.
- R1.2 [F1] THE System SHALL derivar los términos de forma determinista (palabras clave sin stopwords y frases de 2 palabras). [F2] WHERE la IA esté habilitada, THE System SHALL proponerlos con el modelo y marcarlos como sugerencia.
- R1.3 IF la búsqueda en Show HN devuelve más de 200 coincidencias, THEN THE System SHALL sugerir cómo acotar la idea en lugar de seguir.
- R1.4 IF ninguna fuente devuelve coincidencias, THEN THE System SHALL decirlo, mostrar los términos usados y ofrecer editarlos.

### R2. Entrada por página
- R2.1 [F1] WHEN el usuario envía una dirección, THE System SHALL leer la página pública respetando su `robots.txt` y extraer el título, la meta descripción y el primer `h1` para derivar los términos (R1).
- R2.2 [F1] THE System SHALL incluir el dominio del usuario en el análisis como "tu producto" y excluirlo de la tasa base.
- R2.3 [F1] IF la página no se puede leer, THEN THE System SHALL decirlo y pedir una descripción en texto.
- R2.4 [F1] THE System SHALL extraer de la página del usuario **y de la home de cada par activo** estos **hechos**: promesa principal, público, precio, acción principal y prueba social, cada uno con el fragmento de la página del que sale.
- R2.5 [F1] THE System SHALL marcar como **opinión** (🔮) cualquier lectura interpretativa y mostrarla separada de los hechos.
- R2.7 [F1] WHERE el producto del usuario no tiene página pública (por ejemplo, una app en desarrollo), THE System SHALL aceptar sus datos cargados a mano (promesa, público, plataforma, precio y modelo previstos, canal de lanzamiento previsto), marcarlos como "self-reported" en toda la interfaz y usarlos para las brechas (R22.4) en lugar de los hechos de página.
- R2.8 [F1] WHERE el producto no es público pero el usuario lo construye con un agente de código, THE System SHALL ofrecer un prompt para copiar ("Ask your coding agent", texto en [coding-agent-prompt.md](./coding-agent-prompt.md)) que pide al agente devolver solo hechos del producto en JSON (`idea-graveyard/self-reported@1`), cada uno con el archivo de donde sale, sin código, secretos ni datos de usuarios.
  - R2.8.1 WHEN el usuario pega la respuesta, THE System SHALL validarla contra el esquema, descartar lo que no corresponda, rechazarla si contiene patrones de secretos (`sk-`, `ghp_`, `github_pat_`, `AKIA`, llaves privadas, líneas `KEY=value`) y mostrar los hechos como "Self-reported · from your repo".
  - R2.8.2 THE System SHALL procesar el JSON sin guardarlo, salvo que el usuario guarde el análisis.
- R2.9 [F2] WHEN el usuario sube un pitch deck (PDF o PPTX, hasta 10 MB), THE System SHALL extraer su texto (PPTX: XML de las diapositivas; PDF: el modelo en Bedrock con entrada de documento), sacar los mismos hechos que R2.7 con la diapositiva de origen, marcarlos como "Self-reported · from pitch deck" y no guardar el archivo. Sube a F1b si la página de Biblicuentos no está publicada el 22 de noviembre.
- R2.6 [F1] THE System SHALL guardar la captura de la página analizada (HTML en R2) para que los hechos sean verificables.

### R3. Grupo de pares [F1]
- R3.1 THE System SHALL buscar intentos parecidos en Show HN (API de Algolia) y en la búsqueda de repositorios de GitHub, y guardar por cada uno la fuente donde se encontró.
- R3.1a THE System SHALL buscar cada término por separado y unir los resultados, porque la búsqueda de Algolia exige todas las palabras (la frase "bible stories kids" devolvió 0 resultados en Show HN y "bedtime stories" devolvió 39, el 7 de noviembre de 2026).
- R3.1b THE System SHALL descartar como par cualquier URL de un dominio prohibido (§8) o de una red social, como `twitter.com`. Un repo de GitHub sin `homepage` sí cuenta como par, y su estado sale de los commits.
- R3.2 THE System SHALL agrupar los resultados por producto: el host sin `www.`, `app.` ni `m.` (así `bedtime-ai.nokk.io` y `nokk.io` son productos distintos), un repo de GitHub sin sitio como su propio par y una app por id. En dominios multiusuario (`vercel.app`, `github.io`, `js.org`, `lovable.app`, `gumroad.com`, `streamlit.app`, `netlify.app` y similares, lista en el código) el subdominio es el producto. Un producto aparece una sola vez aunque esté en varias fuentes.
- R3.3 THE System SHALL limitar el grupo a 40 pares, ordenados por cantidad de términos que coinciden, y mostrar el límite si se alcanzó.
- R3.4 THE System SHALL mostrar por qué cada intento se considera un par: los términos y el texto que coinciden.
- R3.5 WHEN el usuario descarta un par, THE System SHALL quitarlo y recalcular todo lo que depende de él.
- R3.6 [F1] WHERE la IA esté habilitada, THE System SHALL clasificar la relevancia de cada par frente a la idea (`same idea`, `adjacent`, `unrelated`) como opinión (🔮), con una frase de motivo, sin quitar ninguno de la lista.
- R3.7 [F1] THE System SHALL usar solo los pares `same idea` para el benchmark y el playbook (R22) y para la tasa base (R5); los `adjacent` y `unrelated` se muestran aparte y el usuario puede moverlos. IF la IA no está disponible, THEN THE System SHALL usar como respaldo los pares que coinciden en al menos 2 términos, y decirlo en la cobertura.
- R3.8 [F1] THE System SHALL incluir la clasificación de relevancia en el tope de costo (R13); con 60 pares debe caber en una sola llamada al modelo.

### R4. Estado con evidencia [F1]
- R4.1 THE System SHALL asignar a cada par uno de estos estados: `active`, `inactive`, `closed`, `acquired` o `unknown`.
- R4.2 THE System SHALL respaldar cada estado distinto de `unknown` con al menos una evidencia fechada.
- R4.3 THE System SHALL decidir el estado con reglas deterministas, documentadas en el código y en la interfaz:

| Estado | Regla (todas las condiciones de la fila) |
|---|---|
| `closed` | Hay un anuncio de cierre enlazable, **o** el dominio no resuelve, no acepta conexiones o redirige a un mercado de dominios (hugedomains, atom.com, dan.com, sedo…) **y** la última captura con estado 200 en Wayback tiene más de 90 días |
| `inactive` | El sitio responde hoy, **pero** el repo está archivado, **o** el último commit tiene más de 24 meses, **o** el contenido no cambia en Wayback hace más de 24 meses, **o** la página es de dominio estacionado |
| `active` | El sitio responde hoy (siguiendo redirecciones dentro del mismo dominio) **y** hay un commit **o** un cambio de contenido en Wayback en los últimos 12 meses |
| `acquired` | Hay un anuncio de adquisición enlazable ([F2]; en F1 no se asigna) |
| `unknown` | Ninguna regla se cumple con la evidencia disponible. Incluye redirecciones a otro dominio, que se guardan como evidencia para revisar en F2 |

Prueba manual del 7 de noviembre de 2026, con la búsqueda "bedtime stories" en Show HN (36 de los 50 primeros resultados tenían URL): `bedtime-ai.nokk.io` no resuelve DNS, no acepta conexiones y su última captura 200 es del 10 de noviembre de 2025, así que con esta regla queda `closed` con rango de cierre "10 nov 2025 – 7 nov 2026". `storybooks.app` responde y tiene captura del 16 de abril de 2026, así que queda `active`.

- R4.4 IF no hay evidencia suficiente, THEN THE System SHALL asignar `unknown` y mostrar al par sin lápida (ver UX_UI.md).
- R4.5 THE System SHALL estimar la fecha de cierre como un rango: de la última señal de vida a la primera señal de cierre, nunca como un día exacto.
- R4.6 THE System SHALL registrar las revisiones propias (HTTP y DNS de hoy) como evidencia con la fecha y la hora de la revisión y la fuente "Idea Graveyard check".

### R5. Tasa base [F1]
- R5.1 WHEN el grupo tiene al menos 8 pares con estado conocido, THE System SHALL mostrar cuántos siguen activos y la vida mediana.
- R5.2 IF hay menos de 8, THEN THE System SHALL mostrar "Too few cases to conclude" en lugar de porcentajes.
- R5.3 THE System SHALL redactar la tasa base como descripción del pasado ("Of 23 attempts, 4 are still active"), nunca como probabilidad para el usuario.
- R5.4 THE System SHALL excluir los pares `unknown` y el producto del usuario del cálculo, y decir cuántos se excluyeron.
- R5.5 THE System SHALL excluir de la tasa base las apps encontradas solo por búsqueda en la App Store, porque la búsqueda solo devuelve apps vivas (59 de 60 en la validación). Esas apps sí entran al benchmark (R22).

### R6. Evolución de los sobrevivientes [F1]
- R6.1 THE System SHALL elegir hasta 3 pares `active` con al menos 6 capturas distintas en Wayback (CDX con `collapse=digest`).
- R6.2 THE System SHALL muestrear como máximo 8 capturas por sobreviviente y extraer de cada una: título, meta descripción, primer `h1` y textos con forma de precio.
- R6.3 THE System SHALL detectar cambios entre capturas consecutivas con código (diff de texto), sin IA.
- R6.4 THE System SHALL fechar cada cambio con dos capturas, la de antes y la de después, y enlazar ambas.
- R6.5 [F1] WHERE haya señales de crecimiento (posts en HN, estrellas en GitHub), THE System SHALL mostrarlas en la misma línea de tiempo sin afirmar causalidad.
- R6.6 [F2] WHERE la IA esté habilitada, THE System SHALL resumir cada cambio en una línea marcada como opinión (🔮), junto al diff literal.

### R7. Fantasma de un par cerrado [F1]
- R7.1 WHEN el usuario abre un par `closed` o `inactive`, THE System SHALL mostrar su última captura con estado 200 en Wayback, con fecha y enlace.
- R7.2 THE System SHALL mostrar el rango de cierre (R4.5) y la evidencia que lo sostiene.
- R7.3 THE System SHALL listar los pares del mismo grupo que se lanzaron después del cierre y su estado actual, descritos como "similar idea, later".

### R8. Canales de lanzamiento [F1]
- R8.1 THE System SHALL identificar el primer canal visible de cada sobreviviente (Show HN y App Store en F1; Product Hunt vía API si hay permiso, comunidades, contenido o alianzas en F2), cada uno con su fuente.
- R8.2 THE System SHALL resumir los canales del grupo ("5 of 7 active peers launched on Show HN") y enlazar los relatos de los founders sin copiarlos.

### R9. Cobertura [F1]
- R9.1 THE System SHALL mostrar debajo de cada resultado: fuentes revisadas, fuentes que fallaron o se omitieron, pares encontrados, pares con estado probado, pares `unknown` y costo del análisis (también cuando es 0).
- R9.2 IF una fuente falla (error, 429 o tiempo de espera), THEN THE System SHALL continuar con las demás y registrarlo en la cobertura.

### R10. Vigilancia (Kiro Crew, repo aparte) [F2]
- R10.1 WHEN el usuario guarda una idea, THE Crew app SHALL revisarla cada semana y avisar solo si cambió algo: un par nuevo, un cambio de estado o un cambio en un sobreviviente.
- R10.2 THE Crew app SHALL usar el mismo núcleo y la misma regla de evidencia que la app.

### R11. Tono [F1]
- R11.1 THE System SHALL usar `inactive` y `closed` en los textos de estado. Las palabras "graveyard", "tombstone", "ghost" y "séance" son para la estética, los títulos y el video.
- R11.2 THE System SHALL describir los vínculos entre intentos como "similar idea", nunca como "copy" o "copied".

### R12. Demos precargadas [F1]
- R12.1 THE System SHALL incluir al menos 4 análisis completos precalculados, servidos como archivos estáticos: "Uptime monitoring for developers" (cementerio), "AI bedtime stories for kids" (playbook), la app de Biblicuentos (por URL si su página está publicada; si no, self-reported con R2.8) y Plausible Analytics por URL (sobreviviente de otra industria). La lista y el porqué están en [demo-validation.md](./demo-validation.md) §4.
- R12.2 THE System SHALL generar esas demos con el mismo núcleo, desde un script de CLI, y guardar la fecha de generación.
- R12.3 WHERE una demo esté disponible, THE System SHALL mostrarla al instante y ofrecer "Re-run live".

### R13. IA con tope de costo [F1]
- R13.1 THE System SHALL usar Cloudflare Workers AI (modelo por defecto `@cf/google/gemma-4-26b-a4b-it`, del plan gratuito) detrás de una interfaz común que permita cambiar a otro proveedor (Bedrock, Gemini) sin tocar el resto, para extraer hechos de página (R2.4) y redactar el benchmark y el playbook (R22). En F2 también para sugerir términos, clasificar relevancia y resumir cambios.
- R13.1a IF la IA no está disponible o se alcanzó el tope, THEN THE System SHALL seguir con la extracción determinista (precios, CTA y conteos por patrones) y decir en la cobertura qué quedó sin extraer.
- R13.2 THE System SHALL medir el costo de cada análisis con los tokens reportados, convertidos a neurons y a USD con la tarifa publicada del modelo (gemma-4-26b: 9 091 neurons por millón de tokens de entrada y 27 273 por millón de salida, el 8 nov 2026), y cortar las llamadas al llegar al tope (USD 0,25 por defecto).
- R13.2a THE System SHALL respetar la asignación gratuita de 10 000 neurons por día de Workers AI como tope diario global por defecto. Estimación a verificar: ~450 neurons por análisis en vivo, unos 20 análisis por día.
- R13.3 THE System SHALL aplicar un tope diario global de IA y, al alcanzarlo, seguir sin IA y decirlo en la cobertura.

### R14. Comparación lado a lado [F1]

Es la vista de tabla del benchmark (R22) cuando hay página del usuario.

- R14.1 WHEN hay una página del usuario, THE System SHALL mostrar una tabla de su producto contra los pares activos y cerrados: promesa, público, precio, canal y tiempo en el mercado.
- R14.2 THE System SHALL redactar las diferencias como observaciones contadas ("8 of 10 active peers offer a free trial; your page doesn't").

### R15. Informe "Séance" [F2]
- R15.1 WHEN el usuario pide el informe de un par cerrado, THE System SHALL reunir en una página: su fantasma (R7), su línea de tiempo, los intentos posteriores y su estado, y las diferencias observables entre el par cerrado y los activos posteriores.
- R15.2 THE System SHALL incluir solo observaciones con evidencia y marcar con 🔮 cualquier interpretación.

### R16. MCP y Kiro Power de Idea Graveyard [F2]
- R16.1 THE System SHALL exponer el núcleo como servidor MCP remoto en el mismo Worker (`/mcp`), con las herramientas `find_peers`, `check_status`, `survivor_changes` y `coverage`.
- R16.2 THE System SHALL publicar un Kiro Power (`graveyard-check`) que empaquete ese MCP y un steering con la regla de evidencia, para revisar pares antes de escribir una spec.

### R17. Modos de análisis [F3]
- R17.1 THE System SHALL ofrecer los modos quick, report, deep y coaching, y mostrar el costo y la duración estimados antes de empezar.
- R17.2 WHEN el modo es coaching, THE System SHALL conversar con un máximo configurable de turnos y mostrar la evidencia junto al chat.

### R18. Verticales [F3]
- R18.1 THE System SHALL permitir paquetes por industria que definan fuentes, estados y terminología sin cambiar el núcleo.
- R18.2 THE System SHALL agregar primero el vertical de open source (GitHub, npm, PyPI) y después el de consolas.

### R19. Vistas adicionales [F3]
- R19.1 THE System SHALL ofrecer un cementerio 3D navegable como vista alternativa, nunca como la única.
- R19.2 THE System SHALL mostrar curvas de interés (vistas de Wikipedia) normalizadas.

### R20. App Store como fuente [F1]

No se publica ninguna app en la App Store. Se usa la iTunes Search API como fuente de datos sobre apps parecidas.
- R20.1 WHEN la idea o el producto es una app móvil (la URL es de `apps.apple.com` o el usuario lo indica), THE System SHALL buscar apps parecidas con la iTunes Search API y agregarlas como pares.
- R20.2 THE System SHALL usar de cada app: precio, compras dentro de la app, rating, número de reseñas, fecha de lanzamiento y fecha de la última versión, como evidencia fechada.
- R20.3 THE System SHALL tratar una app que ya no aparece en `lookup` como señal de cierre, solo si se conoció por otra fuente (por ejemplo, un Show HN que enlaza a `apps.apple.com`), y una app sin versión nueva en más de 24 meses como `inactive`.
- R20.4 THE System SHALL revisar los términos de uso de la API antes de la fase 1b y reescribir los textos del código actual que suenan a predicción (por ejemplo, "suggesting quality freemium is viable").

### R21. Escritorio y español [F3]
- R21.1 THE System SHALL ofrecer una app de escritorio con Tauri y caché local.
- R21.2 THE System SHALL ofrecer la interfaz en español.

### R22. Benchmark de mercado y playbook [F1]

Responde "¿qué hacen los que siguen activos y cómo fortalezco mi idea?": cómo se venden, cuánto cobran, cómo se publicaron y qué tan visibles son, comparado con los que cerraron y con tu producto.

- R22.1 WHEN el grupo tiene pares `active`, THE System SHALL armar un benchmark de hasta 12 activos (los de más evidencia) con estas dimensiones, cada valor con su fuente y fecha:

| Dimensión | Qué se extrae | De dónde |
|---|---|---|
| Precio y modelo | Modelo (free, freemium, free trial, paid, subscription), precio de entrada, moneda y periodo | Página de precios en vivo (`/pricing` o el enlace "Pricing" de la home), su última captura en Wayback y la App Store |
| Evolución del precio | Cambios de precio o de modelo con fecha | Capturas de Wayback (R6) |
| Mensaje | Titular y promesa principal | Home en vivo y en Wayback (R2.4) |
| Público | A quién se dirige | Home (R2.4) |
| Conversión | Acción principal (CTA) y prueba social (testimonios, logos, conteos de usuarios) | Home (R2.4) |
| Lanzamiento | Primer canal visible y fecha (R8) | Show HN, App Store, Product Hunt API (F2) |
| Visibilidad | Posts y puntos en HN, estrellas de GitHub, rating y número de reseñas en App Store | APIs |
| Tiempo en el mercado | Del lanzamiento o primera captura a hoy | HN, Wayback, App Store |

- R22.2 THE System SHALL calcular agregados contados por dimensión: mediana y rango del precio de entrada, cuántos tienen plan gratis o prueba, canal de lanzamiento más común, mediana de visibilidad. Con menos de 8 casos se muestran conteos ("3 of 5") y nunca porcentajes (R5.2).
- R22.3 THE System SHALL aplicar el mismo benchmark a los pares `closed` e `inactive` cuando haya capturas, y mostrar la diferencia como "tenían en común" ("5 of 6 active peers have a free tier; 1 of 7 closed peers had one"), nunca como causa.
- R22.4 WHEN hay producto del usuario (R2), THE System SHALL listar sus brechas frente al benchmark como observaciones contadas ("8 of 10 active peers show pricing on the home page; your page doesn't").
- R22.5 THE System SHALL generar un **playbook** de hasta 5 recomendaciones, ordenadas por la diferencia entre activos y cerrados en esa dimensión. Cada recomendación SHALL tener: la observación contada, los pares que la respaldan con enlace, la brecha del usuario si existe y una acción redactada como prueba ("Survivors did X; consider testing X"), nunca como promesa.
- R22.6 IF el usuario entró solo con una idea, THEN THE System SHALL generar un playbook de lanzamiento (precio de entrada habitual, canal habitual, mensajes de los activos) sin brechas.
- R22.7 THE System SHALL decidir conteos, brechas y orden del playbook con código. La IA solo extrae mensaje y público y redacta el texto final. Toda recomendación sin evidencia directa lleva 🔮 y se oculta si `show_speculative_insights = false`.
- R22.1a THE System SHALL contar un precio solo si tiene moneda y monto; si no tiene periodo, se muestra como "one-time or unspecified".
- R22.1b WHEN un par es una app con precio de descarga 0 (el caso común: suscripción o compras dentro de la app), THE System SHALL buscar su precio en este orden y parar en la primera fuente que dé un plan con monto:
  1. La descripción de la app que devuelve la iTunes Search API (en la validación, 13 de 70 apps traían precios ahí, por ejemplo "$59.99").
  2. El sitio del desarrollador (`sellerUrl` de la API): la home y el primer enlace que contenga "pricing", "plans", "premium" o "subscribe", respetando `robots.txt` (10 de 53 sitios dieron precios solo con patrones).
  3. La última captura de esas mismas páginas en Wayback, si la página en vivo no responde o carga los precios con JavaScript.
  4. Con el texto reunido, el modelo (R13) extrae plan, monto, moneda y periodo, y SHALL devolver la frase exacta de donde sale cada precio. Un precio sin frase de origen se descarta.
  5. IF ninguna fuente da un precio, THEN THE System SHALL mostrar "Free download + in-app purchases · price not public" y contarlo en la cobertura (R22.8).
- R22.1c THE System SHALL NOT leer las páginas web de `apps.apple.com` ni de `play.google.com`. Los términos del sitio de Apple prohíben extraer páginas con programas automáticos ([Website Terms of Use](https://www.apple.com/legal/internet-services/terms/site.html)); Google Play queda fuera por prudencia hasta revisar sus términos. Sí se puede enlazar a ellas como evidencia.
- R22.5b THE System SHALL clasificar cada recomendación como `differentiator` (el rasgo es al menos 15 puntos más común entre los activos que entre los cerrados, con 3 o más cerrados con dato), `table_stakes` (común a vivos y muertos: se presenta como "expected in this market", no como lo que los separa) o `survivor_trait` (sin cerrados con dato para comparar). Los `differentiator` van primero. Corrida del 9 nov: 4 de 6 cerrados mostraban precio y 3 de 4 ofrecían entrada gratis, igual o más que los activos.
- R22.5a THE System SHALL NOT recomendar un rasgo que sale de cómo se encontraron los pares. Como los pares vienen de buscar en Show HN, "8 of 10 active peers launched on Show HN" es un sesgo de selección: se muestra en el benchmark con esa aclaración, pero no entra al playbook (corrida del 8 nov).
- R22.8 THE System SHALL registrar en la cobertura cuántos pares tenían página de precios legible, cuántos se extrajeron con IA o con patrones y cuántos quedaron sin dato.

### R23. Mapa de mercados ("census of the living and the dead") [F1]

Pedido del autor el 9 nov: una pieza de otra tecnología (un mapa) que muestre dónde los productos parecidos tienen más tracción y quién ya atiende cada idioma, para orientar a qué mercados apuntar. Solo describe; no predice éxito por país (principio 2).

- R23.1 WHEN el grupo tiene apps de la misma idea, THE System SHALL consultar la iTunes Search API (`lookup` con hasta 100 ids, parámetro `country`) en una lista fija de 20 tiendas y guardar por país: si cada app está disponible, su número de calificaciones, su rating y su nombre en esa tienda.
- R23.2 THE System SHALL normalizar las calificaciones por millones de usuarios de internet del país con dos indicadores del Banco Mundial (`SP.POP.TOTL` y `IT.NET.USER.ZS`, licencia CC BY 4.0), citando año y fuente.
- R23.3 THE System SHALL marcar por país cuántas de las apps tienen nombre localizado en esa tienda y qué idiomas declaran (`languageCodesISO2A`), como observación de quién ya atiende ese idioma.
- R23.4 THE System SHALL mostrar el resultado como un mapa del mundo interactivo (coropleta por calificaciones por millón, punto por localización) con tabla equivalente accesible, y SHALL mostrar junto al mapa la advertencia: "Ratings depend on iPhone share, which varies by country; this is not a measure of demand."
- R23.5 THE System SHALL convertir el mapa en observaciones para el playbook solo con lenguaje descriptivo ("In Mexico and Colombia, similar apps have 16 to 18 ratings per million internet users; 3 of the 5 largest are not in Spanish") y una acción de prueba ("Consider testing a Spanish-language launch in…"). Nunca "more likely to succeed".
- R23.6 IF el usuario dio idioma o país de su producto (R2.7, R2.8), THEN THE System SHALL resaltar los países que comparten ese idioma.
- R23.7 [F2] THE System SHALL normalizar también por cuota de iOS por país, después de revisar los términos de StatCounter.

Medición del 9 nov (5 apps de Biblia infantil, 16 tiendas): EE. UU. 148 calificaciones por millón de usuarios de internet, México 18, Filipinas 17, Colombia 16, Brasil 11, Corea 11, España 7, Argentina 5, Nigeria 4. Superbook y Bible App for Kids tienen nombre localizado en las tiendas de español y portugués; las otras 3, no.

---

### R24. How the top apps grow [F1] (spec: `.kiro/specs/growth-signals`)
- R24.1 THE System SHALL chart written reviews per month (last 24 months, main store) for the 6 most-rated same-idea apps and up to 4 launched in the last 3 years, mark months the feed does not reach as not visible, and mark an app "rising" only when its last 3 full months have at least 6 reviews and at least as many as the 6 before.
- R24.2 THE System SHALL detect ad and attribution tags (Meta, TikTok, Google Ads, Snap, Pinterest, AppsFlyer, Adjust, Branch, Google Tag Manager) on each developer site, and date them with one Wayback capture per year.
- R24.3 THE System SHALL list campaign-looking pages and UTM sources from the Wayback index of each site, with the first capture.
- R24.4–R24.6 WHERE the keys are configured (CLI), THE System SHALL add Google Ads (EEA and Turkey), YouTube videos and podcast episodes that name each app, each with date and link.
- R24.7 THE System SHALL present these as dated observations next to the review pace and never say a channel caused growth.

## 6. Requerimientos no funcionales

| Área | Requerimiento | Fase |
|---|---|---|
| Evidencia | 0 afirmaciones sin fuente en la interfaz. Lo verifican las propiedades de PBT sobre el núcleo real (§9) | F1 |
| Tiempo | Demo precargada: menos de 1 s. Análisis en vivo: primeros pares en menos de 20 s y análisis completo en menos de 2 min, mostrado a medida que avanza | F1 |
| Caché | Respuestas de fuentes en KV hasta 7 días | F1 |
| Fuentes | `User-Agent` identificable con correo de contacto. Una solicitud cada 1,5 s a Wayback, con un reintento tras 8 s; la caché se consulta antes que Wayback. En la validación, las ráfagas sin caché tuvieron 31 de 160 consultas rechazadas | F1 |
| Abuso | Límite por IP en `/api/*` (binding de rate limiting de Workers) | F1 |
| Costo | Tope por análisis y tope diario de IA (R13) | F1 |
| Disponibilidad | App gratis y accesible para los jueces durante todo el periodo de juicio, sin login | F1 |
| Idioma | Interfaz y entrega en inglés | F1 |
| Accesibilidad | Teclado completo, contraste AA, estados con texto además de color, `prefers-reduced-motion` respetado | F1 |
| Privacidad | No guardar ideas sin que el usuario lo pida. Sin rastreo de terceros | F1 |
| Licencia | Repo público en GitHub con licencia MIT visible y `/.kiro` incluido | F0 |
| Despliegue | Un solo Worker de Cloudflare con assets estáticos y API, desplegado con `wrangler deploy` | F0 |
| Secretos | Solo en `wrangler secret` o variables de entorno. Nunca en `.kiro/` (el directorio es público) | F0 |

---

## 7. Arquitectura

### Fase 1

La IA (Cloudflare Workers AI, por el binding `AI` del Worker y por la API REST desde la CLI) entra en la fase 1 porque la relevancia (R3.6), los precios (R22.1b) y el benchmark (R22) la necesitan. Se eligió el 8 nov por ser gratuita y estar en la misma plataforma; Bedrock queda como alternativa detrás de la misma interfaz.

```
Navegador (Vite + React + TypeScript, SPA)
   │  /api/*                          /demo/*.json (estáticos)
   ▼
Cloudflare Worker (Hono) ─── assets estáticos (dist/)
   │
   ├─ src/core/      núcleo puro, sin I/O: reglas de estado, rango de cierre,
   │                 tasa base, diff de capturas, benchmark, brechas,
   │                 playbook, cobertura, tono
   ├─ src/sources/   adaptadores con fetch inyectado: HN Algolia, GitHub,
   │                 Wayback CDX, HTTP check, DNS (DoH), RDAP, páginas
   │                 (home y precios, con robots.txt), iTunes Search
   ├─ src/ai/        Workers AI (binding o REST): relevancia, precios, hechos,
   │                 con medidor de costo y topes (R13)
   ├─ R2             HTML de las páginas analizadas (R2.6)
   └─ KV             caché de respuestas (TTL 7 días) y contador diario de IA
```

- **El núcleo es la pieza central.** Lo usan el Worker, el script de demos, el MCP (F2) y la app de Crew (F2). Las propiedades de PBT se prueban sobre él.
- **Fuentes con fetch inyectado:** se prueban con respuestas grabadas, sin red.
- **Progreso visible:** el cliente pide los pares primero y después el estado de cada uno, en tandas, para mostrar resultados a medida que llegan.

### Fase 2

| Pieza | Elección | Por qué |
|---|---|---|
| Datos guardados | D1 (ideas vigiladas, análisis guardados) | SQLite indexado, barato |
| Capturas de pantalla | Cloudflare Browser Rendering, solo si la vista de Wayback en iframe no alcanza | Antes y después visual |
| MCP | Endpoint `/mcp` en el mismo Worker | Un solo despliegue |

### Regla de diseño

Los MCP de Kiro (Wayback, Puppeteer y otros) se usan **durante el desarrollo**. La app desplegada no depende de ellos: tiene sus propios adaptadores en `src/sources/`.

---

## 8. Fuentes de datos

| Fuente | Para qué | Acceso | Términos y límites | Fase | Estado |
|---|---|---|---|---|---|
| **Hacker News, API de Algolia** | Descubrir pares (Show HN con URL), fechas de lanzamiento, avisos de cierre | Público | 10 000 solicitudes por hora por IP, según [hn.algolia.com/api](https://hn.algolia.com/api) | F1 | ✅ |
| **GitHub REST** | Descubrir pares (repos con `homepage`), último commit, archivado, estrellas | Token gratis | Búsqueda: 30 solicitudes por minuto con token. REST: 5 000 por hora | F1 | ✅ |
| **Wayback Machine** (CDX y Availability) | Primera y última captura, cambios de contenido, fantasma | Público, sin clave | Sin política numérica publicada. Ir a menos de 1 solicitud por segundo y con caché | F1 | ✅ |
| **Revisión HTTP propia** | Si el sitio responde hoy | Propio | `User-Agent` identificable, una solicitud `HEAD`/`GET` por dominio | F1 | ✅ |
| **DNS sobre HTTPS** (`cloudflare-dns.com`) | Si el dominio resuelve hoy | Público | Verificar términos de uso | F1 | ⚠️ |
| **RDAP** (`rdap.org`) | Fecha de registro y expiración del dominio | Público | Verificar términos y límites | F1 | ⚠️ |
| **Product Hunt API v2** | Lanzamientos y votos | Token | No permite uso comercial por defecto; pedir permiso a hello@producthunt.com | F2 | ⚠️ |
| **Wikidata** | Fecha de disolución (P576) y de fundación | Público | Licencia CC0 | F2 | ✅ |
| **crt.sh** | Certificados TLS como señal de vida fechada | Público | Inestable y con límites; verificar términos | F2 | ⚠️ |
| **Vistas de Wikipedia** (Wikimedia REST) | Interés por un concepto desde 2015 | Público, con `User-Agent` | Normalizar por la caída de tráfico humano de 2025 | F3 | ✅ |
| **npm, PyPI** | Última publicación de paquetes | Público | Verificar límites | F3 | ✅ |
| **Banco Mundial, API de indicadores** | Población e internet por país para el mapa (R23.2) | Público, sin clave | CC BY 4.0, citar la fuente | F1 | ✅ |
| **iTunes Search API** | Pares de apps móviles y su presencia por país (R23): precio de descarga, descripción, `sellerUrl`, rating, reseñas, lanzamiento y última versión (R20, R22.1b) | Público, sin clave | Revisar términos antes de F1b | F1 | ⚠️ |
| Páginas web de `apps.apple.com` y `play.google.com` | — | — | Apple prohíbe extraer páginas de su sitio; Google Play, sin revisar | — | ❌ |
| **Páginas de los pares** (home y precios) | Hechos, precio y modelo (R2.4, R22) | Público, respetando `robots.txt` | Una solicitud por página, `User-Agent` identificable, caché de 7 días | F1 | ✅ |
| **iTunes customer-reviews RSS** (pages 1–10) | Review pace per month of the top apps (R24.1) | Public, no key, same host as the Search API | 1.5 s between pages; at most 500 reviews per app and store | F1 | ✅ |
| **Developer sites and their Wayback captures** | Ad and attribution tags, campaign pages, UTM sources (R24.2, R24.3) | Public, `robots.txt` for the live page | One read of the home, one capture per year for 3 years, one CDX query; Wayback paced | F1 | ✅ |
| **Google Ads Transparency Center** (BigQuery public dataset `google_ads_transparency_center`) | Ads per advertiser, formats, first and last shown (R24.4) | Google Cloud project and service account; CLI only | EEA and Turkey only; dry run first, capped by `BQ_MAX_GB` (default 100 GB of the 1 TB monthly free tier) | F1 | ⚠ |
| **YouTube Data API v3** | Videos that name an app, views, paid placement (R24.5) | API key; CLI only | 10 000 quota units per day; 101 per app | F1 | ✅ |
| **Podcast Index API** | Podcast episodes that name an app (R24.6) | Free key and secret; CLI only | Signed requests; 1 s between calls | F1 | ✅ |
| **Bluesky** (AT Protocol) | Menciones desde 2023 | Público | Abierto | F3 | ✅ |
| Devpost | — | — | Sus términos prohíben extraer datos y administra el hackathon | — | ❌ |
| Web de Product Hunt, Reddit, X, TikTok | — | — | Prohíben extraer datos, o la API es cara o cerrada | — | ❌ |
| Google Trends | — | API en alfa con solicitud | La alternativa no oficial queda prohibida | — | ❌ |

---

## 9. Plan de uso de Kiro

**La historia para la entrega:** *la regla del producto es la regla del proceso.* Lo que la app exige (sin evidencia no se muestra), Kiro lo hace cumplir mientras se construye.

| Herramienta | Uso | Fase |
|---|---|---|
| **Steering** | `product.md` y `evidence-rules.md` (siempre); `tech.md` y `structure.md` (siempre); `ux.md` con `fileMatch` en `src/ui/**` que referencia `#[[file:docs/UX_UI.md]]`; `tone.md` con `fileMatch` para los textos de la interfaz | F0 |
| **Specs** (`.kiro/specs/`) | `evidence-core` (R4, R5, R9), `peer-discovery` (R1–R3), `survivor-evolution` (R6, R7), `page-facts` (R2, R13), `market-benchmark` (R8, R14, R20, R22), `graveyard-ui` (UX_UI.md), `demo-data` (R12). En F2: `graveyard-mcp`, `crew-watch`, `seance-report` | F1–F2 |
| **PBT** | Propiedades sobre `src/core/` real (lista abajo) | F1 |
| **Hooks** | `PostFileSave` en `src/core/**`: tests del núcleo. `PreToolUse`: bloqueo de dominios prohibidos. `PostFileSave` en `src/ui/**`: revisión de tono ("copy"/"copied"). `Stop`: PBT del núcleo, solo cuando está en verde | F0–F1 |
| **Agentes personalizados** | `forensic` (busca evidencia de estado con los MCP de Wayback y HN), `devils-advocate` (intenta refutar estados; si lo logra, se baja a `unknown` en el dataset de demo), `ux-critic` (revisa capturas contra UX_UI.md) | F1 |
| **MCP en desarrollo** | Ver [MCP_SETUP.md](./MCP_SETUP.md) | F0 |
| **MCP propio** | Endpoint `/mcp` del Worker (R16.1), usado desde Kiro para revisar ideas antes de escribir specs | F2 |
| **Kiro Power** | `graveyard-check` (R16.2) | F2 |
| **Kiro CLI** | Script de demos (R12.2) y ejecución de agentes en lote | F1 |
| **Kiro Crew** | App de vigilancia semanal (R10), en repo aparte | F2 |

**Propiedades de PBT (sobre el núcleo real):**
1. Toda `StatusClaim` distinta de `unknown` tiene al menos una `Evidence` con fecha.
2. Si hay menos de 8 pares con estado conocido, la salida no contiene ningún porcentaje.
3. Quitar un par y volver a agregarlo deja el análisis igual.
4. Para todo `Change`, la fecha de la captura anterior es menor que la de la posterior.
5. El rango de cierre nunca empieza antes de la última señal de vida.
6. Ningún texto generado contiene "copy" ni "copied" aplicado a un par.
7. El estado no depende del orden en que llegan las evidencias.
8. Con `show_speculative_insights = false` no aparece ningún 🔮; con `true`, toda opinión sin evidencia directa lleva 🔮.
9. Toda `Recommendation` y toda `Gap` enlaza al menos a un par con evidencia, y su conteo coincide con el benchmark del que sale.
10. Ningún texto del playbook contiene lenguaje de predicción ("will succeed", "will fail", "guarantee", "chance of").
11. El costo registrado de un análisis nunca supera el tope configurado.

---

## 10. Modelo de datos

- **Query:** idea o dirección, términos editados por el usuario y fecha.
- **Attempt:** par encontrado: nombre, dominio, fuentes donde apareció, términos que coinciden y fecha de lanzamiento si se conoce.
- **Evidence:** fuente (URL), fecha, tipo (`snapshot`, `commit`, `post`, `announcement`, `http_check`, `dns_check`, `rdap`) y extracto breve.
- **StatusClaim:** par, estado, regla aplicada, rango de cierre (si aplica) y evidencias (al menos una salvo en `unknown`).
- **Capture:** captura de Wayback: timestamp, URL, digest y campos extraídos (título, descripción, `h1`, precios).
- **Change:** par, campo, captura anterior, captura posterior, texto anterior y texto nuevo.
- **Channel** (F2): par, tipo de canal, fecha y evidencia.
- **PageFacts** (F2): hechos de una página, cada uno con su fragmento de origen.
- **Opinion** (F2): texto interpretativo marcado 🔮 y la evidencia que lo sostiene.
- **PriceObservation:** par, modelo, precio de entrada, moneda, periodo, fuente (página en vivo, captura o App Store) y fecha.
- **Benchmark:** dimensión, valores por par, agregado contado y grupo (activos o cerrados).
- **Gap:** dimensión, valor del usuario, agregado de los activos y evidencia.
- **Recommendation:** observación contada, pares que la respaldan, brecha (si existe), acción sugerida y marca 🔮 si no tiene evidencia directa.
- **Coverage:** fuentes revisadas, fallidas y omitidas, conteos, desconocidos, extracciones con IA o con patrones y costo.

**Invariante central:** ninguna `StatusClaim`, `Change` ni `Channel` existe sin `Evidence`.

---

## 11. Riesgos

| Riesgo | Mitigación |
|---|---|
| Los pares de Show HN y GitHub no son relevantes | Medirlo en F0 con las 3 demos. Si falla, se acotan los términos o se agrega Wikidata antes de F2 |
| Wayback limita o bloquea (429) | Caché, menos de 1 solicitud por segundo, demos precargadas y cobertura que lo reporta |
| La revisión HTTP da falsos negativos (bloqueo de bots, Cloudflare challenge) | Una respuesta 403 o un challenge cuenta como "responde"; solo DNS fallido o error de conexión cuentan como señal de cierre |
| Dominios estacionados que responden 200 | Detectar textos típicos de parking ("domain for sale") como señal de cierre, con el extracto como evidencia |
| La IA inventa estados o canales | La IA nunca decide estados (principio 5). PBT y `devils-advocate` sobre las demos |
| Costo de IA durante el juicio | Tope por análisis, tope diario y demos sin IA |
| Alcance que vuelve a crecer | Puertas de fase: F2 no empieza sin F1 desplegada y con propiedades en verde |
| La fase 1 es más grande desde que incluye R22 | F1b se extiende al 24 de noviembre y F2 se reduce a MCP, Power, Crew y Séance. Si el 18 de noviembre el benchmark no funciona con las 3 demos, se publica primero el benchmark de precios y canales, y mensaje y público quedan para el 24 |
| Páginas de precios con JavaScript o sin precio visible | Se busca en la captura de Wayback y en la App Store; si no hay dato, "no public pricing" cuenta como valor y se dice en la cobertura |

---

## 12. Decisiones pendientes

0. ~~Relevancia en F1~~ → **decidido el 7 nov: opción A**, relevancia con IA en F1 (R3.6–R3.8) con respaldo de 2 términos.
0b. ~~Producto exitoso~~ → **decidido el 8 nov:** de otra industria. Plausible Analytics, confirmado el 8 nov (ver escenario 3). Los datos sobre fundadores e inversión están sin verificar: confirmarlos con fuente antes de mostrarlos.
0d. **Marcas en el video:** las reglas piden no incluir marcas de terceros sin permiso. Los nombres de productos reales aparecen en la app como datos con fuente, pero en el video conviene no mostrar sus logos ni capturas de sus páginas en primer plano (el fantasma y la Séance se pueden grabar con un caso cuyo dueño dé permiso, o desenfocados). Confirmar el criterio antes de grabar.
0c. ~~Precios dentro de la app~~ → **decidido el 8 nov:** el sistema los busca en cadena (R22.1b). Medido a mano: 13 de 70 apps por descripción y 10 de 53 por sitio del desarrollador, antes de usar IA y Wayback.

1. ~~Categoría~~ → **Frankenstein**, decidido el 9 nov.
2. ¿Participas solo o en equipo?
3. ¿Te inscribiste en Kiroween 2025? Habilita el premio Ghost of Kiroween Past (USD 2 000).
4. ¿Escribir a Product Hunt para pedir permiso de usar su API?
5. ¿Nombre definitivo? (Idea Graveyard, Prior Life, Necropsy)
6. ¿Best Startup Project con Sofer? Pide LinkedIn y sitio de la startup, y el proyecto debe ser de esa startup.

---

## 13. Lista de las reglas

- [ ] Todo el código, nuevo desde el 30 de octubre. Declarar cualquier trabajo previo
- [ ] Repo público en GitHub con licencia visible y `/.kiro` fuera de `.gitignore`
- [ ] App funcionando y gratis para los jueces durante el periodo de juicio
- [ ] Video de menos de 3 minutos en YouTube, sin marcas ni música de terceros
- [ ] Todo en inglés
- [ ] Una categoría y los premios extra elegidos
- [ ] Write-up del uso de Kiro: IDE, CLI, Web y Crew; agentes; hooks; specs; steering; MCP; PBT; powers
- [ ] Repo aparte para la app de Crew, con la misma cuenta de GitHub
- [x] Pedir créditos de Kiro antes del martes 1 de diciembre a las 12:00 p. m. (PT) y canjearlos antes del viernes 4 (pedidos, 9 nov)
- [ ] Solo fuentes autorizadas (§8)

---

## Fuentes

- Reglas oficiales de Kiroween 2026 (texto completo, 7 de noviembre de 2026)
- Documentación de Kiro: [Crew](https://kiro.dev/docs/crew/), [MCP](https://kiro.dev/docs/mcp/configuration/), [agentes personalizados](https://kiro.dev/docs/custom-agents/), [powers](https://kiro.dev/docs/powers/), [hooks](https://kiro.dev/docs/hooks/), [PBT](https://kiro.dev/docs/specs/correctness/)
- [Hacker News Search API (Algolia)](https://hn.algolia.com/api) · [Wayback APIs (Internet Archive)](https://archive.org/help/wayback_api.php) · [Product Hunt API v2](https://www.producthunt.com/v2/docs)
- Competencia: [Startups.RIP](https://hunted.space/product/startups-rip) · [Loot Drop](https://korben.info/en/loot-drop-startup-graveyard.html) · [IdeaProof](https://ideaproof.io/startup-failure-database/methodology) · [VCBacked](https://www.vcbacked.co/blog/startup-graveyard-report) · [Apify Wayback tracker](https://apify.com/ryanclinton/wayback-machine-search)
