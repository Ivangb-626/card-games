# Guía para agentes

## Propósito

Este repositorio contiene primero una planificación de producto y técnica. Los agentes deben preservar las decisiones confirmadas y distinguirlas de propuestas abiertas.

## Reglas generales

1. Crear o modificar únicamente el alcance solicitado por el usuario.
2. No implementar código de producto mientras la tarea sea documentación de planificación.
3. No añadir dependencias, infraestructura o archivos fuera del alcance sin autorización.
4. No sobrescribir ni reformar trabajo ajeno.
5. Mantener el español en la documentación.
6. Conservar nombres y acuerdos existentes si se añadiera una implementación posterior.

## Prioridad de trabajo pendiente

Antes de iniciar cualquier nueva implementación o funcionalidad, revisar `TODO.md` y resolver primero los fallos UX/UI documentados en `FALLOS.md`, respetando su prioridad P0–P3. No ampliar el producto ni empezar trabajo nuevo mientras queden correcciones pendientes, salvo instrucción expresa del usuario.

## Antes de trabajar

- Revisar `PROJECT_CONTEXT.md` para conocer objetivos y decisiones.
- Revisar `ROADMAP.md` para respetar las fases.
- Revisar `TECHNICAL_DESIGN.md` antes de tomar decisiones técnicas.
- Revisar `DESIGN_GUIDELINES.md` antes de crear interfaces.
- Revisar `TASKS.md` y elegir tareas verificables.
- Consultar el estado Git y los cambios locales antes de editar.
- Revisar `docs/DEPLOYMENT.md` para comprobar o hacer un despliegue en Vercel.

## Decisiones confirmadas

Un agente no debe sustituir estas decisiones por suposiciones:

- Modos físico y digital privado por invitación.
- Barajas española y americana.
- Personalización solo con la sesión iniciada (decisión del 2026-12-07, actualizada el 2026-12-10): los invitados solo cambian idioma y animaciones. Con cuenta: tema, tapete y cartas (en Cuenta, sección «Apariencia»), orden de los modos del inicio, de las barajas y de los juegos de cada modo, y juegos favoritos (en la pantalla de Ajustes). En las pantallas de modo se invita a iniciar sesión una vez por visita; seguir como invitado es una sola acción directa («Continuar como invitado»), sin pantalla de confirmación adicional (hasta el 2026-12-10 pedía confirmar; se simplificó por UX-001 de `FALLOS.md`).
- Inicio con cuatro modos: Contadores (cartas reales, antes «modo físico»), Salas con código (antes «modo digital»), Todo en uno (un solo dispositivo, sin sala ni conexión: Chinchón, póker y Egyptian Ratscrew, pasando el móvil o contra bots) y Aprender (decisión del 2026-12-08, Fase 12). El póker con cartas reales en sala se crea desde Contadores; el póker de Salas con código siempre reparte la máquina.
- Modo «Aprender» (decisión del 2026-12-08): lecciones guiadas en mesa de los tres juegos, que solo aceptan la jugada correcta; después, una partida de prueba contra bots fáciles con botón «Pista» a petición; galería de cartas de las dos barajas. El progreso (lecciones completadas) se guarda solo en el dispositivo, también para invitados, y no cuenta como estadística ni historial.
- «Los más jugados» no se implementa: exigiría contar partidas y el proyecto no guarda estadísticas ni historial (decisión del 2026-12-07).
- Brisca como cuarto juego (decisión del 2026-12-08, Fase 14): baraja española de 40 cartas (con 3 jugadores se quita el 2 de oros), 2–4 jugadores (con 4, por parejas: 1 y 3 contra 2 y 4), 3 cartas, la última del mazo marca el triunfo, sin obligación de asistir, as 11, tres 10, rey 4, caballo 3 y sota 2, gana la mano quien más suma y la partida al mejor de 3. Variantes: arrastre, cambiar el 7 de triunfo (activado en las clásicas), 6 cartas y partida a 1, 3 o 5 manos. En los cuatro modos: Todo en uno, Salas con código (Edge Function `brisca-game`), marcador en Contadores y lecciones en Aprender.
- Blackjack como noveno juego (decisión del 2026-12-09, Fase 20): baraja americana de 52 cartas, 1–6 jugadores contra la banca, que siempre lleva la máquina (pide hasta 17); dos cartas iniciales, as 1 u 11, figuras 10; pasarse de 21 pierde; blackjack inicial da 2 puntos, ganar 1 y empatar 0, sin dinero ni apuestas; partida a 10 manos. En los cuatro modos: Todo en uno, Salas con código (Edge Function `blackjack-game`), marcador en Contadores y lecciones en Aprender.
- Ocho loco como décimo juego (decisión del 2026-12-09, Fase 21): baraja americana de 52 cartas, 2–6 jugadores, 7 cartas (5 con tres o más) y una carta a la mesa; se juega una carta del mismo palo o número y el 8 es comodín con elección de palo; si no se puede jugar se roba hasta poder (con el mazo vacío se pasa); la mano acaba cuando alguien se queda sin cartas y los demás suman 8 = 50, figuras y 10 = 10, as = 1 y el resto su número; al llegar alguien a 100 gana quien menos tiene. En los cuatro modos: Todo en uno, Salas con código (Edge Function `ocho-game`), marcador en Contadores y lecciones en Aprender.
- Corazones como undécimo juego (decisión del 2026-12-09, Fase 22): baraja americana de 52 cartas, 4 jugadores (los bots completan la mesa), 13 cartas cada uno; pase de 3 cartas a la izquierda, a la derecha, al de enfrente y sin pase, por turnos; sale el 2 de tréboles, hay que seguir el palo, sin puntos en la primera baza y sin salir con corazones hasta romperlos; cada corazón 1 punto y la dama de picas 13; si alguien se lleva los 26 dispara a la luna (0 para él y 26 para los demás); al llegar alguien a 100 gana quien menos tiene. En los cuatro modos: Todo en uno, Salas con código (Edge Function `hearts-game`), marcador en Contadores y lecciones en Aprender.
- Picas como duodécimo juego (decisión del 2026-12-09, Fase 23): baraja americana de 52 cartas, 4 jugadores por parejas (1 y 3 contra 2 y 4; los bots completan la mesa), 13 cartas cada uno y las picas de triunfo; cada jugador puja sus bazas (0 es nil) y la pareja suma las pujas; hay que seguir el palo y no se sale con picas hasta romperlas; la pareja que cumple suma 10 por baza pujada y 1 por baza de más (bolsa), la que no resta 10 por baza pujada; nil cumplido +100 y fallado −100; cada 10 bolsas restan 100; gana la primera pareja en llegar a 250. En los cuatro modos: Todo en uno, Salas con código (Edge Function `spades-game`), marcador por equipos en Contadores y lecciones en Aprender.
- Gin Rummy como decimotercer juego (decisión del 2026-12-09, Fase 24): baraja americana de 52 cartas, 2 jugadores (un bot completa la mesa) con 10 cartas cada uno y una carta descubierta en el descarte; grupos de 3 o 4 y escaleras de 3 o más (el as solo por debajo del 2); se roba del mazo o del descarte y se descarta (no la carta recién cogida); se cierra al descartar con 10 puntos sueltos o menos; quien cierra gana la diferencia, con gin 25 más los sueltos del rival y, si el rival tiene los mismos o menos, le sorprende y gana 25 más la diferencia; las cartas sueltas del rival se añaden solas a las combinaciones del que cierra (salvo con gin); sin bonus de partida ni de caja; si el mazo se agota la mano es nula; gana quien llega a 100. En los cuatro modos: Todo en uno, Salas con código (Edge Function `gin-game`), marcador en Contadores y lecciones en Aprender.
- Solitario Klondike como decimocuarto juego (decisión del 2026-12-09, Fase 25): baraja americana de 52 cartas y 1 jugador, sin bots; siete columnas de 1 a 7 cartas, mazo con robo de 1 o 3 (3 en las salas, a elegir en Todo en uno, 1 en la partida de prueba), cartas alternando colores en orden descendente, huecos solo para reyes, cuatro fundaciones por palos de la A al rey, deshacer hasta 10 jugadas, rendirse y pista en la partida de prueba; se gana con las 52 en las fundaciones. En los cuatro modos: Todo en uno, Salas con código de una sola persona (Edge Function `klondike-game`, la partida se guarda en la sala), registro de partidas ganadas y perdidas con rachas en Contadores y lecciones en Aprender.
- Mus digital (decisión del 2026-12-09, Fase 26): amplía el contador de la Fase 19. Baraja española de 40 cartas con treses como reyes y doses como ases, 4 jugadores por parejas (1 y 3 contra 2 y 4; los bots completan la mesa) y mano que rota; mus o corte, descartes de 0 a 4 cartas, y los lances grande, chica, pares y juego (o punto si nadie lo tiene) con paso, envite de 2 o 5 (y subidas de 2), órdago, quiero y no quiero (responde el primer rival que toca); si todos pasan el lance vale 1 piedra, los pares (1, 2 o 3 por jugador) y el juego (3 con 31, 2 con el resto) se suman al ganarlo, no se suman si no se quiere, y si solo una pareja tiene pares o juego los cobra sin envites; un órdago aceptado gana el juego; juegos a 40 (30 en la partida de prueba) y partida al mejor de 3 (1 en la de prueba); sin señas. En Todo en uno, Salas con código (Edge Function `mus-game`) y con partida de prueba en Aprender; el contador de Contadores se mantiene.
- Opciones de los juegos nuevos (decisión del 2026-12-09, Fase 27): Ocho loco, Corazones, Picas, Gin Rummy, Mus digital y Klondike tienen opciones sencillas de lista cerrada (puntos para ganar, juegos de la partida, robo de 1 o 3) que elige quien crea la partida en Todo en uno y en Salas con código (el anfitrión, al empezar). No usan el sistema de combinaciones guardadas de la Fase 7 ni afectan a Contadores. Las valida `src/domain/gameOptions.ts`, compartido con las Edge Functions.
- Amigos (decisión del 2026-12-09, Fase 27): solo entre cuentas, con un código de amigo que se comparte a mano; un amigo ve solo nombre, avatar y color; sin búsqueda, perfiles públicos ni importación de contactos; las invitaciones a sala duran 30 minutos. Las escrituras pasan por funciones SQL (`supabase/migrations/20261209230000_friends.sql`).
- Mus, primer paso (decisión del 2026-12-09, Fase 19): solo contador de piedras en Contadores (a dos o por parejas, botones +1, +5 y órdago, juegos a 40 o 30 y partida al mejor de 1, 3 o 5) y lecciones en Aprender sin partida de prueba. El Mus digital llegó después, en la Fase 26 (decisión anterior de esta lista).
- Siete y medio como octavo juego (decisión del 2026-12-09, Fase 18): baraja española de 40 cartas, 1–6 jugadores contra la banca, que siempre lleva la máquina (pide con menos de seis y medio); del as al 7 su número y las figuras medio punto; una carta tapada y las demás boca arriba; pasarse pierde y el empate es para la banca; ganar da 1 punto y con siete y medio justo 2, sin dinero ni apuestas; partida a 10 manos (5, 10 o 15 como variante). En los cuatro modos: Todo en uno, Salas con código (Edge Function `sieteymedio-game`), marcador en Contadores y lecciones en Aprender.
- Cinquillo como séptimo juego (decisión del 2026-12-09, Fase 17): baraja española de 40 cartas, 3–6 jugadores, se reparten todas, sale el 5 de oros, cada palo se abre con su 5 y crece hacia los dos lados, obligación de poner si se puede (si no, se pasa), la mano acaba cuando alguien se queda sin cartas y los demás suman las que les quedan; al llegar alguien a 25 gana quien menos tiene. Variante: objetivo de 15, 25 o 50. En los cuatro modos: Todo en uno, Salas con código (Edge Function `cinquillo-game`), marcador en Contadores y lecciones en Aprender.
- Tute como sexto juego (decisión del 2026-12-09, Fase 16): Tute con robo, baraja española de 40 cartas (con 3 jugadores se quita el 2 de oros), 2–4 jugadores (con 4, por parejas y con las 10 cartas repartidas), 8 cartas y robo con 2 o 3; libre con mazo y arrastre sin él; cantes de 20 y 40 tras ganar una baza; cantar tute (4 reyes o 4 caballos) gana la mano; cartas como en la Brisca más 10 de últimas; partida al mejor de 3 manos. Variantes: cambiar el 7 de triunfo (activado en las clásicas) y partida a 1, 3 o 5 manos. En los cuatro modos: Todo en uno, Salas con código (Edge Function `tute-game`), marcador en Contadores y lecciones en Aprender.
- Escoba del 15 como quinto juego (decisión del 2026-12-09, Fase 15): baraja española de 40 cartas (sota 8, caballo 9, rey 10), 2–4 jugadores (con 4, por parejas), 3 cartas a cada uno y 4 a la mesa; se lleva las cartas que suman 15 con la jugada y vaciar la mesa es escoba; si la mesa inicial suma 15 (o 30 en dos grupos), es escoba de quien reparte. Puntos por mano: escobas, más cartas, más oros, el 7 de oros y más sietes; partida a 21. Variantes: objetivo de 15, 21 o 31 y «la primera» en lugar de los sietes. En los cuatro modos: Todo en uno, Salas con código (Edge Function `escoba-game`), marcador en Contadores y lecciones en Aprender.
- Egyptian Ratscrew como tercer juego (decisión del 2026-12-06): baraja americana, 2–6 jugadores, modos local en un dispositivo y digital por sala con bots, golpes por dobles y sándwich, y 1 carta de penalización por golpe sin motivo.
- Chinchón primero. Después, póker Texas Hold'em No Limit con un motor compartido, en este orden: mesa física offline, póker digital (sala por código como el Chinchón digital) y sala física online.
- Chinchón para 2-4 jugadores y 7 cartas por jugador. El marcador físico admite además 5 o 6 jugadores, con un aviso de que no es lo tradicional.
- Chinchón digital: baraja de 40 cartas más 2 comodines (7 y sota seguidos), los dos comodines admitidos en la misma combinación, cierre con como mucho una carta suelta de 5 o menos y nunca en la primera vuelta de cada ronda, ligar manual simultáneo, tope de 70 por ronda y validación en la Edge Function `chinchon-game` con las manos en secreto.
- Póker Texas Hold'em para 2-9 jugadores.
- Invitados admitidos con nombre temporal e identidad local persistente.
- Cuentas opcionales (decisión del 2026-12-06): se sigue pudiendo jugar como invitado. Primero email y contraseña con confirmación por email; después Google y, más adelante, otras redes sociales. Crear cuenta convierte la sesión de invitado en la cuenta. La cuenta da perfil (nombre visible, avatar, color de jugador, visibles en la mesa) y personalización de la aplicación sincronizada, con copia local para el modo offline. Detalle y pasos en `TECHNICAL_DESIGN.md`, sección «Cuentas y perfil».
- Código corto y enlace compartible con validez de 24 horas; QR futuro.
- Desconexión y reincorporación.
- Deshacer todas las acciones dentro de la ronda; solo el creador/admin puede deshacer tras confirmar el cierre.
- Supabase Postgres para persistencia, Supabase Realtime para sincronización y RLS por pertenencia a sala.
- Historial cronológico de eventos válidos con jugador, tipo, datos, versión y fecha; checkpoints por ronda para deshacer sin alterar el historial.
- Tras 30 segundos sin volver, la partida queda pausada indefinidamente; el anfitrión puede jugar temporalmente por el ausente o expulsarlo, sin ventajas mecánicas.
- Póker: el anfitrión configura stack y ciegas (la grande es siempre el doble de la pequeña); el administrador puede cambiar las ciegas entre manos, corregir una apuesta durante la ronda y resolver la mano a mano en el showdown, con registro. En el modo físico, el administrador asigna los botes y aprueba recompras y entradas entre manos; en el digital, sin fichas se queda eliminado. Deshacer en póker: solo el último movimiento propio, en 10 segundos. Las intervenciones del administrador quedan registradas. Torneos y recompensas quedan fuera de alcance. Detalle en `TECHNICAL_DESIGN.md`, sección «Póker».
- Sala expirada a los 30 minutos.
- Persistencia tras cerrar el navegador.
- Modo físico offline/PWA.
- Sin estadísticas ni historial por ahora.
- Web responsive con español e inglés; italiano y euskera desde la Fase 11 (decisión del 2026-12-07), traducidos por el agente y pendientes de revisión nativa.
- MVP funcional básico primero y mejoras visuales después.
- Accesibilidad básica desde el inicio.
- Nombre Naipza (decisión del 2026-12-09, antes «Card Games»): solo cambia el nombre visible; los identificadores técnicos (repositorio, proyectos de Vercel y Supabase, nombre del paquete y claves del almacenamiento local) conservan `card-games`.
- Estética inspirada en referencias, pero sin copia.
- Arquitectura escalable.
- Temporizador de turno opcional (decisión del 2026-12-07, Fase 10): por defecto no hay; al crear la partida se puede elegir 30, 60 o 90 s en Chinchón y póker con reparto, y al agotarse juega la máquina ese turno.
- Variantes configurables (decisión del 2026-12-07, Fase 7): reglas clásicas por defecto y variantes combinables al crear la partida, en todos los modos donde apliquen, con un panel plegable. Chinchón: chinchón con comodín a −50, sin comodines, cerrar solo con 0 y puntos de eliminación configurables. Egyptian Ratscrew: matrimonio (rey y reina), arriba y abajo, suma 10 y penalización de 2 cartas. Póker: enseñar todas las manos en el showdown, ciegas que suben cada X manos (sin premios), ante, pot-limit y fixed-limit, short deck (6+), Omaha y recompras en el digital. Las combinaciones se pueden guardar como predeterminada o favoritas solo con la sesión iniciada. Detalle en `TASKS.md`, Fase 7.

## Trabajo permitido

Durante una fase de implementación aprobada:

- Crear código dentro del alcance de la tarea asignada.
- Añadir tests directamente relacionados.
- Actualizar documentación técnica afectada.
- Elegir detalles menores dentro de convenciones ya aprobadas.
- Marcar como propuesta cualquier alternativa que cambie alcance o arquitectura.

## Trabajo que requiere autorización

- Cambiar el stack propuesto después de confirmarlo.
- Cambiar backend o proveedor concretado.
- Cambiar las reglas confirmadas de chinchón o Texas Hold'em.
- Cambiar el mecanismo de invitación.
- Cambiar el propósito de las cuentas o añadir métodos de inicio de sesión fuera de los pasos acordados.
- Añadir estadísticas o historial.
- Cambiar barajas, juegos o alcance del MVP.
- Cambiar las políticas de reconexión.
- Cambiar Supabase, el modelo de eventos, los checkpoints o las políticas RLS.
- Ampliar el alcance de Texas Hold'em con torneos, recompensas o variantes distintas de las acordadas en la Fase 7.
- Introducir moneda, rankings, comercio o perfiles públicos.

## Convenciones futuras

Hasta que exista una aplicación:

- No asumir nombres de frameworks o comandos.
- No asumir una estructura de carpetas.
- No escribir scripts de instalación o despliegue como si fueran decisiones confirmadas.
- Presentar alternativas con estado “propuesta” y esperar confirmación.

Cuando se implemente, el repositorio deberá declarar el stack y los comandos reales en una actualización de documentación.

## Criterios de una buena entrega

- Código pequeño y relacionado con una tarea.
- Tests que cubren el comportamiento solicitado.
- Estado visible coherente con el modelo.
- Acciones inválidas rechazadas en el dominio.
- Reconexión y correcciones tratadas como casos normales.
- Documentación actualizada si cambia una decisión confirmada.

## Comprobación mínima

Antes de entregar cambios de implementación:

- Ejecutar el comando de tests correspondiente al proyecto.
- Ejecutar el tipo de chequeo o build definido por el proyecto.
- Revisar cambios locales para evitar tocar archivos ajenos.
- Confirmar que no se añadieron estadísticas, historial o login fuera de alcance.
