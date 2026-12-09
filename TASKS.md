# Tareas por fases

## Convenciones

- Cada tarea debe terminar con una evidencia verificable.
- Las decisiones pendientes deben resolverse antes de tareas que dependen de ellas.
- No marcar una tarea como hecha solo por haber creado el archivo o el componente.
- Las tareas descritas aquí son planificación; no constituyen implementación.

## Fase 0 — Decisiones

- [x] Confirmar el MVP: chinchón primero y Texas Hold'em como hito siguiente.
- [x] Confirmar límites de jugadores, barajas y modos.
- [x] Confirmar código corto, enlace compartible y QR futuro.
- [x] Confirmar validez de 24 horas para códigos y enlaces de invitación.
- [x] Confirmar invitados temporales e identidad persistida localmente.
- [x] Confirmar sala de 30 minutos y persistencia tras cerrar navegador.
- [x] Confirmar deshacer por ronda y permisos del administrador.
- [x] Confirmar Supabase Postgres, Supabase Realtime y RLS por pertenencia a sala.
- [x] Confirmar el modelo de eventos con jugador, tipo, datos, versión, fecha y checkpoints por ronda.
- [x] Confirmar pausa indefinida tras 30 segundos, control temporal o expulsión por el anfitrión y ausencia de ventajas.
- [x] Confirmar el alcance inicial de Texas Hold'em digital: partida básica completa de 2-9 jugadores.
- [x] Confirmar que torneos, recompensas y variantes de Texas Hold'em quedan fuera del alcance inicial.
- [x] Definir pantallas mínimas, estados y matriz de soporte responsive en `DESIGN_GUIDELINES.md`.

**Dependencias:** las decisiones pendientes no bloquean el diseño visual; sí bloquean reconexión avanzada, variantes y persistencia automática.

**Criterio de salida:** ninguna tarea de diseño o construcción importante tiene una dependencia crítica sin dueño o respuesta.

## Fase 1 — Fundación visual

- [x] Crear estructura responsive de aplicación.
- [x] Implementar navegación principal (router propio con URL por pantalla y botón atrás del navegador).
- [x] Crear componente de carta española (SVG propio con pips, figuras, comodín y reverso).
- [x] Crear componente de carta americana.
- [x] Crear estados visuales de lobby y mesa.
- [x] Crear componentes de turno, ronda y puntuación.
- [x] Añadir estados de carga, éxito y error.
- [x] Preparar español e inglés (selector visible, idioma del navegador la primera vez y elección guardada).
- [x] Priorizar flujo funcional estable antes de animaciones avanzadas.
- [x] Crear estados de invitación, identidad temporal y sala ausente.

**Criterio de salida:** los recorridos principales pueden navegarse sin backend y los componentes representan ambas barajas.

## Fase 2 — Modo físico

- [x] Crear configuración y validación de 2–4 jugadores para Chinchón físico.
- [x] Permitir 5–6 jugadores en el marcador físico, con aviso de que no es lo tradicional.
- [x] Mostrar un contador individual por jugador.
- [x] Permitir sumar o restar un punto a cualquier contador en cualquier momento.
- [x] Guardar y recuperar los contadores en el almacenamiento local.
- [x] Migrar puntuaciones guardadas anteriormente al marcador simple.
- [x] Llevar el marcador por rondas: indicador de ronda, puntos por ronda y «Cerrar ronda».
- [x] Acumular totales con mínimo -50 (victoria) y eliminación a 101.
- [x] Permitir el reenganche entre rondas con la puntuación más alta en juego.
- [x] Configurar PWA: manifiesto, iconos y service worker propio (`public/sw.js`), sin dependencias nuevas.
- [x] Validar en un móvil la instalación y el uso sin conexión del modo físico.

**Criterio de salida:** una partida física permite gestionar jugadores, introducir y cerrar rondas, acumular puntuaciones y reengancharse entre rondas, sin turnos.

## Fase 3 — Motores de juego

- [x] Añadir reglas básicas acordadas de chinchón.
- [x] Implementar el motor de chinchón como primer hito.
- [x] Preparar el motor extensible de Texas Hold'em.
- [x] Añadir Texas Hold'em completo como segundo hito digital.
- [x] Cubrir ciegas, fichas, apuestas, turnos, all-in y resolución automática en Texas Hold'em inicial.
- [x] Excluir torneos, recompensas y variantes del alcance inicial de Texas Hold'em.
- [x] Añadir casos de empates o cierre de ronda.
- [x] Prohibir acciones fuera de turno.
- [x] Añadir pruebas unitarias de reglas normales.
- [x] Añadir pruebas de casos límite y acciones inválidas.

**Criterio de salida:** ambos motores pueden ejecutar casos acordados y rechazar acciones incompatibles.

## Fase 4 — Partida digital privada

- [x] Crear una sala privada.
- [x] Generar invitación mediante código corto y enlace compartible con validez de 24 horas.
- [x] Validar acceso por invitación.
- [x] Permitir entrar como invitado.
- [x] Sincronizar estado de la sala.
- [x] Sincronizar acciones y turnos.
- [x] Mostrar estado de conexión.
- [x] Mostrar jugadores como ausentes fuera del turno o por elección.
- [x] Permitir reincorporación al asiento.
- [x] Pausar indefinidamente la partida si no vuelve en 30 segundos.
- [x] Permitir al anfitrión jugar temporalmente por el jugador ausente o expulsarlo.
- [x] Mantener las mismas mecánicas para anfitrión y demás jugadores.
- [x] Evitar duplicar jugadores al reconectar.
- [x] Persistir eventos, checkpoints y estado mínimo necesario en Supabase Postgres.
- [x] Sincronizar salas mediante Supabase Realtime.
- [x] Aplicar RLS para restringir cada sala a sus jugadores.
- [x] Recuperar puntos y estado para continuar desde la siguiente ronda.
- [x] Caducar salas a los 30 minutos.
- [x] Añadir español e inglés.

**Criterio de salida:** dos clientes pueden unirse, jugar, desconectarse y reincorporarse sin perder el estado.

### Pendiente del Chinchón digital (tras el primer hito jugable)

- [x] Desplegar las migraciones y la Edge Function siguiendo `docs/DEPLOY_SUPABASE.md`.
- [x] Probar una partida real con dos o más dispositivos.
- [x] Enlace compartible con el código de la sala (además del código).
- [x] Estado de conexión real de cada jugador (latido cada 10 s, migración `20261206130000_room_presence.sql`).
- [x] Pausa automática a los 30 segundos sin volver y reanudación.
- [x] Que el anfitrión pueda jugar temporalmente por un ausente o expulsarlo.
- [x] Deshacer dentro de la ronda y corrección del anfitrión tras el cierre, con puntos de guardado por ronda en el estado privado (sin exponer manos ocultas).
- [x] Acabar la partida a mano desde la sala digital, como en el modo físico.
- [x] Expulsar o sustituir a quien abandona antes de empezar.
- [x] Elegir con qué cartas va atada cada carta, desde un menú o arrastrándola encima de otra (2026-12-05).
- [x] Mejorar el diseño visual de las cartas de la mesa digital (SVG propio con índices, pips y figuras de sota, caballo y rey).
- [x] Animar las cartas: reparto, robo, descarte, cierre y ligar. También avisos de turno.
- [x] Elegir con qué cartas va el comodín, arrastrándolo sobre una carta o con botones. El cierre respeta esa elección.
- [x] Elegir el extremo del comodín en la mano (por ejemplo, 3-4 con comodín como 2 o 5).
- [x] Elegir el palo que representa el comodín en un grupo (4-4 con comodín como 4 de espadas o de bastos); al ligar solo entra el otro.
- [x] Mostrar las escaleras de 6 o 7 cartas como una sola combinación.
- [x] Menú de ajustes junto al idioma con la opción de activar o desactivar las animaciones.
- [x] Ligar un comodín eligiendo el extremo de la escalera (2026-12-06).
- [x] Al cerrar, se ponen en la mesa las combinaciones elegidas por el jugador si puntúan igual de bien que el mejor cierre.
- [x] Confirmar si se permite más de un comodín por combinación: sí, los dos (decisión del 2026-12-06).
- [x] Permitir los dos comodines en la misma combinación, en el motor, al cerrar, al ligar y en la Edge Function (2026-12-06).

## Póker (Texas Hold'em)

Reglas y arquitectura en `TECHNICAL_DESIGN.md`, sección «Póker». Se construye en este orden; cada bloque depende del anterior.

### A. Motor compartido

- [x] Configuración: 2–9 jugadores, stack inicial y ciegas (por defecto 1.000 y 10/20) con validación.
- [x] Botón, ciegas (incluido heads-up y ciega all-in), orden de turno y fases preflop–river.
- [x] Acciones No Limit: retirarse, pasar, igualar, apostar, subir y all-in, con apuesta y subida mínimas.
- [x] All-in incompleto que no reabre la apuesta.
- [x] Bote principal, botes secundarios, devolución de lo no igualado y reparto de empates.
- [x] Deshacer el último movimiento propio en 10 s, si nadie ha actuado después y no ha cambiado la fase.
- [x] Intervenciones del administrador: actuar por un ausente (pasar o retirarse), corregir stacks con motivo, anular la mano, expulsar, pausar y reanudar.
- [x] Recompra y entrada entre manos con aprobación (modo físico); eliminación definitiva (modo digital).
- [x] Fin de partida y clasificación final.
- [x] Distribución visual de stacks en fichas de 1, 5, 10, 25, 100, 500 y 1.000.
- [x] Tests de casos normales, all-in múltiples, empates y acciones inválidas o fuera de turno.

### B. Mesa física offline

- [x] Ruta `/fisico/poker` y configuración de jugadores, stack y ciegas.
- [x] Mesa por turnos en un único dispositivo, con avisos al repartidor.
- [x] Asignación de ganadores por bote, con revisión y confirmación.
- [x] Recompras, entradas entre manos e intervenciones con confirmación.
- [x] Guardado local versionado y recuperación.

### C. Póker digital

Se adelanta a la sala física online (decisión del 2026-12-04). Reglas en `TECHNICAL_DESIGN.md`, «Póker digital».

- [x] Baraja americana de 52 cartas.
- [x] Reparto seguro y manos privadas en el dominio (`digitalPoker.ts`): vista común y cartas de cada jugador.
- [x] Evaluador de manos y resolución automática del showdown, con opción de enseñar la mano perdedora.
- [x] Eliminación sin recompra ni vuelta; entrada entre manos con aprobación.
- [x] Migración: tipo de juego en `rooms`, asientos de 0 a 8 y límite por juego (aplicada el 2026-12-04).
- [x] Edge Function `poker-game` y guardado atómico con versión (desplegada el 2026-12-04).
- [x] Crear la sala de póker y elegir stack y ciegas.
- [x] Componente de carta americana.
- [x] Mesa digital: cartas propias, mesa, apuestas con fichas, showdown y espectadores.
- [x] Peticiones de entrada y herramientas del anfitrión.
- [x] Verificar la mesa en el navegador con varios jugadores (móvil y escritorio).
- [x] Ausencias y pausa con la política general de presencia.

### Bots en las salas digitales

- [x] Bot de Chinchón con estrategia propia y tests.
- [x] Añadir y quitar bots en la sala antes de empezar (migración `20261205120000_room_bots.sql`).
- [x] Jugadas del bot en `chinchon-game` (`bot-step`) y aviso automático desde la mesa.
- [x] Aplicar la migración y desplegar `chinchon-game` en producción (2026-12-05, versión 6).
- [x] Bot de póker con simulación de probabilidades y tests.

### D. Sala física online

Reutiliza la sala, la Edge Function y el guardado del póker digital.

- [x] Modo físico en la Edge Function `poker-game`: sin cartas, con avisos al repartidor y botes asignados por el administrador (opción «Cartas reales» al preparar la sala).
- [x] Peticiones de entrada y recompras entre manos aprobadas por el administrador.
- [x] Plazo de deshacer medido en el servidor (la Edge Function usa su propia hora).
- [x] Registro de todas las intervenciones del administrador en `room_events` (un evento `poker_*` por acción).
- [x] Ausencias y pausa con la política general de presencia.

## Cuentas y perfil

Decisión del 2026-12-06. Detalle en `TECHNICAL_DESIGN.md`, «Cuentas y perfil».

### Paso 1 · Cuenta y perfil básico

- [x] Crear cuenta con email y contraseña, convirtiendo la sesión de invitado (mismo usuario, conserva sus salas).
- [x] Confirmar el email con el código o con el enlace del correo; elegir contraseña si se confirmó por enlace.
- [x] Iniciar sesión, cerrar sesión y recuperar la contraseña.
- [x] Perfil con nombre visible, avatar predefinido y color de jugador, con copia local (migración `20261206120000_account_profiles.sql`).
- [x] Avatar y color visibles para los demás en las salas digitales.
- [x] Configurar Auth en Supabase (confirmación de email, URL de retorno, plantilla con código) y aplicar la migración en producción.

### Siguientes pasos

- [x] Paso 2: ajustes sincronizados (idioma, animaciones, tema claro/oscuro, color del tapete, reverso de las cartas). Migración `20261206150000_profile_settings.sql`.
- [x] Paso 3: foto de perfil subida a Supabase Storage (migración `20261206160000_profile_photos.sql`) y baraja americana a cuatro colores; el estilo de mesa es el tapete.
- [x] Paso 4: ordenar el inicio (posición de los modos, ocultar el físico, juegos favoritos con ★).
- [x] Paso 5 (código): «Continuar con Google» con `signInWithOAuth`, oculto hasta activar `VITE_GOOGLE_AUTH=on`.
- [x] Paso 5 (configuración): crear el cliente OAuth en Google Cloud, activar el proveedor Google en Supabase y la variable `VITE_GOOGLE_AUTH=on` en Vercel.
- [ ] Otras redes sociales (Apple, Facebook…): requieren dar de alta cada proveedor en su consola y en Supabase; no se ha empezado.

## Todo en uno (un solo dispositivo)

Decisión del 2026-12-07: tercer modo del inicio, para jugar sin sala ni conexión en un solo dispositivo. Los modos se llaman Contadores (antes «modo físico»), Salas con código (antes «modo digital») y Todo en uno.

- [x] Botón «Todo en uno» en el inicio con su selección de juegos.
- [x] Egyptian Ratscrew en el dispositivo (1 o 2 personas y bots).
- [x] Chinchón en un solo dispositivo: pasar el móvil entre jugadores sin ver las manos ajenas, o contra bots.
- [x] Póker en un solo dispositivo con reparto automático: pasar el móvil entre jugadores, o contra bots.

## Egyptian Ratscrew

Decisión del 2026-12-06: tercer juego, con baraja americana. Reglas en `TECHNICAL_DESIGN.md`, «Egyptian Ratscrew».

- [x] Motor: reparto, turnos, desafío de figuras, golpes válidos (dobles y sándwich), penalización por golpe sin motivo, eliminación, vuelta golpeando y fin de partida. Con tests (`src/domain/ratscrew.ts`).
- [x] Bot con tiempo de reacción variable.
- [x] Modo local en un dispositivo: 1 o 2 personas en la misma pantalla, cada una con sus botones y teclas, con bots (`/digital/ratscrew/local`).
- [x] Modo digital por sala (2–6 jugadores, con bots): migración `20261206140000_ratscrew_rooms.sql`, Edge Function `ratscrew-game` y mesa en tiempo real.
- [x] Entrada en la selección de juegos (local y digital) en español e inglés.
- [x] Desplegar la migración y la Edge Function `ratscrew-game` y probar una partida con varios dispositivos.

## Fase 5 — Pulido

- [x] Añadir mensajes claros de reconexión.
- [x] Documentar limitaciones conocidas (`docs/VERIFICACION.md`).

**Criterio de salida:** el flujo principal puede completarse sin acciones ocultas ni pérdida inesperada de estado.

## Ideas y propuestas (sin confirmar)

Ideas aprobadas por el usuario el 2026-12-06, ordenadas por prioridad. Se planificarán en fases antes de implementarlas. Al implementar cada una, se pregunta primero al usuario por los detalles. Las marcadas con ⚠️ cambian una decisión confirmada y deberán reflejarse en `AGENTS.md` y `PROJECT_CONTEXT.md` al planificarlas.

El orden de implementación por fases (de la 6 en adelante) se acordó el 2026-12-07 y está en `ROADMAP.md`, sección «Plan de las ideas aprobadas».

### Prioridad absoluta

- [ ] Variantes configurables en todos los juegos al crear la partida (Fase 7). Decisiones del 2026-12-07:
  - Reglas clásicas por defecto; las variantes se combinan libremente en un panel plegable («Reglas: clásicas»), en todos los modos donde apliquen. En Contadores, solo las que afectan al marcador.
  - Con la sesión iniciada se puede guardar una combinación como predeterminada de cada juego y guardar favoritas; los invitados eligen en cada partida.
  - Chinchón: chinchón con comodín a −50, sin comodines, cerrar solo con 0 y puntos de eliminación configurables (por ejemplo 51, 101 o 151).
  - Egyptian Ratscrew: matrimonio (rey y reina), arriba y abajo, suma 10 y penalización de 2 cartas.
  - Póker: enseñar todas las manos en el showdown, ciegas que suben cada X manos (sin premios), ante, pot-limit y fixed-limit, short deck (6+), Omaha y recompras en el digital.
  - Las favoritas llevan nombre propio (si no se pone, se resumen las reglas). En las salas, el anfitrión elige las variantes antes de empezar y todos ven un resumen de las reglas activas en la sala y en la mesa. Quedan fijas durante la partida.
  - Subfases, en este orden (confirmado el 2026-12-07), cada una con tests y despliegue de las Edge Functions afectadas:
    - [x] 7.1 Base: modelo de variantes por juego en el dominio (`src/domain/variants.ts`), guardado con la partida, panel plegable (`src/ui/VariantsPanel.tsx`) y combinaciones guardadas en los ajustes de la cuenta (`variantPresets`).
    - [x] 7.2 Chinchón (motor, bot, Edge Function, salas, Todo en uno y marcador de Contadores, este solo con los puntos de eliminación).
    - [x] Reglas en directo en la sala de espera: el anfitrión las publica en la sala (migración `20261207130000_room_variants.sql`, `set_room_variants`) y los demás ven cada cambio.
    - [x] 7.3 Egyptian Ratscrew (motor, bot, Edge Function, sala y modo local). «Suma 10» solo con números y el as vale 1; «arriba y abajo» desde 3 cartas; con la penalización de 2 cartas, quien solo tiene una paga esa.
    - [x] 7.4 Póker sencillo: enseñar todas las manos que llegan al showdown, ante (½ o 1 ciega pequeña, sube con las ciegas), ciegas que se doblan cada 5, 10 o 20 manos y recompras en el digital como en la mesa física. Con cartas reales solo se ofrecen el ante y las ciegas que suben.
    - [x] 7.5 Póker con límites: pot-limit (como mucho el bote después de igualar; el campo de apuesta muestra el máximo) y fixed-limit (1 ciega grande en preflop y flop, 2 en turn y river, como mucho 4 apuestas por calle). También con cartas reales.
    - [x] 7.6 Póker short deck: 36 cartas del 6 al as; el trío gana a la escalera, el color gana al full y A-6-7-8-9 es escalera.
    - [x] 7.7 Póker Omaha y Omaha Hi-Lo (mitad del bote para la mano más baja de 8 o menos), combinables con short deck (entonces caben 7 jugadores) y con los límites. Solo con reparto.
    - [x] Descripción de cada opción en el panel de reglas, también de la que está elegida en cada grupo (eliminación, ante, ciegas y apuestas).
- [x] Limpieza automática de las salas caducadas en la base de datos: cada hora, las que caducaron hace más de 3 horas (migración `20261207120000_cleanup_expired_rooms.sql`, aplicada en producción el 2026-12-07).
- [x] Cada juego en los tres modos: Contadores, Salas con código y Todo en uno, salvo donde no sea posible (Egyptian Ratscrew no tiene versión en Contadores). Revisado el 2026-12-07 (Fase 8): Chinchón y póker están en los tres modos y el Ratscrew en salas y Todo en uno.
- [x] Crear entidades comunes de partida, ronda y turno (antes en la Fase 3): `src/domain/gameEngine.ts`.
- [x] Crear una interfaz común de motor de juego (antes en la Fase 3). Alcance acordado el 2026-12-07: dominio, Edge Functions y modos locales (Todo en uno y Contadores), con una interfaz hermana más simple de marcador para Contadores. Adaptadores en `src/domain/engines.ts` y árbitro común en `supabase/functions/_shared/roomGameServer.ts`.

### Prioridad alta

- [x] Revancha con los mismos jugadores en todos los juegos y modos (Fase 9): en las salas la lanza el anfitrión (jugada `rematch`: misma sala, mismos jugadores y bots, mismas reglas); en Todo en uno y Contadores, un botón que empieza otra igual.
- [x] QR de invitación en las salas con código (dependencia `qrcode`, cargada solo al pulsar «Mostrar QR»).
- [x] Avisos de turno con notificación o vibración, desactivables en Ajustes (también aviso en la pestaña).
- [x] Dificultad de los bots (fácil, normal y difícil), por partida en el panel de reglas.
- [x] ⚠️ Temporizador de turno opcional, activable al crear la partida (30, 60 o 90 s; al agotarse juega la máquina).
- [x] Pantalla siempre encendida mientras hay una partida abierta, desactivable en Ajustes.
- [x] Sonidos sintetizados, desactivables en Ajustes.
- [x] Cartas grandes, alto contraste y modo para daltonismo (para todos, también invitados; el modo daltonismo escribe el palo en cada carta, fuerza la baraja inglesa a cuatro colores y usa azul y naranja).
- [x] Contador genérico de puntos en Contadores, para cualquier juego (nombre del juego, rondas con historial, objetivo opcional, gana el que más o el que menos, puntos negativos opcionales).
- [x] Sorteo de quién reparte e indicador de repartidor rotativo: en Chinchón y póker al empezar, con animación; en el marcador de Contadores, con botón e indicador.
- [x] Reacciones rápidas predefinidas en las salas, sin chat libre; más reacciones con la sesión iniciada (6 + 6, burbuja de 3 s sobre el asiento, una cada 2 s por persona, por difusión de Realtime sin guardar nada).
- [x] Compartir el resultado final como imagen, sin guardarlo (lienzo con la clasificación; menú de compartir del móvil o descarga).
- [x] Nuevos idiomas: italiano y euskera (traducidos por el agente; ⚠️ pendientes de revisión nativa).
- [x] ⚠️ Cuarto modo del inicio, «Aprender»: lecciones guiadas en mesa de Chinchón, póker y Egyptian Ratscrew, y partida de prueba contra bots fáciles con botón «Pista» (progreso solo en el dispositivo).
- [x] Galería de cartas dentro del modo «Aprender» (antes en la Fase 1): las dos barajas con el nombre de cada carta y lo que vale en el Chinchón.

### Prioridad media

Comprobaciones manuales (antes repartidas por las Fases 1, 2, 5 y las secciones del Chinchón digital y el póker físico):

- [x] Verificar móvil, tablet y escritorio (Fase 13: 320, 390 y 768 px en marcos de ancho fijo; falta un dispositivo real).
- [x] Verificar teclado y contraste básico (incluidos alto contraste y modo para daltonismo).
- [x] Verificar el marcador del Chinchón en Contadores en móvil desde 320 px y teclado. ⚠️ Lector de pantalla: solo árbol de accesibilidad, falta uno real.
- [x] Revisar la mesa del Chinchón digital en móvil, teclado y árbol de accesibilidad (sala con bot y Todo en uno). ⚠️ Falta un lector de pantalla real.
- [x] Verificar la mesa física offline de póker en móvil, tablet, teclado y uso sin conexión (build de producción con el servidor apagado).
- [x] Revisar todas las rutas en móvil y en escritorio (la barra de las subpáginas no cabía en móvil: corregido).
- [x] Corregir problemas de contraste y foco (sin problemas de contraste; faltaba el encabezado de las lecciones de «Aprender»).
- [x] Revisar textos de error y acciones (Fase 27): las salas y mesas locales de los juegos nuevos muestran mensajes específicos en los cuatro idiomas.
- [ ] Ejecutar pruebas de aceptación del MVP.
- [ ] Ejecutar pruebas de recuperación ante cierre y pérdida de conexión. Hecho: recargar el marcador y abrir la app sin conexión. Pendiente: reconexión a una sala con varias personas.

Juegos nuevos:

- [x] Brisca (baraja española, 2–4 jugadores): Todo en uno, Salas con código, marcador en Contadores y lecciones en Aprender (Fase 14).
- [x] Tute (baraja española, 2–4 jugadores): Tute con robo en Todo en uno, Salas con código, marcador en Contadores y lecciones en Aprender (Fase 16). Falta la prueba visual en el navegador.
- [x] Escoba del 15 (baraja española, 2–4 jugadores): Todo en uno, Salas con código, marcador en Contadores y lecciones en Aprender (Fase 15). Falta la prueba visual en el navegador.
- [x] Cinquillo (baraja española, 3–6 jugadores): Todo en uno, Salas con código, marcador en Contadores y lecciones en Aprender (Fase 17). Falta la prueba visual en el navegador.
- [x] Siete y medio (baraja española, contra la banca de la máquina): Todo en uno, Salas con código, marcador en Contadores y lecciones en Aprender (Fase 18). Falta la prueba visual en el navegador.
- [x] Mus (baraja española, 4 jugadores por parejas): contador de piedras en Contadores y lecciones en Aprender (Fase 19). Falta la prueba visual en el navegador.
- [x] Opciones de partida en los juegos nuevos (Fase 27): puntos para ganar en Ocho loco, Corazones, Picas y Gin Rummy, juegos y piedras en el Mus y robo de 1 o 3 en Klondike, en Todo en uno y en Salas con código.
- [x] Mus digital (lances, envites y órdagos con bots y en salas): Todo en uno, Salas con código y partida de prueba en Aprender (Fase 26). Motor propio con bots y Edge Function `mus-game`.
- [x] Blackjack (baraja americana, contra la banca): Todo en uno, Salas con código, Contadores y Aprender (Fase 20). Motor compartido, bots, marcador de 10 manos y Edge Function `blackjack-game`.
- [x] Ocho loco (baraja americana, 2–6 jugadores): Todo en uno, Salas con código, Contadores y Aprender (Fase 21). Motor compartido, bots, marcador por manos hasta 100 y Edge Function `ocho-game`.
- [x] Corazones (baraja americana, 4 jugadores): Todo en uno, Salas con código, Contadores y Aprender (Fase 22). Motor compartido, pase de cartas, bots, marcador por manos hasta 100 y Edge Function `hearts-game`.
- [x] Picas (baraja americana, 4 jugadores por parejas): Todo en uno, Salas con código, Contadores y Aprender (Fase 23). Motor compartido, pujas, bots, marcador por equipos hasta 250 y Edge Function `spades-game`.
- [x] Solitario Klondike (baraja americana, 1 jugador): Todo en uno, Salas con código de una persona, registro de partidas en Contadores y Aprender (Fase 25). Motor propio con deshacer y pista, y Edge Function `klondike-game`.
- [x] Gin Rummy (baraja americana, 2 jugadores): Todo en uno, Salas con código, Contadores y Aprender (Fase 24). Motor propio con combinación óptima, bots, marcador por manos hasta 100 y Edge Function `gin-game`.

### Cuentas y técnica

- [x] ⚠️ Amigos e invitación a contactos (Fase 27, 2026-12-09): código de amigo por cuenta que se comparte a mano, peticiones, lista e invitaciones a salas (panel «Amigos» en Cuenta y botón «Invitar a un amigo» en la sala). Sin búsqueda ni perfiles públicos ni importación de contactos. Migración `20261209230000_friends.sql` aplicada; falta probarlo de extremo a extremo con dos cuentas reales.
- [ ] ⚠️ Tests de extremo a extremo y monitorización de errores (dependencias nuevas).
  - Sentry en CI (2026-12-09): el despliegue de producción crea la versión, sube los source maps y marca el despliegue con `@sentry/vite-plugin`; se activa solo con el secreto `SENTRY_AUTH_TOKEN` en GitHub (Settings → Secrets → Actions). Hecho (2026-12-09): Playwright (`npm run e2e`) con el Chrome instalado, 9 pruebas de Todo en uno, Contadores y Aprender de los juegos nuevos. Monitorización de errores con Sentry (proyecto `naipza-frontend`, SDK `@sentry/react`, solo errores y trazas, sin Session Replay ni comentarios por privacidad): activa en local con `VITE_SENTRY_DSN` en `.env.local`, error de prueba confirmado. Pendiente: poner `VITE_SENTRY_DSN` en Vercel, `release` y los source maps de producción (necesitan `SENTRY_AUTH_TOKEN`).
- [x] ⚠️ Nombre definitivo: Naipza (sustituye a Card Games). Solo cambia el nombre visible; los identificadores técnicos siguen siendo `card-games`.

## Preguntas abiertas que bloquean inicio

Ninguna. Las dos anteriores (reenganche en empates y variantes, y deshacer del administrador tras confirmar el cierre en el modo físico) quedaron resueltas (2026-12-06).
