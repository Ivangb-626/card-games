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

- [ ] Crear estructura responsive de aplicación.
- [x] Implementar navegación principal (router propio con URL por pantalla y botón atrás del navegador).
- [x] Crear componente de carta española (SVG propio con pips, figuras, comodín y reverso).
- [x] Crear componente de carta americana.
- [ ] Crear vista de galería de cartas.
- [ ] Crear estados visuales de lobby y mesa.
- [ ] Crear componentes de turno, ronda y puntuación.
- [ ] Añadir estados de carga, éxito y error.
- [ ] Verificar móvil, tablet y escritorio.
- [ ] Verificar teclado y contraste básico.
- [x] Preparar español e inglés (selector visible, idioma del navegador la primera vez y elección guardada).
- [ ] Priorizar flujo funcional estable antes de animaciones avanzadas.
- [ ] Crear estados de invitación, identidad temporal y sala ausente.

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
- [ ] Verificar el marcador en móvil desde 320 px, teclado y lector de pantalla.
- [x] Configurar PWA: manifiesto, iconos y service worker propio (`public/sw.js`), sin dependencias nuevas.
- [ ] Validar en un móvil la instalación y el uso sin conexión del modo físico.

**Criterio de salida:** una partida física permite gestionar jugadores, introducir y cerrar rondas, acumular puntuaciones y reengancharse entre rondas, sin turnos.

## Fase 3 — Motores de juego

- [ ] Crear entidades comunes de partida, ronda y turno.
- [ ] Crear interfaz común de motor de juego.
- [x] Añadir reglas básicas acordadas de chinchón.
- [x] Implementar el motor de chinchón como primer hito.
- [x] Preparar el motor extensible de Texas Hold'em.
- [x] Añadir Texas Hold'em completo como segundo hito digital.
- [x] Cubrir ciegas, fichas, apuestas, turnos, all-in y resolución automática en Texas Hold'em inicial.
- [x] Excluir torneos, recompensas y variantes del alcance inicial de Texas Hold'em.
- [ ] Añadir casos de empates o cierre de ronda.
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
- [ ] Persistir eventos, checkpoints y estado mínimo necesario en Supabase Postgres.
- [x] Sincronizar salas mediante Supabase Realtime.
- [x] Aplicar RLS para restringir cada sala a sus jugadores.
- [ ] Recuperar puntos y estado para continuar desde la siguiente ronda.
- [ ] Caducar salas a los 30 minutos.
- [x] Añadir español e inglés.

**Criterio de salida:** dos clientes pueden unirse, jugar, desconectarse y reincorporarse sin perder el estado.

### Pendiente del Chinchón digital (tras el primer hito jugable)

- [x] Desplegar las migraciones y la Edge Function siguiendo `docs/DEPLOY_SUPABASE.md`.
- [ ] Probar una partida real con dos o más dispositivos.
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
- [ ] Revisar la interfaz de la mesa en móvil, teclado y lector de pantalla.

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
- [ ] Verificar móvil, tablet, teclado y uso sin conexión.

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
- [ ] Verificar la mesa en el navegador con varios jugadores (móvil y escritorio).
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
- [ ] Configurar Auth en Supabase (confirmación de email, URL de retorno, plantilla con código) y aplicar la migración en producción.

### Siguientes pasos

- [x] Paso 2: ajustes sincronizados (idioma, animaciones, tema claro/oscuro, color del tapete, reverso de las cartas). Migración `20261206150000_profile_settings.sql`.
- [x] Paso 3: foto de perfil subida a Supabase Storage (migración `20261206160000_profile_photos.sql`) y baraja americana a cuatro colores; el estilo de mesa es el tapete.
- [x] Paso 4: ordenar el inicio (posición de los modos, ocultar el físico, juegos favoritos con ★).
- [x] Paso 5 (código): «Continuar con Google» con `signInWithOAuth`, oculto hasta activar `VITE_GOOGLE_AUTH=on`.
- [ ] Paso 5 (configuración): crear el cliente OAuth en Google Cloud, activar el proveedor Google en Supabase y la variable `VITE_GOOGLE_AUTH=on` en Vercel.
- [ ] Otras redes sociales.

## Mesa de bolsillo (un solo dispositivo)

Decisión del 2026-12-07: tercer modo del inicio, para jugar sin sala ni conexión en un solo dispositivo. Los modos se llaman Contadores (antes «modo físico»), Salas online (antes «modo digital») y Mesa de bolsillo.

- [x] Botón «Mesa de bolsillo» en el inicio con su selección de juegos.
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
- [ ] Desplegar la migración y la Edge Function `ratscrew-game` y probar una partida con varios dispositivos.

## Fase 5 — Pulido

- [ ] Revisar todas las rutas en móvil.
- [ ] Revisar todas las rutas en escritorio.
- [ ] Corregir problemas de contraste y foco.
- [ ] Revisar textos de error y acciones.
- [ ] Añadir mensajes claros de reconexión.
- [ ] Ejecutar pruebas de aceptación del MVP.
- [ ] Ejecutar pruebas de recuperación ante cierre y pérdida de conexión.
- [ ] Documentar limitaciones conocidas.

**Criterio de salida:** el flujo principal puede completarse sin acciones ocultas ni pérdida inesperada de estado.

## Preguntas abiertas que bloquean inicio

- ¿Cómo se resuelve el reenganche en empates y variantes configurables?
- ¿Cómo se aplica el permiso de administrador para deshacer acciones después de confirmar el cierre en el modo físico?
