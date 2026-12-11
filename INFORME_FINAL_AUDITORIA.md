# Informe final de auditoría — Naipza (Beraun Fantasy)

**Fecha:** 2026-12-10
**Fases incorporadas:** 1 (UX/UI general), 2 (cobertura de juegos + investigación técnica del P1), 3 (auditoría 360º: cobertura total, responsive real, accesibilidad, técnico, seguridad, testing)
**Documentos relacionados:** `AUDITORIA_UX_UI.md` (detalle completo de las 3 fases), `COBERTURA_AUDITORIA.md` (matriz de cobertura), `PLAN_IMPLEMENTACION_UX_UI.md` (roadmap técnico)

---

## 1. Resumen ejecutivo

Naipza es un producto notablemente más cuidado que la media de un proyecto de este tamaño: sistema de diseño coherente y ya tokenizado, validaciones claras, confirmaciones antes de acciones destructivas, soporte multi-idioma, ajustes de accesibilidad poco habituales (alto contraste, modo daltonismo, cartas grandes) y — tras esta auditoría de 360º — **autorización server-side correcta, contraste de color conforme a WCAG AAA en la mayoría de combinaciones, navegación por teclado completa incluso en la interacción más compleja (combinar cartas en Chinchón), y cero overflow horizontal en los 6 tamaños de pantalla de referencia**.

Los tres hallazgos de mayor prioridad tras las tres fases son, en orden de solidez de evidencia:
1. **UX-A3** — botones de acción de turno fuera de la vista inicial en portátiles (confirmado ahora con captura real a 1366×768, no solo navegación manual).
2. **UX-D1** (amplía UX-C1) — 4 de 15 juegos (Ocho loco, Corazones, Cinquillo, Picas por extensión) no explican por qué una carta no es jugable, mientras otros 4 (Escoba, Gin Rummy, Siete y medio, Ratscrew) lo hacen muy bien.
3. **UX-A1** — el marcador físico retoma partidas guardadas sin avisar ni ofrecer "nueva partida" de forma clara.

**No se ha encontrado ningún hallazgo P0 (crítico)** en ninguna de las tres fases. El hallazgo que más cambió de clasificación durante la auditoría fue **FUNC-B1** ("Añadir bot" no funciona al primer clic), investigado a fondo en la Fase 2 con medición de red real y **descartado como fallo funcional** — era un artefacto de metodología de la propia auditoría, no un defecto del producto.

---

## 2. Estado global del producto

| Dimensión | Estado |
|---|---|
| Funcionalidad de los 15 juegos | Sólida — los 15 motores probados en vivo arrancan, reparten y resuelven turnos correctamente; sin errores de consola detectados |
| Diseño visual | Consistente y deliberado; las diferencias entre mesas (Ratscrew/Póker vs. el resto) están justificadas por las reglas, no son descuidos |
| Accesibilidad | Mejor de lo esperado tras verificación real: contraste y teclado cerrados en positivo; 2 huecos puntuales confirmados (indicador de conexión, tamaño de carta en Cinquillo móvil) |
| Responsive | Confirmado sin overflow horizontal en 6 tamaños; único problema real es de altura (UX-A3), ya conocido |
| Seguridad | Sin hallazgos de severidad media/alta; autorización verificada correctamente en servidor |
| Testing | Hueco real y confirmado: 0 tests de UI/e2e pese a tener Playwright instalado; toda la cobertura (501 tests) es de reglas de dominio |
| Arquitectura | Sana en general; duplicación de un patrón de sincronización en 7 componentes y 2 archivos muy grandes (`App.tsx`, `DigitalChinchonRoom.tsx`) como únicas observaciones de mantenibilidad |

---

## 3. Puntuaciones (Fase 1, mantenidas; ver AUDITORIA_UX_UI.md sección 2 para el detalle original)

| Categoría | Puntuación Fase 1 | Ajuste tras Fases 2-3 |
|---|---|---|
| Usabilidad | 7/10 | Se mantiene — UX-D1 confirma que el patrón de feedback de jugada inválida es desigual en más juegos de lo que se sabía en la Fase 1, pero también aparecieron 4 ejemplos positivos nuevos que no se conocían |
| Navegación | 8/10 | Se mantiene |
| Arquitectura de información | 8/10 | Se mantiene |
| Diseño visual | 8/10 | Se mantiene; T2 (Fase 3) confirma que las excepciones visuales (Ratscrew, Póker) están justificadas, no son descuidos |
| Consistencia de componentes | 7/10 | Se mantiene |
| Responsive design | 7/10 → **8/10** | Sube: confirmado visualmente sin overflow en 6 tamaños, el único problema (altura) ya estaba documentado |
| Accesibilidad | 7/10 → **8/10** | Sube: contraste y teclado confirmados sin problema; baja ligeramente por los 2 hallazgos nuevos puntuales |
| Feedback e interacciones | 7/10 | Se mantiene |
| Calidad funcional | 7/10 → **8/10** | Sube: FUNC-B1 descartado como bug tras investigación; 15/15 juegos funcionan en las pruebas realizadas |
| Experiencia global | 7.5/10 → **8/10** | Sube ligeramente por el conjunto de confirmaciones positivas de las Fases 2-3 |

---

## 4. Hallazgos críticos

**Ninguno.** No se ha encontrado ningún hallazgo P0 en las tres fases de auditoría.

---

## 5. Problemas UX

| ID | Prioridad | Resumen |
|---|---|---|
| UX-A1 | P2 | Marcador físico retoma partida guardada sin aviso ni "nueva partida" clara |
| UX-A3 | P2 | Botones de acción de turno fuera de vista en portátiles (confirmado con captura real a 1366×768) |
| UX-D1 (amplía UX-C1) | P2 | 4 juegos sin explicación de jugada inválida (Ocho loco, Corazones, Cinquillo, Picas) |
| UX-C2 | P3 | Rutas inválidas no cambian la URL ni muestran "no encontrado" |

---

## 6. Problemas UI

| ID | Prioridad | Resumen |
|---|---|---|
| UX-A2 | P2 | Botón "Empezar partida" deshabilitado con contraste insuficiente (ya tiene `opacity:.55`, pero no se percibe con claridad) |
| A11Y-NEW-2 | P3 | Cartas de Cinquillo en móvil por debajo del tamaño táctil mínimo (30×44px vs. 44×44px) |

---

## 7. Problemas funcionales

**Ninguno confirmado tras la investigación de la Fase 2.** FUNC-B1 (añadir bot) se investigó a fondo con medición de red real y **se descarta como fallo funcional** — un único clic añade el bot correctamente en todas las repeticiones controladas; el hallazgo original de la Fase 1 fue un artefacto de no esperar la resolución de una operación async real (sesión de invitado + llamada RPC). Se mantiene como mejora menor de feedback de carga visual (P3).

---

## 8. Problemas técnicos (arquitectura y mantenibilidad)

| ID | Prioridad | Resumen |
|---|---|---|
| ARQ-01 | P3 | Patrón de sincronización (polling + Realtime) duplicado literalmente en 7 componentes de sala |
| ARQ-02 | P3 | `App.tsx` (2325 líneas) y `DigitalChinchonRoom.tsx` (1596 líneas) muy por encima del resto en tamaño |
| TEST-01 | P2 | 0 tests de componente/UI y 0 tests e2e, pese a Playwright configurado |
| — | — | CSS: mismo breakpoint (560px) repetido ~6 veces con valores distintos por juego — oportunidad de mantenibilidad, no un defecto |

---

## 9. Accesibilidad (WCAG 2.2 AA)

**Cerrado en sentido positivo:**
- Contraste de color: 8 combinaciones calculadas con la fórmula WCAG real, todas ≥ AA, 5/8 ≥ AAA.
- Navegación por teclado: arranque de partida y combinación de cartas en Chinchón 100% operables sin ratón.

**Hallazgos nuevos confirmados:**
- A11Y-NEW-1 (P2): indicador de conexión (`.connection-dot`) comunica el estado solo por color y está oculto a lectores de pantalla.
- A11Y-NEW-2 (P3): cartas de Cinquillo en móvil por debajo del tamaño táctil mínimo.

**No verificable con las herramientas de esta sesión (no es un problema, es un límite de herramienta):**
- Jerarquía exacta de niveles de encabezado (h1-h6).
- Prueba con lector de pantalla real (NVDA/VoiceOver).

---

## 10. Responsive

**Confirmado visualmente (Fase 3, resolviendo la limitación de la Fase 1):** 0 casos de overflow horizontal en 18 combinaciones (6 tamaños × 3 pantallas representativas: inicio, lobby, mesa de Chinchón). Único problema real confirmado con captura directa: **UX-A3**, de altura (no de ancho), a 1366×768 y previsiblemente 1024×768.

**Pendiente:** no se repitió la verificación visual para los 14 juegos/secciones restantes (se extrapola razonablemente por compartir el mismo sistema de CSS, sin confirmación uno a uno).

---

## 11. Seguridad

**Sin hallazgos de severidad media o alta.** Autorización verificada correctamente en servidor (un jugador no puede suplantar a otro ni al anfitrión); claves de servicio nunca expuestas al cliente; 0 vulnerabilidades en dependencias de producción. Único hallazgo nuevo: SEC-01 (P3), `error.message` crudo visible en un desplegable del `ErrorBoundary` — severidad baja, no explotable más allá de lo que ya revela la consola del navegador.

---

## 12. Comparativa entre los 15 juegos

El patrón visual de mesa (paneles de jugador arriba, zona de juego central, "Tus cartas" abajo, acción de salir al final) es consistente en **12 de los 15 juegos** (todos salvo Ratscrew y Póker, que rompen el patrón de forma justificada por sus reglas: reflejos y fichas/apuestas respectivamente — T2, Fase 3).

El feedback ante una jugada inválida o arriesgada es el eje de comparación más revelador de toda la auditoría:
- **Mejor que la media:** Escoba (explica el motivo exacto), Gin Rummy (previsualiza el resultado antes de confirmar), Siete y medio (calcula la probabilidad de pasarse en vivo), Egyptian Ratscrew (explica el motivo de un golpe fallido).
- **Peor que la media:** Ocho loco, Corazones, Cinquillo, Picas (cartas deshabilitadas sin ningún texto).
- **Patrón intermedio:** Tute y Brisca (aviso genérico de regla, no por carta concreta).
- **No aplica igual:** Klondike (ya tiene un patrón de selección+confirmación propio y bueno), Mus (juego de apuestas, no de restricción de palo).

El sorteo inicial (`StartDrawReveal`) y el patrón de confirmación antes de acciones destructivas son componentes compartidos genuinos y bien aprovechados, confirmados ahora en más juegos de los documentados en la Fase 1 (incluido Póker).

---

## 13. Oportunidades de arquitectura

1. Extraer un hook compartido para el patrón de sincronización duplicado en 7 componentes de sala (ARQ-01).
2. Dividir `App.tsx` y `DigitalChinchonRoom.tsx` por responsabilidad, sin cambiar comportamiento (ARQ-02).
3. Extraer el patrón de feedback de jugada inválida/arriesgada a un hook compartido, inspirado en los tres mejores ejemplos encontrados (Escoba, Gin Rummy, Siete y medio), no solo en Escoba (amplía B-05 del plan).
4. Introducir la primera capa de tests de componente/e2e, empezando por el flujo de sala (crear/añadir bot/expulsar/empezar), que es precisamente donde se concentró la mayor fricción detectada en toda la auditoría (TEST-01).
5. Consolidar el breakpoint `560px` repetido en `styles.css` en una variable compartida, manteniendo los valores numéricos distintos por juego donde las reglas lo justifiquen.

---

## 14. Top 20 de mejoras prioritarias (todas las fases, consolidado)

1. UX-A3 — botones de acción de turno visibles sin scroll (confirmado con captura real).
2. UX-D1/UX-C1 — explicar jugadas inválidas en Ocho loco, Corazones, Cinquillo, Picas (inspirado en Escoba/Gin Rummy/Siete y medio).
3. UX-A1 — aviso explícito Continuar/Nueva partida en el marcador físico.
4. A11Y-NEW-1 — alternativa textual al indicador de conexión por color.
5. UX-A2 — reforzar el contraste del estado deshabilitado de botones.
6. TEST-01 — primer test e2e del flujo de sala (crear/añadir bot/expulsar/empezar).
7. FUNC-B1 (re-clasificado) — estado de carga visible en acciones de sala para redes lentas reales.
8. ARQ-01 — hook compartido de sincronización de salas (elimina duplicación en 7 componentes).
9. A11Y-NEW-2 — revisar tamaño táctil de cartas de Cinquillo en móvil.
10. UX-C2 — página/estado de "no encontrado" para rutas inválidas.
11. SEC-01 — ocultar el mensaje crudo de error en el `ErrorBoundary` en producción.
12. Reordenar "Reglas" antes de la lista de jugadores en el lobby de sala.
13. ARQ-02 — dividir `App.tsx` y `DigitalChinchonRoom.tsx` por responsabilidad.
14. Consolidar el breakpoint `560px` repetido en `styles.css`.
15. Confirmar "Salir de la partida" con su diálogo en Picas, Cinquillo, Gin Rummy, Ratscrew, Mus y Póker (no verificado explícitamente, aunque se asume por patrón).
16. Verificar el modo "Salas con código" y "Contadores" para los 9 juegos nuevos (solo se probó "Todo en uno").
17. Ampliar la matriz de testing a componentes/UI más allá de las reglas de dominio.
18. Verificar jerarquía exacta de encabezados con una herramienta especializada (axe-core).
19. Completar partidas hasta victoria/derrota en los 13 juegos donde solo se verificó el inicio/desarrollo.
20. Medir el impacto real (no solo sospechado) de la posible duplicación de peticiones de red por polling + Realtime combinados.

---

## 15. Roadmap definitivo de implementación

El roadmap técnico completo, con fichas de 8 campos por tarea (archivos, componentes, solución, dependencias, riesgo, esfuerzo, criterios de aceptación), vive en **`PLAN_IMPLEMENTACION_UX_UI.md`**, actualizado en esta misma sesión para incorporar las tareas nuevas de la Fase 3 (B-05 ampliado, A11Y-05, A11Y-06, SEC-01, ARQ-01, ARQ-02, TEST-01). El orden recomendado de alto nivel es:

1. **Bloque 1 (correcciones funcionales y UX prioritarias):** UX-A3, UX-D1/UX-C1 (ampliado), UX-A1.
2. **Bloque 2 (sistema de diseño y componentes compartidos):** UX-A2, FUNC-B1 (feedback de carga), ARQ-01 (hook de sincronización).
3. **Bloque 3 (mejoras visuales específicas):** reordenar reglas en lobby, A11Y-NEW-1, A11Y-NEW-2.
4. **Bloque 4 (refinamiento, accesibilidad, responsive, calidad):** UX-C2, SEC-01, TEST-01 (primer test e2e), ARQ-02, verificación de jerarquía de encabezados.

Ningún hallazgo de ninguna fase requiere tocar los motores de reglas de los juegos (`src/domain/*.ts`); todos los cambios propuestos son de presentación (CSS/JSX), de flujo de UI, de testing, o de refactor de mantenibilidad sin cambio de comportamiento observable.
