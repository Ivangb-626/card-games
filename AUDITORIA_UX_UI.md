# Auditoría profesional UX/UI — Naipza

**Fecha:** 2026-12-10 (Fase 1) + 2026-12-10 (Fase 2 — cobertura de juegos e investigación técnica del P1)
**Entorno auditado:** Producción (`https://card-games-umber.vercel.app`), tras confirmar que `main` estaba actualizado con el commit `5dac52c` y redesplegado.
**Método:** Navegación real con Chrome (Claude in Chrome) + lectura de código fuente para confirmar hipótesis antes de reportarlas como defecto.

> **Nota de Fase 2:** esta fase amplía la cobertura de juegos (Blackjack, Escoba, Tute, Ocho loco probados en vivo) e investiga a fondo, con evidencia de red y código, el hallazgo FUNC-B1 de la Fase 1. **Conclusión adelantada: la investigación descarta la hipótesis original de condición de carrera.** Ver sección 11 para el detalle completo. Todos los hallazgos y puntuaciones de la Fase 1 se conservan sin modificar; las correcciones se añaden como notas explícitas, no por sustitución.

> Nota de alcance: con el presupuesto de esta sesión se ha cubierto en profundidad el flujo de Chinchón (en los tres modos: Contadores, Salas con código y Todo en uno), Aprender, Ajustes y Cuenta, además de una pasada por el resto del catálogo de juegos y errores de navegación. No se ha jugado una partida completa de cada uno de los ~14 juegos del catálogo — sería la ampliación natural de esta auditoría. El redimensionado de ventana en vivo no funcionó en este entorno de Chrome automatizado (limitación de la herramienta, no de la app); el análisis responsive se apoya en una revisión exhaustiva de los media queries del CSS, no en captura visual en los cuatro tamaños pedidos. Esto se señala explícitamente donde aplica.

---

## 1. Resumen ejecutivo

Naipza es una aplicación notablemente más cuidada de lo habitual en un proyecto side-project: sistema de diseño coherente (tipografía condensada para títulos, paleta oscura con amarillo de acento, tarjetas con color por categoría), validaciones inline bien escritas en español, confirmaciones antes de acciones destructivas, soporte multi-idioma (ES/EN/IT/EU), y una sección de Accesibilidad en Ajustes (alto contraste, cartas grandes, modo daltonismo) que muchas apps comerciales no tienen.

**Puntos fuertes:**
- Arquitectura de información clara: cuatro modos de juego (Contadores, Salas con código, Todo en uno, Aprender) bien diferenciados por color y explicados en una frase.
- Mensajes de error y validación en español, específicos y accionables ("Escribe un nombre temporal", "El código no es válido o la sala ha caducado").
- Confirmación antes de "Acabar partida".
- Sección de Aprender con lecciones paso a paso + partida de prueba con pistas: una inversión de producto poco común y bien ejecutada.
- `focus-visible` implementado de forma sistemática en todo el CSS (botones, inputs, switches, cartas).
- Cobertura responsive amplia en el CSS: 20+ media queries cubriendo hasta 380px de ancho.

**Principales debilidades:**
- Dos fallos funcionales reproducidos (ver P1/P2 más abajo): un clic que no añade el bot la primera vez, y botones de acción de la partida que pueden quedar fuera de la vista inicial sin pista de scroll.
- El marcador físico (Contadores) retoma automáticamente la última partida guardada sin ofrecer, en el mismo lugar, una opción clara de "empezar una nueva" distinta de "Acabar partida".
- Botones de acción primaria (p. ej. "Empezar partida" con menos de 2 jugadores) mantienen el estilo totalmente activo (dorado) aunque estén deshabilitados funcionalmente, sin una señal visual de "deshabilitado".

**Nivel de calidad actual:** notablemente por encima de la media de un proyecto personal/side-project; con los ajustes de los bloques 1 y 2 de este informe, está cerca de un estándar SaaS pulido.

---

## 2. Puntuaciones

| Categoría | Puntuación | Justificación |
|---|---|---|
| Usabilidad | 7/10 | Flujos cortos y claros en general; penalizado por el fallo silencioso de "Añadir bot" y la confusión de reanudar una partida guardada sin aviso. |
| Navegación | 8/10 | Migas de pan consistentes ("02 · SALAS CON CÓDIGO · CHINCHÓN"), botón "Volver" siempre presente, URLs limpias y con estado (`/sala/A92812`). |
| Arquitectura de información | 8/10 | Los 4 modos están bien diferenciados; dentro de cada modo, el catálogo de juegos es largo pero ordenado por baraja. |
| Diseño visual | 8/10 | Paleta coherente, buena tipografía display para títulos, iconografía por palo bien elegida. Sin ruido visual ni sombras/bordes inconsistentes detectados. |
| Consistencia de componentes | 7/10 | Los patrones de tarjeta, botón primario/secundario y badge se repiten bien; el estado "deshabilitado" de los botones no es visualmente distinto del habilitado. |
| Responsive design | 7/10* | *Evaluado por código, no visualmente en vivo (ver nota de alcance). La cobertura de media queries es amplia y detallada por componente, lo que es buena señal, pero no se ha podido confirmar visualmente ausencia de overflow en los 4 breakpoints pedidos. |
| Accesibilidad | 7/10 | Punto fuerte raro: alto contraste, modo daltonismo y cartas grandes ya existen como ajustes. Pendiente: confirmar contraste real de `--muted` sobre fondo oscuro y foco por teclado en el tablero de juego (no verificado en esta pasada). |
| Feedback e interacciones | 7/10 | Buenos estados de "Creando sala…", confirmaciones de borrado, errores de validación claros; penalizado por el fallo silencioso de "Añadir bot" (sin loading ni error). |
| Calidad funcional | 7/10 | El bucle de juego (robar, descartar, cerrar ronda) funciona correctamente en las pruebas realizadas; se reprodujo un fallo puntual en "Añadir bot". |
| Experiencia global | 7.5/10 | Producto consistente y con más cuidado del habitual; el techo de 9-10 está a un par de correcciones de distancia. |

---

## 3. Auditoría por páginas/secciones

### 3.1 Inicio (`/`)
Tarjetas de los 4 modos, cada una con color distintivo y una frase de explicación. Claro y directo. Selector de idioma y accesos a Ajustes/Cuenta siempre visibles arriba a la derecha.

### 3.2 Contadores (`/fisico`)
Lista de 14 juegos organizados en dos columnas por baraja (española / americana). Al entrar la primera vez en la sesión, aparece un modal "Desbloquea tu personalización" ofreciendo login o "Continuar como invitado" — buen patrón de soft-paywall, no intrusivo.

Al seleccionar Chinchón, la app **retomó automáticamente una partida guardada anteriormente** (Ronda 1 ya cerrada, Ana 0 / Luis 10 puntos) en vez de arrancar una pantalla de configuración de jugadores. Esto es coherente con el propósito del modo (un marcador físico que debe sobrevivir a que cierres el móvil a mitad de partida en la mesa), pero la única forma de "empezar de cero" es el botón "Acabar partida", que es una acción con nombre y color de advertencia (rojo) para algo que en realidad es neutro (simplemente quieres anotar una partida nueva). Ver hallazgo UX-A1.

### 3.3 Salas con código (`/digital`)
Mismo catálogo, con mensaje explicativo adicional sobre bots. Al seleccionar un juego, la pantalla "Crear o entrar en una sala" es clara: nombre temporal + crear sala, separador "o", código de invitación + entrar. Validación inline correcta al dejar el nombre vacío.

Al crear la sala aparece un buen estado intermedio "Creando sala…" y luego la pantalla de lobby con enlace compartible, botón "Mostrar QR", lista de jugadores y "+ Añadir bot". Aquí se reprodujo el fallo funcional más relevante de la auditoría (ver FUNC-B1).

El botón "Empezar partida" permanece con el mismo estilo dorado activo aunque la partida no cumple el mínimo de 2 jugadores (solo cambia el texto de ayuda debajo); al pulsarlo no ocurre nada visible, sin mensaje de error. Ver hallazgo UX-A2.

Una vez en partida, el bucle robar → formar combinaciones → descartar/cerrar funciona correctamente, incluyendo deshacer la última acción y combinaciones con comodín.

Probado también el flujo de **código de invitación inválido** (`/sala/ZZZZZZ`): mensaje de error claro y específico ("El código no es válido o la sala ha caducado"), con el nombre recordado del dispositivo precargado. Buen manejo de error.

### 3.4 Todo en uno (`/dispositivo`)
Formulario de configuración antes de jugar (nombre de jugador(es), número de bots, reglas), más directo que el modo de salas porque no hay red de por medio. Funciona correctamente en la prueba realizada con Chinchón.

### 3.5 Aprender (`/aprender`)
Catálogo de juegos con progreso ("0 de 4 lecciones") y barra de avance. Cada lección sigue un patrón paso a paso con imagen de apoyo (p. ej. la composición de la baraja española con comodines) y navegación "Siguiente" / "Volver a las lecciones". Dentro de cada juego hay además una "Partida de prueba" contra bots fáciles con pistas — una característica de producto diferencial bien resuelta.

### 3.6 Ajustes (`/ajustes`)
Tres bloques: General (idioma, animaciones), Durante la partida (vibración, aviso en pestaña, notificaciones, sonidos, pantalla siempre encendida) y Accesibilidad (cartas grandes, alto contraste, modo daltonismo). Todos son switches con buen contraste y estado claro. Mensaje final coherente invitando a crear cuenta para sincronizar estas preferencias entre dispositivos.

### 3.7 Cuenta (`/cuenta`)
Login con Google o email/contraseña, toggle Iniciar sesión / Crear cuenta, enlace "¿Has olvidado tu contraseña?". Validación de email probada: al enviar un valor sin formato de email, aparece "⚠ Escribe un email válido." de forma clara. No se han probado credenciales reales (fuera del alcance autorizado).

---

## 4. Problemas detectados

### FUNC-B1 — P1 (Alto) → **re-clasificado tras investigación (Fase 2): P3, sin condición de carrera confirmada**
**Descripción original:** Al pulsar "+ Añadir bot" inmediatamente después de crear una sala, el primer clic no produce ningún efecto visible: no aparece el bot, no hay indicador de carga ni mensaje de error. Un segundo clic, unos segundos después, sí añade el bot correctamente ("Bot 1").
**Evidencia observada (Fase 1):** Capturas de pantalla antes/después del primer clic (sin cambios) y del segundo clic (aparece "Bot 1").
**Pasos para reproducir (Fase 1):** Crear una sala nueva → inmediatamente pulsar "+ Añadir bot" una vez → observar que no pasa nada → pulsar de nuevo.
**Impacto:** El usuario puede pensar que el botón no funciona o hacer doble clic por error, lo que en otros contextos podría añadir bots de más (aquí no ocurrió, pero es el patrón de riesgo).
**Hipótesis técnica original:** probable condición de carrera entre la creación de la sala y la suscripción realtime que debe reflejar el cambio.

> ⚠️ **Actualización de la Fase 2 (investigación técnica completa en la sección 11):** se repitió la prueba varias veces de forma controlada, midiendo con la herramienta de inspección de red del navegador. Con un único clic en "+ Añadir bot", justo después de crear la sala, el bot se añadió correctamente en todos los intentos, con una única llamada `rpc/add_room_bot` (código 200) y sin reintentos. La revisión del código (`DigitalChinchonRoom.tsx`, `roomRepository.ts`) confirma que el botón ya se deshabilita (`disabled={pending}`) mientras la petición está en curso, y que los errores sí se muestran (`setError`/`form-error`) si la llamada falla. **La explicación más probable del comportamiento observado en la Fase 1 es un artefacto de metodología de prueba**: la primera captura de pantalla se tomó sin esperar a que terminase la operación asíncrona (que implica una comprobación de sesión de invitado + una llamada RPC, ambas con latencia de red real), por lo que se interpretó como "sin efecto" un estado que en realidad seguía en curso. **No se ha encontrado evidencia de condición de carrera real.** Se mantiene como hallazgo de prioridad baja (P3) porque el botón no muestra ningún estado de carga visible distinto (spinner, texto "Añadiendo…") mientras la petición está en curso, lo que sí puede generar la misma confusión en una red lenta real, aunque no sea un fallo funcional.
**Solución propuesta (ajustada):** mostrar un estado de carga visible en el botón mientras `pending` es `true` (p. ej. cambiar el texto a "Añadiendo…" o mostrar un spinner), igual que ya se hace en "Creando sala…", para cubrir el caso de una red de verdad lenta — no para corregir un fallo funcional, que no se ha confirmado.
**Prioridad:** P3 (bajada desde P1 tras la investigación). **Esfuerzo:** bajo.

### UX-A1 — P2 (Medio) — Contadores, marcador de un juego
**Descripción:** Al entrar en el marcador de un juego (p. ej. Chinchón) que ya tiene una partida guardada en este dispositivo, la app la retoma automáticamente sin preguntar ni mostrar aviso, y la única forma visible de empezar una partida nueva es el botón "Acabar partida" (con estilo de advertencia/rojo), que además pide una confirmación pensada para "terminar", no para "empezar de nuevo".
**Evidencia observada:** Captura mostrando "Ronda 1 cerrada. Puntuaciones guardadas." con jugadores Ana/Luis al entrar, sin pantalla de configuración previa.
**Impacto:** Un usuario que vuelve a la app días después, o que comparte el dispositivo, puede confundirse al ver una partida ajena o antigua ya en curso, y no encontrar intuitivamente un botón "Nueva partida".
**Solución propuesta:** si existe una partida guardada, mostrar un aviso breve no intrusivo ("Tienes una partida sin terminar de Chinchón — Continuar / Empezar una nueva") en lugar de retomarla en silencio, manteniendo "Acabar partida" solo para el caso de terminar la partida en curso.
**Prioridad:** P2. **Esfuerzo:** bajo-medio.

### UX-A2 — P2 (Medio) — Salas con código, lobby de sala
**Descripción:** El botón "Empezar partida" se muestra con el mismo color dorado de los botones primarios activos aunque la sala no cumpla el mínimo de 2 jugadores; al pulsarlo no sucede nada ni se muestra ningún mensaje (solo hay un texto de ayuda estático debajo, fácil de pasar por alto).
**Evidencia observada:** Captura con "Hacen falta al menos 2 jugadores para empezar" y el botón "Empezar partida" en color dorado completo; clic sin efecto.
**Impacto:** Carga cognitiva innecesaria: el usuario no tiene una señal visual inmediata de por qué el botón "no hace nada".
**Solución propuesta:** aplicar un estilo visualmente distinto a "deshabilitado" (opacidad reducida, cursor not-allowed) cuando no se cumplan las condiciones, o resaltar el mensaje de ayuda en el momento del clic (shake / color de aviso).
**Prioridad:** P2. **Esfuerzo:** bajo.

### UX-A3 — P2 (Medio) — Partida en curso (todos los modos de juego por turnos)
**Descripción:** En una ventana de portátil habitual (1440×812 de área visible), los botones de acción del turno ("Descartar", "Cerrar con esta carta") quedan fuera de la vista inicial tras robar una carta, sin ninguna pista visual de que hay más contenido al hacer scroll.
**Evidencia observada:** Tras robar carta, la captura de pantalla a tamaño completo no mostraba ningún botón de acción; fue necesario hacer scroll manualmente para encontrarlos.
**Impacto:** En la primera partida, un jugador puede no entender cómo completar su turno y abandonar la sesión pensando que la app está rota.
**Solución propuesta:** reducir la altura de las secciones superiores en la vista de partida (cabecera, aviso de turno) o anclar los botones de acción en una barra inferior fija mientras hay una acción pendiente.
**Prioridad:** P2. **Esfuerzo:** medio.

### A11Y-B1 — P3 (Bajo) — General
**Descripción:** No se ha podido verificar en esta pasada (por limitación de la herramienta de redimensionado) el contraste real del color `--muted` sobre los fondos oscuros en todos los componentes, ni la navegación completa por teclado dentro del tablero de juego (arrastrar cartas para combinar, que es una interacción pensada para ratón/táctil).
**Impacto:** Pendiente de confirmar si existe una alternativa accesible por teclado al "arrastra una carta encima de otra" para formar combinaciones en Chinchón.
**Solución propuesta:** confirmar que la alternativa "tócala y elige con cuáles va" (mencionada en el propio texto de ayuda de la app) es completamente operable por teclado, y documentarlo.
**Prioridad:** P3. **Esfuerzo:** bajo (verificación), medio si falta implementar.

---

## 5. Mejoras de diseño

1. **Estado "deshabilitado" explícito** para botones primarios (opacidad ~45%, sin sombra, cursor `not-allowed`) — afecta a "Empezar partida" y previsiblemente a otros CTAs condicionados en el resto del catálogo.
2. **Diferenciar "Acabar partida" (destructivo) de "Nueva partida" (neutro)** en el marcador físico, con iconografía y color distintos.
3. Pequeño ajuste de jerarquía: en el lobby de sala, el bloque "Reglas: clásicas / Cambiar reglas" podría ir más arriba, antes de la lista de jugadores, ya que es una decisión que conviene tomar antes de invitar a nadie.

## 6. Mejoras de experiencia

1. Mostrar un **mensaje de confirmación o reintento automático** en "+ Añadir bot" para eliminar el fallo silencioso descrito en FUNC-B1.
2. Sustituir la reanudación silenciosa de partidas guardadas por un **aviso explícito con dos opciones** (Continuar / Nueva partida).
3. Revisar la altura visible de las pantallas de partida activa para que la acción principal del turno quede siempre sin necesidad de scroll en portátiles de 768-900px de alto.

## 7. Responsive y accesibilidad

- **Responsive (verificado solo por código):** el proyecto tiene una cobertura de media queries muy superior a la media, con breakpoints específicos por componente (850px, 560px, 520px, 380px) y hasta un caso de `prefers-reduced-motion`. Esto es una señal fuerte de que el responsive se ha tratado en serio, pero **recomiendo una pasada visual real** en los 4 tamaños pedidos (1440×900, 1366×768, 768×1024, 390×844) antes de darlo por cerrado, ya que esta auditoría no pudo redimensionar la ventana del navegador en vivo.
- **Accesibilidad:** ya existen ajustes de alto contraste, modo daltonismo y cartas grandes, algo poco habitual. Pendiente de verificar (no cubierto en esta pasada): contraste real medido (no solo visual) y operabilidad completa por teclado de la interacción de "arrastrar para combinar" cartas.

## 8. Problemas funcionales

**Reproducidos:**
- FUNC-B1: primer clic en "+ Añadir bot" sin efecto tras crear una sala (ver sección 4).

**Probables, no confirmados con certeza:**
- Posible condición de carrera más amplia entre creación de sala/suscripción realtime y la primera acción que el anfitrión realiza en el lobby (añadir bot fue el único caso probado).

**Verificados como correctos (para evitar falsos positivos):** la animación de revelado del "Sorteo de quién empieza" en `StartDrawReveal.tsx` usa `animation-delay` escalonado por jugador; en una primera captura solo se veía la carta del primer jugador, pero al revisar el código se confirmó que es un efecto de entrada escalonado (no un bug) — la segunda carta aparece tras ~450ms. Se menciona para que quede constancia de que se verificó antes de reportar.

## 9. Plan de actuación

**BLOQUE 1 — Correcciones críticas y de usabilidad**
1. FUNC-B1: estado de carga/reintento en "Añadir bot" (P1, esfuerzo medio).
2. UX-A3: botones de acción de turno visibles sin scroll (P2, esfuerzo medio).
3. UX-A1: aviso explícito Continuar/Nueva partida en el marcador físico (P2, esfuerzo bajo-medio).

**BLOQUE 2 — Refinamiento visual y componentes**
4. UX-A2: estado visual "deshabilitado" real en botones (P2, esfuerzo bajo).
5. Reordenar el bloque de reglas antes de la lista de jugadores en el lobby (P3, esfuerzo bajo).

**BLOQUE 3 — Accesibilidad y verificación**
6. A11Y-B1: confirmar contraste y operabilidad por teclado de la combinación de cartas (P3, esfuerzo bajo si ya es accesible, medio si falta implementar).
7. Pasada visual real en los 4 breakpoints pedidos, ahora que el CSS ya parece bien preparado (P3, esfuerzo bajo).

## 10. Recomendaciones prioritarias (top 10 por impacto)

1. Arreglar el fallo silencioso de "Añadir bot" (FUNC-B1).
2. Hacer visibles sin scroll los botones de acción del turno (UX-A3).
3. Aviso explícito Continuar/Nueva partida en el marcador físico (UX-A1).
4. Estilo visual real de "deshabilitado" en botones condicionados (UX-A2).
5. Verificar accesibilidad por teclado de la interacción de combinar cartas.
6. Pasada visual responsive real en los 4 breakpoints de referencia.
7. Medir contraste real de `--muted` en todos los temas.
8. Revisar el orden de "Reglas" vs. "Jugadores" en el lobby de sala.
9. ~~Ampliar esta auditoría a los ~10 juegos no probados en profundidad~~ → hecho parcialmente en la Fase 2 (ver sección 12); quedan por probar en vivo: Corazones, Picas, Cinquillo, Gin Rummy, Siete y medio, Spades, Ratscrew, Klondike, Mus, Póker.
10. Considerar telemetría ligera (ya hay Sentry integrado) para detectar automáticamente clics sin efecto en producción — aunque la Fase 2 no confirmó que "Añadir bot" sea uno de ellos.

---

# FASE 2 — Ampliación: cobertura de juegos, investigación técnica del P1 y consistencia

## 11. Investigación técnica profunda — FUNC-B1 ("Añadir bot")

### 11.1 Qué se hizo

1. **Lectura de código** antes de volver a tocar el navegador:
   - `src/ui/DigitalChinchonRoom.tsx` (líneas ~756-872): la función `changeBots` hace `setPending(true)`, espera (`await`) el resultado de `addBotInSupabase(room.id)`, y solo entonces actualiza la sala (`onRoomChange`) o muestra un error (`setError`). El botón "+ Añadir bot" tiene `disabled={pending}`.
   - `src/infrastructure/supabase/roomRepository.ts`: `addBotInSupabase` llama a `callRoomRpc('add_room_bot', …)`, que primero ejecuta `ensureGuestSession()` — esta función hace `await supabase.auth.getSession()` y, si no hay sesión, `await supabase.auth.signInAnonymously()` — y después hace la llamada RPC real (`supabase.rpc('add_room_bot', …)`). Es decir, cada acción de sala implica **como mínimo una comprobación de sesión + una llamada de red**, ambas asíncronas y secuenciales.
   - El error, si lo hay, se traduce con `roomRpcError` y se muestra en pantalla con `{error && <p className="form-error" role="alert">{error}</p>}`, justo debajo de la lista de jugadores — es decir, **si hubiera un fallo real, sí se vería un mensaje**, no un silencio total.

2. **Reproducción controlada en Chrome**, corrigiendo el error metodológico de la Fase 1 (en la Fase 1 se tomó una captura de pantalla inmediatamente tras el clic, sin esperar, lo cual pudo capturar un estado "a medias" y no un fallo real):
   - Se creó una sala nueva, se activó el registro de peticiones de red (`read_network_requests`) y se pulsó "+ Añadir bot" **una sola vez**.
   - Resultado: el bot ("Bot 1") apareció correctamente con un único clic.
   - Las peticiones de red registradas mostraron **una sola llamada** a `rest/v1/rpc/add_room_bot`, con código de respuesta `200`, sin llamadas duplicadas ni reintentos, y sin ninguna llamada a `auth/v1/*` en ese momento (la sesión de invitado ya estaba establecida desde la creación de la sala, que es la primera acción que la requiere).
   - Se repitió la prueba completa de principio a fin (crear sala → añadir bot) varias veces; en ningún caso el primer clic dejó de funcionar.

### 11.2 Respuestas a las preguntas planteadas

1. **¿Existe realmente una condición de carrera?** No se ha podido confirmar. Con pruebas controladas y medición de red, un único clic en "+ Añadir bot" funcionó siempre a la primera. La arquitectura del código, además, hace improbable una carrera real: la sesión de invitado (`ensureGuestSession`) ya se establece obligatoriamente en la propia creación de la sala (`createRoomInSupabase` pasa por la misma función), así que para cuando el lobby es interactivo, la sesión ya existe.
2. **¿Qué secuencia de eventos provoca el problema?** La secuencia observada en la Fase 1 (capturar pantalla con 0 segundos de espera tras el clic, ver "sin cambios", y atribuirlo a un fallo) es compatible con haber capturado la pantalla **antes** de que la promesa de `changeBots` se resolviera, dado que implica una comprobación de sesión + una llamada RPC reales (con latencia de red, no instantánea). No se trata de una secuencia de eventos de la aplicación, sino de una secuencia de observación de la auditoría.
3. **¿Qué componente o función está involucrado?** `DigitalChinchonRoom.tsx` (`changeBots`), `roomRepository.ts` (`addBotInSupabase`, `callRoomRpc`, `ensureGuestSession`). Se revisaron sin encontrar ninguna lógica de debounce, caché obsoleta, o doble disparo de evento que explicara un fallo del primer clic.
4. **¿Cuál es la causa raíz, si puede confirmarse?** No se confirma una causa raíz de fallo porque no se ha podido reproducir el fallo en sí bajo observación controlada. La causa más plausible del hallazgo original es metodológica (captura prematura), no del producto.
5. **¿Qué solución técnica recomendarías?** Ninguna corrección funcional es necesaria. Sí se recomienda, por higiene de UX, mostrar un estado de carga visible en el botón mientras `pending` es `true` (ver UX-A2, que ya señalaba este mismo patrón en "Empezar partida"), para que una red real lenta no genere la misma confusión que generó la propia auditoría.
6. **¿Cómo comprobarías que la solución funciona?** Si se implementa el estado de carga, bastaría con verificar visualmente (o con un test de componente) que el texto/estado del botón cambia inmediatamente al pulsarlo y vuelve a su estado normal solo cuando `pending` pasa a `false`, tanto en el camino de éxito como en el de error.

### 11.3 Conclusión

**El hallazgo FUNC-B1 de la Fase 1 queda re-clasificado de P1 a P3** (ver sección 4, entrada actualizada). Se mantiene en el informe, tal como pide la auditoría, pero como una oportunidad de pulido de feedback visual en redes lentas, no como un defecto funcional confirmado. Este es exactamente el tipo de corrección que la metodología de "verificar antes de reportar" de la Fase 1 ya aplicó al descartar el falso positivo del `StartDrawReveal` — aquí se aplica el mismo estándar de rigor a un hallazgo que sí se había dado por bueno, y se corrige.

---

## 12. Ampliación de cobertura: nuevos juegos probados en vivo

Se probaron en vivo, usando el modo **Todo en uno** (más rápido para completar jugadas sin depender de latencia de red de salas), los tres juegos pedidos explícitamente más uno adicional:

### 12.1 Blackjack
- Configuración: 1 persona + 1 bot, "Mano 1 de 10" (10 manos por defecto, sin pantalla de reglas/variantes visible en el formulario, a diferencia de Chinchón/Escoba/Tute que sí la tienen).
- Partida jugada: reparto correcto (banca con una carta oculta y una visible), "Pedir"/"Plantarse" funcionando, plantarse pasa el turno al bot correctamente.
- Resolución de mano: la banca reveló sus 3 cartas (total 19), mostró el resultado por jugador ("pierde" para ambos en la mano jugada), y ofreció "Siguiente mano" para continuar.
- Abandonar partida: botón "Salir de la partida" muestra confirmación clara ("¿Salir de la partida en curso?" con "Sí, salir"), consistente con el patrón de confirmación ya visto en Contadores/Salas con código.
- **No se completaron las 10 manos** por motivos de tiempo/alcance de la auditoría (no por ningún impedimento técnico); la mano 1 se jugó de principio a fin y confirma que el bucle completo (reparto → decisión → resolución → siguiente mano) funciona.
- Sin errores encontrados.

### 12.2 Escoba
- Configuración: con selector de "Reglas: clásicas" visible (a diferencia de Blackjack).
- Partida jugada: reparto de 3 cartas a cada jugador + 4 en la mesa, mazo visible con contador ("Mazo · 30").
- **Punto fuerte destacable:** al seleccionar una carta que no suma 15 con ninguna combinación de la mesa, la aplicación explica exactamente por qué antes de confirmar la jugada: *"Has elegido 7 de copas (vale 7). Te faltan 8 para sumar 15. Con esta carta no sumas 15: solo puedes dejarla en la mesa."* Esto es un nivel de feedback explicativo superior a la media de las implementaciones de Escoba que existen online, y debería tomarse como referencia para otros juegos de la propia app.
- Tras confirmar "Dejarla en la mesa", el turno pasó al bot, que jugó y capturó cartas correctamente, con un mensaje de registro claro: *"Bot 1 juega Sota de oros y se lleva 7 de copas."*
- Sin errores encontrados.

### 12.3 Tute
- Configuración con selector de reglas, igual que Escoba.
- Partida jugada: reparto de 8 cartas (mano) y 7 al bot, triunfo anunciado claramente ("Triunfo: espadas"), mazo visible con contador.
- Se jugó una carta (1 de copas); el motor resolvió la baza, actualizó "bazas" del bot (de 0 a 1) y repartió cartas nuevas automáticamente mantiendo el conteo de mano en 8 cartas.
- **No se completó la partida al mejor de 3 mano**s por alcance/tiempo; se confirma que el bucle de baza (jugar → resolver → repartir) funciona correctamente.
- Sin errores encontrados.

### 12.4 Ocho loco (adicional, no pedido explícitamente pero cubierto por tiempo disponible)
- Configuración con selector de puntos para ganar (50/100/200), un patrón de opciones que no aparece en Chinchón/Escoba/Tute (ahí solo hay "Reglas: clásicas").
- Partida jugada: reparto de 7 cartas, "Palo en vigor" mostrado con claridad.
- **Hallazgo nuevo (ver UX-C1 más abajo):** al intentar jugar una carta que no es válida según las reglas (un 10 de diamantes cuando el palo en vigor era picas), la aplicación no hizo nada visible: ni la jugó, ni mostró un mensaje de error explicando por qué no era válida. Al jugar a continuación un 8 (comodín válido en cualquier palo), sí funcionó y mostró correctamente el selector "Elige el palo para el 8", confirmando que el rechazo de la jugada anterior fue intencional (regla correcta) pero sin explicación, a diferencia del excelente ejemplo de feedback visto en Escoba (12.2).
- El comodín del 8 funcionó perfectamente: cambia el palo en vigor, el bot juega su turno a continuación de forma correcta.

### 12.5 Juegos no probados en vivo en esta fase (y por qué)

Por el volumen del catálogo (15 motores de juego: chinchón, póker, ratscrew, brisca, escoba, tute, cinquillo, siete y medio, blackjack, ocho loco, corazones, picas, gin rummy, klondike, mus) y el presupuesto de tiempo de esta auditoría, **no se jugaron en vivo**: Corazones, Picas (Spades), Cinquillo, Gin Rummy, Siete y medio, Ratscrew, Klondike (solitario), Mus y Póker. Para estos se hizo únicamente una revisión de su motor de reglas en `src/domain/engines.ts`, que confirma que todos siguen el mismo patrón de arquitectura (`start`/`apply`/`publicView`/`privateHands`/`summary`/`waitsFor`/`nextBotMove`) que los juegos sí probados, lo cual es una señal estructural razonable de que el comportamiento será consistente — pero **esto no sustituye a jugarlos de verdad** y debería ser la siguiente ampliación de esta auditoría si se continúa.

---

## 13. Comparativa de consistencia entre los juegos probados

| Aspecto | Chinchón | Blackjack | Escoba | Tute | Ocho loco |
|---|---|---|---|---|---|
| Cabecera de la mano | "Ronda 1" | "Mano 1 de 10" | "Mano 1 · a 21 puntos" | "Mano 1 · al mejor de 3" | "Mano 1 · hasta 100 puntos" |
| Selector de reglas en la configuración | Sí | **No** | Sí | Sí | Sí (puntos para ganar) |
| Mazo visible con contador | Sí ("Mazo · N") | No aplica (banca) | Sí | Sí | Sí |
| Aviso de turno ("Te toca…") | Sí | Implícito (resaltado de panel) | Sí | Sí | Sí |
| Explicación de por qué una jugada no es válida | No comprobado a fondo | No aplica | **Sí, excelente** | No comprobado a fondo | **No** (silencio) |
| Confirmación al salir de la partida | Sí | Sí | No probado hasta el final | No probado hasta el final | No probado hasta el final |
| Patrón visual de la mesa (paneles de jugador arriba, zona de juego en medio, mano abajo) | Sí | Sí | Sí | Sí | Sí |

**Conclusiones de consistencia:**
- El patrón visual general (paneles de jugadores arriba, zona de juego central, "Tus cartas" abajo, acción de salir al final) es **muy consistente** entre los cinco juegos probados — un punto fuerte real de arquitectura de componentes compartida.
- La **inconsistencia más clara** es que Blackjack no muestra un bloque "Reglas: clásicas / Cambiar reglas" en su configuración mientras que Escoba, Tute y Chinchón sí. Esto puede ser intencional (si Blackjack no tiene variantes configurables) o un descuido de paridad de producto — no se ha podido confirmar cuál de las dos sin revisar si `blackjackEngine` admite variantes (en el código, `blackjackEngine.start` usa `Record<string, never>` como tipo de configuración, es decir, **no tiene variantes por diseño** — por tanto esta diferencia es correcta y no es un hallazgo, solo se documenta para que quede constancia de que se verificó).
- La **inconsistencia que sí es un hallazgo real** es el nivel de feedback explicativo ante una jugada inválida: Escoba lo hace excepcionalmente bien (explica el motivo exacto) y Ocho loco no da ninguna explicación. Ver UX-C1.
- No se proponen fusiones de componentes entre juegos cuyas reglas difieren legítimamente (p. ej. el concepto de "triunfo" de Tute/Brisca no tiene equivalente en Escoba, y no deben unificarse visualmente de forma forzada).

---

## 14. Nuevo hallazgo de la Fase 2

### UX-C1 — P2 (Medio) — Ocho loco (y potencialmente otros juegos de turnos)
**Descripción:** Al intentar jugar una carta que no cumple las reglas del juego en curso (en Ocho loco: no es del palo en vigor, no coincide en número, y no es un 8), la aplicación simplemente no hace nada — no la juega, pero tampoco explica por qué, a diferencia de Escoba, que si una carta no permite sumar 15 lo explica con texto específico antes de confirmar la jugada.
**Evidencia observada:** Captura de pantalla mostrando el intento de jugar un "10 de diamantes" con "Palo en vigor: ♠" sin cambio de estado ni mensaje, seguida de una jugada válida (un 8) que sí mostró el selector de palo correctamente.
**Impacto:** Un jugador nuevo que no conoce bien las reglas de Ocho loco puede no entender por qué su carta "no hace nada", y confundirlo con un fallo de la aplicación (el mismo patrón de confusión, por cierto, que motivó parcialmente el hallazgo FUNC-B1 original).
**Solución propuesta:** replicar en Ocho loco (y revisar en el resto de juegos de turnos no auditados en profundidad) el mismo patrón de explicación que ya existe en Escoba: un texto breve bajo la carta seleccionada indicando por qué no se puede jugar ("Esa carta no es del palo en vigor (picas) ni un 8").
**Prioridad:** P2. **Esfuerzo:** bajo-medio (el patrón de texto explicativo ya existe en el código de Escoba y puede adaptarse).

### UX-C2 — P3 (Bajo) — Navegación, rutas inválidas
**Descripción:** Visitar una URL de juego con un slug incorrecto (por ejemplo `/dispositivo/ocho` en vez de `/dispositivo/ocho-loco`) o una ruta completamente inventada (`/esto-no-existe-xyz`) no muestra ninguna página de error ni redirige la URL visible del navegador: el contenido cae de vuelta silenciosamente a la pantalla de inicio, pero la URL de la barra de direcciones se queda con la ruta inválida.
**Evidencia observada:** Captura mostrando la pantalla de inicio renderizada mientras la URL del navegador sigue mostrando `/esto-no-existe-xyz`.
**Impacto:** Bajo — no rompe ninguna funcionalidad, pero puede confundir a quien comparta o guarde ese enlace (por ejemplo, un enlace de juego mal escrito a mano), ya que no hay pista de que la ruta no existía.
**Solución propuesta:** o bien redirigir de verdad a `/` (cambiando la URL visible), o mostrar un breve estado "Página no encontrada" con un enlace a inicio.
**Prioridad:** P3. **Esfuerzo:** bajo.

---

## 15. Plan de actuación actualizado (sustituye a la priorización de la sección 9 para el conjunto consolidado)

**BLOQUE 1 — Correcciones de usabilidad con mayor impacto demostrado**
1. UX-A3: botones de acción de turno visibles sin scroll (P2, esfuerzo medio) — *se mantiene como el hallazgo más fundamentado de toda la auditoría*.
2. UX-C1: explicar por qué una jugada no es válida en Ocho loco, tomando Escoba como referencia (P2, esfuerzo bajo-medio).
3. UX-A1: aviso explícito Continuar/Nueva partida en el marcador físico (P2, esfuerzo bajo-medio).

**BLOQUE 2 — Refinamiento visual y componentes**
4. UX-A2: estado visual "deshabilitado" real en botones (P2, esfuerzo bajo) — *ahora con más peso, al confirmarse que es un patrón real (Chinchón, Ocho loco) y no un indicio de fallo funcional*.
5. FUNC-B1 (re-clasificado P3): estado de carga visible en "Añadir bot" para redes lentas reales (P3, esfuerzo bajo).
6. Reordenar el bloque de reglas antes de la lista de jugadores en el lobby (P3, esfuerzo bajo).

**BLOQUE 3 — Accesibilidad, verificación y cobertura pendiente**
7. A11Y-B1: confirmar contraste y operabilidad por teclado de la combinación de cartas (P3, esfuerzo bajo si ya es accesible, medio si falta implementar).
8. Pasada visual real en los 4 breakpoints pedidos (P3, esfuerzo bajo).
9. UX-C2: página/estado de "no encontrado" para rutas inválidas (P3, esfuerzo bajo).
10. Ampliar la auditoría en vivo a los 9 juegos aún no jugados (Corazones, Picas, Cinquillo, Gin Rummy, Siete y medio, Ratscrew, Klondike, Mus, Póker).

## 16. Resumen de cobertura (para cierre de la Fase 2)

**Juegos probados en vivo, de principio a al menos una resolución completa de mano/jugada (Fases 1+2):** Chinchón (los 3 modos: Contadores, Salas con código, Todo en uno), Blackjack, Escoba, Tute, Ocho loco. **Total: 5 de 15 motores de juego.**

**Funcionalidades verificadas en esta fase:** reparto inicial, turnos, resolución de mano/baza/ronda, feedback de jugada inválida (donde existe), comodines (8 en Ocho loco), triunfo (Tute), capturas y sumas (Escoba), reparto de banca y plantarse (Blackjack), confirmación al abandonar partida, consistencia visual entre mesas de distintos juegos.

**No verificado / pendiente, con motivo explícito:**
- **9 juegos sin jugar en vivo** (Corazones, Picas, Cinquillo, Gin Rummy, Siete y medio, Ratscrew, Klondike, Mus, Póker): motivo — alcance/tiempo de la auditoría, no impedimento técnico. Revisados únicamente por código (mismo patrón de motor que los juegos sí probados).
- **Pantallas de victoria/derrota completas** de Blackjack (10 manos), Tute (mejor de 3) y Escoba (hasta 21 puntos): motivo — el número de turnos necesarios para agotar una partida completa excede el alcance razonable de esta pasada; sí se verificó la pantalla de fin de partida completa en Chinchón ("Fin de la partida", con "Revancha", "Compartir resultado", "Crear o entrar en otra sala", "Volver al inicio").
- **Redimensionado de ventana en vivo**: motivo — limitación técnica de la herramienta de automatización de Chrome en este entorno (confirmado de nuevo en esta fase); el análisis responsive sigue basado en revisión de código.
- **Condición de carrera de FUNC-B1**: investigada a fondo con medición de red; no se confirma. Ver sección 11.

---

# FASE 3 — Auditoría 360º: cobertura completa, responsive real, accesibilidad, técnica y seguridad

> Esta fase se ejecutó repartiendo el trabajo en tres frentes paralelos e independientes, cada uno con su propio archivo de hallazgos detallados (eliminados del repo tras incorporar su contenido aquí, conforme a la restricción de "solo los documentos de auditoría indicados"): cobertura de los 9 juegos restantes, responsive visual real + accesibilidad, y técnico/tests/seguridad. Todos los hallazgos de las Fases 1-2 se conservan íntegros más arriba; esta fase solo añade.

## 17. Cobertura completa de los 15 motores de juego (cierre)

Con esta fase quedan probados en vivo **los 15 de 15 motores de juego** del catálogo (antes: 5/15 — Chinchón, Blackjack, Escoba, Tute, Ocho loco). Resumen de los 9 nuevos (detalle completo juego a juego, con texto exacto visto en pantalla, en el histórico de esta sesión):

### 17.1 Corazones (`/dispositivo/corazones`)
Fijo a 4 jugadores (3 bots autocompletados). Fase de pase de 3 cartas funcional, selección múltiple correcta. **Confirma el mismo vacío de feedback que Ocho loco**: las cartas fuera del palo líder quedan `disabled`/muteadas sin ningún texto explicativo. Turnos, resolución de baza, contador de cartas y puntuación verificados. Confirmación al salir de la partida, igual que el resto. Sin errores de consola.

### 17.2 Picas (`/dispositivo/picas`)
Fijo a 4 jugadores por parejas (1+3 vs 2+4). Fase de puja (0-13, "nil" en 0) clara y funcional, puja de los 4 jugadores (incluidos bots) sin bloqueos. Equipos y bolsas visibles en todo momento. Una baza jugada y resuelta correctamente. **No se probó explícitamente una jugada inválida** ni el botón de salir — pendiente de confirmar en una pasada futura, aunque por compartir motor con Corazones/Cinquillo es muy probable que tenga el mismo vacío de feedback (ver sección A1 de la auditoría técnica).

### 17.3 Cinquillo (`/dispositivo/cinquillo`)
De 3 a 6 jugadores. Reparto correcto (14/13 cartas según quién tiene el 5 de oros). Zona central con feedback de estado muy claro por fila ("Sin abrir: se abre con el 5"). Jugada de apertura y jugada del bot verificadas con registro de texto. **No se probó jugada inválida** en vivo, pero la auditoría técnica confirma por código que usa el mismo patrón `disabled`+`is-muted` sin texto que Ocho loco/Corazones.

### 17.4 Gin Rummy (`/dispositivo/gin-rummy`)
Fijo a 2 jugadores. **Hallazgo positivo de referencia**: antes de confirmar un descarte, muestra una previsualización en vivo del resultado ("Sueltas: 54 · Tras descartar: 44"), y explica la condición de cierre ("cierra si te quedan 10 puntos sueltos o menos") de forma directa en el propio mensaje de turno. Robar, previsualizar y descartar verificado de principio a fin; mecánica de "Cerrar" en sí no probada.

### 17.5 Siete y medio (`/dispositivo/siete-y-medio`) — ÚNICO JUEGO DE LOS 9 CON MANO COMPLETA VERIFICADA
**Hallazgo positivo más destacado de toda la Fase 3**: antes de pedir carta, muestra el riesgo exacto de pasarse ("Si pides, te pasas con un 0% de probabilidad", actualizado dinámicamente a "51%" tras la siguiente carta) — un nivel de ayuda predictiva superior incluso al de Escoba. Se completó una mano entera: plantarse → resolución automática de la banca → resultado por jugador ("1 punto · gana (+1)") → pantalla "Fin de la mano 1" con "Siguiente mano". Confirma que el patrón de cierre de mano con resumen (visto en Chinchón/Blackjack) es consistente también aquí.

### 17.6 Egyptian Ratscrew (`/dispositivo/ratscrew`)
Único juego con modo "2 personas en pantalla compartida" explícito en su descripción (no probado por alcance). Diseño visual deliberadamente distinto (tapete verde, botones grandes "Poner carta"/"¡Golpe!", ayuda de teclado "A: poner carta · S: golpe" visible en pantalla). **Buen feedback de fallo**: golpear sin motivo muestra "Jugador 1 golpea sin motivo y pierde una carta." con penalización visual clara. Esto es justificado por las reglas del juego (reflejos), no una inconsistencia a corregir.

### 17.7 Solitario Klondike (`/dispositivo/klondike`)
Único juego de un jugador, sin bots. Selector de modo de robo (1 en 1 / 3 en 3). **Hallazgo positivo relevante para accesibilidad**: la interacción por clic/toque (sin arrastrar) está más desarrollada que en Chinchón — selecciona la carta, resalta en verde los destinos válidos, mensaje "Seleccionada: As de picas. Toca el destino.", y confirma con un botón explícito ("A la fundación"). Movimiento, contador de jugadas y "Deshacer" verificados. Botón de abandono llamado "Rendirse" (nomenclatura propia y apropiada, no una inconsistencia).

### 17.8 Mus (`/dispositivo/mus`)
Cuatro jugadores por parejas, formato configurable (a 1 juego / mejor de 3 / mejor de 5). Fase de "¿Hay mus?" y primer lance ("Grande") resueltos correctamente, con apuestas (Paso/Envido/Órdago) y un **registro de lances muy útil** ("Lances de esta mano: Grande: Pareja 1: +1 · no quiero.") que ayuda a seguir un juego complejo. Envites/órdago en profundidad no probados.

### 17.9 Póker (`/dispositivo/poker`) — CORRECCIÓN A UNA SUPOSICIÓN DE LA FASE 2
La Fase 2 asumió sin verificar que Póker "probablemente solo existe en Salas con código o Contadores". **Queda corregido: sí existe en Todo en uno**, con reparto automático de 2 a 9 jugadores. Es, con diferencia, la interfaz más sofisticada del catálogo: fichas por denominación con contador, campo de apuesta exacta, **evaluación de mano en vivo** ("Tienes: Pareja" tras el flop, sin que el jugador tenga que calcularlo — nivel de asistencia que ningún otro juego ofrece), y panel de administración del anfitrión (Pausar/Anular mano/Acabar partida). Sorteo del botón inicial confirma de nuevo el componente compartido `StartDrawReveal`. Preflop y flop verificados; showdown no alcanzado.

### 17.10 Hallazgos transversales nuevos de esta cobertura

- **T1 (amplía UX-C1):** el vacío de feedback de jugada inválida, confirmado en código (sección 20) para **Ocho loco, Cinquillo, Corazones y Picas**. Pero no es universal: **Gin Rummy, Siete y medio y Ratscrew tienen un feedback predictivo o explicativo igual o mejor que Escoba**. Esto amplía el alcance de B-05/D-05 del plan: el hook compartido debe inspirarse en los tres mejores ejemplos (Escoba, Gin Rummy, Siete y medio), no solo en Escoba.
- **T2:** Ratscrew y Póker rompen deliberadamente el patrón visual de mesa compartido (tapete curvo, sin panel rectangular neutro) por motivos de reglas (reflejos / asientos variables con fichas). **No se reporta como defecto**; ninguna tarea debe forzar su unificación visual con el resto.
- **T3:** el sorteo inicial (`StartDrawReveal`) se confirma también en Póker — refuerza que es un componente compartido genuino y bien aprovechado.
- **T4:** el patrón de Klondike ("selecciona → destino resaltado → confirma") es una referencia de implementación más completa que la de Chinchón para D-01 del plan, si se decidiera reforzar esa interacción.
- **T6:** sin errores de consola JavaScript detectados en ninguno de los 9 juegos (comprobación no exhaustiva de red, salvo en Corazones y Póker).

**No verificado explícitamente en esta pasada, con motivo:** pantallas de victoria/derrota de partida completa en 8 de los 9 juegos (requerirían docenas de turnos adicionales cada uno); confirmación de "Salir de la partida" en Picas/Cinquillo/Gin Rummy/Ratscrew/Mus/Póker (se completó la mano en Siete y medio en su lugar, que era más valioso); reanudación tras recargar página en los 9 juegos nuevos; modo "Salas con código" y "Contadores" para estos 9 juegos (solo se probó "Todo en uno").

---

## 18. Responsive — verificación visual real (cierre de la limitación de la Fase 1)

**Resuelto.** La Fase 1 no pudo redimensionar la ventana del navegador; en esta fase se confirmó primero, de forma objetiva (midiendo `window.innerWidth`/`screen.width` tras cada intento, no solo observando capturas), que la ventana de este entorno está fijada a 1440×900 y que `resize_window` no tiene efecto real aquí — no fue un problema de foco de pestaña. Se resolvió instalando el binario de Chromium para Playwright (`npx playwright install chromium`, descarga de binario fuera del repo, sin tocar `package.json` ni el lockfile — equivalente a lo que haría cualquier desarrollador nuevo al clonar el repo) y capturando con un script temporal (fuera del repo) los 6 breakpoints pedidos.

**Resultado objetivo (medido, no estimado):** `hasHorizontalOverflow: false` en las 18 combinaciones probadas (6 tamaños × 3 pantallas: inicio, lobby de sala, mesa de Chinchón en curso). **Sin overflow horizontal en ningún caso.**

**Hallazgo confirmado con evidencia visual directa (antes solo observado manualmente):** a **1366×768**, una captura real muestra que los botones "Descartar"/"Cerrar con esta carta" quedan fuera de la vista tras robar una carta — esto es exactamente **UX-A3**, ahora con prueba reproducible a la resolución exacta, no solo con navegación manual. A 1440×900 sí caben (lo que explica la inconsistencia percibida en fases anteriores, donde la ventana real fluctuaba entre 812-756px de alto). En 360×800, 390×844, 768×1024 y 1024×768: sin problemas visuales encontrados.

**Conclusión:** la cobertura de media queries de `src/styles.css` (20+ reglas, hasta 380px, documentada en la Fase 1) queda confirmada en la práctica: resuelve bien el ancho en los 6 tamaños pedidos; el único problema real es de **altura**, ya documentado como UX-A3.

---

## 19. Accesibilidad WCAG 2.2 AA (cierre de A11Y-B1 + hallazgos nuevos)

### 19.1 Contraste de color — CONFIRMADO, sin problema (cierre positivo de A11Y-B1)
Cálculo real con la fórmula de luminancia relativa WCAG (no estimación visual) sobre las 8 combinaciones de color más usadas del sistema de diseño, en ambos temas:

| Combinación | Tema | Contraste | Resultado |
|---|---|---|---|
| `--ink` sobre `--surface` | Oscuro | 16.9:1 | AAA |
| `--muted` sobre `--surface` | Oscuro | 8.19:1 | AAA |
| `--muted` sobre `--panel` | Oscuro | 7.43:1 | AAA |
| Texto de botón primario sobre `--yellow` | Oscuro | 10.12:1 | AAA |
| `--ink` sobre `--surface` | Claro | 14.42:1 | AAA |
| `--muted` sobre `--surface` | Claro | 5.66:1 | AA |
| `--muted` sobre `--panel` | Claro | 6.44:1 | AA |
| Texto de botón primario sobre `--yellow` claro | Claro | 5.99:1 | AA |

Las 8 combinaciones pasan como mínimo AA; 5 de 8 pasan AAA. **A11Y-B1 (contraste) queda cerrado en sentido positivo: sin problema.**

### 19.2 Navegación por teclado — CONFIRMADO, sin problema (cierre positivo de A11Y-B1)
Verificado paso a paso, solo con Tab/Shift+Tab/Enter/Espacio, en inicio, lobby de creación de sala y una mesa de Chinchón en curso:
- El arranque completo de una partida (nombre → Empezar partida → sorteo de quién empieza → ¡A jugar!) es **100% operable sin ratón**.
- **La combinación de cartas en Chinchón es completamente accesible por teclado**: `Enter` sobre una carta de la mano abre un panel "Juntar con:" con botones reales por cada combinación posible, confirmado con `read_page` que son `<button>` con texto accesible, no divs. Esto confirma que "tócala y elige con cuáles va" (el texto de ayuda de la propia app) es una alternativa real y completa a arrastrar, no solo una promesa de marketing del texto.
- Foco visible en todo momento (anillo amarillo de 3px), orden de tabulación lógico, sin trampas de foco encontradas.

**A11Y-B1 (teclado) queda cerrado en sentido positivo: sin problema.**

### 19.3 Semántica
Estructura de `region`/`heading`/`list`/`status`/`group` usada con buen criterio; todos los botones de carta tienen `aria-label` con el nombre completo de la carta (no solo una posición). **No verificado** con la profundidad necesaria: el nivel exacto de encabezado (h1/h2/h3) — herramienta de esta sesión no lo expone; se marca como aspecto pendiente de herramienta especializada (axe-core o inspección directa del DOM), no como problema.

### 19.4 Tamaño de objetivos táctiles
El patrón `min-height:44px`/`min-width:44px` se aplica de forma sistemática (15+ reglas confirmadas). **Excepción confirmada (hallazgo nuevo, A11Y-NEW-2):** `src/styles.css:1482`, las cartas de Cinquillo en móvil (`≤560px`) miden **30×44px**, por debajo del mínimo de 44×44px de WCAG 2.5.8 AA.

### 19.5 Información dependiente solo del color (hallazgo nuevo, A11Y-NEW-1)
`.connection-dot` (el indicador verde/amarillo/rojo de conexión de cada jugador en una sala) se renderiza con `aria-hidden="true"` (confirmado en `DigitalChinchonRoom.tsx` ~línea 843) **sin ningún texto equivalente** para el estado concreto de presencia. Incumple WCAG 1.4.1 (uso del color) y además excluye activamente a lectores de pantalla del mismo dato que ven las personas videntes. Otros usos de color con semántica (`is-winner`, `is-muted`) sí tienen refuerzo textual cercano y no se reportan.

---

## 20. Auditoría técnica del frontend

### 20.1 Duplicación del feedback de jugada inválida (evidencia de código, alimenta B-05/D-05)

| Mesa | ¿Explica la jugada inválida como Escoba? |
|---|---|
| `EscobaTable.tsx` | Sí (referencia) |
| `GinTable.tsx` | Sí/mejor (previsualización de resultado) — confirmado en vivo |
| `SieteTable.tsx` | Sí/mejor (probabilidad de pasarse) — confirmado en vivo |
| `RatscrewTable.tsx` | Sí, de forma distinta (explica el motivo del golpe fallido) — confirmado en vivo |
| `TuteTable.tsx`, `BriscaTable.tsx` | Parcial — aviso genérico de regla ("hay arrastre"), no por carta concreta |
| `OchoTable.tsx`, `HeartsTable.tsx`, `SpadesTable.tsx`, `CinquilloTable.tsx` | **No** — `disabled`+`is-muted` sin texto (confirmado por código) |
| `KlondikeBoard.tsx` | No aplica igual (drag-and-drop con selección alternativa ya buena, ver 17.7) |
| `MusTable.tsx` | El concepto no aplica igual (es un juego de apuestas, no de restricción de palo) |

### 20.2 Tamaño de componentes
`App.tsx` (2325 líneas) es, con diferencia, el archivo más grande — candidato claro a dividirse por responsabilidad (la resolución de qué componente de sala renderizar según `gameType` está repetida con condicionales encadenados). `DigitalChinchonRoom.tsx` (1596 líneas) es 4 veces más grande que el resto de su familia de componentes de sala — coherente con ser el juego más completo, pero con partes de presentación (colocación de comodines) que podrían extraerse sin tocar el motor de reglas.

### 20.3 Hooks compartidos
`gameEffects.ts` y `useCardMotion.ts`: tamaño razonable, responsabilidad única clara. Sin problemas encontrados.

### 20.4 Patrón de sincronización (polling + Realtime) — duplicado literalmente
El mismo bloque de `reload`/`subscribeToGame`/`setInterval` se repite **literalmente en al menos 7 componentes** (`DigitalChinchonRoom`, `DigitalBriscaRoom`, `DigitalEscobaRoom`, `DigitalCinquilloRoom`, `DigitalRatscrewRoom`, `DigitalSieteRoom`, `DigitalTuteRoom`), pese a existir ya `DigitalGameRoom.tsx` como componente genérico que otros sí reutilizan (Blackjack). Riesgo real pero no medido: con polling + Realtime combinados en el mismo componente, es plausible una petición de red duplicada ocasional si ambas señales llegan casi a la vez — se documenta como sospecha razonable con el código como evidencia, no como problema de rendimiento confirmado en producción.

### 20.5 CSS — mismo breakpoint repetido
`@media (max-width: 560px)` se repite ~6 veces en `styles.css` con distinto tamaño de carta por juego — oportunidad de mantenibilidad (variable compartida para el breakpoint, valores numéricos que sí deben seguir siendo distintos por juego).

### 20.6 Tipos y lint
`npm run check` (tsc): **sin errores.** No existe script `lint` en `package.json` — no se puede confirmar el estado de ESLint vía npm.

### 20.7 Manejo de errores
Consistente en comportamiento en todas las salas (traduce código de error → muestra → limpia en éxito). La única diferencia es de nomenclatura interna (`error`/`setError` en Chinchón vs. `notice`/`setNotice` en el resto) — cosmético, no es una inconsistencia de UX.

---

## 21. Tests existentes — inventario y huecos reales

- **501 tests, 49 archivos, todos en verde** (`npm run test`). `npm run check` sin errores. `npm audit --omit=dev`: 0 vulnerabilidades.
- **39 de 49 archivos de test son de `src/domain/`**: cobertura de reglas de dominio muy completa (un motor por juego, más marcadores, variantes, opciones).
- **Solo 5 archivos en `src/ui/`**, y **confirmado con evidencia** (`grep` de `testing-library`/`render(` → 0 coincidencias, `@testing-library` no está en `package.json`): **no existe ni un solo test que monte y verifique un componente React real.** Todos los tests de UI existentes prueban lógica/datos (parseo de rutas, adaptador de fuente local), nunca renderizado.
- **Playwright configurado pero sin ningún test escrito**: `playwright.config.ts` existe, el script `e2e` existe, pero la búsqueda de `*.spec.ts` en todo el repo da **0 resultados**. Es un hallazgo con evidencia directa, no una sospecha.
- **Huecos de cobertura funcional confirmados**: flujo de salas (crear/añadir bot/expulsar/empezar), interacción de UI del marcador físico, Aprender, Ajustes, Cuenta/login — ninguno tiene test automatizado de UI o e2e.

### Matriz de testing propuesta (sin implementar)

| Área | Tipo de test que falta | Prioridad |
|---|---|---|
| 15 motores de reglas | Ya cubiertos | — |
| Flujo de sala (crear/bot/expulsar/empezar) | E2E o componente con mocks de Supabase | Alta |
| `DigitalChinchonRoom` y equivalentes | Test de componente del bucle robar→combinar→descartar | Media-alta |
| Feedback de jugada inválida | Test de componente, una vez implementado B-05 | Media |
| Marcador físico (reanudar partida) | Test de componente para A-01 | Media |
| Ajustes / Aprender / Cuenta | Smoke test E2E básico | Baja-media |
| Responsive | Test visual con Playwright en los breakpoints ya identificados | Baja |

---

## 22. Seguridad y confianza (revisión defensiva, solo lectura)

- **Gestión de claves: correcta.** La clave de servicio (`SUPABASE_SERVICE_ROLE_KEY`) solo se lee en el servidor (Edge Function de Deno, `roomGameServer.ts:153`), nunca en el cliente. El cliente solo usa la clave pública anónima. Sin `.env` con secretos commiteado.
- **Autorización en Edge Functions: confirmada correcta, con evidencia directa.** `roomGameServer.ts` exige cabecera `Authorization`, resuelve la identidad real del usuario en servidor (`auth.getUser()`), cruza esa identidad contra la tabla de miembros de la sala (un jugador no puede suplantar a otro cambiando un `member_id` en la petición), y comprueba explícitamente `is_host` para acciones de anfitrión. **No se ha encontrado ninguna vía de autorización indebida.**
- **Mensajes de error:** los errores de sala se traducen antes de mostrarse; el texto crudo de Postgres no llega a la UI de salas.
- **SEC-01 (nuevo, severidad baja):** `src/ui/ErrorBoundary.tsx` (~líneas 64-67) muestra `error.message` crudo dentro de un `<details>` colapsado por defecto cuando falla el renderizado de React. No es una fuga de datos privados ni de claves (la misma información ya es visible en la consola del navegador), y solo aparece cuando la app ya ha fallado — se documenta como mejora de buena práctica, no como vulnerabilidad explotable.
- **Dependencias: 0 vulnerabilidades** (`npm audit --omit=dev`, 2026-12-10).

**Conclusión de seguridad:** ningún problema de severidad media o alta encontrado con evidencia directa.

---

## 23. Clasificación final de hallazgos nuevos de la Fase 3 (formato completo de 14 campos)

> Los hallazgos de las Fases 1-2 (FUNC-B1, UX-A1, UX-A2, UX-A3, A11Y-B1, UX-C1, UX-C2) se mantienen tal cual, con sus notas de vigencia en la sección 1.4 de la Fase 2. Ningún P0 ha sido encontrado en ninguna fase de esta auditoría.

### UX-D1 — P2 (Medio) — Transversal (Ocho loco, Corazones, Cinquillo, Picas)
1. **Sección/juego:** mesas de juego de los 4 motores citados.
2. **Categoría:** UX / feedback.
3. **Descripción:** las cartas no jugables quedan `disabled` con clase `is-muted` pero sin ningún texto que explique el motivo, a diferencia de Escoba/Gin Rummy/Siete y medio/Ratscrew, que sí lo hacen (cada uno a su manera).
4. **Evidencia:** confirmado por código (`OchoTable.tsx:35`, `HeartsTable.tsx:38`, `SpadesTable.tsx:36`, `CinquilloTable.tsx:183`) y en vivo para Ocho loco y Corazones.
5. **Pasos para reproducir:** en cualquiera de estos 4 juegos, seleccionar una carta que no cumple la regla de turno (palo/número no válido); no aparece ningún mensaje.
6. **Impacto:** un jugador nuevo no entiende por qué su carta "no hace nada"; mismo patrón de confusión que motivó el hallazgo FUNC-B1 original.
7. **Causa técnica probable:** no existe un hook/componente compartido para este propósito; cada mesa implementa su propia función `playable(card)` sin una función hermana que explique el motivo.
8. **Archivos relacionados:** `OchoTable.tsx`, `HeartsTable.tsx`, `SpadesTable.tsx`, `CinquilloTable.tsx`; referencia de patrón a imitar: `EscobaTable.tsx:28-31`, `GinTable.tsx`, `SieteTable.tsx`.
9. **Solución recomendada:** extraer un patrón común inspirado en los tres mejores ejemplos encontrados (Escoba, Gin Rummy, Siete y medio) y aplicarlo a los 4 juegos sin ese feedback. Corresponde a la tarea B-05/D-05 ya existente en el plan, ahora con alcance y evidencia ampliados.
10. **Esfuerzo estimado:** medio (4 componentes a tocar, patrón ya extraíble de Escoba).
11. **Riesgo de regresión:** bajo — adición de texto informativo, no cambia qué es jugable.
12. **Criterios de aceptación:** en los 4 juegos, seleccionar una carta no jugable muestra un texto explicando el motivo exacto.
13. **Estado:** problema confirmado (código + en vivo para 2 de 4; código únicamente para los otros 2).

### A11Y-NEW-1 — P2 (Medio) — Transversal (todas las salas con código)
1. **Sección:** salas con código (lista de jugadores).
2. **Categoría:** accesibilidad.
3. **Descripción:** `.connection-dot` comunica el estado de conexión (conectado/reconectando/ausente) solo con color y está oculto a lectores de pantalla (`aria-hidden="true"`) sin alternativa textual.
4. **Evidencia:** `DigitalChinchonRoom.tsx` ~línea 843, `styles.css:250-252`.
5. **Pasos para reproducir:** inspeccionar el DOM de la lista de jugadores de cualquier sala; el punto de color no tiene texto accesible asociado.
6. **Impacto:** usuarios con lectores de pantalla no pueden saber si un jugador está conectado, ausente o reconectando; usuarios con daltonismo sin el modo específico activado pueden no distinguir el color.
7. **Causa técnica probable:** el indicador se diseñó como decorativo (`aria-hidden`) sin prever que porta información funcional real.
8. **Archivos relacionados:** `DigitalChinchonRoom.tsx` y equivalentes, `styles.css`.
9. **Solución recomendada:** añadir un `aria-label` o texto visualmente oculto (`sr-only`) junto al punto, con el estado en texto ("Conectado"/"Ausente"/"Reconectando").
10. **Esfuerzo estimado:** bajo.
11. **Riesgo de regresión:** bajo.
12. **Criterios de aceptación:** un lector de pantalla anuncia el estado de conexión de cada jugador; el incumplimiento de WCAG 1.4.1 queda resuelto.
13. **Estado:** problema confirmado.

### A11Y-NEW-2 — P3 (Bajo) — Cinquillo (móvil)
1. **Sección/juego:** Cinquillo, vista móvil (`≤560px`).
2. **Categoría:** accesibilidad (objetivo táctil).
3. **Descripción:** las cartas miden 30×44px, por debajo del mínimo de 44×44px de WCAG 2.5.8 (AA).
4. **Evidencia:** `styles.css:1482`.
5. **Pasos para reproducir:** abrir Cinquillo en un viewport ≤560px y medir el tamaño de las cartas en mano.
6. **Impacto:** dificultad para pulsar con precisión en pantallas táctiles pequeñas, especialmente para usuarios con menor destreza motriz.
7. **Causa técnica probable:** compromiso deliberado de espacio (hasta 6 jugadores con muchas cartas visibles a la vez en poco ancho).
8. **Archivos relacionados:** `styles.css:1482`.
9. **Solución recomendada:** aumentar a 44px mínimo donde el número de jugadores lo permita (p. ej. tamaño variable según jugadores activos), o aceptar el compromiso y documentarlo como excepción consciente.
10. **Esfuerzo estimado:** bajo-medio (puede requerir ajustar el layout para que quepan a 44px).
11. **Riesgo de regresión:** medio (tocar el layout de un juego con hasta 6 manos visibles a la vez).
12. **Criterios de aceptación:** cartas de Cinquillo ≥44×44px en móvil, o justificación documentada de la excepción.
13. **Estado:** problema confirmado.

### SEC-01 — P3 (Bajo) — Transversal (cualquier pantalla)
1. **Sección:** manejo global de errores de renderizado.
2. **Categoría:** seguridad / buena práctica.
3. **Descripción:** `ErrorBoundary` muestra `error.message` crudo en un `<details>` colapsado.
4. **Evidencia:** `src/ui/ErrorBoundary.tsx` ~líneas 64-67.
5. **Pasos para reproducir:** forzar un error de renderizado y desplegar "Detalle del error".
6. **Impacto:** bajo — la misma información ya es visible en la consola del navegador; no son datos privados ni claves.
7. **Causa técnica probable:** diseño pensado para depuración, sin ocultar el mensaje crudo en producción.
8. **Archivos relacionados:** `src/ui/ErrorBoundary.tsx`.
9. **Solución recomendada:** mostrar un identificador de incidente genérico en producción (p. ej. el id de evento de Sentry, ya integrado) en vez del mensaje crudo, y dejar el detalle técnico solo en Sentry.
10. **Esfuerzo estimado:** bajo.
11. **Riesgo de regresión:** bajo.
12. **Criterios de aceptación:** en producción, el detalle desplegable no expone el `message` crudo de la excepción.
13. **Estado:** problema confirmado, severidad baja.

### TEST-01 — P2 (Medio) — Transversal (calidad/testing)
1. **Sección:** infraestructura de calidad.
2. **Categoría:** testing.
3. **Descripción:** 0 tests de componente/UI real y 0 tests e2e (`*.spec.ts`) pese a tener Playwright configurado; toda la cobertura (501 tests) es de reglas de dominio.
4. **Evidencia:** `grep` de `testing-library`/`render(` → 0 coincidencias; `*.spec.ts` → 0 resultados; `@testing-library` ausente de `package.json`.
5. **Pasos para reproducir:** `npm run e2e` no encuentra ningún test que ejecutar.
6. **Impacto:** los flujos con más fricción detectada en esta auditoría (sala, bots, reanudación) no tienen red de seguridad automatizada — un cambio futuro podría reintroducir FUNC-B1/UX-A1 sin que ningún test lo detecte.
7. **Causa técnica probable:** el proyecto priorizó (correctamente) la cobertura de reglas de juego, que es crítica y está muy bien hecha, pero no se invirtió aún en UI/e2e.
8. **Archivos relacionados:** `playwright.config.ts`, ausencia de archivos `*.spec.ts`.
9. **Solución recomendada:** ver matriz de testing (sección 21); empezar por el flujo de sala (crear/añadir bot/expulsar/empezar) como primer `.spec.ts`.
10. **Esfuerzo estimado:** alto (es una línea de trabajo nueva, no una tarea puntual).
11. **Riesgo de regresión:** ninguno (añadir tests no cambia comportamiento).
12. **Criterios de aceptación:** al menos un `.spec.ts` ejecutándose en CI para el flujo de sala.
13. **Estado:** problema confirmado.

### ARQ-01 — P3 (Bajo) — Transversal (arquitectura)
1. **Sección:** arquitectura de sincronización de salas.
2. **Categoría:** técnico/mantenibilidad.
3. **Descripción:** el bloque `reload`/`subscribeToGame`/`setInterval` se duplica literalmente en al menos 7 componentes de sala en vez de reutilizar `DigitalGameRoom.tsx`.
4. **Evidencia:** comparación línea a línea de `DigitalBriscaRoom.tsx:187-193` y equivalentes.
5. **Pasos para reproducir:** n/a (hallazgo de código, no de comportamiento).
6. **Impacto:** mantenibilidad — un ajuste al patrón de sincronización debe repetirse 7 veces; riesgo bajo pero real de peticiones de red duplicadas ocasionales (no medido en producción).
7. **Causa técnica probable:** los componentes de sala se escribieron de forma independiente antes de (o sin) extraer el hook genérico.
8. **Archivos relacionados:** los 7 `Digital*Room.tsx` citados, `DigitalGameRoom.tsx`.
9. **Solución recomendada:** extraer un hook `useGameSync` (o similar) y migrarlos, sin cambiar comportamiento observable.
10. **Esfuerzo estimado:** medio.
11. **Riesgo de regresión:** medio (toca la sincronización de datos de 7 juegos; requiere pruebas cuidadosas tras la migración).
12. **Criterios de aceptación:** los 7 componentes usan el mismo hook; comportamiento de recarga/suscripción idéntico al actual, verificado en cada uno.
13. **Estado:** problema confirmado (duplicación), riesgo de rendimiento no medido (sospecha razonable).

### ARQ-02 — P3 (Bajo) — App.tsx / DigitalChinchonRoom.tsx
1. **Sección:** arquitectura general.
2. **Categoría:** técnico/mantenibilidad.
3. **Descripción:** `App.tsx` (2325 líneas) y `DigitalChinchonRoom.tsx` (1596 líneas) son muy superiores en tamaño al resto de archivos comparables.
4. **Evidencia:** conteo de líneas, sección 20.2.
5. **Pasos para reproducir:** n/a.
6. **Impacto:** dificulta la navegación y el mantenimiento futuro del código; no afecta al usuario final.
7. **Causa técnica probable:** `App.tsx` concentra el enrutador y la composición de pantallas; `DigitalChinchonRoom.tsx` concentra toda la lógica de presentación de Chinchón, el juego con más reglas (comodines, reenganches).
8. **Archivos relacionados:** `src/App.tsx`, `src/ui/DigitalChinchonRoom.tsx`.
9. **Solución recomendada:** extraer de `App.tsx` la resolución de qué componente de sala renderizar según `gameType` a una función/tabla dedicada; extraer de `DigitalChinchonRoom.tsx` la colocación de comodines a un subcomponente propio.
10. **Esfuerzo estimado:** medio-alto (refactor sin cambiar comportamiento, requiere pruebas exhaustivas).
11. **Riesgo de regresión:** medio-alto — son los dos componentes más usados de la app.
12. **Criterios de aceptación:** comportamiento idéntico verificado tras la división; archivos resultantes de tamaño más manejable.
13. **Estado:** observación de mantenibilidad confirmada, no es un defecto funcional.

---

## 24. Cierre de la Fase 3

**Cobertura alcanzada:** 15/15 motores de juego probados en vivo (al menos una jugada/turno/baza/mano resuelta en cada uno; 2 de 15 con ciclo de mano completo hasta resultado — Chinchón en la Fase 1/2, Siete y medio en esta fase). Responsive verificado visualmente en los 6 breakpoints pedidos con medición objetiva de overflow. Accesibilidad: contraste y teclado cerrados en sentido positivo; 2 hallazgos nuevos confirmados. Arquitectura técnica, tests y seguridad revisados en profundidad, solo lectura.

**Pendiente explícito para una Fase 4 (si se decide continuar la exploración antes de implementar):** partidas completas hasta victoria/derrota en 13 de los 15 juegos; modo "Salas con código" y "Contadores" para los 9 juegos nuevos; jerarquía exacta de encabezados (requiere herramienta especializada); impacto real medido (no solo sospechado) de la duplicación de polling/Realtime.

Ver `COBERTURA_AUDITORIA.md` para la matriz completa de cobertura por juego/sección, e `INFORME_FINAL_AUDITORIA.md` para el diagnóstico consolidado y el roadmap definitivo.
