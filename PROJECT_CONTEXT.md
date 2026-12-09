# Contexto del proyecto

## Objetivo

Crear una aplicación web de cartas que permita jugar tanto con cartas físicas como con partidas digitales privadas. El producto debe ser fácil de usar en pantalla, escalable y apto para servir como base de varias modalidades y juegos.

El MVP se centra en experiencia de usuario, representación visual de cartas, galería y mecánicas básicas. No pretende cubrir todavía estadísticas, historial competitivo ni una economía completa.

## Estado actual
- La aplicación usa React, TypeScript y Vite; incluye navegación SPA y una galería visual de cartas españolas y americanas.
- El modo físico de Chinchón lleva el marcador por rondas: permite configurar 2–4 jugadores (o 5–6 tras confirmar un aviso de que no es lo tradicional), muestra el número de ronda y pide los puntos de cada jugador en juego con teclado numérico, botones, rueda del ratón, deslizamiento vertical o flechas. Cuando están todos, aparece «Cerrar ronda», que suma los puntos al total acumulado (mínimo -50). Quien llega a -50 gana; quien llega a 101 queda fuera y, entre el cierre de una ronda y el inicio de la siguiente, puede reengancharse con la puntuación más alta de los jugadores en juego. La pantalla ocupa toda la ventana y guarda la partida en el dispositivo. No muestra turnos.
- El modo digital permite crear una sala con código, unirse como invitado y jugar una partida de Chinchón completa para 2–4 jugadores. Una Edge Function de Supabase valida las jugadas y mantiene las manos en secreto; las rondas se sincronizan en tiempo real y se puntúan con las reglas del modo físico. Quedan pendientes la pausa por ausencia, deshacer y el resto de puntos de la Fase 4 de `TASKS.md`. No hay PWA. Hay cuentas opcionales con email y contraseña y un perfil básico (ver «Cuentas y perfil» en `TECHNICAL_DESIGN.md`).
- El modo físico de Póker (`/fisico/poker`) gestiona en un solo dispositivo las fichas, ciegas, turnos, apuestas y botes de Texas Hold'em No Limit para 2–9 jugadores con cartas reales. El administrador asigna los botes, aprueba recompras y entradas y puede corregir stacks, anular manos, expulsar y pausar. La partida se guarda en el dispositivo. La sala online y el póker digital están pendientes.
- Juegos: Chinchón, póker Texas Hold'em, Egyptian Ratscrew, Brisca (Fase 14), Escoba del 15 (Fase 15), Tute (Fase 16), Cinquillo (Fase 17), Siete y medio (Fase 18), Blackjack (Fase 20), Ocho loco (Fase 21), Corazones (Fase 22), Picas (Fase 23), Gin Rummy (Fase 24) y Solitario Klondike (Fase 25), los juegos compatibles en los cuatro modos, el contador de Mus (Fase 19) y el Mus digital (Fase 26).
- Blackjack funciona contra la banca automática con baraja americana de 52 cartas: 1–6 jugadores, dos cartas iniciales, as 1/11, banca que pide hasta 17, blackjack inicial con 2 puntos, victoria normal con 1 y empate con 0; la partida dura 10 manos.
- Ocho loco usa la baraja americana de 52 cartas: 2–6 jugadores, mismo palo o número, 8 comodín, robar hasta poder jugar y partida a 100 puntos (gana quien menos tiene).
- Corazones usa la baraja americana de 52 cartas con 4 jugadores: pase de 3 cartas, evitar corazones y la dama de picas, luna y partida a 100 puntos (gana quien menos tiene).
- Picas usa la baraja americana de 52 cartas con 4 jugadores por parejas: pujas, picas de triunfo, nil, bolsas y partida a 250 puntos.
- Gin Rummy usa la baraja americana de 52 cartas con 2 jugadores: combinaciones, cierre con 10 puntos sueltos o menos, gin, sorpresa y partida a 100 puntos.
- Solitario Klondike usa la baraja americana de 52 cartas con una sola persona: columnas alternando colores, fundaciones, robo de 1 o 3, deshacer y pista; el registro de Contadores apunta partidas ganadas y perdidas.
- El Mus digital se juega con la baraja española por parejas (1 y 3 contra 2 y 4): mus, descartes, grande, chica, pares y juego con envites y órdagos, juegos a 40 piedras y partida al mejor de 3; sin señas.
- El inicio tiene cuatro modos: Contadores, Salas con código, Todo en uno y Aprender (Fase 12: lecciones guiadas, partida de prueba con pistas y galería de cartas; el progreso se guarda solo en el dispositivo).
- Las decisiones de producto y arquitectura continúan documentadas aquí y en `ROADMAP.md`, `TECHNICAL_DESIGN.md`, `DESIGN_GUIDELINES.md` y `TASKS.md`.

## Decisiones confirmadas

| Área | Decisión |
|---|---|
| Producto | Aplicación de cartas con modo físico y modo digital privado por invitación. |
| Nombre | Naipza (antes «Card Games»; decisión del 2026-12-09). Los identificadores técnicos conservan `card-games`. |
| Modalidad física | Marcador de Chinchón por rondas para 2–4 jugadores, ampliable a 5–6 con aviso; debe funcionar sin red mediante PWA. Póker físico con cartas reales y fichas virtuales: mesa offline en un solo dispositivo y sala online con un móvil por jugador. |
| Modalidad digital | Chinchón es el primer hito. El póker digital llega después del póker físico y reutiliza su motor. |
| Barajas | Baraja española y baraja americana. |
| Chinchón | 2-4 jugadores (el marcador físico admite 5–6 con aviso), 7 cartas por jugador y reglas configurables para admitir variantes. |
| Cierre en chinchón | Se aparta una carta y, con las otras 7, solo puede quedar una carta suelta de 5 o menos (nunca un comodín). En el modo digital, nadie puede cerrar en la primera vuelta de cada ronda: hasta que todos hayan jugado un turno (decisión del 2026-12-05). |
| Baraja de chinchón | 40 cartas españolas más 2 comodines; el 7 y la sota van seguidos. Como mucho un comodín por combinación. Un comodín suelto suma 25. |
| Ligar | Tras el cierre, los demás colocan a la vez sus cartas sueltas en las combinaciones de quien cerró y pulsan «Listo». Al terminar la ronda se muestran todas las manos. |
| Bonificaciones | Chinchón natural (sin comodín): -50 puntos. Cierre quedándose con cero: -10 puntos. |
| Puntuación | Se contabilizan los puntos de las cartas que quedan sin combinar, con un máximo de 70 por ronda. |
| Rondas digitales | La siguiente ronda la inicia el anfitrión o dos jugadores no anfitriones con «Listo» (uno si solo hay uno). |
| Fin de partida | 100 puntos es el máximo para seguir en juego; con 101 o más, el jugador queda fuera. Termina cuando, al cierre de una ronda, solo queda un jugador con 100 puntos o menos, o cuando alguien llega a -50. Quien queda fuera puede reengancharse justo antes de la siguiente ronda con la puntuación del jugador en juego con más puntos, siempre que queden al menos dos jugadores en juego. |
| Póker | Texas Hold'em No Limit para 2-9 jugadores con un motor compartido por todos los modos. Orden: motor, mesa física offline, póker digital (sala por código, con reparto y resolución automáticos) y sala física online. Torneos y recompensas quedan fuera de alcance. Las variantes acordadas el 2026-12-07 (Fase 7) son opcionales al crear la partida. |
| Fichas y ciegas de póker | El anfitrión configura el stack inicial y las ciegas (por defecto 1.000 y 10/20). La ciega grande es siempre el doble de la pequeña. El administrador puede cambiar las ciegas entre manos; el cambio se aplica desde la siguiente y queda registrado. Las fichas tienen denominaciones de 1, 5, 10, 25, 100, 500 y 1.000 con color propio, y la distribución de cada stack se calcula automáticamente. |
| Póker físico | La app no conoce las cartas: guía turnos y fases, y avisa al repartidor. El administrador asigna el ganador de cada bote (con empates) y revisa el resultado antes de confirmarlo. Quien se queda sin fichas puede pedir recompras ilimitadas, siempre que el administrador las apruebe. Se puede entrar entre manos con aprobación, hasta 9 jugadores. |
| Póker digital | Sala privada por código, como el Chinchón digital: el servidor reparte, cada jugador apuesta desde su móvil con las mismas fichas que la mesa física y el motor resuelve el showdown. Se enseñan las manos ganadoras (todas si hubo all-in). Al terminar la mano, cada jugador puede enseñar solo la suya, aunque se haya retirado; las de los demás solo se ven si ellos las enseñan. El anfitrión activa o desactiva por separado el aviso de la jugada que lleva cada uno durante la mano y el de la jugada de las manos enseñadas al terminarla. Se puede entrar en la sala en cualquier momento y en la partida entre manos, con aprobación del anfitrión. Quien se queda sin fichas o es expulsado queda fuera y solo puede mirar. Por defecto sin temporizador de turno (se usa la pausa general por ausencia); desde el 2026-12-07 se puede elegir 30, 60 o 90 s por turno al crear la partida, y al agotarse juega la máquina. El anfitrión puede cambiar las ciegas, corregir stacks, corregir una apuesta durante la ronda y anular la mano, con registro. |
| Egyptian Ratscrew | Tercer juego (decisión del 2026-12-06), de reflejos y con baraja americana, para 2–6 jugadores. Modos local en un dispositivo y digital por sala con bots. Golpes válidos: dobles y sándwich; golpear sin motivo cuesta 1 carta. Reglas en `TECHNICAL_DESIGN.md`. |
| Fin de partida de póker | Termina cuando solo queda un jugador con fichas o cuando el anfitrión la finaliza. Se muestra la clasificación final. |
| Administración del póker | El administrador puede actuar por un ausente (solo pasar o retirarse), corregir stacks indicando el motivo, corregir la apuesta de un jugador durante la ronda (si se equivocó al poner fichas), resolver la mano a mano en el showdown (repartiendo el bote a quien haga falta y corrigiendo su total si estaba mal contado), anular la mano devolviendo las apuestas, expulsar a un jugador (sus fichas salen de la mesa; en el modo físico puede volver a entrar entre manos con el stack inicial si el administrador lo aprueba) y pausar o reanudar. Todo queda registrado. |
| Deshacer en póker | Excepción a «Correcciones»: solo se puede deshacer el último movimiento propio, en los 10 segundos siguientes, si nadie ha actuado después y no se ha revelado ninguna carta. |
| Invitados | Nombre temporal sin registro obligatorio e identidad persistida localmente en el mismo dispositivo para reincorporarse. |
| Invitaciones | Código corto y enlace compartible con validez de 24 horas; QR queda como mejora futura. |
| Cuentas | Opcionales: se sigue pudiendo jugar como invitado. Dan perfil (nombre, avatar, color) y personalización de la aplicación. Email y contraseña primero; Google y otras redes sociales después. |
| Continuidad | Si un jugador no vuelve en 30 segundos, la partida queda pausada indefinidamente. El anfitrión puede jugar temporalmente por el jugador ausente o expulsarlo. El anfitrión no obtiene ventajas en las mecánicas. |
| Expiración | La sala expira a los 30 minutos. |
| Reconexión | Recupera asiento, puntos y estado suficiente para continuar desde la siguiente ronda. |
| Correcciones | Todas las acciones pueden deshacerse dentro de una ronda. Al confirmar una ronda, solo el creador con rol de administrador puede deshacer. |
| Persistencia | Mantener estado tras cerrar el navegador. |
| Persistencia digital | Supabase Postgres como persistencia, Supabase Realtime para sincronizar salas y RLS para que cada jugador solo acceda a salas a las que pertenece. |
| Historial técnico | Cada acción válida se guarda cronológicamente con jugador, tipo, datos, versión y fecha. Cada ronda conserva checkpoints para deshacer sin alterar el historial original. |
| Datos históricos | Sin estadísticas ni historial de producto por ahora. |
| Plataforma | Web responsive, con PWA para el modo físico sin red. |
| Idiomas | Español e inglés; italiano y euskera desde la Fase 11 (pendientes de revisión nativa). |
| Accesibilidad | Prácticas básicas desde el inicio: teclado, contraste y navegación clara. |
| Alcance inicial | MVP centrado en una interfaz funcional y cuidada, cartas, galería y mecánicas básicas. |
| Estética | Moderna, inspirada en Balatro, Marvel Snap y Hearthstone, sin copiar identidades, activos ni elementos reconocibles. |
| Arquitectura | Base escalable desde el primer diseño. |

## Propuestas pendientes

Estas opciones no están decididas y deben resolverse antes de una implementación que dependa de ellas:

- Definición detallada del reenganche y su interacción con variantes de puntuación.
- Qué comprobaciones de integridad pueden abortar o recuperar una partida.
- Estrategia de sincronización offline/online para el modo físico PWA.
- Póker: cómo se ordena la clasificación final cuando ha habido recompras (fichas finales o balance neto).
- Póker: confirmar las propuestas marcadas en `TECHNICAL_DESIGN.md` (sin ante, reglas de heads-up, ficha sobrante, expulsión durante una mano, recompras solo entre manos y administración de la mesa offline).

## Principios de producto

1. Una acción común debe necesitar pocos pasos.
2. El estado visible debe explicar siempre el turno, el jugador activo y las cartas disponibles.
3. La experiencia física no debe exigir dispositivos para ser útil.
4. El estado digital debe tolerar interrupciones sin perder la partida.
5. Las mecánicas deben modelarse por conceptos reutilizables: baraja, carta, mesa, ronda, turno y puntuación.
6. Los errores deben poder corregirse sin reiniciar toda la ronda.
7. El MVP debe facilitar validar las reglas y la interfaz antes de optimizar datos o rankings.

## Criterios de éxito del MVP

- Crear y unirse a una partida privada mediante el mecanismo confirmado.
- Mostrar barajas española y americana con cartas legibles.
- Iniciar una partida de chinchón o póker con turnos básicos.
- Permitir puntuación o resolución acordada para el juego seleccionado.
- Reintegrar a un jugador desconectado sin perder su asiento.
- Permitir correcciones controladas dentro de una ronda.
- Usar una interfaz responsive usable en escritorio y móvil.
- Mantener una arquitectura que permita incorporar después login, nuevos juegos y nuevas barajas.
- Mantener el modo físico operativo sin red y el digital recuperable tras una desconexión.
