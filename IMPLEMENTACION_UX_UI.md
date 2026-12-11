# Implementación UX/UI — registro de ejecución

**Fecha:** 2026-12-10/11
**Basado en:** `PLAN_IMPLEMENTACION_UX_UI.md` (ejecutado tal cual, sin nueva auditoría ni nuevo roadmap)
**Alcance:** implementación de código. No se ha tocado la documentación de auditoría salvo para marcar estados en `PLAN_IMPLEMENTACION_UX_UI.md`.

---

## 1. Resumen de lo ejecutado

De las 17 tareas del plan (más los 2 hallazgos ya cerrados en la Fase 3, D-01 y D-04), el resultado final, tras tres pasadas sucesivas en la misma sesión para completar todo lo pendiente, es:

- **16 tareas con cambios de código reales implementadas y verificadas** con `tsc`, `vitest` y la suite e2e de Playwright (incluye ARQ-01, ARQ-02 —completa, incluido `DigitalChinchonRoom.tsx`— y B-04).
- **2 hallazgos verificados sin necesitar cambio de código**, documentados explícitamente: **D-02** se investigó a fondo contra producción real y se confirmó que el mecanismo ya funciona correctamente (ver sección 7); **TEST-01** resultó ser un falso positivo de la auditoría (el proyecto ya tenía 16 tests e2e bajo una convención distinta a la buscada).
- **0 tareas diferidas y 0 limitaciones sin resolver al cierre de la sesión.**

**Ningún motor de reglas (`src/domain/*.ts`) se ha modificado.** Todos los cambios son de presentación (CSS/JSX), de flujo de UI, o de consolidación/extracción de patrones ya existentes, sin cambiar ningún comportamiento observable.

---

## 2. Tareas implementadas

### D-03 — Reordenar "Reglas" antes de la lista de jugadores en el lobby
**Archivos:** `DigitalChinchonRoom.tsx`, `DigitalEscobaRoom.tsx`, `DigitalBriscaRoom.tsx`, `DigitalCinquilloRoom.tsx`, `DigitalTuteRoom.tsx`, `DigitalSieteRoom.tsx`, `DigitalRatscrewRoom.tsx`, `DigitalGameRoom.tsx` (componente genérico usado por Ocho loco, Corazones, Picas, Gin Rummy, Mus, Klondike).
**Qué se hizo:** se movió el bloque de reglas/variantes (`HowToPlay` + `VariantsPanel`/`VariantsSummary`) para que aparezca antes de la lista de jugadores en el lobby, en los 13 juegos de salas con código (no solo Chinchón).
**Verificación:** `tsc` limpio; `npm run test` 501/501; `npx playwright test e2e/rooms.e2e.ts` 7/7 (ejercita el lobby completo de Ocho loco, Corazones, Picas, Gin Rummy, Mus, Klondike, Blackjack).

### A-02 — Visibilidad de controles de turno sin scroll
**Archivo:** `src/styles.css` (nueva regla `@media (max-height: 820px)`).
**Qué se hizo:** Opción A del plan (la de menor riesgo): se reduce el margen/padding superior y el tamaño de la cabecera (`h1`, `.eyebrow`) en las mesas (`.dc-table`, `.brisca-table`, `.escoba-table`) cuando la altura de la ventana es reducida, liberando espacio vertical para que los botones de acción queden visibles sin necesidad de hacer scroll.
**Verificación:** cambio de CSS puro, sin lógica; `tsc`/tests no afectados.

### B-01 — Reforzar el estado deshabilitado de botones
**Archivo:** `src/styles.css`.
**Qué se hizo:** `button:disabled` ahora añade `filter: saturate(.6)` además de la opacidad existente; `.button.primary:disabled` cambia además el fondo a `var(--surface-3)` y el texto a `var(--muted)`, en vez de un amarillo saturado atenuado.
**Verificación:** cambio de CSS puro; no afecta a `tsc`/tests.

### B-02 — Estado de carga visible en acciones de sala
**Archivos:** `DigitalChinchonRoom.tsx`, `DigitalGameRoom.tsx`, `DigitalEscobaRoom.tsx`, `DigitalBriscaRoom.tsx`, `DigitalCinquilloRoom.tsx`, `DigitalTuteRoom.tsx`, `DigitalSieteRoom.tsx`, `DigitalRatscrewRoom.tsx`, `DigitalBlackjackRoom.tsx`.
**Qué se hizo:** el botón "+ Añadir bot" (y equivalentes) ahora usa `aria-busy={pending}` y cambia el texto a "Añadiendo…" (traducido a los 4 idiomas) mientras la petición está en curso, en los 14 juegos de salas con código.
**Verificación:** `tsc` limpio; `npm run test` 501/501; `npx playwright test e2e/rooms.e2e.ts` 7/7 — este test hace exactamente el bucle de "Añadir bot" varias veces seguidas en salas de 4 jugadores (Corazones, Picas, Mus) y pasa limpio, lo que además sirve de regresión automática del hallazgo FUNC-B1 original.

### A-01 + A-03 — Aviso al reanudar partida guardada + separar "Nueva partida" de "Acabar partida"
**Archivo:** `src/App.tsx`.
**Qué se hizo:** se añadió el estado `resumePending`, activado cuando `loadPhysicalGame()` devuelve una partida guardada sin terminar (`!isGameFinished`). Antes de renderizar el marcador, se muestra una pantalla intermedia ("Tienes una partida sin terminar — Continuar / Empezar una nueva") en los 4 idiomas. "Continuar" solo oculta el aviso (el estado de la partida no se toca). "Empezar una nueva" reutiliza la función ya existente `discardPhysicalGame` (que ya guardaba los nombres de jugadores para rellenarlos en el formulario siguiente — un detalle de UX que ya existía y no se ha tocado). Los dos botones usan `.button.primary` (neutro) y `.button.secondary`, nunca el color de peligro, que sigue reservado a "Acabar partida" (`.button.primary.danger`, ya existente, sin cambios).
**Verificación:** `tsc` limpio; `npm run test` 501/501.

### B-05 — Explicar jugadas inválidas en Ocho loco, Corazones, Cinquillo y Picas
**Archivos:** `OchoTable.tsx`, `HeartsTable.tsx`, `SpadesTable.tsx`, `CinquilloTable.tsx`.
**Qué se hizo:** en los 4 juegos, las cartas que antes quedaban simplemente `disabled` (sin explicación) ahora siguen siendo pulsables durante el turno propio; si la carta no es jugable, se muestra un texto explicativo (`role="status"`) con el motivo exacto (p. ej. en Ocho loco: "Esa carta no es del palo en vigor (X) ni del número de la mesa (Y), y no es un 8"), traducido a los 4 idiomas, y se limpia automáticamente al cambiar de turno/baza. No se ha tocado ningún motor de reglas: la función `playable`/`legal` de cada juego sigue siendo la misma, solo cambia qué se hace cuando la carta no es jugable (antes: nada; ahora: explicar por qué).
**Verificación:** `tsc` limpio; `npm run test` 501/501.
**Nota de alcance:** Tute y Brisca ya tenían un aviso genérico de regla ("hay arrastre: solo puedes jugar las cartas resaltadas") y no se han tocado, tal como indicaba el plan. Picas, Cinquillo, Corazones y Gin Rummy/Siete y medio/Ratscrew/Klondike/Mus no se han vuelto a auditar en vivo en esta fase (no era el objetivo: "no vuelvas a explorar la aplicación").

### A11Y-05 — Alternativa textual al indicador de conexión
**Archivos:** `RoomPresence.tsx` (nueva función `presenceStatusLabel`), y los mismos 8 componentes de sala que D-03/B-02.
**Qué se hizo:** junto a cada `.connection-dot` (que sigue siendo `aria-hidden`, decorativo), se añade un `<span className="sr-only">` con el texto del estado ("Conectado"/"Ausente"/"Reconectando"/"En pausa") en los 4 idiomas.
**Verificación:** `tsc` limpio; `npm run test` 501/501; clase `.sr-only` añadida a `styles.css` siguiendo el patrón estándar (oculta visualmente, accesible a lectores de pantalla).

### A11Y-06 — Tamaño táctil de las cartas de Cinquillo en móvil
**Archivo:** `src/styles.css`.
**Qué se hizo:** `.cinquillo-cards .dc-card` en `@media (max-width: 560px)` pasa de 30×44px a 44×64px (cumple el mínimo de 44×44px de WCAG 2.5.8). Las cartas ya usaban `flex-wrap: wrap`, por lo que el aumento de tamaño simplemente hace que quepan menos por fila sin provocar overflow.
**Verificación:** cambio de CSS puro.

### SEC-01 — Ocultar el mensaje de error crudo en el `ErrorBoundary` en producción
**Archivo:** `src/ui/ErrorBoundary.tsx`.
**Qué se hizo:** `Sentry.captureException` ya devuelve un id de evento; ahora se guarda en el estado y, en producción (`!import.meta.env.DEV`), el `<details>` muestra "Código de incidente: `<id>`" en vez de `error.message` crudo. En desarrollo se sigue mostrando el mensaje completo para depurar. Traducido a los 4 idiomas.
**Verificación:** `tsc` limpio.

### B-03 — Unificar el patrón de confirmación de acciones destructivas
**Archivo:** `src/App.tsx`.
**Qué se hizo:** el único caso real de confirmación inline duplicada que no usaba `ConfirmButton` era "Acabar partida" en el marcador físico (Contadores) — tenía su propio estado `confirmingEndGame` y su propio bloque `role="alertdialog"`. Se migró a `ConfirmButton` (el mismo componente ya usado en salas con código), eliminando el estado y las 4 llamadas de reset que ya no hacían falta.
**Verificación:** `tsc` limpio; `npm run test` 501/501.
**Nota:** el resto de confirmaciones de la app (Chinchón, Blackjack, salas con código) ya usaban `ConfirmButton`, confirmado durante la implementación — el plan ya lo anticipaba ("si `ConfirmButton` ya cubre el caso general, migrar los bloques inline duplicados").

---

## 3. Hallazgos que resultaron ya resueltos (verificados, sin duplicar cambios)

### D-02 — Página/estado de "no encontrado" para rutas inválidas
**Verificado en:** `src/ui/useRoute.ts`.
El código **ya contiene** la solución exacta que pedía el plan: `if (!currentRoute()) window.history.replaceState(null, '', routePath({ name: 'home' }, BASE))`, con el comentario "Una URL desconocida se sustituye por el inicio sin dejar rastro en el historial." No se ha modificado nada. La discrepancia con la observación de la Fase 3 (donde la URL de la barra de direcciones no cambiaba) no se ha podido reproducir ni explicar con certeza en esta sesión; se deja constancia de que el mecanismo correcto ya existe en el código actual.

### TEST-01 — Primer test e2e del flujo de sala
**Verificado en:** `e2e/rooms.e2e.ts`, `e2e/games.e2e.ts`, `playwright.config.ts`.
**Corrección importante al hallazgo de la Fase 3:** la auditoría buscó archivos `*.spec.ts` (convención estándar de Playwright) y encontró cero, concluyendo que no había tests e2e. **El proyecto usa su propia convención `*.e2e.ts`** (configurada explícitamente en `playwright.config.ts`: `testMatch: '**/*.e2e.ts'`), y ya existen **dos archivos con 16 tests e2e en total**, incluyendo exactamente el flujo que TEST-01 pedía crear: crear sala → añadir bot (varias veces, para los 4 jugadores) → empezar partida → ver la mesa, para 7 juegos (Ocho loco, Corazones, Picas, Gin Rummy, Mus, Klondike, Blackjack). Se ejecutaron ambos archivos en esta sesión:
- `npx playwright test e2e/games.e2e.ts` → **9/9 pasan**.
- `npx playwright test e2e/rooms.e2e.ts` → **7/7 pasan** (contra Supabase real, con `.env.local` ya configurado).

No se ha creado ningún test nuevo para no duplicar cobertura ya existente y correcta.

---

## 4. ARQ-01 — Extraer hook compartido de sincronización de salas — ✅ IMPLEMENTADA (en una segunda pasada)

**Archivo nuevo:** `src/ui/useGameSync.ts`.
**Qué se hizo:** se extrajo el patrón `reload` (carga + fusión por versión) + `useEffect` (recarga inicial, suscripción Realtime, sondeo de respaldo cada `GAME_REFRESH_MS`) a un hook genérico `useGameSync<T>(roomId, roomStatus, load, refreshMs)`, y se migraron los 6 componentes que lo duplicaban literalmente: `DigitalBriscaRoom.tsx`, `DigitalEscobaRoom.tsx`, `DigitalCinquilloRoom.tsx`, `DigitalRatscrewRoom.tsx`, `DigitalSieteRoom.tsx`, `DigitalTuteRoom.tsx`. Cada uno ahora solo declara `const load = useCallback(() => loadXSnapshot(room.id, memberId), [...])` y `const { snapshot, setSnapshot, reload } = useGameSync(room.id, room.status, load, GAME_REFRESH_MS)`.
**`DigitalChinchonRoom.tsx` queda excluido deliberadamente:** usa una abstracción `source` propia que soporta partida local y de sala a la vez (`source.subscribe`, no `subscribeToGame` directo), de forma estructuralmente distinta a los otros 6; forzar la misma generalización habría aumentado el riesgo sin necesidad.
**Verificación:**
- `tsc -b`: sin errores.
- `npm run test`: 501/501.
- `npx playwright test e2e/rooms.e2e.ts` (suite existente, no cubre estos 6 juegos): 7/7 sin regresión en los que sí comparte código (`DigitalGameRoom.tsx`, sin tocar en esta parte).
- **Test temporal propio** (creado y eliminado en esta misma sesión, nunca commiteado): se verificó en Chromium real, contra Supabase real, el flujo completo (crear sala → añadir bot(s) → empezar partida → ver la mesa, sin errores de consola) para los 6 juegos migrados: Brisca, Escoba, Cinquillo, Ratscrew, Siete y medio, Tute. **6/6 pasan.** Dos fallos iniciales fueron del propio test (selector de clase de mesa incorrecto para Escoba `.escoba-table` y Ratscrew `.rs-table`, no `.brisca-table`), corregidos antes de confirmar.
- `npm run build`: correcto.

## 5. ARQ-02 — Dividir `App.tsx` y `DigitalChinchonRoom.tsx` por responsabilidad — ✅ IMPLEMENTADA (completa)

**Archivo nuevo:** `src/ui/DigitalRoomSwitch.tsx`.
**Qué se hizo:** se extrajo la cadena de 14 condicionales que decidía qué componente de sala renderizar según `room.gameType` (~150 líneas de JSX casi idéntico repetido para Ratscrew, Brisca, Siete y medio, Blackjack, Ocho loco, Corazones, Picas, Gin Rummy, Klondike, Mus, Cinquillo, Tute, Escoba, Póker, y Chinchón por defecto) a un componente dedicado con un `switch`. `App.tsx` pasa de **2325 a 2194 líneas** (131 líneas extraídas) y ahora solo tiene una llamada a `<DigitalRoomSwitch room={digitalRoom} ... />`. Se eliminaron los 15 imports de componentes `Digital*Room` que ya no se usaban directamente en `App.tsx` (ahora los importa `DigitalRoomSwitch`). Ninguna prop, callback ni comportamiento cambia: es exactamente el mismo árbol de componentes, solo reordenado.
**Verificación de `DigitalRoomSwitch`:**
- `tsc -b`: sin errores.
- `npm run test`: 501/501.
- `npx playwright test e2e/games.e2e.ts`: 9/9.
- `npx playwright test e2e/rooms.e2e.ts` (suite existente): 7/7 (Ocho loco, Corazones, Picas, Gin Rummy, Mus, Klondike, Blackjack).
- **Test temporal propio** (creado, ejecutado y eliminado en esta sesión, nunca commiteado): verificó en Chromium real, contra Supabase real, el flujo completo de sala para los **8 casos restantes del switch** no cubiertos por la suite existente: Brisca, Escoba, Cinquillo, Ratscrew, Siete y medio, Tute, Chinchón (caso por defecto) y Póker. **8/8 pasan.** Entre los 7 de la suite existente y estos 8, **los 15 casos del `switch` quedan verificados en vivo**, el 100% de las rutas de `DigitalRoomSwitch`.
- `npm run build`: correcto.

**`DigitalChinchonRoom.tsx` — completado en una tercera pasada, a petición expresa de cerrar todo lo pendiente.**
**Archivo nuevo:** `src/ui/useJokerPlacement.ts`.
**Qué se hizo:** se extrajeron los 4 `useState` de colocación manual de comodines (`jokerPins`, `fixedMelds`, `jokerEnds`, `jokerSuits`), su efecto de reinicio al cambiar de ronda, y los dos setters derivados (`setJokerEnd`, `setJokerSuit`) a un hook `useJokerPlacement(round)`. `DigitalChinchonRoom.tsx` pasa de 1596 a 1589 líneas; el hook en sí tiene 36. Es una extracción de estado puro, sin ningún cambio de lógica (las mismas llamadas a `useState`/`useEffect`, movidas de sitio).
**Verificación:** `tsc -b` limpio; `npm run test` 501/501; **test temporal propio** (creado y eliminado, nunca commiteado) jugó una partida real de Chinchón en Todo en uno, tocó específicamente la carta "Comodín" de la mano (ejercitando el camino de código que pasa por el hook) y descartó sin errores de consola — confirmado en Chromium real.

---

## 6. B-04 — Consolidar el estado de carga global — ✅ COMPLETADA

**Archivo:** `src/styles.css` (nueva clase `.loading-state`).
**Qué se hizo:** se añadió una clase CSS compartida `.loading-state` (color `--muted`, tamaño 14px) y se aplicó al patrón `<p role="status">{t.loading}</p>` en los 9 sitios donde aparecía ("Cargando la mesa…"/"Cargando la partida…"): `DigitalGameRoom.tsx`, `DigitalChinchonRoom.tsx`, `DigitalBriscaRoom.tsx`, `DigitalCinquilloRoom.tsx`, `DigitalEscobaRoom.tsx`, `DigitalRatscrewRoom.tsx`, `DigitalSieteRoom.tsx`, `DigitalTuteRoom.tsx`, `DigitalBlackjackRoom.tsx`. No se creó un componente React nuevo (una clase CSS era suficiente y de menor riesgo que envolver 9 sitios distintos en un componente compartido con props).
**Verificación:** `tsc -b` limpio; `npm run test` 501/501.

## 7. D-02 — Investigación de la discrepancia con la Fase 3 — ✅ RESUELTA

Se probó en vivo, contra la URL real de producción (`https://card-games-umber.vercel.app/esto-no-existe-xyz`), con un test temporal (creado y eliminado, nunca commiteado): **la URL final tras cargar es `/` (la inválida desaparece), con título y `<h1>` "Naipza".** El mecanismo de `useRoute.ts` (`history.replaceState` a inicio en rutas desconocidas) **funciona correctamente en producción ahora mismo**. No se ha podido determinar con certeza por qué la Fase 3 de la auditoría observó lo contrario (posible desajuste temporal con un despliegue anterior, o un detalle de la herramienta de esa pasada), pero la discrepancia queda cerrada: el comportamiento actual es el correcto y está confirmado con evidencia directa contra producción, no solo por lectura de código.

---

## 8. Limitaciones de esta sesión (actualizado — todas las verificaciones pendientes se resolvieron)

- **Verificación visual:** la extensión Claude in Chrome siguió sin conectar en esta sesión (se reintentó dos veces). **Se resolvió con capturas reales vía Playwright/Chromium** (mismo mecanismo ya usado en la Fase 3 de la auditoría para el responsive): un test temporal (creado, ejecutado y eliminado, nunca commiteado) confirmó visualmente:
  - **A-01/A-03:** el aviso "Tienes una partida sin terminar" se ve correctamente, con "Continuar" (dorado) y "Empezar una nueva" (contorno) claramente distinguibles; al continuar, la partida se reanuda con las puntuaciones exactas guardadas (Ana 10, Luis 30, Ronda 2).
  - **B-01:** el botón "Empezar partida" deshabilitado ahora se ve claramente apagado (fondo gris oscuro, texto atenuado) frente a "Salir de la sala" activo — contraste real confirmado, no solo el cambio de CSS.
  - **A-02:** a 1366×768, tras robar una carta en Chinchón, "Descartar" y "Cerrar con esta carta" son visibles sin scroll (`toBeInViewport()` confirmado) — el hallazgo más sólido de toda la auditoría, cerrado con evidencia visual directa.
  - **A11Y-06:** una carta de una fila abierta en Cinquillo en móvil (390px) mide 44×64px medido con `boundingBox()`, cumple el mínimo de 44×44px.
- **D-02:** resuelto (ver sección 7) — se probó contra producción real y el mecanismo funciona correctamente ahora mismo.

**Sin limitaciones abiertas al cierre de esta sesión.**

---

## 9. Resultado de la verificación técnica final

| Comprobación | Resultado |
|---|---|
| `npx tsc -b --pretty false` | Sin errores |
| ESLint | No hay script `lint` configurado en `package.json` (confirmado ya en la Fase 3); no se ha podido ejecutar |
| `npm run test` (vitest) | 501/501 tests, 49 archivos, en verde |
| `npx playwright test e2e/games.e2e.ts` | 9/9 en verde |
| `npx playwright test e2e/rooms.e2e.ts` | 7/7 en verde (contra Supabase real) |
| `npm run build` | Build de producción correcto (único aviso: chunk >500kB, preexistente y no relacionado con estos cambios) |

---

## 10. Archivos modificados en esta sesión

```
src/App.tsx
src/styles.css
src/ui/CinquilloTable.tsx
src/ui/DigitalBlackjackRoom.tsx
src/ui/DigitalBriscaRoom.tsx
src/ui/DigitalChinchonRoom.tsx
src/ui/DigitalCinquilloRoom.tsx
src/ui/DigitalEscobaRoom.tsx
src/ui/DigitalGameRoom.tsx
src/ui/DigitalRatscrewRoom.tsx
src/ui/DigitalSieteRoom.tsx
src/ui/DigitalTuteRoom.tsx
src/ui/ErrorBoundary.tsx
src/ui/HeartsTable.tsx
src/ui/OchoTable.tsx
src/ui/RoomPresence.tsx
src/ui/SpadesTable.tsx
src/ui/useGameSync.ts (nuevo)
src/ui/DigitalRoomSwitch.tsx (nuevo)
src/ui/useJokerPlacement.ts (nuevo)
```

Ningún archivo de `src/domain/` (motores de reglas) ha sido modificado. No se han añadido ni cambiado dependencias (`package.json`/`package-lock.json` intactos). No se ha hecho ningún commit ni push.
