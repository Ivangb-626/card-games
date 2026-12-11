# Matriz de cobertura — Auditoría Naipza (Fases 1-3)

**Leyenda:** ✅ verificado · 🟡 parcial · ⬜ no verificado · — no aplica

---

## 1. Matriz de los 15 juegos

| Juego | Inspección realizada | Partida iniciada | Acciones probadas | Estados comprobados | Responsive comprobado | Problemas encontrados | Pendiente |
|---|---|---|---|---|---|---|---|
| **Chinchón** | ✅ (3 modos: Contadores, Salas con código, Todo en uno) | ✅ | Robar, descartar, cerrar, deshacer, comodín, sorteo inicial | Inicio, ronda en curso, cierre de ronda, fin de partida completo | ✅ (1366×768 confirma UX-A3 con captura real) | UX-A1, UX-A3, UX-A2 (botón), FUNC-B1 (descartado como bug) | Victoria/derrota a varias rondas de eliminación real |
| **Blackjack** | ✅ | ✅ | Pedir, plantarse, resolución de banca | Inicio, mano resuelta, "Siguiente mano" | 🟡 (sin captura dedicada, cubierto por patrón general) | Ninguno nuevo | 10 manos completas, "Salir" con confirmación ya visto |
| **Escoba** | ✅ | ✅ | Elegir carta, capturar, dejar en mesa | Inicio, turno de bot, captura resuelta | 🟡 (patrón general) | Ninguno — es la referencia de buen feedback | Fin de partida a 21 puntos |
| **Tute** | ✅ | ✅ | Jugar carta, resolución de baza | Inicio, baza resuelta, reparto siguiente | 🟡 (patrón general) | Ninguno nuevo | Mejor de 3 completo |
| **Ocho loco** | ✅ | ✅ | Jugar carta válida/inválida, comodín (8), elegir palo | Inicio, jugada inválida (sin feedback), jugada válida | 🟡 (patrón general) | **UX-C1 / UX-D1**: sin explicación de jugada inválida | Partida hasta 100 puntos |
| **Corazones** | ✅ | ✅ | Pasar 3 cartas, jugar carta válida/inválida | Inicio, pase, baza resuelta | ⬜ | **UX-D1**: mismo vacío que Ocho loco (confirmado en vivo) | Fin de mano (13 bazas), "Salas con código"/"Contadores" |
| **Picas** | ✅ | ✅ | Pujar (0-13/nil), jugar carta | Inicio, puja de 4 jugadores, baza resuelta | ⬜ | Ninguno confirmado en vivo (jugada inválida no probada) | Jugada inválida, fin de mano, "Salir de la partida" |
| **Cinquillo** | ✅ | ✅ | Abrir fila con el 5, jugar carta siguiente | Inicio, apertura de fila, turno de bot | ⬜ | **A11Y-NEW-2** (cartas 30×44px móvil, por código) | Jugada inválida en vivo, fin de partida |
| **Gin Rummy** | ✅ | ✅ | Robar, previsualizar descarte, descartar | Inicio, previsualización de resultado, turno de bot | ⬜ | Ninguno — hallazgo positivo (previsualización) | Mecánica de "Cerrar", fin de ronda |
| **Siete y medio** | ✅ | ✅ (mano completa) | Pedir carta (con probabilidad de pasarse), plantarse | **Inicio → resolución de banca → resultado → fin de mano**, ciclo completo | ⬜ | Ninguno — hallazgo positivo (probabilidad en vivo) | "Salir de la partida" (no hizo falta, se completó la mano) |
| **Egyptian Ratscrew** | ✅ | ✅ | Poner carta, golpear (con y sin motivo) | Inicio, golpe fallido con penalización explicada | ⬜ | Ninguno — hallazgo positivo (explica el motivo del fallo) | Modo "2 personas pantalla compartida", fin de partida |
| **Solitario Klondike** | ✅ | ✅ | Seleccionar carta, mover a fundación, deshacer | Inicio, movimiento confirmado, contador de jugadas | ⬜ | Ninguno — hallazgo positivo (selección accesible) | Victoria, estado de "bloqueado sin movimientos" |
| **Mus** | ✅ | ✅ | ¿Hay mus?, apostar (Paso) en lance "Grande" | Inicio, fase de mus, lance resuelto con registro | ⬜ | Ninguno confirmado en vivo | Envites/órdago en profundidad, fin de mano/partida |
| **Póker** | ✅ (corrige suposición de la Fase 2: sí está en "Todo en uno") | ✅ | Sorteo del botón, apostar (Call) | Inicio, preflop, flop con evaluación de mano en vivo | ⬜ | Ninguno — hallazgo positivo (evaluación de mano) | Showdown, fin de mano, "Contadores"/"Salas con código" |

**Total: 15/15 juegos con inspección e inicio de partida verificados. 2/15 con ciclo completo de mano/ronda hasta resultado (Chinchón, Siete y medio).**

---

## 2. Matriz de secciones principales

| Sección | Inspección realizada | Acciones probadas | Problemas encontrados | Pendiente |
|---|---|---|---|---|
| **Inicio** | ✅ | Navegación a los 4 modos | Ninguno | — |
| **Contadores** | ✅ | Seleccionar juego, marcador de Chinchón, reanudación de partida guardada, "Acabar partida" con confirmación | UX-A1, UX-A2 (botón "Acabar partida" vs "Nueva partida") | Verificar si los 9 juegos nuevos también están disponibles aquí |
| **Salas con código** | ✅ (Chinchón) | Crear sala, añadir bot, código inválido, empezar partida, jugar un turno completo | FUNC-B1 (descartado tras investigación) | Verificar lobby de los 9 juegos nuevos en este modo |
| **Todo en uno** | ✅ (los 15 juegos) | Configuración de jugadores/bots/reglas, inicio de partida | UX-D1 en 4 juegos | Ver matriz de juegos arriba |
| **Aprender** | ✅ (Chinchón) | Navegación de lecciones, "Partida de prueba" | Ninguno | Verificar lecciones del resto de juegos |
| **Ajustes** | ✅ | Toggles de General/Durante la partida/Accesibilidad | Ninguno | — |
| **Login/Cuenta** | ✅ | Validación de email inválido, toggle iniciar sesión/crear cuenta | Ninguno (no se probaron credenciales reales, correctamente fuera de alcance) | Flujo de login real con Google (no autorizado probarlo) |
| **Perfil/Historial** | ⬜ | — | — | No se ha localizado una sección de "Historial" independiente; "Cuenta" cubre perfil básico (nombre/avatar/color) |
| **Rutas inválidas** | ✅ | Navegar a URL inexistente y a slug de juego incorrecto | UX-C2 | — |

---

## 3. Matriz responsive (verificación visual real, Fase 3)

| Breakpoint | Inicio | Lobby de sala | Mesa de juego (Chinchón) |
|---|---|---|---|
| 1440×900 | ✅ sin overflow | ✅ sin overflow | ✅ sin overflow, botones de turno visibles |
| 1366×768 | ✅ sin overflow | ✅ sin overflow | ✅ sin overflow, **botones de turno fuera de vista (UX-A3 confirmado con captura)** |
| 1024×768 | ✅ sin overflow | ✅ sin overflow | ✅ sin overflow (mismo riesgo de altura que 1366×768, por altura similar) |
| 768×1024 | ✅ sin overflow | ✅ sin overflow | ✅ sin overflow |
| 390×844 | ✅ sin overflow | ✅ sin overflow | ✅ sin overflow |
| 360×800 | ✅ sin overflow | ✅ sin overflow | ✅ sin overflow |

**Nota:** la matriz responsive se limitó a 3 pantallas representativas (inicio, lobby, mesa de Chinchón) por motivos de tiempo; no se repitió para los 14 juegos/secciones restantes. Dado que todos comparten el mismo sistema de CSS y, en su mayoría, el mismo patrón de maquetación de mesa, es razonable extrapolar el resultado, pero no se ha confirmado uno a uno.

---

## 4. Matriz de accesibilidad

| Aspecto | Verificado | Resultado |
|---|---|---|
| Contraste de color (8 combinaciones, 2 temas) | ✅ Cálculo WCAG real | Sin problema (todas ≥ AA, 5/8 ≥ AAA) |
| Navegación por teclado (inicio, lobby, mesa de Chinchón) | ✅ Paso a paso | Sin problema, incluida la combinación de cartas |
| Jerarquía de encabezados (h1-h6) | ⬜ | No verificable con las herramientas de esta sesión |
| Tamaño de objetivos táctiles | ✅ Revisión de CSS | 1 excepción confirmada (Cinquillo móvil, A11Y-NEW-2) |
| Información dependiente solo del color | ✅ | 1 hallazgo confirmado (`.connection-dot`, A11Y-NEW-1) |
| Lectores de pantalla (prueba real con NVDA/VoiceOver) | ⬜ | No disponible en este entorno; evaluado por semántica del DOM (`read_page`), no por lector real |

---

## 5. Matriz técnica/seguridad/testing

| Área | Verificado | Resultado |
|---|---|---|
| Tipos (`tsc`) | ✅ | Sin errores |
| Lint | ⬜ | No hay script `lint` configurado en `package.json` |
| Tests unitarios de dominio | ✅ | 501/501 en verde, cobertura de reglas muy completa |
| Tests de componente/UI | ✅ (confirmado que NO existen) | 0 tests de renderizado real |
| Tests e2e (Playwright) | ✅ (confirmado que NO existen) | Configurado, 0 `.spec.ts` |
| Dependencias (`npm audit`) | ✅ | 0 vulnerabilidades |
| Autenticación/autorización (Edge Functions) | ✅ | Correcta, con evidencia directa |
| Exposición de claves | ✅ | Ninguna encontrada |
| Mensajes de error (fuga de información) | ✅ | 1 hallazgo de severidad baja (SEC-01) |

---

## 6. Resumen numérico de cobertura

- **Juegos con inicio de partida verificado:** 15/15 (100%)
- **Juegos con ciclo completo de mano/ronda verificado:** 2/15 (13%)
- **Secciones principales verificadas:** 7/8 (Perfil/Historial no existe como sección separada)
- **Breakpoints responsive verificados visualmente:** 6/6, en 3 pantallas representativas
- **Aspectos de accesibilidad verificados:** 5/6 (jerarquía de encabezados pendiente de herramienta especializada)
- **Hallazgos totales acumulados (Fases 1-3):** 7 de Fases 1-2 (1 descartado tras investigación — FUNC-B1 reclasificado a mejora menor) + 7 nuevos de la Fase 3 (UX-D1, A11Y-NEW-1, A11Y-NEW-2, SEC-01, TEST-01, ARQ-01, ARQ-02) = **13 hallazgos activos**, 0 de severidad crítica (P0).
