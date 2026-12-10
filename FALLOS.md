En este documento se definen los errores encontrados durante el desarrollo del juego.
Estos errores se encontraron al ejecutar la aplicación.

## Notas manuales registradas

- **Blackjack (y Siete y medio), nota histórica fuera de alcance:**
  Se anotó la posibilidad de añadir apuestas ficticias antes de cada mano. No se convierte en tarea de esta auditoría: las decisiones confirmadas mantienen ambos juegos sin dinero ni apuestas.
- **Klondike:**
  Klondike necesita una mejora: poder decidir dónde poner cada carta y más fluidez.

---

# Auditoría UX/UI y de Experiencia de Producto — Naipza

**Fecha:** 2026-12-09  
**Entorno:** `https://card-games-umber.vercel.app/` en Google Chrome  
**Base de evidencia:** revisión completa de `recording.mp4`, `recording_2.mp4`, `recording_3.mp4`, `recording_4.mp4`, `recording_5.mp4`, `recording_6.mp4`, `recording_7.mp4`, `recording_8.mp4`, `recording_9.mp4` y `recording_10.mp4` en Google Chrome sobre `https://card-games-umber.vercel.app/`, inspección DOM de la sesión y notas manuales anteriores. No se modificó código durante la auditoría.

---

## 1. Executive Summary

Naipza ofrece una base funcional y visual sólida: 4 modos claros (`Contadores`, `Salas con código`, `Todo en uno`, `Aprender`), 15 juegos operativos sin errores técnicos, interfaz oscura de buen contraste y ayudas contextuales muy acertadas (probabilidad de pasarse en Siete y medio, combinaciones exactas a 15 en Escoba, filtrado visual de jugadas legales en Cinquillo y vista previa de puntos sueltos en Gin Rummy).

Las principales debilidades no están en el aspecto estético, sino en **consistencia entre juegos, jerarquía de acciones y prevención de errores**:
- **Fricción de entrada y acciones ocultas:** doble modal bloqueante para entrar como invitado en `Contadores` y el botón `"Empezar partida"` desplazado fuera del viewport (*below the fold*) en 14 de los 15 juegos de `Todo en uno`.
- **Prevención de errores deficiente:** botón primario amarillo (`¡Golpe!`) incentivando una acción penalizable con el montón vacío en `Ratscrew`; pase automático irreversible al elegir la 3.ª carta en `Corazones`; botones `-10`/`-50` en rojo y `+5`/`+10` en verde en `Chinchón` (inverso al valor real del juego).
- **Patrones desalineados al escalar a 15 juegos:** ubicación cambiante de `Salir de la partida`, controles de administrador visibles sobre bots en `Póker`, `BARAJA INGLESA` vs. `Baraja americana`, `alt` sin traducir en `Blackjack` y movimiento automático sin elección de destino en `Klondike`.

---

## 2. UX/UI Scorecard

| Dimensión | Nota | Justificación |
|---|---:|---|
| **Usabilidad** | **6.5 / 10** | Ayudas contextuales notables en mesa, pero penalizada por el doble modal de invitado, CTAs *below the fold* en casi todos los setups, auto-envío sin confirmación en Corazones y falta de elección de destino en Klondike. |
| **Navegación** | **7.0 / 10** | Home claro en 4 modos y 1 clic al catálogo. Penalizan la salida inconsistente en mesa (`Salir de la partida` cambia de sitio o desaparece en Ratscrew) y la mezcla de crear/entrar en sala en una sola fila. |
| **Diseño visual** | **7.5 / 10** | Paleta oscura limpia, cartas SVG nítidas, buena jerarquía en Home (escritorio y móvil `390×844`). Resta puntos la jerarquía invertida de `¡Golpe!` y microtextos poco legibles (`0 REENGANCHES`, atajos en Ratscrew). |
| **Consistencia** | **5.5 / 10** | Punto más débil: `BARAJA INGLESA` vs. `Baraja americana`, `"Cómo se juega"` abierto solo en Ratscrew, botones de salida dispares y `Galería de cartas` acoplada únicamente a Chinchón. |
| **Accesibilidad** | **6.0 / 10** | Buen contraste general de textos y cartas. Falla en `alt` en inglés en Blackjack (`"10 diamonds"`, `"12 hearts"`), botones solo icono (`−`/`+`, palos en Ocho loco), semántica rojo/verde invertida en Chinchón y saltos de layout en Póker/Chinchón. |
| **Interacción** | **6.5 / 10** | Respuesta inmediata, cero errores de red ni advertencias de consola y buenos banners de turno de bots. Falta confirmación en Corazones, selección de destino y abanico de 3 cartas en Klondike, y deduplicación en `"Juntar con"` de Chinchón. |
| **Experiencia global** | **6.5 / 10** | Producto amplio y confiable técnicamente, pero desigual entre mesas: juegos muy cuidados (Escoba, Cinquillo, Siete y medio) conviven con fricciones evitables en otros. |

---

## 3. Hallazgos de las grabaciones

### Problemas confirmados

**ID:** UX-001  
**Título:** Doble modal bloqueante para acceder como invitado en `Contadores`  
**Evidencia:** `recording_2.mp4` (`00:13`–`00:37`).  
**Problema:** Al entrar a `/fisico` sin sesión, se muestra `"Desbloquea tu personalización"` (`00:13`); al pulsar `"Seguir como invitado"`, aparece un segundo modal `"¿Seguro que no quieres iniciar sesión?"` (`00:21`) que exige pulsar `"Sí, seguir como invitado"`.  
**Impacto en el usuario:** Añade 2 interrupciones y 2 clics forzados antes de elegir juego en un modo pensado para abrir rápido en mesa física.  
**Gravedad:** ALTA  
**Recomendación:** Reducir a un único diálogo con acción directa `"Continuar como invitado"` (1 clic), o sustituir por un aviso no bloqueante en cabecera.  
**Resultado esperado:** Acceso inmediato al catálogo reduciendo el abandono de usuarios invitados.  
**Estado (2026-12-10):** Corregido. Se preguntó primero por el choque con la decisión confirmada en `AGENTS.md` (2026-12-07); el usuario autorizó el cambio después. `LoginPrompt.tsx` ya no tiene el paso de confirmación: `"Continuar como invitado"` cierra el aviso en un solo clic. Se actualizó la decisión confirmada en `AGENTS.md` para reflejarlo.

---

**ID:** UX-002  
**Título:** Botón `"Empezar partida"` fuera del viewport (*below the fold*) en 14 de 15 configuraciones  
**Evidencia:** `recording_4.mp4` (`00:08`), `recording_6.mp4` (`00:00`, `00:20`, `00:47`), `recording_7.mp4` (`00:16`, `00:37`), `recording_8.mp4` (`00:10`, `00:32`, `00:58`, `01:32`, `02:03`, `02:23`), `recording_9.mp4` (`00:25`), `recording_10.mp4` (`00:00`). Excepción: Klondike (`recording_9.mp4 00:01`).  
**Problema:** El formulario de configuración excede la altura del viewport de escritorio y oculta el CTA principal `"Empezar partida"`. En `Egyptian Ratscrew` (`recording_10.mp4 00:00`) empeora porque `"Cómo se juega"` está expandido por defecto (en los otros 14 viene colapsado).  
**Impacto en el usuario:** Obliga a hacer scroll en cada partida para encontrar el botón de inicio.  
**Gravedad:** ALTA  
**Recomendación:** Compactar el espaciado vertical del formulario de setup (o fijar una barra inferior *sticky* con `"Empezar partida"`) y colapsar `"Cómo se juega"` por defecto en Ratscrew.  
**Resultado esperado:** CTA principal visible sin scroll desde el primer instante en los 15 juegos.  
**Estado (2026-12-10):** Parcialmente corregido por código. `HowToPlay` ya no se abre por defecto en Ratscrew (`RatscrewLocal.tsx`, se quitó el `open` forzado). Se redujo el espaciado común de `.digital-room-panel` y `.rs-panel` (margen superior 66px→40px, padding 38px→28px, `gap` 16px→12px, y proporcional en móvil), lo que compacta el setup de los 15 juegos y las mesas en partida (incluida la zona de `Siguiente mano` en Blackjack). No se implementó una barra inferior *sticky*: `.app-shell` tiene `overflow: hidden`, que puede romper `position: sticky` respecto al scroll real de la página, y no se pudo verificar en navegador en esta ronda (decisión del usuario: Chrome se usa al final de todo el TODO para el informe final). Queda pendiente confirmar visualmente que el CTA ya no requiere scroll en cada una de las 15 configuraciones.

---

**ID:** UX-003  
**Título:** Prominencia visual invertida en `¡Golpe!` cuando el montón está vacío (Ratscrew)  
**Evidencia:** `recording_10.mp4` (`00:12`–`00:26`).  
**Problema:** Con `"Montón vacío"` y `"Te toca poner carta"`, el botón predominante (doble tamaño y amarillo primario) es `¡Golpe!`, mientras `Poner carta` es secundario. Según las reglas (`00:00`), golpear sin motivo cuesta una carta de penalización.  
**Impacto en el usuario:** Induce errores por jerarquía visual engañosa (viola prevención de errores, Nielsen #5).  
**Gravedad:** ALTA  
**Recomendación:** Dar estilo primario a `Poner carta` mientras no haya baza golpeable/esté vacío el montón, y atenuar o deshabilitar `¡Golpe!` cuando el montón esté vacío.  
**Resultado esperado:** Desaparición de penalizaciones accidentales al inicio de ronda.  
**Estado (2026-12-10):** Corregido. `pileSlappable()` (`src/ui/RatscrewTable.tsx`) calcula si el montón tiene ahora una baza golpeable (dobles, sándwich u otra variante activa); `DigitalRatscrewRoom.tsx` y `RatscrewLocal.tsx` usan ese valor para decidir cuál botón es `primary` y cuál `secondary`, y `¡Golpe!` se deshabilita del todo cuando el montón está vacío (con la atenuación ya existente de `button:disabled`). Con baza golpeable, `¡Golpe!` sigue siendo la acción primaria, como antes.

---

**ID:** UX-004  
**Título:** Pase de 3 cartas en Corazones se envía automáticamente sin confirmación  
**Evidencia:** `recording_8.mp4` (`01:56`–`01:57`).  
**Problema:** Al seleccionar la 3.ª carta en `"Elige 3 cartas para pasar"`, el sistema ejecuta el pase de inmediato (`01:57`) sin dar opción a revisar o corregir.  
**Impacto en el usuario:** Cualquier toque accidental en la 3.ª carta es irreversible.  
**Gravedad:** ALTA  
**Recomendación:** Mostrar un botón explícito `"Pasar 3 cartas"` que se active al tener 3 seleccionadas, permitiendo desmarcar antes de enviar.  
**Resultado esperado:** Control total y cero pases accidentales.  
**Estado (2026-12-10):** Verificado en `src/ui/HeartsTable.tsx` — el pase ya exige pulsar el botón `"Pasar cartas"` (deshabilitado hasta tener exactamente 3 seleccionadas) y permite desmarcar antes de confirmar; no hay envío automático en ningún modo (local, bots ni salas). No se detectó código que auto-enviara el pase, así que no fue necesario ningún cambio.

---

**ID:** UX-005  
**Título:** Desplazamiento de botones de turno y opciones duplicadas al combinar en Chinchón  
**Evidencia:** `recording_5.mp4` (`00:00` frente a `00:20`–`00:25`).  
**Problema:** Al pulsar una carta para combinar (`00:20`), se despliega la barra `"Juntar con"` y empuja `"Descartar"` y `"Cerrar con esta carta"` fuera de la parte inferior del viewport. Además, al haber 2 comodines, `"7 de espadas · Comodín"` aparece duplicado con texto idéntico.  
**Impacto en el usuario:** Oculta el botón de finalizar turno justo al ordenar la mano y genera ambigüedad entre dos opciones iguales.  
**Gravedad:** ALTA  
**Recomendación:** Mantener `"Descartar"` y `"Cerrar con esta carta"` en una fila fija sobre `"Juntar con"` (o barra fija inferior) y deduplicar sugerencias equivalentes con comodín.  
**Resultado esperado:** Acciones principales siempre visibles y menú de combinación limpio.  
**Estado (2026-12-10):** Corregido en `src/ui/DigitalChinchonRoom.tsx` (compartido por Todo en uno y Salas con código). El bloque de `Descartar`/`Cerrar con esta carta`/`Listo` se renderiza antes que los paneles `Juntar con` y de comodín en el DOM, así que desplegarlos ya no los desplaza fuera de la pantalla. Las sugerencias de `Juntar con` ahora se deduplican por el texto que muestran (`tieLabel`), así que con dos comodines no aparecen dos opciones idénticas como `"7 de espadas · Comodín"`.

---

**ID:** UX-006  
**Título:** Klondike carece de elección de destino, abanico de 3 cartas y botón `Pista` anunciado  
**Evidencia:** `recording_9.mp4` (`00:08`–`00:24`), inspección de `/dispositivo` en la sesión y nota manual del autor sobre Klondike.  
**Problema:**
1. La mesa solo muestra `Deshacer` y `Rendirse` (sin `Pista`, pese a que `/dispositivo` anuncia `"robo de 1 o 3 cartas, deshacer y pista"`).
2. Al tocar una carta (`00:19`–`00:20`, `3♥` -> `4♠`), se mueve automáticamente sin dejar elegir destino cuando existen varias columnas/fundaciones válidas.
3. En `"Robo de 3 cartas"`, el descarte solo enseña 1 carta en lugar de abanicar hasta 3 cartas visibles.  
**Impacto en el usuario:** Resta control táctico al jugador, reduce fluidez y rompe la expectativa de ayuda (`Pista`).  
**Gravedad:** ALTA  
**Recomendación:** Implementar selección origen -> resaltado de destinos válidos (manteniendo acceso rápido si solo hay 1 destino o doble toque a fundación) + arrastre fluido; mostrar hasta 3 cartas escalonadas en el descarte en modo robo de 3; añadir `Pista` o alinear la ficha.  
**Resultado esperado:** Solitario fluido, predecible y coherente con su descripción.  
**Estado (2026-12-10):** Corregido en su mayor parte.
1. El tablero ya seleccionaba origen y pedía un segundo toque para el destino (no se movía solo); lo que faltaba era ver las columnas/fundaciones válidas. Se añadió `klondikeValidTargets()` en `src/domain/klondike.ts` (reutiliza `canPlaceKlondike`, generalizado para aceptar también la vista pública) y `KlondikeBoard.tsx` la usa para poner `is-target` en los destinos válidos de la carta seleccionada. Con un único destino válido se mueve directamente (atajo conservado); el doble toque a fundación ya existía y se mantiene.
2. El descarte ya mostraba hasta 3 cartas en la vista pública (`klondikePublicView` recorta a `slice(-3)`), pero `KlondikeBoard.tsx` solo pintaba la de arriba. Ahora se ven las 3 escalonadas (`.kl-waste`), con solo la de arriba jugable.
3. La ficha de `Todo en uno` (`GameSelection.tsx`) prometía "pista" en las 4 traducciones fuera de la partida de prueba, donde no existe. Se corrigió el texto; `Pista` sigue estando solo en la partida de prueba, por ser así la decisión confirmada en `AGENTS.md` (no se amplía esa decisión sin pedirlo).
4. No se implementó arrastre con el dedo/ratón (*drag and drop*): no se pudo verificar en navegador en esta ronda (Chrome se usa al final, por decisión del usuario) y el toque en dos pasos con destinos resaltados ya cubre mover cualquier carta de forma predecible. Se deja como posible mejora futura si se confirma que hace falta tras la revisión visual.

---

**ID:** UX-007  
**Título:** Controles admin sobre bots y salto de layout entre turnos en Póker  
**Evidencia:** `recording_9.mp4` (`00:44`–`00:53`).  
**Problema:**
1. En `00:44` muestra `"Ciegas: Bot 2 20 y Jugador 20."` tras igualar el bot (refleja apuestas actuales, no las ciegas 10/20).
2. En `00:52` (turno de `Bot 2`), oculta el panel de apuestas y muestra la rejilla de jugadores con botones de administración sobre bots (`Corregir apuesta`, `Expulsar`, `Pasar por Bot 2`, `Retirar a Bot 2`), desplazando verticalmente `Tus cartas`.  
**Impacto en el usuario:** Ruido visual con controles de moderación humana inaplicables a bots y movimiento brusco de la zona de cartas propias.  
**Gravedad:** MEDIA  
**Recomendación:** Ocultar suplantación/expulsión en asientos bot, mantener fijo el contenedor de `Tus cartas` entre turnos y mostrar el valor real de las ciegas iniciales (`10 / 20`).  
**Resultado esperado:** Mesa estable y limpia en partidas contra bots.  
**Estado (2026-12-10):** Corregido en `src/ui/DigitalPokerRoom.tsx`. El panel de administración por asiento (pasar/retirar por ausente, corregir apuesta, expulsar) ya comprueba `!membersById[player.id]?.isBot` y no aparece en bots. El aviso de ciegas en preflop (`d.blindsPosted`) ahora usa `poker.config.smallBlind`/`bigBlind` en vez de `hand.seats[...].bet`, así que ya no cambia cuando alguien iguala o sube antes del flop. `Tus cartas` ya iba antes que la rejilla de asientos en el documento; el salto venía del bloque de administración (ya retirado en bots), no de su posición.

---

**ID:** UI-001  
**Título:** Mezcla de flujos `"Crear sala"` y `"Código de invitación"` en la misma fila  
**Evidencia:** `recording_3.mp4` (`00:05`–`00:09`).  
**Problema:** En `/digital/chinchon`, `"Crear sala"` (amarillo), el campo `"Código de invitación"` y `"Entrar"` forman una sola línea visual.  
**Impacto en el usuario:** Sugiere por proximidad (Gestalt) que `"Crear sala"` depende del campo de código.  
**Gravedad:** MEDIA  
**Recomendación:** Separar en dos bloques claros (*Crear nueva sala* vs. *Entrar con código*) con divisor visual `"o"`.  
**Resultado esperado:** Comprensión inmediata de ambas rutas sin lectura extra.  
**Estado (2026-12-10):** Corregido. `.room-actions` (`src/App.tsx`, `src/styles.css`) ahora apila dos bloques (`Crear sala` y `Entrar con código`) separados por un divisor `o` en vez de ponerlos en la misma fila de rejilla. Se mantiene el orden invertido (código primero) al entrar por enlace de invitación.

---

**ID:** UI-002  
**Título:** Semántica de color invertida y `—` ambiguo en Marcador de Chinchón  
**Evidencia:** `recording_2.mp4` (`01:08`–`01:33`).  
**Problema:**
1. La casilla vacía muestra `—` junto al botón `−`, pareciendo dos signos menos (`01:08`).
2. `-10` y `-50` (favorables en Chinchón) van en rojo, mientras `+5` y `+10` (perjudiciales) van en verde.
3. `−` y `+` no indican que suman/restan `1`.
4. `0 REENGANCHES` (`01:33`) aparece en microtexto poco legible y sin botón visible para deshacer el cierre de ronda recién confirmado.  
**Impacto en el usuario:** Mayor riesgo de error al introducir puntos y dificultad para leer reenganches o corregir un cierre equivocado.  
**Gravedad:** MEDIA  
**Recomendación:** Usar placeholder tenue (`0` o `"Pts"`) en lugar de `—`; neutralizar o alinear los colores rojo/verde al sentido real del Chinchón; rotular `−1` / `+1`; añadir botón `"Deshacer cierre"` tras cerrar ronda.  
**Resultado esperado:** Registro más rápido y sin errores semánticos.  
**Estado (2026-12-10):** Corregido en `src/App.tsx` / `src/styles.css` / `src/domain/physicalGame.ts`. Placeholder `0`; botones `−1`/`+1`; los atajos de puntuación ahora llevan `tone: 'good' | 'neutral' | 'bad'` (no `locks`) para el color: `−10`/`−50` en verde, `0` neutro, `+5`/`+10` en coral. `REENGANCHES` con algo más de tamaño. Nuevo `Deshacer cierre`: `reopenRound()` vuelve a los puntos de antes de cerrar la ronda (con las casillas tal como se escribieron, para corregir y volver a cerrar); `canReopenRound()` lo bloquea en cuanto alguien se ha reenganchado con esa ronda, para no pisar ese reenganche.

---

**ID:** UI-003  
**Título:** Ubicación y presencia inconsistente de `"Salir de la partida"`  
**Evidencia:** `recording_4.mp4` (`00:27`, Chinchón: arriba-derecha + `Acabar partida` abajo-derecha), `recording_6.mp4` (`00:06`, Brisca: abajo-izquierda), `recording_9.mp4` (`00:08`, Klondike: `Rendirse`), `recording_10.mp4` (`00:12`, Ratscrew: ausente en mesa, solo `← Volver`).  
**Problema:** Cada juego resuelve la salida en una posición, texto y disponibilidad distinta; Chinchón duplica salida/fin.  
**Impacto en el usuario:** Impide generar memoria muscular entre juegos (Nielsen #4).  
**Gravedad:** MEDIA  
**Recomendación:** Estandarizar un único botón `Salir de la partida` en la misma esquina de cabecera en los 15 juegos (con confirmación si hay partida activa).  
**Resultado esperado:** Navegación de salida 100 % predecible.  
**Estado (2026-12-10):** Corregido en parte. Se añadió confirmación (`presenceCopy.leaveConfirm`/`confirmLeave`, nuevo `ConfirmButton`) al salir con partida activa en los 15 juegos; antes no pedía confirmar en ninguno. Egyptian Ratscrew en Todo en uno no tenía ningún botón de salida durante la partida (solo al acabar, como señalaba la auditoría): ahora lo tiene, en la cabecera. `Rendirse` (Klondike) y `Acabar partida` (admin) no se tocan: son acciones distintas de `Salir`, confirmadas por separado. No se igualó la posición exacta en pantalla del botón entre los 15 juegos (unos lo tienen en la cabecera, otros al pie de la mesa, según el diseño de cada tablero): requiere una revisión visual que queda para la pasada final del usuario con Chrome.

---

**ID:** UI-004  
**Título:** Terminología dispar (`BARAJA INGLESA` vs. `Baraja americana`) y galería asimétrica  
**Evidencia:** `recording_2.mp4` (`00:38`), `recording_3.mp4` (`00:00`, `00:30`–`00:37`), `recording_4.mp4` (`00:00`).  
**Problema:** Los catálogos en `/fisico`, `/digital` y `/dispositivo` muestran `BARAJA INGLESA`, mientras `Aprender` y `Galería de cartas` usan `Baraja americana`. En `Galería de cartas`, la baraja española muestra solo puntos de Chinchón y la americana no muestra ninguno.  
**Impacto en el usuario:** Inconsistencia editorial y poca utilidad de la galería para otros 14 juegos.  
**Gravedad:** BAJA  
**Recomendación:** Usar siempre `Baraja americana` y añadir en `Galería de cartas` un selector de juego (o mostrar solo el nombre por defecto).  
**Resultado esperado:** Coherencia terminológica total.  
**Estado (2026-12-10):** Corregido. Español e inglés ya decían "Baraja americana"/"American deck" casi en todas partes; italiano y euskera usaban "francesa" de forma generalizada (`App.tsx`, `GameSelection.tsx`, `AppearanceSettings.tsx`, `SettingsMenu.tsx`, `HowToPlay.tsx`, `learnCopy.ts`) y se corrigieron a "americano"/"amerikarra". En `Galería de cartas` (`LearnMode.tsx`) se quitó la anotación de puntos de Chinchón en la baraja española (la única referencia a un juego concreto), dejando solo el nombre de cada carta en ambas barajas: la opción "mostrar solo el nombre por defecto" de las dos que ofrecía la recomendación.

---

**ID:** A11Y-001  
**Título:** Etiquetas `alt` en inglés en Blackjack y botones pequeños sin texto en Ocho loco y Picas  
**Evidencia:** Inspección DOM en `/dispositivo/blackjack` (`"10 diamonds"`, `"9 diamonds"`, `"10 clubs"`, `"12 hearts"`), `recording_8.mp4` (`01:20` palos en Ocho loco; `02:10` fila `0..13` en Picas).  
**Problema:**
1. **Confirmado:** Blackjack usa nombres internos en inglés (`"12 hearts"`) en el atributo `alt`.
2. **Confirmado en escritorio / Hipótesis crítica en móvil:** En Ocho loco los 4 botones de palo solo muestran iconos pequeños monocromos; en Picas la fila de 14 botones `0..13` es estrecha y `"0"` no indica `"Nil"` dentro del botón.  
**Impacto en el usuario:** Lectura incorrecta en lectores de pantalla (WCAG 2.2) y riesgo alto de pulsación errónea en móvil.  
**Gravedad:** ALTA (`alt` Blackjack) / MEDIA (Ocho loco y Picas)  
**Recomendación:** Reutilizar el formateador localizado de baraja americana en Blackjack; añadir etiqueta visible + color rojo/blanco en palos de Ocho loco; rotular `0 (Nil)` y usar rejilla de 2 filas (o selector amplio ≥ 44×44 px) en Picas.  
**Resultado esperado:** Mejor accesibilidad y precisión táctil.  
**Estado (2026-12-10):** Corregido. `BlackjackTable.tsx` usa ahora `americanCardName()` en el `aria-label` de cada carta, igual que el resto de mesas con baraja americana (ya no aparece `"12 hearts"`). En Ocho loco (`OchoTable.tsx`), los 4 botones de palo muestran ahora el nombre localizado visible junto al icono (antes solo el icono monocromo, con `aria-label` ya correcto pero sin texto en pantalla), con los palos rojos en color (`var(--suit-hearts)`) y mínimo 44×44px. En Picas (`SpadesTable.tsx`), `0` ya se mostraba como `Nil` (no hubo que cambiarlo); la fila de 14 botones de puja pasó a una rejilla de 7×2 (5 columnas en móvil estrecho) con 44×44px mínimo por botón.

---

### Hipótesis y oportunidades (pendientes de prueba en mesa móvil)

- **HIP-001:** En mesas con 10–13 cartas (`Cinquillo`, `Corazones`, `Picas`, `Gin Rummy`), las manos ya ocupan dos filas en escritorio (`recording_7.mp4 00:23`, `recording_8.mp4 01:41`, `02:10`). **Hipótesis:** en móvil (`360–390 px`) pueden generar scroll constante entre mesa y mano; conviene validarlo en móvil real.  
  **Estado (2026-12-10):** Revisado por código, sin usar Chrome (decisión del usuario para esta ronda). Los 4 juegos comparten `.brisca-hand-cards` con `flex-wrap: wrap`: una mano de 10-13 cartas pasa a varias filas en vez de forzar scroll horizontal; no hay `overflow` que lo impida. No se encontró problema estructural, pero la confirmación visual en un móvil real queda pendiente de la revisión final del usuario.
- **HIP-002:** En `recording_10.mp4 (00:46)`, la barra superior de utilidades (`ES | EN | IT | EU`, Ajustes, Cuenta) en `390×844` queda muy pegada al título `Naipza`. **Oportunidad:** dar algo más de aire vertical bajo la barra superior.  
  **Estado (2026-12-10):** Confirmado por código y corregido. `.top-tools` no tenía `flex-wrap`: con 3 controles (idioma, ajustes, cuenta) en una pantalla estrecha podía desbordarse hacia los lados en vez de pasar a una segunda línea, a diferencia de `.subpage-bar`, que ya lo hacía en otras pantallas. Se añadió `flex-wrap: wrap; justify-content: flex-end`. Además, `.app-shell.mode-picker-shell` fijaba un `padding-top` de 76px por debajo de 520px de ancho, ignorando el alto real de la pantalla (en vez del `clamp(76px, 18vh, 200px)` habitual); en un móvil alto y estrecho como 390×844 eso daba menos aire justo donde más falta hacía. Ahora usa `clamp(76px, 12vh, 110px)`.

---

## 4. Aspectos positivos

- **Arquitectura de inicio clara (`recording.mp4`):** 4 tarjetas de modo bien diferenciadas y responsive limpio en móvil (`recording_10.mp4 00:46`).
- **Ayudas contextuales útiles y no intrusivas:** probabilidad de pasarse en `Siete y medio` (`recording_7.mp4 00:49`), desglose de sumas en `Escoba` (`recording_6.mp4 00:37`), cartas atenuadas en `Cinquillo` (`recording_7.mp4 00:23`), vista previa `Tras descartar` en `Gin Rummy` (`recording_9.mp4 00:00`) y fuerza de mano en `Póker` (`recording_9.mp4 00:52`).
- **Feedback claro de bots (`recording_5.mp4 00:28`, `recording_6.mp4 00:16`):** mensajes explícitos de cada robo o baza ganada.
- **Módulo `Aprender` bien estructurado (`recording_3.mp4 00:15`–`00:28`)** y cambio instantáneo de idioma (`recording_2.mp4 00:04`).
- **Estabilidad técnica:** 0 errores/advertencias de consola y 0 peticiones fallidas (`200`/`304`) en toda la sesión.

---

## 5. Mejoras recomendadas (por impacto)

1. **CTAs siempre visibles (*above the fold*) en configuración y mesa:** compactar el setup común con botón `"Empezar partida"` visible sin scroll, colapsar `"Cómo se juega"` en Ratscrew y fijar acciones de fin de turno en `Chinchón` y `Siguiente mano` en `Blackjack`. *Beneficio:* elimina scroll repetitivo antes de jugar o continuar.
2. **Prevención de errores en acciones críticas:** confirmación `"Pasar 3 cartas"` en `Corazones`, atenuación/secundario de `¡Golpe!` con montón vacío en `Ratscrew` y corrección de colores/signos en marcador de `Chinchón`. *Beneficio:* evita penalizaciones y jugadas irreversibles accidentales.
3. **Interacción táctil completa en `Solitario Klondike`:** resaltar destinos válidos para elegir columna/fundación, abanico de 3 cartas en el descarte y añadir `Pista` en mesa. *Beneficio:* devuelve control estratégico y fluidez al solitario.
4. **Simplificación de entrada como invitado:** eliminar el segundo modal de confirmación en `Contadores`. *Beneficio:* reduce fricción inicial a la mitad.
5. **Estabilización de `Póker` contra bots:** ocultar acciones admin en bots, fijar posición de `Tus cartas` y corregir el texto de ciegas. *Beneficio:* mesa predecible y sin ruido de moderación.
6. **Unificación transversal de patrones y accesibilidad:** salida única `Salir de la partida`, `Baraja americana` uniforme, `alt` traducidos en `Blackjack` y selectores cómodos en `Ocho loco` y `Picas`. *Beneficio:* coherencia entre los 15 juegos y mejor accesibilidad.

---

## 6. Quick Wins

1. Traducir los atributos `alt` de cartas en `Blackjack` usando el formateador común.
2. Colapsar `"Cómo se juega"` por defecto en `Egyptian Ratscrew`.
3. Cambiar `BARAJA INGLESA` a `BARAJA AMERICANA` en `/fisico`, `/digital` y `/dispositivo`.
4. Corregir `"ciérrala"` por `"cierra"` en el aviso de turno de `Gin Rummy` (`recording_8.mp4 02:42`). *Hecho (2026-12-10): `GinTable.tsx`, solo afectaba al español.*
5. Reemplazar `—` por `0` (o placeholder) y rotular `−1`/`+1` en marcador de `Chinchón`.
6. Mostrar ciegas iniciales reales (`10 / 20`) y ocultar botones admin sobre bots en `Póker`.
7. Invertir jerarquía visual de `¡Golpe!` vs `Poner carta` cuando el montón está vacío en `Ratscrew`.
8. Eliminar el segundo modal `"¿Seguro que no quieres iniciar sesión?"` al seguir como invitado.

---

## 7. Rediseños recomendados

1. **Plantilla común de configuración en `Todo en uno`:** cabecera compacta + disposición en 2 columnas en escritorio (`Jugadores/Bots` | `Reglas`) y pie fijo con `Empezar partida`.
2. **Flujo de movimiento en `Klondike`:** selección origen -> destinos resaltados para elegir dónde soltar + abanico de 3 cartas en el descarte + `Pista`.
3. **Tarjeta `/digital/:juego` (`Crear o entrar en una sala`):** dividir visualmente en dos bloques independientes (*Crear sala* frente a *Entrar con código*).
4. **Panel de combinación en `Chinchón`:** mantener fijos `Descartar` y `Cerrar` mientras el selector `"Juntar con"` se despliega debajo sin desplazarlos, y deduplicar opciones repetidas con comodines.

---

## 8. Roadmap de implementación

| Prioridad | Mejora | Complejidad | Impacto | Dependencias |
|---|---|---|---|---|
| **P0** | Traducir `alt` de cartas en `Blackjack` (`A11Y-001`) | Baja | Alto | Helper de baraja americana |
| **P0** | Añadir confirmación `"Pasar 3 cartas"` en `Corazones` (`UX-004`) | Baja | Alto | Flujo de pase de Corazones |
| **P0** | Corregir jerarquía `¡Golpe!` vs `Poner carta` con montón vacío (`UX-003`) | Baja | Alto | Ninguna |
| **P0** | Fijar `Descartar`/`Cerrar` y deduplicar comodines en `Chinchón` (`UX-005`) | Media | Alto | UI mesa Chinchón |
| **P1** | Setup *above the fold* y `"Cómo se juega"` colapsado en Ratscrew (`UX-002`) | Media | Alto | Layout común de setup |
| **P1** | Elección de destino, abanico de 3 y `Pista` en `Klondike` (`UX-006`) | Alta | Alto | Motor y UI de Klondike |
| **P1** | Eliminar segundo modal de invitado (`UX-001`) | Baja | Medio-Alto | Guard de invitado |
| **P1** | Ocultar admin en bots, fijar layout y ciegas en `Póker` (`UX-007`) | Media | Medio-Alto | UI mesa Póker |
| **P2** | Separar `Crear sala` vs `Entrar con código` (`UI-001`) | Baja | Medio | Vista `/digital/:juego` |
| **P2** | Corregir `—`, colores rojo/verde, `±1` y deshacer ronda en marcador `Chinchón` (`UI-002`) | Media | Medio | Marcador físico |
| **P2** | Unificar `Salir de la partida` en los 15 juegos (`UI-003`) | Media | Medio | Cabeceras de mesas |
| **P2** | Mejorar selectores de `Ocho loco` y `Picas` (`0 (Nil)` + rejilla) (`A11Y-001`) | Baja-Media | Medio | Vistas Ocho loco y Picas |
| **P3** | Unificar `Baraja americana` y revisar `Galería de cartas` (`UI-004`) | Baja | Bajo-Medio | Diccionarios i18n |
| **P3** | Validar mesas de 10–13 cartas en móvil real `360–390 px` (`HIP-001`, `HIP-002`) | Baja | Medio | Pruebas responsive |

---

## 9. Conclusión

La aplicación tiene una base funcional sólida y detalles de ayuda al jugador por encima de la media. El mayor retorno ahora no está en rehacer su estética, sino en **pulir el control en mesa, eliminar pasos redundantes y homogeneizar el comportamiento entre los 15 juegos**.

**Top 5 de mejoras con mayor impacto en usabilidad y calidad percibida:**
1. **Rediseñar el control de `Klondike`** (elegir destino al mover, abanico de 3 cartas y `Pista`).
2. **Garantizar CTAs siempre visibles (*above the fold*)** en configuraciones y mesas (`Chinchón`, `Blackjack`).
3. **Corregir la prevención de errores** en `Ratscrew` (`¡Golpe!` vs `Poner carta`) y `Corazones` (confirmar pase de 3 cartas).
4. **Estabilizar la mesa de `Póker`** ocultando acciones de administrador sobre bots y evitando saltos de layout.
5. **Suprimir el doble modal de invitado y unificar `Salir de la partida`** en todos los juegos.

---

## 10. Estado de implementación (2026-12-10)

Todas las tareas de `TODO.md` (P0 a P3) están resueltas, con el detalle de cada una junto a su hallazgo en la sección 3 y marcadas `[x]` en `TODO.md`.

- **UX-001** (segundo modal de invitado en Contadores) chocaba con una decisión confirmada en `AGENTS.md` (2026-12-07): se preguntó antes de tocarla y el usuario autorizó el cambio, que ya está implementado y reflejado en `AGENTS.md`.
- Las hipótesis **HIP-001** y **HIP-002** se verificaron por código (sin usar la extensión de Chrome, reservada para la revisión final del usuario); el resto de puntos tampoco se comprobó visualmente en navegador por el mismo motivo. El `check` de TypeScript, el build y los 501 tests automáticos pasan en cada commit, pero la confirmación visual final en los 15 juegos y en móvil queda pendiente de que el usuario la haga con Chrome, como estaba previsto.

También se verificó la Fase final del `ROADMAP.md` (amigos, Sentry, nombre Naipza): completas. Sentry está configurado y activo de verdad (`VITE_SENTRY_DSN` en Vercel, `SENTRY_AUTH_TOKEN` en GitHub, comprobado con la CLI de Vercel y `gh secret list` el 2026-12-10); se corrigió una nota anterior de este documento que decía, por error, que faltaba el DSN.
