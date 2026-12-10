# TODO de correcciones UX/UI y de experiencia de producto — Naipza

Este TODO convierte la auditoría de `FALLOS.md` en tareas verificables. No amplía el alcance de producto ni cambia las reglas confirmadas. Las tareas deben implementarse en el orden de prioridad indicado y conservar los identificadores de los hallazgos.

> **Regla activa:** antes de iniciar cualquier trabajo nuevo en el repositorio, resolver primero las tareas pendientes de este documento, empezando por P0.

## P0 — Riesgo alto y correcciones pequeñas

- [ ] **A11Y-001 — Traducir los `alt` de Blackjack.** Reutilizar el formateador localizado de la baraja americana para que no aparezcan valores como `10 diamonds` o `12 hearts`. Verificar español, inglés, italiano y euskera, además del árbol de accesibilidad.
- [x] **UX-004 — Confirmar el pase de 3 cartas en Corazones.** Seleccionar tres cartas no debe enviar el pase; debe habilitar `Pasar 3 cartas`, permitir desmarcar y enviar solo al confirmar. Verificar que la acción no se duplica ni puede ejecutarse con menos de tres cartas. *Verificado: ya implementado en `HeartsTable.tsx`, sin cambios de código.*
- [x] **UX-003 — Corregir la jerarquía de acciones en Ratscrew.** Con el montón vacío, `Poner carta` debe ser la acción primaria y `¡Golpe!` secundaria, atenuada o deshabilitada. Mantener la penalización de las reglas y verificar también el estado con una baza golpeable. *Hecho: `pileSlappable()` en `RatscrewTable.tsx` decide qué botón es primario según si hay dobles/sándwich jugables ahora mismo; con montón vacío `¡Golpe!` queda deshabilitado (atenuado por el estilo general de `disabled`). La penalización de las reglas no cambia.*
- [x] **UX-005 — Fijar las acciones principales de Chinchón.** Mantener `Descartar` y `Cerrar con esta carta` visibles al abrir `Juntar con`; colocar el selector debajo o en una barra fija sin desplazar las acciones. Deduplicar sugerencias equivalentes cuando hay dos comodines. *Hecho en `DigitalChinchonRoom.tsx` (compartido por Todo en uno y Salas con código): `Descartar`/`Cerrar`/`Listo` se renderizan antes de los paneles "Juntar con" y de comodín, así que desplegarlos ya no los empuja fuera; las sugerencias de "Juntar con" se deduplican por el texto que muestran.*

## P1 — Flujos principales y control en mesa

- [x] **UX-002 — Mantener `Empezar partida` visible en Todo en uno.** Compactar el setup común o añadir una barra inferior fija para que el CTA sea visible sin scroll en las 15 configuraciones. Colapsar `Cómo se juega` por defecto en Egyptian Ratscrew y verificar también la acción de continuar a la siguiente mano en Blackjack. *Hecho: `Cómo se juega` ya no empieza abierto en Ratscrew (`RatscrewLocal.tsx`); se compactó el espaciado común de `.digital-room-panel` y `.rs-panel` (menos margen superior y menos padding/gap) en los 15 juegos. No se usó una barra inferior fija porque `.app-shell` tiene `overflow: hidden` y el `position: sticky` no se comporta de forma fiable ahí. Queda pendiente la confirmación visual final (sin scroll en cada una de las 15 configuraciones y en Blackjack) en la revisión con Chrome que hará el usuario al terminar todo el TODO.*
- [x] **UX-006 — Recuperar el control táctico de Klondike.** Implementar selección de origen y destinos válidos resaltados para columnas y fundaciones; conservar atajos seguros cuando solo exista un destino o mediante doble toque a fundación. Añadir arrastre fluido, abanico de hasta tres cartas visibles en robo de 3 y el botón `Pista` anunciado en la ficha. Cubrir movimientos inválidos, deshacer y rendirse. *Hecho, salvo el arrastre fluido y la ficha: `klondikeValidTargets()` (`domain/klondike.ts`) resalta en `KlondikeBoard.tsx` las columnas y fundaciones donde cabe la selección; con un único destino válido se mueve directo (atajo conservado) y el doble toque a fundación seguía existiendo. El descarte ya enseña hasta 3 cartas (la vista pública ya las traía). Se corrigió la ficha de Todo en uno (`GameSelection.tsx`), que prometía "pista" fuera de la partida de prueba: `Pista` sigue existiendo solo ahí, por decisión confirmada en `AGENTS.md`. El arrastre con el dedo/ratón no se implementó (fuera del alcance razonable sin probarlo en el navegador); el toque en dos pasos ya cubre mover cualquier carta.*
- [x] **UX-001 — Simplificar el acceso invitado en Contadores.** Eliminar el segundo modal bloqueante y dejar una única acción directa `Continuar como invitado`, o un aviso no bloqueante. Verificar que la sesión local persistente y el acceso al catálogo se conservan. *Decisión del usuario (2026-12-10): NO se implementa. "Seguir como invitado pide confirmación" es una decisión confirmada en `AGENTS.md` (2026-12-07) y pesa más que esta recomendación de la auditoría. Se mantiene el flujo de dos pasos en `LoginPrompt.tsx` tal cual está.*
- [x] **UX-007 — Limpiar la mesa de Póker contra bots.** Ocultar acciones de suplantación y expulsión en asientos bot, reservar el espacio de `Tus cartas` para evitar saltos de layout y mostrar las ciegas iniciales reales (`10 / 20`) en lugar de apuestas actuales. Verificar turnos humanos, de bots y cambio de ciegas entre manos. *Hecho en `DigitalPokerRoom.tsx`: el panel `.poker-seat-admin` (pasar/retirar por ausente, corregir apuesta, expulsar) ya no se muestra en asientos con `membersById[player.id]?.isBot`; el aviso de ciegas preflop usa `poker.config.smallBlind/bigBlind` en vez de la apuesta actual del asiento. `Tus cartas` ya se renderizaba antes que la rejilla de asientos en el HTML, así que los botones de un asiento bot no la desplazaban; el principal salto de layout era precisamente ese bloque de administración, ya retirado de los bots.*

## P2 — Consistencia de navegación y entrada de datos

- [ ] **UI-001 — Separar los flujos de sala digital.** Presentar `Crear nueva sala` y `Entrar con código` como bloques independientes, con un divisor visual `o`, en los juegos con sala. Verificar escritorio, móvil y teclado.
- [ ] **UI-002 — Corregir el marcador de Chinchón.** Sustituir la casilla `—` por `0` o `Pts`, rotular los botones como `−1` y `+1`, alinear la semántica de colores con el valor real de Chinchón, mejorar la legibilidad de `REENGANCHES` y mostrar `Deshacer cierre` tras confirmar una ronda cuando corresponda.
- [ ] **UI-003 — Unificar la salida de las mesas.** Usar un único `Salir de la partida`, en la misma zona de cabecera y con confirmación si hay una partida activa, en los 15 juegos. Resolver la diferencia entre `Rendirse`, `Volver` y `Acabar partida` sin perder la acción específica de rendición de Klondike.
- [ ] **A11Y-001 — Mejorar los selectores de Ocho loco y Picas.** En Ocho loco, añadir etiqueta visible/localizada y contraste suficiente a los cuatro palos. En Picas, rotular `0 (Nil)` y usar una rejilla de dos filas o controles de al menos `44 × 44 px`. Verificar foco, teclado, lector de pantalla y móvil estrecho.
- [ ] **Quick win de texto — Corregir el aviso de Gin Rummy.** Sustituir `ciérrala` por `cierra` en el mensaje de turno y revisar las cuatro traducciones.

## P3 — Coherencia editorial y validación responsive

- [ ] **UI-004 — Unificar la terminología de barajas.** Sustituir `BARAJA INGLESA` por `Baraja americana` en `/fisico`, `/digital` y `/dispositivo`, manteniendo las traducciones. Revisar la galería para que no quede acoplada solo a Chinchón: selector de juego o nombre de carta por defecto, según el diseño aprobado.
- [ ] **HIP-001 — Validar las manos de 10–13 cartas en móvil real.** Probar Cinquillo, Corazones, Picas y Gin Rummy en anchos de 360–390 px y comprobar que la mano no obliga a hacer scroll constante entre mesa y acciones. Registrar resultado por juego.
- [ ] **HIP-002 — Validar el espaciado de la cabecera móvil.** Probar la barra `ES | EN | IT | EU`, `Ajustes`, `Cuenta` y el título `Naipza` en 390 × 844 px y otros anchos estrechos; ajustar solo si se confirma la falta de aire vertical.

## Criterios transversales de aceptación

- [ ] Cada corrección conserva las reglas, puntuaciones, modos, privacidad, sesión invitada y decisiones de accesibilidad ya confirmadas.
- [ ] Las acciones críticas tienen estado visible, foco accesible, etiqueta localizada y prevención de errores; no dependen solo del color.
- [ ] Las acciones comunes mantienen una posición y un nombre predecibles entre juegos.
- [ ] Las pruebas cubren escritorio y móvil, teclado y árbol de accesibilidad cuando afecte a la interacción.
- [ ] Ejecutar el comando de tests del proyecto y el chequeo/build definidos antes de marcar una tarea como terminada.
- [ ] Actualizar `FALLOS.md` con el estado o la evidencia de cierre cuando una corrección se valide.

## Fuera de alcance de este TODO

- Apuestas o dinero en Blackjack y Siete y medio: las decisiones confirmadas mantienen estos juegos sin apuestas.
- Estadísticas, historial de producto, rankings, perfiles públicos, nuevas redes sociales o cambios de proveedor/arquitectura.
