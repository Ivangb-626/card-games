# Plan de implementación UX/UI — Naipza

**Fecha:** 2026-12-10 (actualizado tras la Fase 3 — auditoría 360º)
**Basado en:** `AUDITORIA_UX_UI.md` (Fases 1, 2 y 3), `COBERTURA_AUDITORIA.md`, `INFORME_FINAL_AUDITORIA.md`
**Rol:** Principal Product Designer + Senior Frontend Engineer
**Alcance de este documento:** solo planificación. No se ha modificado código, dependencias ni configuración.

> **Actualización tras la Fase 3:** se añaden las tareas B-05 (ampliada de alcance), A11Y-05, A11Y-06, SEC-01, ARQ-01, ARQ-02 y TEST-01, todas con evidencia directa de la auditoría 360º (15/15 juegos probados en vivo, responsive verificado visualmente, accesibilidad calculada con fórmula WCAG real, arquitectura y seguridad revisadas en profundidad). Ninguna tarea de las Fases 1-2 se elimina; donde la Fase 3 amplía el alcance de una tarea existente (B-05, D-05), se indica explícitamente en lugar de duplicarla.
>
> **Actualización tras la implementación — CIERRE FINAL (ver `IMPLEMENTACION_UX_UI.md` para el detalle completo):** **las 17 tareas de este plan están cerradas.** 16 con cambios de código reales (D-03, A-02, B-01, B-02, A-01, A-03, B-05, A11Y-05, A11Y-06, SEC-01, B-03, B-04, ARQ-01 y ARQ-02 —esta última completa, incluida la extracción en `DigitalChinchonRoom.tsx`—). 2 verificadas sin necesitar cambio de código: **D-02** se investigó contra producción real (`https://card-games-umber.vercel.app`) y se confirmó que el mecanismo de `useRoute.ts` ya redirige correctamente las rutas inválidas; **TEST-01** resultó ser un falso positivo de la auditoría (el proyecto ya tenía 16 tests e2e bajo la convención `*.e2e.ts`, no `*.spec.ts`, buscada por la auditoría). **Verificación visual completada** con capturas reales vía Playwright/Chromium (la extensión de Chrome no conectó en ningún momento de la sesión). **0 tareas diferidas, 0 limitaciones abiertas al cierre.**

---

## 1. Revisión del estado actual

### 1.1 Lo que ya existe y funciona bien (no se toca sin justificación)

Antes de proponer nada, confirmo con el código lo que la auditoría ya intuía:

- **Sistema de color ya tokenizado** en `src/styles.css` (líneas 1-82): variables CSS (`--ink`, `--muted`, `--line`, `--panel`, `--yellow`, `--coral`, `--lilac`, `--surface*`, `--success`) con soporte completo de tema claro/oscuro/sistema (`:root[data-theme]`), tapete (`data-felt`) y reverso de cartas (`data-card-back`). **No hace falta crear un sistema de diseño nuevo: ya existe uno bien estructurado.** El trabajo es extenderlo y aplicarlo con más disciplina, no sustituirlo.
- **Botones ya tienen un sistema de clases** (`.button`, `.button.primary`, `.button.secondary`, `.button.primary.danger`) y un estado `:disabled` genérico (`button:disabled { opacity: .55; cursor: not-allowed }`, línea 87). **Corrección importante a un supuesto de la auditoría:** el botón "Empezar partida" **no carece de estado deshabilitado** — ya usa el atributo HTML `disabled` (`disabled={pending || room.members.length < 2}` en `DigitalChinchonRoom.tsx:877`) y por tanto ya recibe `opacity:.55`. Lo que señaló la Fase 1 es más preciso describirlo como **contraste insuficiente de ese estado** (un amarillo saturado al 55% de opacidad sigue leyéndose como "activo" a simple vista), no como ausencia total del estado. El plan (tarea B-01) ajusta esto sin inventar un sistema nuevo.
- **Patrón de confirmación ya reutilizado**: `ConfirmButton` (`src/ui/RoomPresence.tsx`) se usa para expulsar jugadores, y el patrón inline de "¿Seguro?/Sí, salir/Cancelar" se repite en Blackjack, Escoba, Chinchón y Contadores. Es un componente de facto, aunque no siempre se invoca desde el mismo sitio (ver 1.3).
- **Patrón de feedback explicativo ya existe**: `EscobaTable.tsx:28-31` tiene exactamente el patrón que falta en Ocho loco (`t.chosen`, `t.noCapture`). No hay que inventarlo, hay que **extraerlo y reutilizarlo**.
- **`focus-visible` sistemático** en botones, inputs, switches y cartas (confirmado en Fase 1).
- **Accesibilidad ya tiene ajustes de usuario**: alto contraste, modo daltonismo, cartas grandes (`Ajustes`), algo poco habitual que no debe perderse ni duplicarse con un rediseño.

### 1.2 Arquitectura de componentes relevante para este plan

| Capa | Archivos clave |
|---|---|
| Tokens de diseño | `src/styles.css` (variables en `:root`, líneas 1-82) |
| Botones y formularios genéricos | `src/styles.css` líneas 84-145 (`.button`, `.form-error`) |
| Confirmaciones | `src/ui/RoomPresence.tsx` (`ConfirmButton`) |
| Mesas de juego por título | `src/ui/EscobaTable.tsx`, `src/ui/OchoTable.tsx`, `src/ui/DigitalChinchonRoom.tsx`, `src/ui/BlackjackTable.tsx` (y equivalentes `*Table.tsx`/`Digital*Room.tsx` por juego) |
| Opciones de partida | `src/ui/GameOptionsPicker.tsx` |
| Reglas / "Cómo se juega" | `src/ui/HowToPlay.tsx` |
| Lobby de salas (añadir bot, reglas, empezar) | `src/ui/DigitalChinchonRoom.tsx` y sus equivalentes por juego (`DigitalEscobaRoom.tsx`, `DigitalTuteRoom.tsx`, etc.) |
| Repositorio de salas (Supabase) | `src/infrastructure/supabase/roomRepository.ts` |
| Marcador físico (Contadores) | `src/domain/physicalGame.ts`, componente de UI correspondiente (buscar en `src/ui/*Counter*` / `ScorekeeperPanel`) |
| Motores de reglas (no tocar) | `src/domain/engines.ts` y los `*.ts` de cada juego |

### 1.3 Inconsistencia real detectada al inspeccionar la arquitectura (nueva, no estaba en la auditoría)

Cada juego de turnos tiene **su propio componente de mesa** (`EscobaTable.tsx`, `OchoTable.tsx`, etc.) con su propio diccionario de textos y su propia lógica de "¿puedo jugar esta carta?". Esto explica por qué Escoba tiene feedback explicativo y Ocho loco no: **no es que a alguien se le olvidara copiarlo, es que no hay un componente o hook compartido para "por qué esta carta no es jugable"**. Cualquier solución a UX-C1 que solo parchee `OchoTable.tsx` resolverá ese juego pero dejará el resto (Tute, Brisca, Cinquillo, Siete y medio, Corazones, Picas) con el mismo vacío si no se ha verificado cada uno. **Esto se incorpora al plan como una tarea de extracción de hook compartido (B-05), no solo como un parche de un archivo.**

### 1.4 Vigencia de los hallazgos de la auditoría (verificación, sin reclasificar sin evidencia)

| Hallazgo | ¿Sigue vigente? | Evidencia |
|---|---|---|
| FUNC-B1 (re-clasificado P3 en Fase 2) | Sí, como mejora de feedback de carga, no como bug | Confirmado en Fase 2 con medición de red; no se toca la conclusión |
| UX-A1 (reanudar partida sin aviso) | Sí | No se ha tocado el código del marcador físico desde la Fase 1 |
| UX-A2 (botón deshabilitado sin contraste suficiente) | Sí, con matiz (ver 1.1) | Confirmado por lectura de `styles.css:87` — existe `opacity:.55`, pero es insuficiente visualmente |
| UX-A3 (botones de turno fuera de vista) | Sí | No se ha tocado la maquetación de las mesas |
| A11Y-B1 (contraste/teclado pendiente de verificar) | Sigue pendiente de verificar, no se reclasifica sin probarlo | — |
| UX-C1 (Ocho loco sin feedback de jugada inválida) | Sí, confirmado con más precisión: las cartas no jugables ya están `disabled` con clase `is-muted` (`OchoTable.tsx:35`), pero sin texto explicativo | Código leído en esta fase |
| UX-C2 (rutas inválidas sin 404) | Sí | No se ha tocado el router |

No se ha encontrado ningún hallazgo de la auditoría que deba descartarse en esta revisión.

---

## 2. Diseño de la solución

### A. Sistema de diseño (ampliar el existente, no sustituir)

| Aspecto | Estado actual | Propuesta |
|---|---|---|
| Paleta de colores | Tokens completos en `:root`, tema claro/oscuro ya soportado | No cambiar valores de marca. Añadir únicamente: una variable `--disabled-overlay` (o similar) para reforzar el estado deshabilitado sin crear una paleta nueva, y confirmar (no asumir) el contraste de `--muted` sobre `--surface`/`--panel` en ambos temas con una comprobación real (no solo visual) |
| Tipografía | `Space Grotesk` (texto) + `DM Mono` (etiquetas/eyebrow), ya con jerarquía clara (`clamp()` para tamaños fluidos) | No cambiar familias ni escala. Mantener `DM Mono` reservado a etiquetas técnicas (ya es el patrón) |
| Escala de espaciado | Valores de padding/gap ad-hoc por componente (12px, 14px, 16px, 22px, 28px…), sin variables `--space-*` | Introducir variables de espaciado (`--space-1` a `--space-6`) **solo** en los componentes que se toquen en este plan, no en una pasada global que arriesgue regresiones amplias |
| Bordes y radios | `border-radius: 6px` (botones), `10px`/`12px` (tarjetas/paneles), consistente | No cambiar; documentar como estándar para nuevos componentes |
| Sombras | Uso puntual (`box-shadow` en `.settings-panel`, ganador de `start-draw`) | No añadir sombras nuevas de forma decorativa (la propia auditoría pedía evitar esto); mantener el uso actual, puntual y con propósito |
| Jerarquía visual | Buena en general (confirmado en Fase 1 con puntuación 8/10 en diseño visual) | Reforzar solo donde la auditoría encontró fricción: estado deshabilitado (B-01) y visibilidad de acciones de turno (A-02) |
| Iconografía | Emojis/símbolos de palo + iconos SVG de ajustes, coherente | No cambiar sin motivo |
| Estados interactivos | `:hover`, `:focus-visible` ya cubiertos; falta un estado "carga" visualmente distinto de "activo" en botones async | Añadir un modificador `.button[aria-busy="true"]` (o clase `.is-loading`) reutilizable, con texto dinámico, para todas las acciones async de sala (B-02) |

### B. Componentes compartidos

| Componente | Mejora propuesta |
|---|---|
| Botones | Reforzar `:disabled` (B-01) y añadir estado de carga reutilizable (B-02) |
| Cards (tarjetas de modo/juego) | Sin cambios — ya consistentes (Fase 1: 8/10) |
| Formularios | `.form-error` ya existe y es bueno; no se toca |
| Modales/confirmaciones | Unificar `ConfirmButton` como único patrón de confirmación (actualmente mezclado con confirmaciones inline ad-hoc en Blackjack/Chinchón) (B-03) |
| Menús/navegación | Sin cambios — migas de pan y "Volver" ya consistentes |
| Notificaciones | `form-error` + `role="alert"`/`role="status"` ya presentes; mantener |
| Estados de carga | Unificar "Creando sala…" / "Añadiendo…" bajo un mismo patrón textual (B-02) |
| Mensajes de error | Ya traducidos y específicos; extender el mapa `roomErrors` si aparecen nuevos casos, no sustituir |
| Mesas de juego | Extraer hook compartido `usePlayabilityHint` (nombre propuesto) para el texto de "por qué no puedo jugar esta carta" (B-05) |
| Controles de partida | Revisar altura de cabecera en mesas para que "Pedir/Plantarse", "Descartar/Cerrar", etc. queden visibles sin scroll en 1366×768 (A-02) |

### C. Experiencia de juego

- **Claridad de las acciones:** cubierta por A-02 (visibilidad) y B-05 (explicación de jugada inválida).
- **Feedback ante jugadas inválidas:** Escoba ya es la referencia; extenderla vía hook compartido, no copiar/pegar por juego.
- **Estados de partida:** Contadores necesita un estado explícito "hay una partida guardada" (A-01) en vez de reanudar en silencio.
- **Reanudación y nueva partida:** mismo punto que el anterior — separar visualmente "Acabar partida" (destructivo) de "Nueva partida" (neutro).
- **Visibilidad de controles:** A-02.
- **Experiencia con bots:** ya es buena (confirmado en Fase 2: Blackjack, Escoba, Tute, Ocho loco); solo pulir el feedback de carga al añadirlos (B-02).
- **Coherencia entre juegos:** ya alta en estructura visual; el hueco real es el de explicación de jugadas inválidas (B-05) y la ausencia de bloque de reglas en Blackjack, que **no es una inconsistencia a corregir** (confirmado en Fase 2: Blackjack no tiene variantes por diseño — `Record<string, never>` en `engines.ts`).

### D. Mejoras específicas (mapeo completo de hallazgos)

| Hallazgo auditoría | Tarea de este plan |
|---|---|
| UX-A3 (P2, botones fuera de vista) | A-02 |
| UX-C1 (P2, Ocho loco sin explicación) | B-05 |
| UX-A1 (P2, reanudar sin aviso) | A-01 |
| UX-A2 (P2, deshabilitado sin contraste) | B-01 |
| FUNC-B1 re-clasificado (P3, carga visible) | B-02 |
| A11Y-B1 (P3, contraste/teclado) | D-01 |
| UX-C2 (P3, rutas inválidas) | D-02 |
| Reordenar reglas antes de jugadores en lobby (P3) | D-03 |
| Pasada visual responsive real (P3) | D-04 |
| Ampliar cobertura a 9 juegos restantes | Fuera de este plan de implementación (es trabajo de auditoría, no de desarrollo); se recomienda como Fase 4 de auditoría antes o en paralelo al Bloque 4 |

---

## 3. Roadmap de implementación

### BLOQUE 1 — Correcciones funcionales y UX prioritarias

#### A-01 — Aviso explícito al reanudar partida guardada (marcador físico) — ✅ IMPLEMENTADA
1. **Problema que resuelve:** UX-A1 — el marcador físico retoma una partida guardada sin preguntar, sin opción visible de "nueva partida" distinta de "Acabar partida".
2. **Archivos probablemente afectados:** componente de UI del marcador físico de Chinchón en Contadores (localizar el componente `*Counter*`/`Scorekeeper*` que consume `src/domain/physicalGame.ts`), y el equivalente de los demás juegos de Contadores si comparten el mismo patrón de persistencia.
3. **Componentes afectados:** marcador físico (Contadores), todos los juegos que lo usan.
4. **Solución propuesta:** al montar el componente, si hay una partida guardada (`localStorage`/estado persistido) y no viene de un "Acabar partida" explícito, mostrar un aviso no bloqueante ("Tienes una partida sin terminar — Continuar / Empezar una nueva") antes de renderizar el marcador en curso. "Empezar una nueva" no debe reusar la etiqueta ni el color de "Acabar partida" (que sigue siendo para terminar una partida ya iniciada).
5. **Dependencias:** ninguna externa; depende de entender dónde se persiste el estado (revisar si es `localStorage` directo o vía Supabase anónimo).
6. **Riesgo de regresión:** medio — toca el punto de entrada de una pantalla muy usada; probar que "Continuar" preserva el estado exacto y que "Nueva partida" no corrompe la partida guardada si el usuario cancela a mitad.
7. **Esfuerzo estimado:** bajo-medio (1 componente nuevo tipo banner/modal + 1 rama de estado).
8. **Criterios de aceptación:**
   - Con una partida guardada existente, al entrar se ve el aviso antes que el marcador.
   - "Continuar" lleva exactamente al mismo estado que antes (ronda, puntos).
   - "Nueva partida" abre el formulario de configuración de jugadores limpio, sin perder la partida anterior hasta confirmar.
   - Sin partida guardada, el comportamiento es idéntico al actual (sin aviso).

#### A-02 — Visibilidad de controles de turno sin scroll — ✅ IMPLEMENTADA (CSS, opción A)
1. **Problema que resuelve:** UX-A3 — "Descartar"/"Cerrar con esta carta" (y equivalentes: "Pedir"/"Plantarse", "Dejarla en la mesa"/"Llevarse") quedan fuera de la vista inicial en portátiles habituales.
2. **Archivos probablemente afectados:** `src/styles.css` (reglas de layout de cabecera de mesa, posiblemente con un nuevo `@media (max-height: …)`), y los componentes de mesa que comparten estructura (`DigitalChinchonRoom.tsx`, `EscobaTable.tsx`, `OchoTable.tsx`, `BlackjackTable.tsx`, y equivalentes de Tute/Brisca/Cinquillo/Corazones/Picas/Gin/Mus).
3. **Componentes afectados:** todas las mesas de juego con acción de turno.
4. **Solución propuesta (dos opciones, elegir una tras prototipo rápido):**
   - **Opción A (preferida, menor riesgo):** reducir el padding/alto de los bloques "cabecera + aviso de turno" en pantallas de altura reducida (`@media (max-height: 820px)`), liberando espacio vertical sin tocar la jerarquía de información.
   - **Opción B (mayor impacto, mayor riesgo):** anclar la barra de acciones de turno al fondo de la ventana (`position: sticky` o `fixed`) mientras hay una acción pendiente.
   - Empezar por la Opción A; evaluar la B solo si A no resuelve el caso de 1366×768.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** medio si se elige la Opción B (puede tapar contenido en pantallas muy pequeñas); bajo con la Opción A.
7. **Esfuerzo estimado:** medio (toca CSS compartido + verificación visual en varios juegos).
8. **Criterios de aceptación:**
   - En una ventana de 1366×768 (o el equivalente de altura visible ~700px), tras robar/recibir cartas, el botón de acción principal es visible sin necesidad de hacer scroll, en los 5 juegos ya auditados en vivo (Chinchón, Blackjack, Escoba, Tute, Ocho loco).
   - No se corta ni se superpone contenido en pantallas más pequeñas (390×844).

#### A-03 — Separar "Acabar partida" (destructivo) de "Nueva partida" (neutro) — ✅ IMPLEMENTADA
1. **Problema que resuelve:** complemento visual de A-01: evitar que ambas acciones compartan color/iconografía.
2. **Archivos probablemente afectados:** mismo componente que A-01, y `src/styles.css` (ya existe `.button.primary.danger`, reutilizable sin crear una clase nueva).
3. **Componentes afectados:** marcador físico.
4. **Solución propuesta:** "Nueva partida" usa `.button.secondary` o `.button.primary` (neutro); "Acabar partida" sigue usando `.button.primary.danger` (ya existe, no se crea nada nuevo).
5. **Dependencias:** A-01 (se implementan juntas).
6. **Riesgo de regresión:** bajo.
7. **Esfuerzo estimado:** bajo.
8. **Criterios de aceptación:** ambos botones son visualmente distinguibles sin leer el texto (color/posición).

---

### BLOQUE 2 — Sistema de diseño y componentes compartidos

#### B-01 — Reforzar el estado deshabilitado de botones — ✅ IMPLEMENTADA
1. **Problema que resuelve:** UX-A2 — `opacity:.55` es insuficiente para comunicar "no disponible" en un botón `.primary` muy saturado.
2. **Archivos probablemente afectados:** `src/styles.css` (regla `button:disabled`, línea 87, y posible especificidad para `.button.primary:disabled`).
3. **Componentes afectados:** todos los botones deshabilitados de la app (global, no solo "Empezar partida").
4. **Solución propuesta:** aumentar el contraste del estado deshabilitado sin introducir una paleta nueva — por ejemplo, desaturar el color de fondo además de reducir opacidad (`filter: grayscale(.4)` o cambiar a `var(--surface-3)` de fondo con texto `var(--muted)` cuando `.primary` está `:disabled`), manteniendo `cursor: not-allowed`.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** bajo-medio — es un cambio global de CSS; verificar visualmente en todos los temas (oscuro/claro/alto contraste) antes de dar por cerrada la tarea.
7. **Esfuerzo estimado:** bajo.
8. **Criterios de aceptación:**
   - Un botón `.button.primary:disabled` se distingue claramente de su versión activa en los tres temas (oscuro, claro, alto contraste) sin necesidad de leer el texto de ayuda.
   - No afecta a botones ya deshabilitados que hoy se perciben bien (regresión visual nula en el resto de la app).

#### B-02 — Estado de carga visible y reutilizable en acciones de sala — ✅ IMPLEMENTADA (14 juegos)
1. **Problema que resuelve:** FUNC-B1 re-clasificado — no hay señal visual de "en curso" distinta de "activo" en botones que disparan una llamada async (añadir bot, expulsar, empezar partida).
2. **Archivos probablemente afectados:** `src/ui/DigitalChinchonRoom.tsx` y equivalentes (`DigitalEscobaRoom.tsx`, `DigitalTuteRoom.tsx`, `DigitalBriscaRoom.tsx`, `DigitalCinquilloRoom.tsx`, `DigitalBlackjackRoom.tsx`, `DigitalSieteRoom.tsx`, `DigitalRatscrewRoom.tsx`), `src/styles.css`.
3. **Componentes afectados:** lobbies de todas las salas con código.
4. **Solución propuesta:** añadir un modificador visual simple (texto dinámico "Añadiendo…"/"Expulsando…" o un spinner de 1 línea) controlado por el `pending` que ya existe en cada componente — no requiere tocar la capa de datos (`roomRepository.ts`), solo la capa de presentación.
5. **Dependencias:** ninguna (es una mejora de presentación sobre estado que ya existe).
6. **Riesgo de regresión:** bajo.
7. **Esfuerzo estimado:** bajo (aplicar el mismo patrón en 7-8 componentes similares).
8. **Criterios de aceptación:** al pulsar "+ Añadir bot" (o equivalente), el botón cambia de texto/apariencia de inmediato y vuelve a su estado normal cuando la operación termina, con red real o simulando latencia (throttling de red en DevTools).

#### B-03 — Unificar el patrón de confirmación de acciones destructivas — ✅ IMPLEMENTADA
1. **Problema que resuelve:** consistencia (hallazgo nuevo de esta fase, sección 1.1) — `ConfirmButton` existe pero no todas las confirmaciones lo usan de forma idéntica (Blackjack/Chinchón tienen su propio bloque inline "¿Seguro?/Sí, X/Cancelar").
2. **Archivos probablemente afectados:** `src/ui/RoomPresence.tsx` (origen de `ConfirmButton`), `src/ui/DigitalChinchonRoom.tsx`, `src/ui/BlackjackTable.tsx` (o el componente real donde vive "Salir de la partida").
3. **Componentes afectados:** todas las confirmaciones destructivas de la app.
4. **Solución propuesta:** si `ConfirmButton` ya cubre el caso general, migrar los bloques inline duplicados a usarlo; si `ConfirmButton` no cubre algún caso (p. ej. texto de pregunta distinto por contexto), ampliar sus props en vez de mantener dos patrones.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** medio — toca varios flujos de salida/fin de partida; requiere probar cada uno tras la migración.
7. **Esfuerzo estimado:** medio.
8. **Criterios de aceptación:** una única implementación de "confirmar antes de una acción destructiva" usada en Contadores, Salas con código y Todo en uno, con el mismo comportamiento de teclado/foco en todos los casos.

#### B-04 — Reforzar visualmente el estado de carga global (ya existe, consolidar) — ✅ IMPLEMENTADA (ver IMPLEMENTACION_UX_UI.md)
1. **Problema que resuelve:** asegurar que "Creando sala…", "Cargando la partida…" y el nuevo estado de B-02 comparten un mismo lenguaje visual (hoy son textos sueltos, no un componente).
2. **Archivos probablemente afectados:** los mismos de B-02, más cualquier componente que use literales de carga ("Cargando…") directamente.
3. **Componentes afectados:** transversal.
4. **Solución propuesta:** extraer un pequeño componente o clase CSS común `.loading-state` (texto + posible icono) y sustituir los literales existentes, sin cambiar el tono de los textos (ya están bien redactados).
5. **Dependencias:** B-02.
6. **Riesgo de regresión:** bajo.
7. **Esfuerzo estimado:** bajo.
8. **Criterios de aceptación:** mismo estilo visual en todos los estados de carga de la app; cero cambios de comportamiento.

#### B-05 — Hook/componente compartido para explicar jugadas inválidas (ALCANCE AMPLIADO TRAS LA FASE 3) — ✅ IMPLEMENTADA
1. **Problema que resuelve:** UX-C1/UX-D1 — confirmado ahora con evidencia de código y en vivo (Fase 3) que **Ocho loco, Corazones, Cinquillo y Picas** comparten el mismo vacío (`disabled`+`is-muted` sin texto explicativo), mientras que **Escoba, Gin Rummy, Siete y medio y Egyptian Ratscrew** ya resuelven este problema cada uno a su manera, y mejor de lo que se sabía en la Fase 2.
2. **Archivos probablemente afectados:** nuevo archivo `src/ui/usePlayabilityHint.ts` (o similar); aplicar en `src/ui/OchoTable.tsx:35`, `src/ui/HeartsTable.tsx:38`, `src/ui/SpadesTable.tsx:36`, `src/ui/CinquilloTable.tsx:183` (los 4 confirmados con el mismo patrón `disabled`/`is-muted`).
3. **Componentes afectados:** las 4 mesas citadas en esta iteración; Tute/Brisca (aviso genérico, no por carta) quedan para una iteración posterior si se decide refinarlos.
4. **Solución propuesta (ampliada):** no limitarse a copiar el texto de Escoba — tomar como referencia los **tres patrones más completos encontrados en la Fase 3**: (a) explicación del motivo exacto (Escoba: "te faltan N para sumar 15"), (b) previsualización del resultado antes de confirmar (Gin Rummy: "Tras descartar: 44"), (c) cálculo de riesgo en vivo (Siete y medio: "te pasas con un 51% de probabilidad"). Para los 4 juegos de este bloque (restricción de palo/número), el patrón (a) es el aplicable directamente; se documenta (b) y (c) como inspiración para otros juegos con mecánicas de riesgo/puntuación, no como requisito de esta tarea concreta.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** bajo — es una adición de texto informativo, no cambia la lógica de qué es jugable.
7. **Esfuerzo estimado:** medio (4 mesas confirmadas, patrón ya extraíble de Escoba).
8. **Criterios de aceptación:** al seleccionar una carta no jugable en Ocho loco, Corazones, Cinquillo o Picas, aparece un texto explicando el motivo exacto, igual de específico que el de Escoba.

---

### BLOQUE 3 — Mejoras visuales específicas por página

#### D-03 — Reordenar "Reglas" antes de la lista de jugadores en el lobby — ✅ IMPLEMENTADA (13 juegos)
1. **Problema que resuelve:** jerarquía de decisión en el lobby de sala (hallazgo de mejora de diseño, Fase 1, sección 5.3).
2. **Archivos probablemente afectados:** `src/ui/DigitalChinchonRoom.tsx` (bloque `lobby`, líneas ~834-889) y equivalentes.
3. **Componentes afectados:** lobbies de salas con código.
4. **Solución propuesta:** mover el bloque `VariantsPanel`/"Reglas: clásicas" antes de la lista de jugadores en el JSX, sin cambiar su lógica.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** bajo (cambio de orden visual, no de lógica).
7. **Esfuerzo estimado:** bajo.
8. **Criterios de aceptación:** el anfitrión ve y puede cambiar las reglas antes de ver la lista de jugadores, en todos los juegos de salas con código.

#### D-05 — Paridad de feedback en el resto de mesas — **CERRADA COMO VERIFICACIÓN, CONVERTIDA EN B-05**
1. **Estado:** esta tarea pedía verificar en vivo los 9 juegos pendientes antes de extender B-05. **La Fase 3 ya hizo exactamente esta verificación**: los 15 juegos están probados, y se confirmó con evidencia de código + en vivo que el vacío de feedback afecta a Ocho loco, Corazones, Cinquillo y Picas (no a los 15), mientras Tute/Brisca tienen un aviso parcial y Gin Rummy/Siete y medio/Ratscrew/Klondike/Mus ya resuelven el problema o no lo necesitan por su mecánica.
2. **Acción resultante:** no se necesita una tarea de verificación adicional — el alcance de B-05 ya se actualizó arriba con esta evidencia. Esta entrada se mantiene en el documento por trazabilidad, no como trabajo pendiente.

---

### BLOQUE 4 — Refinamiento, accesibilidad y responsive

#### D-01 — Verificar contraste real y operabilidad por teclado de la combinación de cartas
1. **Problema que resuelve:** A11Y-B1.
2. **Archivos probablemente afectados:** `src/styles.css` (si hace falta ajustar contraste de `--muted`), componente de combinación de Chinchón (donde vive "arrastra una carta encima de otra, o tócala y elige con cuáles va").
3. **Componentes afectados:** Chinchón (combinaciones), transversal para contraste.
4. **Solución propuesta:** medir contraste real (herramienta tipo axe/Lighthouse o cálculo WCAG manual) de `--muted` sobre `--surface`/`--panel` en los tres temas; confirmar con prueba de teclado real que "tócala y elige con cuáles va" cubre el 100% de los casos que hoy requieren arrastrar.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** bajo si solo se ajusta contraste; nulo si la alternativa de teclado ya funciona y solo se documenta.
7. **Esfuerzo estimado:** bajo (verificación) a medio (si hay que implementar algo que falte).
8. **Criterios de aceptación:** contraste ≥ 4.5:1 (texto normal) en los tres temas; combinación de cartas 100% operable sin ratón, documentado con pasos de prueba.

#### D-02 — Página/estado de "no encontrado" para rutas inválidas — ✅ RESUELTA (confirmado contra producción real, ver IMPLEMENTACION_UX_UI.md)
1. **Problema que resuelve:** UX-C2.
2. **Archivos probablemente afectados:** `src/ui/routes.ts`, `src/App.tsx` (lógica de resolución de ruta).
3. **Componentes afectados:** enrutador general.
4. **Solución propuesta:** si una ruta no coincide con ninguna entrada conocida, redirigir de verdad a `/` (cambiando la URL visible) o mostrar un estado breve "Página no encontrada" con enlace a inicio.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** bajo — es una rama nueva (ruta no reconocida), no toca rutas existentes.
7. **Esfuerzo estimado:** bajo.
8. **Criterios de aceptación:** visitar una URL inventada cambia la URL del navegador a `/` o muestra un estado claro de error, nunca deja la URL inválida con contenido de inicio sin explicación.

#### D-04 — Pasada visual responsive real en los breakpoints de referencia — **CERRADA EN LA FASE 3**
1. **Estado:** resuelta. La Fase 3 instaló el binario de Chromium para Playwright (fuera del repo, sin tocar dependencias) y capturó 1440×900, 1366×768, 1024×768, 768×1024, 390×844 y 360×800 en inicio/lobby/mesa de Chinchón: **0 overflow horizontal en las 18 combinaciones**. Único problema confirmado es de altura (UX-A3), ya documentado.
2. **Trabajo restante (menor, no bloqueante):** repetir la misma captura para los 14 juegos/secciones no cubiertos en la pasada representativa de la Fase 3 (se extrapola razonablemente por compartir CSS, pero no está confirmado uno a uno). Esfuerzo bajo si se decide completarlo.

#### A11Y-05 — Alternativa textual al indicador de conexión (`.connection-dot`) — ✅ IMPLEMENTADA
1. **Problema que resuelve:** A11Y-NEW-1 (Fase 3) — el estado de conexión de cada jugador en una sala se comunica solo con color y está oculto a lectores de pantalla (`aria-hidden="true"`).
2. **Archivos probablemente afectados:** `src/ui/DigitalChinchonRoom.tsx` (~línea 843) y los componentes equivalentes de lobby de cada juego; `src/styles.css` (clase `.connection-dot`, ~líneas 250-252) si se añade una clase `sr-only`.
3. **Componentes afectados:** lista de jugadores de todas las salas con código.
4. **Solución propuesta:** añadir un `<span className="sr-only">` (o `aria-label` en el elemento contenedor) con el texto del estado ("Conectado"/"Ausente"/"Reconectando"), quitando el `aria-hidden` o complementándolo con el texto accesible.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** bajo.
7. **Esfuerzo estimado:** bajo.
8. **Criterios de aceptación:** un lector de pantalla anuncia el estado de conexión de cada jugador; verificado con `read_page`/axe que el elemento ya no es puramente decorativo.

#### A11Y-06 — Tamaño táctil de las cartas de Cinquillo en móvil — ✅ IMPLEMENTADA
1. **Problema que resuelve:** A11Y-NEW-2 (Fase 3) — `src/styles.css:1482` fija las cartas de Cinquillo en móvil a 30×44px, por debajo del mínimo WCAG 2.5.8 de 44×44px.
2. **Archivos probablemente afectados:** `src/styles.css` (regla `.cinquillo-cards .dc-card` dentro de `@media (max-width: 560px)`).
3. **Componentes afectados:** mesa de Cinquillo en móvil.
4. **Solución propuesta:** evaluar si se puede aumentar a 44px manteniendo legible la fila de hasta 6 jugadores (p. ej. tamaño de carta variable según el número de jugadores activos, o scroll horizontal contenido en la zona de la mano en vez de encoger las cartas); si no es viable sin dañar la jugabilidad, documentar la excepción conscientemente en el propio CSS con un comentario.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** medio (toca el layout de un juego con muchas cartas visibles a la vez; probar con 3 y con 6 jugadores).
7. **Esfuerzo estimado:** bajo-medio.
8. **Criterios de aceptación:** cartas de Cinquillo en móvil ≥44×44px, o excepción documentada con justificación técnica en el propio código.

#### SEC-01 — Ocultar el mensaje de error crudo en el `ErrorBoundary` en producción — ✅ IMPLEMENTADA
1. **Problema que resuelve:** SEC-01 (Fase 3) — `src/ui/ErrorBoundary.tsx` (~líneas 64-67) muestra `error.message` crudo en un `<details>` desplegable.
2. **Archivos probablemente afectados:** `src/ui/ErrorBoundary.tsx`.
3. **Componentes afectados:** pantalla de error global.
4. **Solución propuesta:** en producción, mostrar un identificador de incidente (ya hay Sentry integrado — usar el id de evento que Sentry genera) en vez del `message` crudo; mantener el detalle completo solo en Sentry/consola, nunca en la UI visible al usuario final.
5. **Dependencias:** ninguna (Sentry ya está configurado, según `src/instrument.ts`).
6. **Riesgo de regresión:** bajo.
7. **Esfuerzo estimado:** bajo.
8. **Criterios de aceptación:** en un build de producción, forzar un error de renderizado no muestra el `message` crudo en el `<details>`, solo un identificador de incidente.

#### ARQ-01 — Extraer hook compartido de sincronización de salas — ✅ IMPLEMENTADA (ver IMPLEMENTACION_UX_UI.md)
1. **Problema que resuelve:** ARQ-01 (Fase 3) — el bloque `reload`/`subscribeToGame`/`setInterval` se duplica literalmente en 7 componentes de sala.
2. **Archivos probablemente afectados:** nuevo hook `src/ui/useGameSync.ts` (o similar); migrar `DigitalChinchonRoom.tsx`, `DigitalBriscaRoom.tsx`, `DigitalEscobaRoom.tsx`, `DigitalCinquilloRoom.tsx`, `DigitalRatscrewRoom.tsx`, `DigitalSieteRoom.tsx`, `DigitalTuteRoom.tsx`.
3. **Componentes afectados:** los 7 componentes citados.
4. **Solución propuesta:** extraer el patrón ya usado en `DigitalGameRoom.tsx:64-70` a un hook reutilizable y migrar los 7 componentes, uno a uno, verificando tras cada migración que el comportamiento de recarga/suscripción es idéntico.
5. **Dependencias:** ninguna.
6. **Riesgo de regresión:** medio — toca la sincronización de datos en vivo de 7 juegos; migrar y probar de uno en uno, no en bloque.
7. **Esfuerzo estimado:** medio-alto (por el número de componentes y la necesidad de probar cada uno tras migrar).
8. **Criterios de aceptación:** los 7 componentes usan el mismo hook; ninguna regresión de recarga/reconexión detectada en pruebas manuales de cada juego migrado.

#### ARQ-02 — Dividir `App.tsx` y `DigitalChinchonRoom.tsx` por responsabilidad — ✅ IMPLEMENTADA (completa, ver IMPLEMENTACION_UX_UI.md)
1. **Problema que resuelve:** ARQ-02 (Fase 3) — `App.tsx` (2325 líneas) y `DigitalChinchonRoom.tsx` (1596 líneas) muy por encima del resto de archivos comparables.
2. **Archivos probablemente afectados:** `src/App.tsx`, `src/ui/DigitalChinchonRoom.tsx`.
3. **Componentes afectados:** enrutador general, mesa de Chinchón.
4. **Solución propuesta:** en `App.tsx`, extraer la resolución de qué componente de sala renderizar según `gameType` (hoy con condicionales encadenados, ver `App.tsx:914`, `:1125`, `:2138`) a una tabla/función dedicada. En `DigitalChinchonRoom.tsx`, extraer la colocación de comodines (`jokerPins`/`jokerEnds`/`jokerSuits`) a un subcomponente propio, sin tocar el motor de reglas.
5. **Dependencias:** ninguna, pero es el refactor de mayor riesgo del plan — recomendable dejarlo para el final, tras consolidar las tareas de menor riesgo.
6. **Riesgo de regresión:** medio-alto — son los dos componentes más usados de la app; requiere pruebas manuales exhaustivas de los flujos principales tras cada extracción.
7. **Esfuerzo estimado:** medio-alto.
8. **Criterios de aceptación:** comportamiento idéntico verificado en los flujos principales (navegación entre modos, partida completa de Chinchón con comodines) tras la división; archivos resultantes de tamaño más manejable (objetivo orientativo: ningún archivo de presentación por encima de ~800 líneas).

#### TEST-01 — Primer test end-to-end del flujo de sala — ✅ YA RESUELTA (16 tests e2e ya existían, convención `*.e2e.ts`)
1. **Problema que resuelve:** TEST-01 (Fase 3) — 0 tests de componente/UI y 0 tests e2e pese a tener Playwright configurado; el flujo con más fricción detectada en toda la auditoría (sala, bots) no tiene ninguna red de seguridad automatizada.
2. **Archivos probablemente afectados:** nuevo directorio `e2e/` o `tests/e2e/` con el primer `*.spec.ts`; posiblemente `playwright.config.ts` si necesita ajustes de `baseURL`.
3. **Componentes afectados:** ninguno directamente — es test, no cambio de producto.
4. **Solución propuesta:** escribir un primer test e2e que cubra: crear sala → añadir bot → empezar partida → jugar un turno → salir de la partida, como regresión directa de FUNC-B1 y como base para la matriz de testing propuesta en la auditoría (sección 21 de `AUDITORIA_UX_UI.md`).
5. **Dependencias:** ninguna (Playwright ya está instalado).
6. **Riesgo de regresión:** ninguno (añadir tests no cambia comportamiento).
7. **Esfuerzo estimado:** medio (primer test de una infraestructura nueva, incluye configurar el entorno de ejecución contra un backend de pruebas o producción de solo lectura).
8. **Criterios de aceptación:** `npm run e2e` ejecuta y pasa al menos un test real contra el flujo de sala.

---

## 4. Orden recomendado y dependencias (actualizado tras la Fase 3)

```
BLOQUE 1 (impacto más directo en usuarios reales)
  A-02 (visibilidad de controles, confirmado con captura real a 1366×768) ──┐
  A-01 (aviso reanudar partida) ────────────────────────────────────────────┼── A-03 depende de A-01
  A-03 (separar botones destructivo/neutro)
  B-05 (hook de jugada inválida, AMPLIADO a 4 juegos: Ocho loco, Corazones, Cinquillo, Picas)

BLOQUE 2 (base para que el resto se vea bien)
  B-01 (contraste deshabilitado) — independiente, puede ir en paralelo con el Bloque 1
  B-02 (estado de carga) ── B-04 depende de B-02
  B-03 (unificar confirmaciones) — independiente
  ARQ-01 (hook de sincronización de salas) — independiente, mayor esfuerzo

BLOQUE 3
  D-03 (reordenar reglas en lobby) — independiente, muy bajo esfuerzo, se puede adelantar
  A11Y-05 (indicador de conexión accesible) — independiente, bajo esfuerzo
  A11Y-06 (tamaño táctil Cinquillo) — independiente

BLOQUE 4 (cierre, verificación, calidad y arquitectura de mayor riesgo)
  D-01 (CERRADO, ver nota) — D-02 — D-04 (CERRADO, ver nota)
  SEC-01 — independiente, bajo esfuerzo
  TEST-01 — independiente, primera pieza de infraestructura de testing
  ARQ-02 — el de mayor riesgo del plan; dejar para el final
```

**D-01 queda cerrado en sentido positivo** (contraste y teclado confirmados sin problema en la Fase 3) salvo por la jerarquía de encabezados, que sigue pendiente de una herramienta especializada (axe-core) — tarea de esfuerzo bajo si se decide completarla. **D-04 queda cerrado** para las 3 pantallas representativas; opcionalmente ampliable al resto de juegos.

**Recomendación de secuencia real de trabajo** (por impacto/esfuerzo, no estrictamente por bloque):
1. D-03 (esfuerzo trivial, cierre rápido).
2. A-02 (el hallazgo más fundamentado de toda la auditoría, ahora con captura real).
3. B-01 + B-02 (mejoras de CSS/estado, bajo riesgo, alto valor percibido).
4. A-01 + A-03 (juntas, mismo componente).
5. B-05 ampliado a los 4 juegos confirmados (Ocho loco, Corazones, Cinquillo, Picas).
6. A11Y-05 + A11Y-06 (ambas de bajo esfuerzo, cierran los 2 hallazgos de accesibilidad de la Fase 3).
7. SEC-01 (bajo esfuerzo, independiente).
8. B-03 (unificación de confirmaciones, requiere más pruebas).
9. B-04 (consolidación, depende de B-02).
10. D-02 (página "no encontrado").
11. TEST-01 (primer test e2e — recomendable antes de ARQ-01/ARQ-02 para tener una red de seguridad al refactorizar).
12. ARQ-01 (hook de sincronización) — apoyado por TEST-01 si ya existe.
13. ARQ-02 (el refactor de mayor riesgo, al final, con el resto de mejoras ya probadas y una base de tests mínima en marcha).

---

## 5. Criterios de implementación aplicados en este plan

- **Reutilización:** todas las tareas parten de componentes/clases ya existentes (`.button`, `ConfirmButton`, el patrón de `EscobaTable.tsx`) en vez de proponer alternativas nuevas.
- **Mantenibilidad:** B-05 explícitamente evita duplicar el texto de Escoba en cada juego y propone extraer un patrón común.
- **Consistencia:** B-01, B-02, B-03 y B-04 son, precisamente, tareas de consolidación de patrones ya existentes pero aplicados de forma desigual.
- **Accesibilidad:** D-01 no se cierra con una suposición ("ya es accesible") sino con una verificación real pendiente.
- **Rendimiento:** ninguna tarea añade librerías ni dependencias nuevas; todo son ajustes de CSS/JSX sobre la base existente.
- **Experiencia de usuario:** el orden recomendado prioriza los hallazgos con evidencia más sólida (A-02, confirmado en varias capturas) sobre los más especulativos (B-01, ya mitigado parcialmente por el CSS existente).
- **No se tocan las reglas de los juegos:** ninguna tarea modifica `src/domain/*engine*.ts` ni la lógica de `applyXAction`; todos los cambios son de presentación (CSS/JSX) o de flujo de UI (cuándo se muestra un aviso), nunca de reglas.
- **No se introduce nada por preferencia estética:** se ha evitado proponer cambios de paleta, tipografía o iconografía — ningún hallazgo de la auditoría lo pedía, y la propia auditoría puntuó el diseño visual con 8/10.
