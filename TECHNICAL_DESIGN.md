# Diseño técnico

## Estado de diseño

Las reglas de producto están confirmadas. Para equilibrar rapidez de desarrollo, mantenimiento y coste, la fundación visual usa React + TypeScript + Vite. La persistencia digital se realizará con Supabase Postgres, la sincronización de salas con Supabase Realtime y el acceso se limitará mediante RLS. La PWA y el resto de integración se incorporarán por fases sin implementar en esta etapa documental.

Comandos de la fundación actual:

- `npm install`: instala las dependencias del frontend.
- `npm run check`: ejecuta el chequeo de tipos.
- `npm run build`: genera la compilación de producción con Vite.
- `npm run dev`: inicia el servidor local de revisión.

### Publicación en GitHub Pages

El frontend se publica como sitio estático en `https://ivangb-626.github.io/card-games/`. La configuración de Vite usa `base: '/card-games/'` solo en el modo explícito `pages` para que los recursos apunten al subdirectorio correcto de GitHub Pages. Los despliegues locales y en Vercel usan `base: '/'`.

El workflow `.github/workflows/deploy-pages.yml` instala las dependencias, ejecuta el chequeo de tipos, genera `dist/` con `npm run build -- --mode pages` y publica el artefacto mediante GitHub Pages. Se ejecuta al hacer push a `main` y también puede iniciarse manualmente desde Actions.

La navegación actual cambia estado dentro de una sola página y no usa rutas profundas. Por este motivo, no es necesario añadir una página `404.html` ni compatibilidad con rutas SPA en esta fase.

### Publicación en Vercel

Vercel puede desplegar el mismo build normal de Vite con `base: '/'`. El workflow `.github/workflows/deploy-vercel.yml` ofrece previews controladas para pull requests y despliegue a producción desde `main` o desde ejecución manual.

La tarea de producción usa el entorno protegido `vercel-production`. Antes del primer despliegue debe existir en GitHub un entorno con ese nombre y las reglas de aprobación deseadas. Los despliegues a producción quedan bloqueados hasta que el entorno esté aprobado.

Configuración requerida en GitHub Actions:

- Crear los secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`.
- Registrar los secretos en el repositorio o en el entorno `vercel-production`, según la política de acceso elegida.
- La integración de Vercel debe tener habilitado el proyecto correspondiente y permitir que el token identificado pueda leer y desplegar ese proyecto.
- No añadir los valores a archivos del repositorio ni a logs de workflow.

Este workflow no sustituye ni modifica el despliegue existente de GitHub Pages. Tampoco añade Supabase, migraciones, login ni estadísticas.

## Componentes propuestos

El diseño inicial se organiza alrededor de estas responsabilidades:

```mermaid
flowchart LR
  UI[Interfaz responsive]
  Game[Servicio de partida]
  Rules[Motores de reglas]
  Session[Sesiones y salas]
  Presence[Presencia y reconexion]
  State[Supabase Postgres]
  Events[Historial de eventos]
  Realtime[Supabase Realtime]

  UI --> Game
  UI --> Session
  Game --> Rules
  Game --> Presence
  Session --> State
  Presence --> Realtime
  Realtime --> State
  Game --> Events
  Events --> State
```

## Dominio recomendado

### Carta

Representa un palo, valor y metadatos visuales. Debe ser independiente del motor de reglas y de la imagen concreta usada.

### Baraja

Define el conjunto de cartas, reverso, asignación de palos y reglas visuales. Debe soportar baraja española y americana sin mezclarlas en un único tipo.

### Jugador
Representa una posición en la mesa y una identidad local persistida. Puede ser invitado sin registro o tener cuenta (ver «Cuentas y perfil»). La cuenta no cambia el motor: el jugador sigue identificado en la sala por su miembro y su identidad local.

### Sala

Agrupa jugadores, configuración, estado de partida y política de acceso. Una sala privada rechaza participantes sin código o enlace válido y expira a los 30 minutos. El creador recibe el rol de administrador.

### Partida

Agrupa configuración, jugadores, rondas y puntuación. Debe tener identificadores estables para reconectar.

### Ronda

Contiene el estado derivado de una ronda y checkpoints para corrección controlada. Deshacer restaura un checkpoint o reconstruye el estado sin eliminar ni alterar los eventos originales.

### Turno

Representa el jugador activo y las acciones permitidas. El cambio de turno debe validarse en el dominio, no depender únicamente de la interfaz.

### Interfaz común de motor

Implementada el 2026-12-07 (Fase 6). Es una refactorización sin cambios de reglas ni de interfaz.

- `src/domain/gameEngine.ts` define las entidades comunes:
  - `MatchSeat`: asiento.
  - `MatchSummary`: estado de la partida (en juego, entre rondas o terminada), ronda o mano, turno y jugadores con su puntuación, fichas o cartas.
  - `EngineContext`: hora y azar.
  - `EngineResult`: estado nuevo o error.
- Define también dos interfaces:
  - `GameEngine`, para los juegos con cartas. Tiene empezar, aplicar una jugada, vista común, cartas privadas, resumen, jugadores a los que se espera (para la pausa por ausencia) y siguiente jugada de la máquina.
  - `ScoreboardEngine`, su hermana más simple, para los marcadores de Contadores. Tiene empezar, aplicar una anotación y resumen, sin cartas ni bots.
- `src/domain/engines.ts` adapta cada juego, sin cambiar sus motores:
  - `chinchonEngine`, `pokerEngine` y `ratscrewEngine`.
  - `physicalChinchonScoreboard`, el marcador del Chinchón.
  - `physicalPokerScoreboard`, la mesa física de póker.
- Quién usa las interfaces:
  - **Edge Functions:** `supabase/functions/_shared/roomGameServer.ts` es el árbitro común. Autentica, carga la sala, pausa por ausencia, juega por la máquina y guarda con versión. Cada función (`chinchon-game`, `poker-game` y `ratscrew-game`) solo aporta su motor, la lectura de sus jugadas y lo que le es propio: sentar entre rondas, expulsar o poner el nombre al pedir entrada. Este archivo no se copia desde `src/domain`.
  - **Todo en uno:** `localGameSource` (`src/ui/LocalTable.tsx`) sirve cualquier motor a la mesa de las salas con código desde el propio dispositivo. El Ratscrew local usa el motor directamente.
  - **Contadores:** el marcador del Chinchón (`App.tsx`) y la mesa física de póker (`PhysicalPokerTable.tsx`) anotan a través de su `ScoreboardEngine`.

## Separación de responsabilidades

- **Interfaz:** presenta estado, captura acciones y muestra errores.
- **Dominio:** valida acciones, aplica reglas y produce nuevo estado.
- **Sala:** controla acceso, jugadores presentes y reincorporación.
- **Persistencia:** guarda eventos, checkpoints y el estado necesario para recuperar una partida en Supabase Postgres.
- **Sincronización:** distribuye cambios a los clientes conectados mediante Supabase Realtime.
- **Autorización:** RLS permite que cada jugador consulte y modifique únicamente las salas a las que pertenece.

## Reglas y estado

El estado de juego debe ser inmutable o reproducible. Cada acción válida se guarda cronológicamente como evento con jugador, tipo, datos, versión y fecha. El estado visible se deriva de esa secuencia y de los checkpoints de cada ronda.

Las acciones rechazadas deben conservar el estado original y devolver una razón visible. Los cambios de interfaz nunca deben alterar la puntuación directamente.

El modo físico usa un modelo de marcador por rondas, sin turnos: jugadores, total acumulado por jugador, número de ronda, puntos de la ronda en curso (`null` mientras no se introducen) y si la ronda está cerrada. Reglas del dominio (`src/domain/physicalGame.ts`):

- Los puntos de ronda solo se editan con la ronda abierta y para jugadores en juego (total menor que 101).
- Los puntos de una ronda van de 0 a 70 (un valor mayor se recorta a 70) y, en negativo, solo pueden ser -10 o -50. Los ajustes de −/+ se mueven dentro de 0–70.
- `closeRound` exige los puntos de todos los jugadores en juego y suma cada uno al total, con un mínimo de -50.
- Llegar a -50 da la victoria y termina la partida. Llegar a 101 deja al jugador fuera.
- Con la ronda cerrada, sin ganador por -50 y con al menos dos jugadores en juego, un jugador fuera puede reengancharse: su total pasa a ser el mayor total entre los jugadores en juego. Al empezar la siguiente ronda ya no puede hacerlo hasta el siguiente cierre. Se cuentan los reenganches de cada jugador y se muestran entre rondas.
- Si al cerrar una ronda solo queda un jugador en juego, no hay opción de reenganche: la partida termina y ese jugador gana. Si no queda ninguno, gana el total más bajo.
- Cada cierre guarda un resumen de la ronda (puntos, totales y reenganches posteriores). Al terminar la partida se muestra una pantalla con el ganador, la clasificación, el resumen ronda a ronda y los botones «Nueva partida» y «Volver al inicio». Este resumen pertenece solo a la partida en curso y se borra al empezar otra; no es un historial ni estadísticas entre partidas.

La interfaz solo envía acciones al dominio y muestra el resultado. Ofrece botones rápidos −10, −50 y 0 (fijan ese valor), +5 y +10 (suman) y «Pasarse», que solo aparece cuando los puntos que faltan para llegar a 101 caben en una ronda y fija exactamente esa cantidad. Tras usar −10, −50, 0 o «Pasarse», cualquier otro cambio de ese jugador en la misma ronda pide confirmación; +5 y +10 no la activan. Durante la ronda y entre rondas, «Acabar partida» pide confirmación y lleva a la pantalla de resumen sin ganador, destacando a quien tiene menos puntos sin presentarlo como ganador. Si se acaba con una ronda abierta, sus puntos se descartan y el resumen solo incluye las rondas cerradas. El almacenamiento local (versión 8) persiste la ronda en curso, el resumen y los reenganches; la versión 7 se migra con el resumen vacío y las anteriores se migran a la ronda 1 conservando los totales (acotados a -50) y sumando los borradores pendientes de versiones antiguas.

## Chinchón digital

Primer hito jugable del modo digital. Lo que falta está en `TASKS.md`, Fase 4.

### Reglas

- Baraja española de 40 cartas (sin 8 ni 9) más 2 comodines; el 7 y la sota van seguidos. 2–4 jugadores, 7 cartas cada uno.
- Combinaciones: grupos del mismo número (3–4 cartas) o escaleras del mismo palo (3 o más). Desde el 2026-12-06 se admiten los dos comodines en la misma combinación, siempre con al menos una carta real. Una sola carta real con los dos comodines cuenta como grupo. En una escalera, los comodines que no tapan huecos van al extremo elegido y, si no caben, al otro. En un grupo, cada comodín representa un palo distinto (`jokerSuits`). Al cerrar, el extremo y el palo elegidos se aplican a todas las combinaciones con comodín.
- En su turno, el jugador roba del mazo o del descarte y después descarta o cierra. Si el mazo se agota, se rebaraja el descarte dejando visible la última carta.
- Cerrar: se aparta una carta boca abajo y, con las otras 7, solo puede quedar una carta suelta que no sea comodín y valga 5 o menos.
- Primera vuelta (decisión del 2026-12-05): en cada ronda nadie puede cerrar hasta que todos los que la juegan hayan terminado un turno, es decir, hasta que haya tantos descartes como jugadores (`turnsCompleted` e `inFirstLap`). El primero que puede cerrar es quien empezó la ronda, en su segundo turno. Un intento de cierre antes se rechaza con `first-lap`; la vista común lo indica (`firstLap`) para desactivar el botón, y el bot tampoco cierra. Las partidas guardadas antes de la regla, sin `turnsCompleted`, ya pueden cerrar.
- Puntos de quien cierra: −50 con chinchón (7 seguidas del mismo palo, sin comodín), −10 sin cartas sueltas o el valor de su carta suelta.
- Al cerrar, cada comodín queda fijo en la posición que ocupa. Si en una escalera puede ir por cualquiera de los dos extremos (por ejemplo, junto a 3 y 4 puede ser 2 o 5, y junto a 7 y sota, 6 o caballo), el jugador lo elige en su mano: con los botones «El comodín hace de» o soltándolo en la mitad izquierda o derecha de una carta. El cierre envía ese extremo (`jokerEnd`).
- En un grupo con dos palos libres (por ejemplo, 4 de oros, 4 de copas y comodín), el jugador elige qué 4 representa el comodín y el cierre lo envía (`jokerSuit`). Ese palo queda ocupado: al ligar solo entra el 4 que falta. Si no elige, el comodín toma el primer palo libre (oros, copas, espadas, bastos). Un comodín ligado a un trío representa el palo que falta.
- Al repartir la mano en combinaciones, a igualdad de puntos sueltos se prefieren las combinaciones más grandes: una escalera de 6 o 7 cartas aparece entera y no partida en dos de 3. Con el comodín como 6, un rey ya no puede ligarse a 7-sota.
- Colocar el comodín: el jugador puede elegir con qué carta de su mano combina cada comodín, arrastrándolo encima de ella o con los botones que aparecen al seleccionarlo. La mano se agrupa respetando esa elección y el cierre la envía a la Edge Function (`jokerPins`), que la aplica si con ella se puede cerrar; si no, usa el mejor reparto. Sin elección, el comodín va donde menos puntos sueltos deja.
- Ligar: tras el cierre, los demás colocan a la vez sus cartas sueltas en las combinaciones de quien cerró y pulsan «Listo». Solo se puede ligar por los extremos de una escalera o completar un grupo, respetando la posición del comodín. Al ligar un comodín a una escalera con los dos extremos libres, el jugador elige cuál ocupa con «Ligar como 3» o «Ligar como 7» (`jokerEnd` en la acción `lay-off`); si solo queda uno, va a ese. La interfaz no indica qué cartas encajan: el servidor valida cada intento. Se puede devolver una carta mientras no rompa una combinación que otro haya seguido ampliando.
- Con un cierre de −10 o −50 (sin cartas sueltas) no se liga: la ronda se puntúa al cerrar.
- Los demás suman sus puntos sueltos, con la mejor combinación posible de las cartas no ligadas. El comodín suelto vale 25 y las figuras 10.
- El marcador entre rondas reutiliza las reglas del modo físico (`physicalGame.ts`): tope de 70 por ronda, mínimo de −50 (gana), fuera a partir de 101 y reenganche entre rondas si quedan al menos dos jugadores en juego.
- Con la partida empezada se puede entrar en la sala solo entre rondas, hasta 4 jugadores. Quien entra lo hace con la puntuación más alta de los que siguen en juego y juega desde la siguiente ronda.
- La siguiente ronda empieza cuando el anfitrión la inicia o cuando dos jugadores no anfitriones pulsan «Listo» (uno si solo hay uno). Empieza el siguiente jugador en juego de la mesa.
- Al terminar cada ronda se muestran todas las manos.

### Arquitectura

- Motor puro y compartido: `src/domain/chinchon.ts` (cartas y combinaciones), `src/domain/physicalGame.ts` (marcador) y `src/domain/digitalChinchon.ts` (estado de la partida, jugadas y vistas). No tienen dependencias e importan con extensión `.ts` para que Deno los resuelva.
- Árbitro: la Edge Function `supabase/functions/chinchon-game` autentica al invitado, aplica la jugada con el motor y llama a `save_chinchon_game`, que guarda de forma atómica y con versión optimista.
- `npm run sync:edge` copia el motor a `supabase/functions/_shared/`; un test falla si las copias no coinciden.
- Datos:
  - `room_games` guarda el estado completo y solo es accesible con `service_role`.
  - `room_game_public` guarda la vista común y la pueden leer los miembros de la sala.
  - `room_game_hands` guarda una fila por jugador que solo puede leer su dueño.
  - Las dos últimas, junto con `rooms` y `room_members`, se sincronizan con Supabase Realtime.
- Las políticas RLS comprueban la pertenencia con `private.is_room_member` y `private.is_own_member` (security definer). Una política de `room_members` no puede consultar `room_members` directamente, porque Postgres lo rechaza por recursión.
- En este proyecto las tablas nuevas no reciben permisos por defecto: cada migración que cree una tabla debe conceder `select` a `authenticated` (si la leen los clientes, siempre con RLS) y a `service_role` (si la usa la Edge Function). Sin permisos, ni Realtime ni la Edge Function ven los datos.
- Además de Realtime, la sala se relee cada 5 s y la partida cada 4 s como respaldo.
- Cada jugada válida queda en `room_events` con jugador, tipo, datos y versión; la carta con la que se cierra no se registra porque está boca abajo.
- Una vez empezada la partida, `join_private_room` solo admite jugadores nuevos cuando la vista común está en `round-ended`. El cliente nuevo envía `join-game` y la Edge Function lo sienta (`addLateSeats`), lo que también ocurre en cualquier otra jugada de ese intervalo. Cada jugada mantiene viva la sala 30 minutos más.
- Reconexión básica: el dispositivo recuerda la última sala y, al recargar, vuelve a entrar con la misma identidad local.
- Despliegue: `docs/DEPLOY_SUPABASE.md`.

## Póker (Texas Hold'em)

Estado: el motor compartido (bloque A de `TASKS.md`) está implementado en `src/domain/poker.ts` y `src/domain/pokerChips.ts`, con tests. Las propuestas están implementadas tal como se describen, pero siguen marcadas como «Propuesta» hasta que se confirmen. Las decisiones se confirmaron el 2026-12-01.

### Modalidades y orden de construcción

1. **Motor de póker compartido:** reglas No Limit, turnos, fases, ciegas, stacks, all-in, botes secundarios y validaciones, con tests.
2. **Mesa física offline:** cartas reales y fichas virtuales; todos los jugadores usan un único móvil o tablet por turnos. Funciona sin conexión.
3. **Póker digital:** sala privada por código, como el Chinchón digital. El servidor reparte las cartas y el motor resuelve las manos; cada jugador apuesta desde su móvil.
4. **Sala física online:** cartas reales; cada jugador apuesta desde su móvil tras entrar con el código de sala. El anfitrión administra la partida. Reutiliza la infraestructura online del póker digital.

El orden de los puntos 3 y 4 se cambió el 2026-12-04.

Los tres modos usan el mismo motor y las mismas reglas. Solo cambia quién aporta las cartas y quién decide el ganador de cada bote: en el modo físico, el administrador; en el digital, el motor.

### Reglas comunes

- Texas Hold'em No Limit para 2–9 jugadores.
- Antes de empezar, el anfitrión configura el stack inicial y la ciega pequeña (por defecto, 1.000 fichas y 10/20). La ciega grande es siempre el doble de la pequeña (`pokerConfigFor`) y es la apuesta mínima. Entre manos, el administrador puede cambiar las ciegas con la acción `change-blinds`, que solo recibe la pequeña. El cambio se aplica desde la mano siguiente, queda en el registro y no puede superar el stack inicial. Propuesta: sin ante.
- Las fichas tienen denominaciones fijas de Card Games: 1, 5, 10, 25, 100, 500 y 1.000, cada una con su color. La app calcula y muestra la distribución en fichas de cada stack. Esa distribución es solo visual: el motor trabaja con importes enteros.
- El botón de repartidor rota en cada mano entre los jugadores con fichas, y la ciega pequeña y la grande se colocan a su izquierda. Propuesta: en heads-up, el botón pone la ciega pequeña y habla primero en el preflop. Quien no tenga fichas para pagar la ciega la pone all-in.
- Fases de cada mano: preflop, flop, turn, river y showdown, con el orden de acción estándar.
- Acciones: retirarse, pasar, igualar, apostar, subir e ir all-in. La interfaz solo ofrece las válidas y el motor rechaza las demás.
- La apuesta mínima es la ciega grande. La subida mínima es la última subida completa o, si aún no ha habido ninguna, la ciega grande. El máximo es el stack del jugador.
- Un all-in que no llega a una subida completa no reabre la apuesta para quienes ya habían actuado: solo pueden igualar o retirarse. Quien todavía no había actuado sí puede subir.
- Una ronda de apuestas termina cuando todos los jugadores activos han actuado y han igualado la apuesta o están all-in. Si solo queda un jugador, gana el bote sin showdown. Si como mucho uno puede seguir apostando, el resto de fases se juega sin apuestas.
- Botes: un bote principal y botes secundarios por cada nivel de all-in. Las fichas de quien se retira cuentan para el bote, pero esa persona no opta a ganarlo. Lo apostado que nadie iguala se devuelve.
- En un empate, el bote se reparte a partes iguales. Propuesta: la ficha sobrante va al primer jugador con derecho al bote a la izquierda del botón.
- **Deshacer** (excepción autorizada a la regla general): un jugador solo puede deshacer su último movimiento, en los 10 segundos siguientes a confirmarlo. Además, nadie puede haber actuado después y no puede haberse revelado ninguna carta nueva (en el modo físico, no puede haberse avisado al repartidor de la siguiente fase). Al deshacer se restauran las fichas y las apuestas anteriores. Pasados los 10 segundos, el movimiento es definitivo. En la sala online, el plazo lo mide el servidor.
- Intervenciones del administrador. Todas quedan registradas como eventos:
  - Actuar por un ausente: solo puede pasar (si se puede) o retirarse; nunca apostar en su nombre.
  - Corregir stacks: indicando siempre el motivo.
  - Corregir una apuesta (`correct-bet`): durante la ronda de apuestas, el administrador cambia lo que un jugador lleva apostado en la calle en curso, por ejemplo si se equivocó al poner fichas. La diferencia vuelve a sus fichas o sale de ellas, la apuesta vigente se recalcula y quien ya había igualado vuelve a hablar si ahora le falta. El registro guarda la apuesta anterior y la nueva.
  - Resolver la mano a mano (`settle-manually`): solo al final de la mano, en el showdown, el administrador escribe cuántas fichas recibe cada jugador sentado, juegue o no la mano, y puede corregir el total del bote. El reparto tiene que sumar exactamente ese total y hace falta un motivo. El registro guarda el bote real, el corregido y el reparto. Un jugador sin fichas que cobra vuelve a jugar.
  - Anular la mano: devuelve a cada jugador lo que había apostado y deja las fichas como al inicio de la mano.
  - Expulsar: las fichas del jugador salen de la mesa y queda fuera de la partida. En el modo físico puede volver a entrar entre manos, si el administrador lo aprueba: recupera su asiento con el stack inicial, como una entrada nueva. Propuesta: si está jugando una mano, se le retira y lo que ya había apostado se queda en el bote.
  - Pausar y reanudar: mientras está pausada, solo se puede reanudar o terminar la partida.
- La partida termina cuando solo queda un jugador con fichas o cuando el anfitrión la finaliza. Se muestra la clasificación final, que pertenece solo a esa partida: no es historial ni estadísticas. En el modo físico no termina sola, porque quien está sin fichas puede pedir una recompra: la siguiente mano no empieza hasta que haya dos jugadores con fichas. Si se finaliza con una mano en curso, primero se anula. La clasificación ordena por fichas, deja a los expulsados al final e indica las recompras.
- Detalles de implementación del motor: el administrador empieza cada mano (`start-hand`), salvo la primera, que empieza al crear la partida. Los stacks solo se corrigen entre manos. El botón avanza al siguiente jugador con fichas, sin botón muerto. Una apuesta o subida solo se permite si otro jugador puede responder. Si queda un único jugador sin retirarse, se lleva el bote sin pasar por el administrador.

### Póker físico (offline y online)

- Las cartas son siempre reales y la app no las conoce. Avisa al repartidor de cuándo repartir las cartas iniciales, el flop, el turn y el river.
- En el showdown, la app calcula el bote principal y los secundarios. El administrador asigna uno o varios ganadores a cada bote (varios si hay empate), revisa el resumen y lo confirma. Después, la app reparte las fichas.
- Quien se queda sin fichas puede pedir una recompra al administrador. Si la aprueba, recibe de nuevo el stack inicial. No hay límite de recompras mientras el administrador las apruebe. Propuesta: solo entre manos.
- Se puede pedir entrar en una partida empezada, pero solo entre manos y hasta 9 jugadores. El administrador acepta o rechaza la petición. Quien entra recibe el stack inicial y juega desde la siguiente mano.
- Propuesta para la mesa offline: el administrador es quien tiene el dispositivo. Las acciones de administración, las recompras y las entradas piden una confirmación explícita en pantalla. La partida se guarda en el dispositivo con un formato versionado, como el marcador de Chinchón.
- Desde el 2026-12-07 la sala física online se crea desde el modo físico: al entrar en el póker físico se elige «Un solo dispositivo» (la mesa local) o «Cada uno desde su móvil» (sala con código). La sala lo recuerda en `rooms.physical` (migración `20261206170000_physical_poker_rooms.sql`) y la Edge Function lo lee de ahí; el póker digital ya no tiene la opción.
- Sala física online (2026-12-06): es una sala de póker normal en la que el anfitrión activa «Cartas reales» al prepararla (`start-game` con `physical`). La partida usa el modo `physical` del motor: la Edge Function `poker-game` no reparte, cada jugador apuesta desde su móvil, la mesa avisa al repartidor de cada calle y en el showdown el anfitrión asigna los botes (`award-pots`) tras revisar el reparto. Quien se queda sin fichas pide recompra (`request-rebuy`) y el anfitrión la aprueba o rechaza entre manos. No juegan bots. El plazo para deshacer lo mide la Edge Function con su hora, y cada acción queda en `room_events`.

### Póker digital

Decisiones confirmadas el 2026-12-04:

- Sala privada por código y enlace, como el Chinchón digital. Cada jugador juega desde su dispositivo.
- Baraja americana de 52 cartas (`src/domain/pokerCards.ts`). La Edge Function baraja con aleatoriedad segura y reparte dos cartas a cada jugador, de una en una, empezando a la izquierda del botón. Las manos son privadas, con el mismo patrón que `room_game_hands`. La mesa sale al cerrar cada ronda de apuestas: 3 cartas en el flop, 1 en el turn y 1 en el river. Sin cartas quemadas.
- Resolución automática (`src/domain/pokerHands.ts`): la mejor mano de 5 cartas entre las 7 disponibles, con el ranking estándar y desempates por kickers; la escalera A-2-3-4-5 vale 5. Cada bote va a la mejor mano entre quienes optan a él, y los empates se reparten como en el modo físico.
- Showdown: se enseñan las manos ganadoras. Si alguno de los que llegan está all-in, se enseñan todas. Al terminar la mano, cualquiera que la jugara, también quien se retiró o ganó sin showdown, puede enseñar sus propias cartas (`show-hand`) hasta que empiece la mano siguiente. Nadie puede enseñar las de otro. No se pueden enseñar las cartas de una mano anulada.
- Avisos de la jugada (`set-hand-hints`), que el anfitrión activa o desactiva por separado y quedan en el registro: durante la mano, cada jugador ve qué jugada lleva con sus cartas y la mesa; al terminarla, se indica la jugada de cada mano enseñada. Si el segundo está desactivado, la vista común no incluye la jugada.
- Se puede entrar en la sala en cualquier momento. Mientras tanto se ve la mesa como espectador, sin cartas ajenas. Para jugar se pide sitio y el anfitrión lo aprueba entre manos (`request-join` y `approve-join`), con el stack inicial y hasta 9 jugadores.
- Quien se queda sin fichas queda eliminado; quien es expulsado, también. Ninguno puede volver a sentarse ni recibir fichas del administrador. Se quedan en la sala mirando.
- Por defecto, sin temporizador de turno: las ausencias usan la pausa general (30 s sin volver) y el anfitrión puede pasar o retirarse por el ausente. Desde la Fase 10 se puede elegir un temporizador (ver «Experiencia en partida»).
- Apuestas con la misma bandeja de fichas que la mesa física (`PokerBetControls`): un botón grande para pasar o igualar, las fichas para apostar o subir, retirarse y cambiar fichas. También se puede escribir la apuesta total, útil con stacks grandes; por encima del máximo es all-in.
- Cada mano guarda sus jugadas de apuesta (`PokerHand.actions`): el asiento muestra la última de la calle («Sube a 40») y la mesa cuenta la última de todas, también las de los bots (2026-12-07).
- `POKER_MAX_CHIPS` (10 millones) limita solo la configuración. Las apuestas, stacks y botes en la mesa pueden pasar de esa cifra, porque quien gana botes la supera.
- El anfitrión puede cambiar las ciegas, corregir stacks, corregir una apuesta durante la ronda, anular la mano, pausar, expulsar y actuar por un ausente. Todo queda registrado. Resolver la mano a mano no aparece en el digital: solo se puede en el showdown, y en el digital el motor lo resuelve al instante.
- Interfaz: la ruta `/digital/poker` crea salas de póker (`create_private_room` con `p_game_type = 'poker'`) y `/sala/CÓDIGO` abre la mesa del juego de la sala (`src/ui/DigitalPokerRoom.tsx`). La mesa lee la vista común y las cartas propias (`src/infrastructure/supabase/pokerGameRepository.ts`) y envía cada jugada a `poker-game`. Reutiliza la bandeja de fichas, el resumen de la mano, el registro y las ventanas de la mesa física. Las cartas americanas tienen diseño propio en SVG (`src/ui/AmericanCard.tsx`). El contador para deshacer empieza cuando llega la jugada al dispositivo; el plazo real lo mide el servidor.
- Implementación del dominio: `src/domain/digitalPoker.ts` envuelve el motor compartido con el reparto (`deal`) y el showdown. `digitalPokerPublicView` quita la baraja, las cartas ocultas y el estado guardado para deshacer; `digitalPokerPrivateHands` da a cada jugador solo sus cartas. Al deshacer no cambia el reparto, porque solo se puede dentro de la misma calle.

### Arquitectura propuesta

- Dominio puro y sin dependencias, siguiendo la convención de `src/domain/` (importaciones con extensión `.ts` para Deno):
  - `src/domain/poker.ts`: estado de la mesa, configuración, acciones, turnos, fases, botes, deshacer e intervenciones del administrador. Expone `startPokerGame` y `applyPokerAction(state, actorId, action, now)`, que devuelve `{ ok, state }` o `{ ok: false, error }`, como en el Chinchón digital.
  - `src/domain/pokerChips.ts`: denominaciones, colores y distribución de un importe en fichas.
  - `src/domain/pokerHands.ts` (fase 4): evaluador de manos.
  - El estado indica el origen de las cartas (`cards: 'physical' | 'digital'`). En el modo físico, el motor espera los avisos al repartidor y la acción del administrador que asigna los botes. En el digital, reparte y resuelve solo.
- Mesa offline (implementada): la ruta `/fisico/poker` y la interfaz `src/ui/PhysicalPokerTable.tsx`. El jugador 1 es el administrador y sus acciones piden confirmación en pantalla. Cada jugada se hace como el jugador en turno, en el mismo dispositivo. La mesa se guarda en `src/infrastructure/storage/physicalPokerStorage.ts` (versión 1), sin el plazo para deshacer, que no sobrevive a una recarga. «Actuar por un ausente» no aparece en la mesa offline, porque todos juegan en el mismo dispositivo. Cada jugador tiene sus fichas concretas, que se guardan aparte en el dispositivo (`loadPokerChips` y `savePokerChips`). Al empezar, se reparten a partir del stack inicial. Después siguen al stack: al ganar se añaden con el menor número de fichas y al pagar se retiran, cambiando una ficha si hace falta (`adjustChips` en `src/domain/pokerChips.ts`). El motor sigue trabajando solo con importes. Con «Cambiar fichas», el jugador cambia una ficha por otras más pequeñas del mismo valor o junta fichas iguales en una más grande, sin pasar de 20 (por ejemplo, una de 100 por 4 de 25, o 4 de 25 en una de 100). Para apostar o subir, toca las fichas que quiere poner. Las ciegas se ponen solas al empezar cada mano: un aviso lo indica y sus fichas vuelan a la apuesta de cada ciega. En su turno, el jugador tiene un botón grande que pasa o iguala con la bandeja vacía y, si ha puesto fichas, confirma la apuesta que forman. La bandeja muestra lo que ya ha puesto en la calle. Debajo solo están «Retirarse», «Recoger fichas» y «Cambiar fichas». Si entre manos no quedan dos jugadores con fichas, la mesa propone terminar la partida y ofrece las alternativas: recompra para quien no tiene fichas, volver a sentar a los expulsados o añadir un jugador. Todas las confirmaciones y formularios se abren en una ventana (`PokerModal`). El registro del administrador es una sección propia, siempre visible, con icono, número de mano y hora de cada intervención (`PokerAdminLog`). Al terminar cada mano se abre la pestaña «Resumen de la mano», junto a «Mesa». Muestra cómo acabó la mano (showdown o todos retirados), quién se llevó cada bote y las fichas de cada jugador antes y después, con la diferencia. Este resumen sale de `lastResult` (`uncontested` y `players` en `PokerHandResult`) y solo conserva la última mano: no es un historial. La cabecera de la mesa tiene siempre «Nueva partida» y «Acabar partida», con confirmación. «Nueva partida» vuelve a la preparación con los mismos jugadores y fichas ya escritos. «Acabar partida» lleva a la pantalla final, que muestra el ganador (o el empate), las manos jugadas, las ciegas y una clasificación con las fichas finales, el balance (fichas finales menos el stack inicial y las recompras) y las recompras. Desde ella se puede jugar la revancha con los mismos jugadores o preparar otra mesa. Las fichas se animan al ponerlas en la apuesta, al ir al bote y al llegar a cada ganador (`src/ui/pokerChipVisuals.ts`). Se respeta el ajuste de animaciones. Nunca puede poner más de las que tiene. Las fichas puestas se convierten en igualar, apostar, subir o all-in (todas las fichas), según la cantidad (`chipBetDecision` en `src/ui/PokerBetControls.tsx`).
- Sala online:
  - Una columna `game_type` en `rooms` (`chinchon` o `poker`), implementada en `20261204120000_digital_poker_rooms.sql`. El modo del póker (físico o digital) irá en el estado de la partida.
  - Asientos de 0 a 8 y un límite de jugadores por juego en `join_private_room`.
  - Peticiones de entrada entre manos que aprueba el administrador.
  - Una Edge Function `poker-game` con el mismo patrón que `chinchon-game`. En el modo físico no hay secretos, así que basta con la vista común; en el digital se usan además las manos privadas.
  - El guardado reutiliza `save_chinchon_game`, que ya es genérica (estado, vista común y manos). `npm run sync:edge` también copia el motor de póker.
  - En el póker, el límite de 9 cuenta a todos los miembros de la sala, también a quienes solo miran.
- Las ausencias y la pausa de la sala online reutilizan la política general de presencia, que todavía está pendiente en la Fase 4.

## Variantes de reglas (Fase 7)

Decisiones del 2026-12-07. Detalle de qué variantes tiene cada juego en `TASKS.md`, Fase 7.

- `src/domain/variants.ts` define las variantes de cada juego, las clásicas (`CLASSIC_VARIANTS`) y su lectura tolerante (`readVariants`). Lo que falte o no sea válido se queda en lo clásico. Se comparte con las Edge Functions.
- Se eligen al crear la partida y quedan fijas. En las salas, el anfitrión las elige en la sala de espera y se publican en `rooms.variants` (`set_room_variants`, solo el anfitrión y solo antes de empezar), así que los demás ven cada cambio por Realtime (`useRoomVariants`). Al empezar van en la jugada `start-game`; la Edge Function las vuelve a leer y las guarda en el estado de la partida. La vista común las incluye y la mesa muestra «Reglas: …» a todos. Las partidas sin variantes guardadas juegan con las clásicas.
- `src/ui/VariantsPanel.tsx` es el panel plegable común: resumen, interruptores, favoritas con nombre y «Usar siempre estas». Si una favorita se guarda sin nombre, toma el del resumen de sus reglas.
- Las combinaciones guardadas (`variantPresets`: una predeterminada y hasta 6 favoritas por juego) van en los ajustes de la cuenta. Sin la sesión iniciada no se guardan.
- Chinchón:
  - `createSpanishDeck(false)` reparte 40 cartas, sin comodines.
  - `ClosingRules` lleva a `closingArrangement`, `preferredClosingArrangement`, `isChinchon` y `closingPoints` el chinchón con comodín y el cierre solo con 0. El bot usa las mismas reglas.
  - `PhysicalGame.eliminationScore` cambia los puntos de eliminación del marcador digital y del de Contadores. Contadores solo ofrece esa variante.
- Egyptian Ratscrew:
  - `slapReason(pile, variants)` reconoce, además de dobles y sándwich, el matrimonio (reina y rey juntos), arriba y abajo (desde 3 cartas) y suma 10 (solo números; el as vale 1). Los bots golpean con las mismas reglas.
  - Con `doublePenalty`, un golpe sin motivo cuesta 2 cartas; quien solo tiene una paga esa y sigue.
- Póker (`PokerState.variants`):
  - Ante (`pokerAnte`): cada jugador pone media o una ciega pequeña al empezar la mano. Va al bote (`committed`) sin contar como apuesta de la calle; quien no llega queda all-in.
  - Ciegas que suben: al empezar la primera mano de cada tramo de 5, 10 o 20 manos, las ciegas se doblan (`raiseBlindsIfDue`). `blindsRaisedAt` evita doblarlas dos veces si se anula una mano. La mesa dice cuántas manos faltan (`handsUntilBlindsRise`).
  - Recompras con reparto (`rebuysAllowed`): las mismas peticiones y aprobaciones que en la mesa física.
  - Enseñar todas: en el showdown se ven todas las manos que llegan, como tras un all-in.
  - Estructura de apuestas (`limit`, `limitCap`): sin límite, hasta el bote (la apuesta total no pasa de la apuesta vigente más el bote después de igualar) o fijas (`fixedBetSize`: 1 ciega grande en preflop y flop, 2 en turn y river; `FIXED_LIMIT_MAX_BETS` = 4 apuestas por calle, contando la ciega grande en el preflop). `pokerAvailableActions` da el mínimo y el máximo, y el all-in solo se permite si cabe en el límite. El bot y los controles de apuesta los respetan; con apuestas fijas hay un botón directo de subida.
  - Short deck (`createAmericanDeck(true)`, `PokerHandRules.shortDeck`): 36 cartas del 6 al as, ranking propio (el trío gana a la escalera y el color al full) y A-6-7-8-9 como escalera.
  - Omaha (`omaha`): 4 cartas propias (`holeCardCount`); `playerHandValue` y `playerHandScore` usan exactamente dos propias y tres de la mesa. Con Hi-Lo (`hiLo`, solo con Omaha), `omahaLowValue` busca la mano baja de 8 o menos y `resolvePokerShowdown` parte cada bote: la mitad alta (con la ficha impar) y la baja; sin mano baja, el alto se lo lleva todo. El resumen de la mano muestra cada mitad.
  - `pokerMaxPlayers` baja el tope de 9 cuando no hay cartas para todos (short deck con Omaha: 7).
  - Con cartas reales (mesa física y sala física) solo se ofrecen la estructura de apuestas, el ante y las ciegas que suben (`scoreboardPart`).

## Salas y social (Fase 9)

Decisiones del 2026-12-07.

- Revancha: en las salas, el anfitrión envía `rematch` con la partida terminada. El árbitro común (`roomGameServer.ts`) empieza otra con los miembros que siguen en la sala, bots incluidos y sin los expulsados, y con la configuración de la terminada (hook `rematch` de cada juego: variantes y, en el póker, `startConfig`, porque las ciegas pueden haber subido). Se guarda como una versión más de la misma partida. En Todo en uno y en Contadores, un botón empieza otra partida igual en el dispositivo.
- QR de invitación: `ShareRoomLink` genera con `qrcode` un SVG de la URL de la sala, solo al pulsar «Mostrar QR». La librería se carga entonces, aparte del resto.
- Reacciones (`src/domain/reactions.ts`, `RoomReactions`): 6 emojis para todos y 6 más con la sesión iniciada. Viajan por un canal de difusión de Realtime (`reactions:<sala>`), sin base de datos. Cada persona tiene como mucho una reacción a la vista y puede enviar una cada 2 s. La burbuja dura 3 s sobre el asiento marcado con `data-reaction-seat`.
- Compartir el resultado (`ShareResultButton`): dibuja la clasificación final en un lienzo cuadrado y la comparte con `navigator.share` si el navegador admite archivos; si no, la descarga. No se guarda.

## Experiencia en partida (Fase 10)

Decisiones del 2026-12-07.

- Ajustes de «Durante la partida» (`AppSettings.play`): vibración, aviso en la pestaña, notificación del sistema (pide permiso al activarla), sonidos y pantalla encendida. Como el idioma y las animaciones, valen para todos, con o sin sesión. Las mesas los leen con `playSettings()`.
- `src/ui/gameEffects.ts`:
  - `playSound` sintetiza los sonidos con Web Audio, sin archivos: repartir, robar, descartar, fichas, golpe, turno y victoria.
  - `useTurnAlert` avisa al empezar tu turno en las salas: sonido, vibración y, con la app oculta, título de la pestaña y notificación.
  - `useKeepAwake` pide `wakeLock` mientras hay una partida abierta.
- Dificultad de los bots (`botLevel` en las variantes de los tres juegos, en el panel de reglas):
  - Chinchón: el fácil no coge del descarte y a veces tira una de las tres mejores; el difícil, entre descartes casi iguales, tira un número que ya está en el descarte.
  - Póker (`BOT_STYLE`): el fácil simula menos, se equivoca al valorar y juega pasivo; el difícil simula más, apuesta antes y a veces va de farol.
  - Ratscrew (`BOT_REFLEXES`): el fácil golpea tarde y a veces no ve el golpe; el difícil, mucho antes.
- ⚠️ Temporizador de turno (`turnTimer`: 30, 60 o 90 s; Chinchón y póker con reparto, no el Ratscrew). Los adaptadores de `engines.ts` guardan `turnStartedAt` al cambiar de turno (`stampTurn`). Si el turno se agota, `nextBotMove` juega por esa persona como el bot normal. La mesa muestra la cuenta atrás (`useTurnCountdown`) y, al llegar a cero, cualquiera de la sala pide `bot-step`. El servidor decide con su propio reloj.
- Sorteo de quién empieza: en el Chinchón, `drawForStarter` (empieza la carta más alta, sin comodines). En el póker, `drawForButton` (la carta más alta se queda el botón). `StartDrawReveal` lo enseña una vez al empezar. En Contadores, el marcador del Chinchón tiene «Sortear quién reparte» (`drawDealer`) y el repartidor rota a la izquierda en cada ronda (`nextDealer`).

## Accesibilidad, idiomas y contador genérico (Fase 11)

Decisiones del 2026-12-07.

- Accesibilidad (`AppSettings.access`): cartas grandes, alto contraste y modo para daltonismo, para todos (también invitados). Se aplican como clases de `<html>` (`large-cards`, `high-contrast`, `color-blind`). El modo daltonismo escribe la inicial del palo en cada carta (`.cb-suit`), fuerza `data-card-face='four-color'` en la baraja inglesa y cambia los avisos verde/rojo por azul/naranja.
- Idiomas: `Language = 'es' | 'en' | 'it' | 'eu'`. Cada objeto de textos tiene los cuatro bloques y TypeScript avisa si falta alguno. El idioma inicial sale de lo guardado o del navegador (`resolveInitialLanguage`); si no, castellano. El italiano y el euskera los tradujo el agente y están pendientes de revisión nativa.
- Contador genérico (`src/domain/genericCounter.ts`, `GenericCounter`, ruta `fisico/contador`, grupo de baraja `any`): nombre del juego opcional, 2 o más jugadores, rondas con historial y deshacer la última, objetivo opcional, gana el que más o el que menos puntos y puntos negativos opcionales. Se guarda en el dispositivo y funciona sin conexión.

## Brisca (Fase 14)

Decisiones del 2026-12-08.

- Motor (`src/domain/brisca.ts`), compartido con la Edge Function. El mazo se roba por el principio y su última carta es la de triunfo, boca arriba. Con 3 jugadores se quita el 2 de oros (no vale puntos, así que siguen siendo 120) y el reparto sale exacto. Con 4 hay parejas fijas por asiento (1 y 3, 2 y 4) y se suman sus puntos.
- Gana la baza el triunfo más alto o, si no hay, la más alta del palo que salió (as, tres, rey, caballo, sota, 7…2). Quien la gana roba primero y sale. La mano la gana el bando que más puntos suma; con empate, nadie. La partida, quien gana antes la mitad más una de `bestOf` manos.
- Variantes (`BriscaVariants`): `arrastre` (con el mazo acabado hay que asistir y ganar si se puede; sin el palo, fallar con triunfo; con parejas se aplica igual aunque gane el compañero), `sevenSwap` (activado en las clásicas: cambiar el 7 de triunfo por la carta de triunfo mientras quede mazo además de ella), `sixCards`, `bestOf`, dificultad de los bots y temporizador. `legalCardsFor` y `canSwapSevenWith` funcionan con la vista pública más la mano propia, para que el móvil marque lo que se puede jugar.
- Bot (`briscaBot.ts`): cambia el 7 solo si la carta de triunfo es mejor; al salir, suelta la carta que menos cuesta; al seguir, gana con la más barata del palo, falla con triunfo si la baza vale 10 puntos o más, carga puntos al compañero si va ganando y es el último, y si no, suelta lo que menos cuesta. El fácil juega al azar la mitad de las veces; el difícil, de momento, como el normal. Las pistas de «Aprender» usan su decisión y su motivo.
- Vista pública: sin mazo ni manos; cuántas cartas tiene cada uno, la carta de triunfo, la baza en curso, la última baza y las bazas ganadas (los puntos solo se ven al acabar la mano).
- Salas con código: Edge Function `brisca-game` sobre `roomGameServer.ts` y migración `20261208120000_brisca_rooms.sql` (tipo `brisca`, hasta 4 miembros, solo se entra antes de empezar). Expulsar a alguien con la partida empezada pasa su asiento a la máquina hasta el final (`briscaSeatToBot`): quitarlo rompería las parejas y el reparto.
- Contadores (`briscaScore.ts`, `BriscaCounter`): se apuntan los puntos de cada bando al acabar la mano (el último bando recibe lo que falta hasta 120), con deshacer y partida al mejor de N. Se guarda en el dispositivo.
- La interfaz de rutas (`Route`) pasa a ser «ruta fija o sala»: con más de 25 rutas en una unión, TypeScript dejaba de comprobar `{ name: View }`.

## Contador de Mus (Fase 19)

Decisiones del 2026-12-09: por ahora solo el contador de piedras para jugar con cartas reales y lecciones en «Aprender», sin partida de prueba. El Mus digital (lances, envites, órdagos y señas con bots) queda para más adelante.

- Dominio (`src/domain/musScore.ts`): dos bandos (a dos o por parejas, 1 y 3 contra 2 y 4) y una lista de anotaciones: piedras para un bando (`+1` o un amarraco de 5) u órdago ganado. `musTally` las recorre: al llegar un bando a los tantos (40 o 30) o ganar un órdago, se lleva el juego y se empieza otro; la partida es para quien gana antes la mitad más uno de 1, 3 o 5 juegos. Deshacer quita la última anotación.
- Interfaz (`MusCounter`): botones +1, +5 y órdago por bando, con las piedras escritas en amarracos y piedras sueltas; objetivo y número de juegos en la pantalla de inicio, sin el panel de variantes de los juegos digitales. Se guarda en el dispositivo.
- «Aprender»: `hasPractice` deja al Mus sin partida de prueba; sus lecciones explican los lances, el valor de las cartas para el juego (`musPoints`, `hasJuego`: figuras y treses 10, ases y doses 1) y las piedras.

## Siete y medio (Fase 18)

Decisiones del 2026-12-09: la banca siempre la lleva la máquina, puntos por mano, en los cuatro modos y de 1 a 6 jugadores.

- Motor (`src/domain/sieteYMedio.ts`), compartido con la Edge Function. Los valores van en medios puntos para no usar decimales: del as al 7, el doble de su número; las figuras, 1; siete y medio son 15 (`formatHalves` los escribe).
- En cada mano se baraja de nuevo: cada jugador recibe una carta tapada y la banca, una a la vista. Por turnos, cada uno pide (`hit`) o se planta (`stand`); al pasarse o llegar justo a siete y medio, su turno acaba solo. Cuando todos han jugado, la banca pide mientras tenga menos de seis y medio (`BANK_STANDS_AT`), salvo que todos se hayan pasado.
- Resultado (`outcomeFor`): pasarse pierde; el empate es para la banca; si la banca se pasa, gana quien no se pasó. Ganar da 1 punto y con siete y medio justo, 2. Tras `hands` manos (5, 10 o 15; 10 por defecto) ganan los que más suman, con empate compartido.
- Vista pública: sin el mazo; de cada jugador, las cartas boca arriba y, si se ha pasado o acabó la mano, también la tapada. `bustChance` calcula la probabilidad de pasarse con lo que ve quien juega (sus cartas, las de los demás a la vista y la banca); la mesa la enseña y las pistas la usan.
- Bot (`sieteYMedioBot.ts`): pide con 5 o menos y se planta desde 5 y medio; el fácil se planta antes (4 y medio) y a veces arriesga una carta más.
- Salas con código: Edge Function `sieteymedio-game` y migración `20261209150000_sieteymedio_rooms.sql` (tipo `sieteymedio`, hasta 6 miembros, se puede jugar solo contra la banca y solo se entra antes de empezar). El historial de eventos no guarda cartas.
- Contadores (`sieteScore.ts`, `SieteCounter`): la banca la lleva alguien de la mesa y no puntúa; por mano se marca a cada jugador pierde, gana o siete y medio, durante las manos elegidas.

## Cinquillo (Fase 17)

Decisiones del 2026-12-09: en los cuatro modos, de 3 a 6 jugadores, puntos por cartas y se pasa sin más.

- Motor (`src/domain/cinquillo.ts`), compartido con la Edge Function. Se reparten las 40 cartas empezando por el siguiente a quien reparte (rota en cada mano); con 3 o 6, a algunos les toca una más. Sale quien tiene el 5 de oros, que es la única carta que se puede poner con la mesa vacía.
- La mesa guarda, por palo, la carta más baja y la más alta (`CinquilloLine`). Un palo se abre con su 5 y crece carta a carta en el orden as, 2…7, sota, caballo, rey (`canPlace`). Quien puede poner está obligado; solo pasa sin cartas posibles (error `must-play`).
- Fin de mano: quien se queda sin cartas; los demás suman una por carta que les queda. Al llegar alguien al objetivo (15, 25 o 50; 25 por defecto), gana el único con menos puntos; con empate en cabeza se juega otra mano.
- Bot (`cinquilloBot.ts`): pone la carta que más cartas propias le acerca (las que tiene más allá en su palo) y, a igualdad, la que menos camino abre a los demás; pasa si no puede. El fácil juega al azar la mitad de las veces.
- Salas con código: Edge Function `cinquillo-game` y migración `20261209140000_cinquillo_rooms.sql` (tipo `cinquillo`, hasta 6 miembros con `room_member_limit`, solo se entra antes de empezar). Expulsar a alguien pasa su asiento a la máquina (`cinquilloSeatToBot`).
- Contadores (`cinquilloScore.ts`, `CinquilloCounter`): por mano, las cartas que le quedan a cada uno (de 0 a 14, con al menos un 0), con deshacer y objetivo elegible.

## Tute (Fase 16)

Decisiones del 2026-12-09: Tute con robo, en los cuatro modos, partida al mejor de 3 manos y el tute gana la mano.

- Motor (`src/domain/tute.ts`), compartido con la Edge Function. Usa la baraja, el valor de las cartas y la regla de la baza de la Brisca (`brisca.ts`). Con 2 o 3 jugadores se reparten 8 cartas y se roba tras cada baza (con 3 se quita el 2 de oros); con 4, por parejas fijas por asiento, se reparten las 10 y no hay mazo, así que el triunfo es la última carta de quien reparte y se enseña a todos.
- Mientras queda mazo se juega libre; sin mazo hay arrastre: asistir y ganar si se puede y, sin el palo, fallar con triunfo (`legalCardsFor` de la Brisca con el arrastre activado).
- Cantes: quien acaba de ganar una baza (`canSing`) puede, antes de salir, cantar 20 (rey y caballo de un palo) o 40 (de triunfo), uno por baza y cada palo una vez, o cantar tute con los cuatro reyes o los cuatro caballos, que gana la mano en el acto. El cambio del 7 de triunfo (activado en las clásicas) funciona como en la Brisca.
- Puntos de la mano: cartas ganadas (120), cantes y 10 de últimas. Gana la mano el bando que más suma; con empate, nadie. La partida, quien gana antes la mitad más una de `bestOf` manos.
- Variantes (`TuteVariants`): cambio del 7, partida a 1, 3 o 5 manos, dificultad de los bots y temporizador.
- Bot (`tuteBot.ts`): canta en cuanto puede (tute, luego las 40 y luego las 20) y, para jugar cartas, usa el bot de la Brisca con el arrastre activado. Las pistas de «Aprender» usan su decisión.
- Salas con código: Edge Function `tute-game` y migración `20261209130000_tute_rooms.sql` (tipo `tute`, hasta 4 miembros, solo se entra antes de empezar). Expulsar a alguien pasa su asiento a la máquina (`tuteSeatToBot`).
- Contadores (`tuteScore.ts`, `TuteCounter`): por cada mano se apuntan los puntos de cada bando o qué bando cantó tute; partida al mejor de N, con deshacer, guardada en el dispositivo.

## Escoba del 15 (Fase 15)

Decisiones del 2026-12-09.

- Motor (`src/domain/escoba.ts`), compartido con la Edge Function. Baraja española de 40 cartas; para sumar, del as al 7 valen su número, la sota 8, el caballo 9 y el rey 10. De 2 a 4 jugadores; con 4, parejas fijas por asiento (1 y 3, 2 y 4) que juntan sus cartas.
- Reparto: 3 cartas a cada uno y 4 a la mesa; empieza el siguiente a quien reparte, que rota en cada mano. Si la mesa suma 15, es escoba para quien reparte; si suma 30 y se puede partir en dos grupos de 15, son dos (`dealEscobas`).
- Jugada: una carta y, opcionalmente, las cartas de la mesa que suman 15 con ella (`captureOptions` da todos los grupos posibles). Llevarse no es obligatorio. Dejar la mesa vacía es escoba. Sin cartas en las manos se reparten 3 más; sin mazo, lo que queda en la mesa es para el último que se llevó cartas (no cuenta como escoba).
- Puntos de cada mano (`escobaHandPoints`): 1 por escoba y 1 para el único bando con más cartas, más oros, el 7 de oros y más sietes; con empate, ese punto no es para nadie. Gana la partida el bando que llega al objetivo sin empate en cabeza; si empatan por encima, se juega otra mano.
- Variantes (`EscobaVariants`): objetivo de 15, 21 (clásico) o 31 puntos, «la primera» en lugar de los sietes (mejor carta de cada palo: 7 = 21, 6 = 18, as = 16, 5 = 15, 4 = 14, 3 = 13, 2 = 12, figuras = 10), dificultad de los bots y temporizador.
- Bot (`escobaBot.ts`): valora cada carta con cada grupo que puede llevarse (escoba, número de cartas, oros, sietes y el 7 de oros) y resta el riesgo de dejar la mesa entre 5 y 14, donde el siguiente haría escoba con una sola carta; si no puede llevarse nada, suelta la carta que menos vale sin dejar escoba fácil. El fácil juega al azar la mitad de las veces; el difícil, de momento, como el normal. Las pistas de «Aprender» usan su decisión y su motivo.
- Vista pública: sin mazo ni manos; la mesa, cuántas cartas tiene y se ha llevado cada uno, sus escobas, quién reparte y la última jugada. El recuento detallado se ve al acabar la mano.
- Salas con código: Edge Function `escoba-game` sobre `roomGameServer.ts` y migración `20261209120000_escoba_rooms.sql` (tipo `escoba`, hasta 4 miembros, solo se entra antes de empezar). Expulsar a alguien con la partida empezada pasa su asiento a la máquina hasta el final (`escobaSeatToBot`).
- Contadores (`escobaScore.ts`, `EscobaCounter`): se apuntan los puntos de cada bando al acabar la mano (de 0 a 30; vacío cuenta como 0), con deshacer y objetivo elegible. Se guarda en el dispositivo.
- En la mesa, al elegir una carta aparecen como botones los grupos que se puede llevar y «Dejarla en la mesa», en lugar de marcar cartas de la mesa una a una.

## Modo «Aprender» (Fase 12)

Decisiones del 2026-12-08.

- Cuarto modo del inicio (`learn` en `MODES`), con rutas `aprender`, `aprender/chinchon`, `aprender/poker`, `aprender/ratscrew` y `aprender/cartas`. Los ajustes guardados sin este modo lo reciben al final del orden (`completeOrder`).
- Lecciones (`src/domain/learn.ts`): cada paso tiene filas de cartas en la mesa, opciones (cartas, manos o botones) y la respuesta. Un paso sin opciones solo explica. `rule` indica qué regla ilustra y `learn.test.ts` comprueba cada respuesta con los motores (`isValidMeld`, `bestDiscard`, `closingArrangement`, `comparePokerHands`, `slapReason`…). Los textos están en `src/ui/learnCopy.ts`, en los cuatro idiomas, y `learnCopy.test.ts` comprueba que no falte ninguno.
- `LessonRunner` (`src/ui/LearnMode.tsx`) solo deja avanzar con la opción correcta: marca las equivocadas y, al acertar, explica por qué.
- Progreso: lecciones completadas (`juego/lección`) en `localStorage` (`card-games:learn-progress`), también para invitados. No es historial ni estadística.
- Partida de prueba: `LocalChinchon`, `LocalPoker` y `RatscrewLocal` con la propiedad `practice`. Empiezan solos, con 1 persona contra bots fáciles y reglas clásicas, y muestran `PracticeHint`. Al salir vuelven a las lecciones.
- Pistas (`src/domain/hints.ts`): la jugada del bot normal en el lugar de la persona, con la misma información que ella. Chinchón: de dónde robar, qué descartar (y los puntos sueltos que quedan), cerrar o ligar. Póker: la decisión y la probabilidad de ganar (`pokerEquity`), con lo que cuesta igualar. Ratscrew: golpear (y por qué), poner carta o esperar. Solo aparecen al pulsar «Pista» y se borran con cada jugada.
- Galería (`CardGallery`): las 42 cartas españolas (con lo que valen en el Chinchón), las 52 americanas y el reverso, con el aspecto que haya elegido el jugador.

## Combinaciones elegidas por el jugador (Chinchón online)

Decisión del 2026-12-07: la mano no se agrupa sola. Solo se juntan las combinaciones que ata el jugador; el resto de cartas quedan sueltas (`manualArrangement`) y los puntos sueltos que se muestran son los de esa mano. Antes, el resto se repartía solo de la forma que dejaba menos puntos, y al robar una carta el comodín podía cambiar de combinación sin que el jugador lo pidiera.

- Al seleccionar una carta aparece «Juntar con:», con una opción por cada combinación posible que la incluye (`meldsWithCard`) y «Suelta» para soltarla.
- También se puede arrastrar una carta encima de otra: se juntan en la combinación que las incluye a las dos y menos puntos sueltos deja.
- El comodín se coloca igual: «Poner el comodín con:» ofrece cada combinación que puede formar, y arrastrarlo encima de una carta lo ata a una combinación con ella (la mitad izquierda o derecha decide qué carta hace en una escalera). Queda atado hasta que el jugador lo suelte.
- Las combinaciones atadas se guardan en el dispositivo durante la ronda. Solo cambian cómo se ve la mano y los puntos sueltos que se muestran.
- Al cerrar se envían con la jugada: el servidor pone en la mesa esas combinaciones si con ellas también se puede cerrar y no se puntúa peor que con el mejor cierre (`preferredClosingArrangement`).

## Bots en las salas digitales

Decisión del 2026-12-05: el anfitrión puede añadir bots al preparar una sala digital. Primero en el Chinchón; después se probará en el póker.

- Se añaden y se quitan solo antes de empezar, desde la sala (`add_room_bot` y `remove_room_bot`, migración `20261205120000_room_bots.sql`). Son miembros de la sala sin usuario (`is_bot`), ocupan asiento, cuentan para el límite de jugadores y se llaman «Bot 1», «Bot 2»… Cada jugador nuevo ocupa el primer asiento libre.
- Juega el servidor (`src/domain/chinchonBot.ts`), con la misma información que un jugador: sus cartas, la carta visible del descarte y las ya descartadas. Nunca mira el mazo ni las manos ajenas.
- Estrategia del Chinchón: cierra en cuanto puede, con la mejor puntuación posible; si no, descarta la carta que deja menos puntos sueltos. Roba del descarte si esa carta le deja al menos tan bien como lo que cabe esperar del mazo, calculado sobre todas las cartas que no ha visto. Al ligar, coloca las cartas que le restan puntos y después se da por listo. Se reengancha siempre que puede.
- Cada jugada del bot es una acción `bot-step` de la Edge Function `chinchon-game`: cualquier jugador de la sala la pide cuando le toca a un bot, con una pausa de algo menos de un segundo para que se vea cada paso. El servidor decide la jugada; si dos jugadores la piden a la vez, solo se acepta una por el control de versión.
- Los bots no cuentan para empezar la siguiente ronda con «listos»: la inicia el anfitrión o los jugadores humanos.
- Póker (`src/domain/pokerBot.ts`): en su turno, el bot estima su probabilidad de ganar simulando 400 manos al azar con sus cartas, la mesa y tantos rivales como siguen en la mano, sin conocer sus cartas. Compara esa probabilidad con la que le tocaría en un reparto justo: apuesta o sube con manos claramente mejores (más cuanto mejores), iguala si la probabilidad compensa lo que cuesta igualar y, si no, pasa o se retira. Para que las simulaciones sean rápidas, las manos se comparan con una puntuación numérica (`pokerHandScore`) que da el mismo orden que la evaluación completa. Los bots se guardan en el estado (`bots`) y la vista común los indica; la acción `bot-step` de `poker-game` juega por el bot al que le toca.
- En el Chinchón online, cuando otro jugador roba, la carta vuela hasta su asiento: boca abajo desde el mazo o boca arriba desde el descarte, el montón de origen se ilumina y un aviso dice de dónde la ha cogido. La carta que robas tú también llega desde el montón del que la cogiste.

## Egyptian Ratscrew

Decisión del 2026-12-06: tercer juego, de reflejos, con baraja americana. Modos: local en un dispositivo y digital por sala (como el Chinchón digital, con bots). Sin modo físico.

### Reglas

- Baraja americana de 52 cartas, sin comodines. De 2 a 6 jugadores. Se reparte todo boca abajo; si no sale exacto, los primeros reciben una carta más.
- Por turnos, cada jugador pone la carta de arriba de su montón boca arriba en el centro, sin mirarla.
- Desafío de figuras: si sale una J, Q, K o A, el siguiente debe poner 1, 2, 3 o 4 cartas. Si entre ellas saca otra figura o un as, el desafío pasa al siguiente con el nuevo número. Si no saca ninguna, quien puso la última figura se lleva el montón.
- Golpes válidos: dobles (dos cartas del mismo valor seguidas) y sándwich (dos del mismo valor separadas por una). El primero que golpea con un golpe válido se lleva el montón, aunque haya un desafío en marcha.
- Golpe sin motivo: el jugador pone 1 carta boca abajo debajo del montón. Si no tiene cartas, queda fuera definitivamente.
- Golpe con el montón vacío (otro se lo acaba de llevar): no se penaliza, cuenta como golpe que llega tarde (2026-12-07).
- Quien se lleva el montón lo pone debajo del suyo y empieza la siguiente jugada.
- Quien se queda sin cartas deja de jugar turnos, pero puede volver golpeando bien mientras otros sigan jugando. Gana quien reúne todas las cartas.
- Si después de una jugada nadie tiene cartas, se lleva el montón quien puso la figura del desafío o, si no lo hay, quien jugó la última carta.

### Arquitectura

- Motor sin dependencias en `src/domain/ratscrew.ts`, copiado a la Edge Function. Usa la baraja americana de `pokerCards.ts`.
- Tras ganar un desafío hay una espera de 1,5 s (`claim`) en la que todavía se puede golpear; después cualquiera pide recoger el montón (`collect`).
- Cada golpe lleva el contador de jugadas que vio el jugador (`moves`). Si el montón ha cambiado, el golpe llega tarde y no se penaliza (`too-late`). En la sala, dos golpes a la vez los ordena el control de versión: el segundo llega tarde.
- Bots: ponen carta en su turno con una pausa y golpean un montón válido con una reacción de 0,75 a 1,6 s (`botSlapAt`), para que una persona atenta les gane. Nunca golpean en falso.
- Modo local (`/digital/ratscrew/local`): 1 o 2 personas y bots en el mismo dispositivo, sin servidor. Con dos personas, la segunda tiene sus botones arriba y girados; con teclado, A/S y K/L (sola: Enter y espacio).
- Modo digital: sala por código (`game_type = 'ratscrew'`, 2–6 jugadores, solo se entra antes de empezar). La Edge Function `ratscrew-game` aplica las jugadas en orden de llegada y guarda con `save_chinchon_game`. No hay manos privadas: nadie ve sus cartas, y la vista común solo da cuántas tiene cada uno. Pausa por ausencia, jugar por el ausente y expulsar como en el Chinchón; las cartas del expulsado quedan bajo el montón.

## PWA

Decisión del 2026-12-06: service worker propio en `public/sw.js`, sin dependencias. Se registra solo en la versión publicada, con la ruta base de cada despliegue (Vercel o GitHub Pages).

- Navegación: primero la red; sin conexión, la copia guardada de la aplicación (todas las rutas usan `index.html`).
- Archivos de la build (con hash), iconos y fuentes: desde la caché, guardados la primera vez que se piden.
- Supabase y otros orígenes no se guardan: las salas digitales necesitan conexión. El modo físico (marcador de Chinchón, mesa de póker y Egyptian Ratscrew en el dispositivo) funciona sin red una vez abierto.
- Manifiesto `manifest.webmanifest` con iconos SVG (normal y adaptable) para instalar la aplicación.

## Todo en uno (un solo dispositivo)

Decisión del 2026-12-07. Chinchón y póker reutilizan las mesas de las salas con código (`DigitalChinchonRoom`, `DigitalPokerRoom`) con una fuente de datos local (`GameSource`): el motor se ejecuta en el dispositivo (`createLocalStore`) en lugar de la Edge Function, con los mismos bots. La mesa se pinta para quien tiene el móvil: la persona a la que le toca o la primera que tiene que ligar; entre rondas o manos, quien empezó la partida. Con dos o más personas, al cambiar de jugador una pantalla «Pasa el móvil a…» tapa la mesa hasta que la siguiente persona la pide, para que nadie vea las cartas de otro. El Egyptian Ratscrew usa su propio modo local. Nada necesita conexión ni se guarda en el servidor.

Mejoras del 2026-12-07:

- Con dos o más personas, la pantalla «Pasa el móvil a…» también sale para la persona 1 al empezar.
- Esa pantalla resume lo que han hecho los demás desde el último turno de quien recibe el móvil, solo con información que ve toda la mesa: robos, descartes, cierres y ligadas en el Chinchón, y apuestas en el póker. Lo cuenta `useMoveRecap`, con las jugadas que avisa `localGameSource`.
- En el póker, al terminar la mano, cada persona que la jugó puede enseñar sus cartas, no solo quien tiene el móvil (`GameSource.sendAs`).
- Al pasar el móvil, la mano de la persona nueva aparece sin animación: antes llegaba volando carta a carta desde el mazo, como si robara varias.
- Los textos no hablan de «sala»: «Salir de la partida» y «Nueva partida».

## Cuentas y perfil

Decisión del 2026-12-06: las cuentas son opcionales y se sigue pudiendo jugar como invitado. Se construyen por pasos:

1. Email y contraseña, perfil básico (nombre visible, avatar predefinido y color de jugador). **Hecho.**
2. Ajustes de la aplicación sincronizados: idioma, animaciones, tema claro/oscuro, color del tapete y reverso de las cartas. **Hecho.**
3. Foto de perfil subida y estilos de cartas y de mesa. **Hecho.**
4. Ordenar el inicio a gusto: posición de los modos, ocultar el modo físico, juegos favoritos. **Hecho.**
5. Google (OAuth) y, más adelante, otras redes sociales.

Funcionamiento del paso 1:

- Supabase Auth. Las contraseñas las guarda Supabase con hash bcrypt; la aplicación nunca las almacena.
- Crear cuenta convierte la sesión anónima del invitado (`updateUser` con el email): el usuario conserva su id, así que sigue en sus salas. Si no había sesión, se abre una de invitado antes.
- Hay que confirmar el email. El correo trae un código de 6 cifras y un enlace. Con el código, la cuenta se completa en la misma pestaña y se guarda la contraseña que se escribió al registrarse. Con el enlace se vuelve a `/cuenta` y se pide la contraseña, porque Supabase no deja ponerla antes de confirmar el email. La marca `password_set` de los metadatos indica que la cuenta ya la tiene.
- Iniciar sesión en otro dispositivo sustituye la sesión de invitado de ese dispositivo. Las salas se recuperan igual que antes, por la identidad local.
- Cerrar sesión solo afecta a este dispositivo. La siguiente acción en una sala abre otra sesión de invitado.
- Recuperar contraseña envía un enlace que vuelve a `/cuenta` en modo recuperación.
- Tabla `profiles` (una fila por cuenta, RLS: cada uno ve y edita la suya; las sesiones anónimas no pueden crearla). El perfil se crea al completar la cuenta con el nombre del registro.
- `room_members` guarda `avatar` y `color`: un disparador los copia del perfil al entrar en la sala y otro los actualiza en las salas abiertas cuando cambia el perfil. `room_payload` los devuelve, y los demás ven el avatar en la sala y en la mesa. Invitados y bots muestran su inicial.
- El perfil se guarda también en el dispositivo (`card-games:account-profile`) para mostrarlo sin conexión.
- Con cuenta, el nombre para las salas se rellena con el del perfil y se puede cambiar para una sala concreta.
- Desde el 2026-12-07 la personalización es solo para cuentas: sin sesión se aplican el idioma y las animaciones y el resto vuelve a lo de siempre (`effectiveSettings`). El botón ⚙ abre la pantalla de ajustes (`/ajustes`): idioma, animaciones y, con cuenta, el orden de los modos del inicio (y cuáles se ven), el de las barajas y el de los juegos de cada modo, y los favoritos. El tema, el tapete y las cartas están en Cuenta («Apariencia», con vista previa). En las pantallas de modo, un aviso invita a iniciar sesión una vez por visita (`sessionStorage`); seguir como invitado pide confirmación. Con la sesión iniciada, el jugador 1 de los modos físico y «En este dispositivo» y el nombre para las salas se rellenan con el del perfil.
- Ajustes (pasos 2 a 4): idioma, animaciones, tema (oscuro por defecto, claro o el del sistema), tapete, reverso, baraja americana a cuatro colores, orden de los modos en el inicio, ocultar el modo físico y juegos favoritos. Siempre se guardan en el dispositivo; con la sesión iniciada, también en `profiles.settings` con la fecha del último cambio, y al iniciar sesión gana la copia más reciente. Se aplican como atributos de `<html>` (`data-theme`, `data-felt`, `data-card-back`, `data-card-face`) que redefinen variables CSS; un script en `index.html` los aplica antes de pintar.
- Foto de perfil: el navegador la recorta a 256×256 (WebP o JPEG) y la sube a Storage, bucket público `avatars`, en la carpeta de la cuenta (solo ella puede escribir ahí). Se guarda la URL en `profiles.avatar_url` y se copia a los miembros de las salas como el avatar y el color.
- Configuración necesaria en Supabase: confirmación de email activada, URL de retorno `/cuenta` permitida y la plantilla «Change email address» con el código (`{{ .Token }}`). Ver `docs/DEPLOY_SUPABASE.md`.

## Deshacer

Se mantiene un historial de acciones dentro de la ronda:

- Todas las acciones de una ronda pueden deshacerse mientras esta no haya sido confirmada.
- Cada ronda conserva checkpoints; deshacer restaura el checkpoint correspondiente sin alterar el historial original de eventos.
- Al confirmar la ronda, solo el creador/administrador puede deshacer cualquier acción posterior permitida por la política de cierre.
- Un deshacer debe restaurar estado, turno, puntos y cartas derivadas.
- Debe mostrar la acción revertida y conservar la trazabilidad técnica completa mediante eventos y versiones.
- Las variantes configurables no pueden desactivar por código las reglas mínimas sin una configuración válida.

Chinchón digital (2026-12-06):

- Cada jugada de la ronda (robar, descartar, cerrar, ligar, devolver y «Listo») guarda antes un punto de guardado en el estado privado de la partida (`undo`, hasta 30 por ronda). Solo lo lee la Edge Function, así que no expone manos ocultas. Se vacía al repartir otra ronda, al expulsar y al acabar la partida.
- Durante la ronda, cada jugador puede deshacer su última jugada mientras nadie haya jugado después, y seguir hacia atrás con sus jugadas anteriores. Las jugadas de los bots no se deshacen.
- Al deshacer un robo del mazo se vuelve a barajar el mazo: quien deshace ya ha visto esa carta.
- Con la ronda terminada (cierre confirmado), solo el anfitrión puede deshacer, y vuelve al momento anterior al final de la ronda.
- La vista común indica quién puede deshacer y qué jugada (`undo`). El historial de eventos no se borra: se añade `chinchon_undo`.

## Reconexión

El modelo mínimo debe distinguir:

- Jugador desconectado.
- Jugador reencontrado.
- Jugador marcado como ausente.
- Jugador eliminado o expulsado.
- Sala expirada.
- Si un jugador no vuelve durante 30 segundos, la partida queda pausada indefinidamente.
- El anfitrión puede jugar temporalmente por el jugador ausente o expulsarlo.
- El anfitrión no recibe ventajas en reglas, turnos, fichas ni resolución.

Una reconexión válida recupera asiento, identidad local, puntos y estado para continuar desde la siguiente ronda. La sala expira a los 30 minutos.

Limpieza (decisión del 2026-12-07, migración `20261207120000_cleanup_expired_rooms.sql`): una tarea de `pg_cron` (`cleanup-expired-rooms`) ejecuta cada hora `private.cleanup_expired_rooms()`. Esta borra las salas que caducaron hace más de 3 horas y en las que ninguna persona ha enviado un latido en ese tiempo, con todos sus datos en cascada. Después, el enlace de la sala muestra «sala no encontrada».

Implementación (2026-12-06, migración `20261206130000_room_presence.sql`):

- Latido: mientras hay una sala abierta, el cliente llama a `room_heartbeat` cada 10 s, al volver a la pestaña y al recuperar la red. `room_payload` calcula la conexión con `last_seen_at`: conectado hasta 15 s, reconectando hasta 30 s y ausente después. Los bots siempre están conectados.
- Pausa: mientras la ronda (Chinchón) o la mano (póker) está en juego, si un jugador humano sentado está ausente y nadie juega por él, las Edge Functions rechazan las jugadas con `paused`. Los bots tampoco juegan. Quien hace la petición nunca cuenta como ausente.
- Chinchón: el anfitrión puede pedir que el bot juegue por el ausente (`set_room_member_auto_play`); el bot solo ve lo que vería ese jugador. Al volver, el latido le devuelve el control. También puede expulsarlo (acción `expel`): sus cartas vuelven boca abajo al fondo del mazo, la ronda sigue sin él y, si quedan menos de dos, la partida termina. Si se expulsa a quien cerró mientras los demás ligan, esa ronda no cuenta.
- Póker: el anfitrión actúa por el ausente (solo pasar o retirarse) o lo expulsa, como ya se hacía; las demás jugadas esperan.
- Antes de empezar, el anfitrión puede expulsar a cualquiera (`expel_room_member`): su asiento queda libre y no puede volver a entrar en esa sala (`room_expelled`).
- El anfitrión del Chinchón puede acabar la partida en cualquier momento (acción `end-game`), como en el modo físico: la ronda en curso no cuenta.
- La sala muestra el enlace de invitación con botón para compartirlo (menú del móvil) o copiarlo.

## Persistencia e invitaciones

- La identidad temporal se mantiene en el dispositivo mediante almacenamiento local persistente.
- El enlace puede contener o derivar un código corto de invitación.
- Los códigos y enlaces de invitación caducan a las 24 horas.
- El QR se considera mejora futura y no bloquea el MVP.
- Persistir eventos, checkpoints y estado necesario tras cerrar el navegador.
- El modo físico debe conservar estado suficiente para continuar sin red. La sincronización con el modo digital no forma parte del primer hito.

## Seguridad mínima

- Validar toda acción en el servidor o en un motor autoritativo.
- No confiar en puntos, turnos o barajas enviados por el cliente.
- Restringir acciones a miembros invitados de la sala.
- Generar identificadores difíciles de adivinar.
- Mantener fuera de estadísticas de producto cualquier dato técnico temporal.
- Preparar cabeceras, formularios y enlaces contra usos no previstos.

## Arquitectura escalable

La base debe permitir, sin reescribir el dominio:

- Nuevos tipos de baraja.
- Nuevos motores de juego.
- Nuevas reglas por variante.
- Cuentas opcionales sobre la misma sesión de Supabase que usan los invitados.
- Persistencia adicional.
- Observabilidad técnica sin perfiles públicos ni estadísticas de producto.

## Alternativas pendientes

| Decisión | Opciones posibles | Estado |
|---|---|---|
| Frontend | React + TypeScript + Vite para la fundación visual | Decidido para fase 1 |
| Backend | Supabase como servicio administrado para persistencia, autorización y sincronización | Decidido |
| Tiempo real | Supabase Realtime para cambios de salas | Decidido |
| Persistencia | Supabase Postgres con eventos y checkpoints | Decidido |
| Acceso | RLS por pertenencia a sala | Decidido |
| Reenganche | Detalle de variantes y empates | Pendiente |

## Pruebas recomendadas

- Tests unitarios para barajas, turnos, rondas y puntuación.
- Tests de reglas para chinchón y póker.
- Tests de reconexión, pausa indefinida, sustitución temporal, expulsión y expiración.
- Tests de eventos, versiones, checkpoints y restauración sin mutar el historial.
- Tests de RLS para acceso autorizado y no autorizado a salas.
- Tests de invitación y acceso no autorizado.
- Tests responsive de rutas principales.
- Tests de accesibilidad de teclado y contraste.
- Pruebas manuales de deshacer y cierre de ronda.
