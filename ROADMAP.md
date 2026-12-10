# Hoja de ruta

## Fase 0 — Confirmación y preparación

Objetivo: cerrar decisiones bloqueantes y dejar criterios implementables.

- Revisar las decisiones confirmadas y separar las pendientes.
- Acordar variantes configurables y casos límite de chinchón.
- Preparar el stack seleccionado: React, TypeScript, Vite/PWA y Supabase.
- Definir reglas mínimas de sala, turno, ronda y desconexión.

Resultado verificable: documentos técnicos aprobados y una lista corta de tareas de construcción.

## Fase 1 — Fundación visual y experiencia

Objetivo: validar navegación y componentes antes de integrar complejidad.

- Crear una shell responsive.
- Diseñar estados de lobby, mesa, ronda, confirmación y error.
- Construir la representación básica de cartas española y americana.
- Crear una galería interna de barajas y variantes visuales.
- Definir interacción táctil, teclado y estados accesibles.

Resultado verificable: flujos principales navegables en móvil y escritorio con datos de demostración.

## Fase 2 — Modo físico con chinchón

Objetivo: ayudar a gestionar una partida real sin asumir que el usuario no puede actuar manualmente.

- Crear configuración de jugadores y baraja.
- Implementar asignación de turnos.
- Implementar registro de puntos por ronda.
- Añadir confirmación y deshacer por ronda.
- Implementar cierre por combinación completa o máximo de 5 puntos.
- Implementar bonificaciones y contabilización de puntos restantes.
- Implementar fin de partida y reenganche a 100 puntos.
- Guardar persistencia local de partida y jugador.
- Preparar PWA para uso offline.
- Mantener las reglas seleccionadas en una vista clara.

Resultado verificable: completar varias rondas offline, corregir una jugada y aplicar cierres y bonificaciones configurables.

## Fase 3 — Motores de juego iniciales

Objetivo: cubrir primero las reglas básicas de chinchón y preparar Texas Hold'em sin ampliar prematuramente las variantes.

- Extraer modelos comunes de partida, ronda y turno.
- Implementar y validar el motor de chinchón acordado.
- Preparar el motor extensible de variantes.
- Implementar el póker Texas Hold'em No Limit sobre un motor compartido, en este orden: motor de apuestas con tests, mesa física offline en un dispositivo, póker digital en una sala por código con reparto y resolución automática y, por último, sala física online con un móvil por jugador (ver `TASKS.md`, «Póker»).
- Mantener fuera de alcance inicial torneos, recompensas y variantes de Texas Hold'em.
- Diferenciar claramente reglas confirmadas de extensiones futuras.

Resultado verificable: pruebas de reglas para casos normales, empates y errores controlados.

## Fase 4 — Partida digital privada

Objetivo: permitir sesiones privadas invitadas con continuidad.

- Crear sala privada.
- Implementar código corto y enlace compartible con validez de 24 horas.
- Permitir unir invitados.
- Sincronizar estado básico de mesa y turnos.
- Gestionar desconexión, pausa indefinida tras 30 segundos, control temporal del anfitrión y expulsión.
- Impedir entradas no invitadas.
- Persistir eventos y checkpoints en Supabase Postgres.
- Sincronizar salas mediante Supabase Realtime y restringir acceso con RLS.

Resultado verificable: dos o más jugadores pueden jugar y restaurar su asiento tras una desconexión.

## Fase 5 — Pulido y estabilidad

Objetivo: preparar el MVP para uso real controlado.

- Revisar responsive y accesibilidad.
- Mejorar estados de carga, error y reconexión.
- Verificar recuperación ante cierre o pérdida de conexión.
- Ejecutar pruebas de integración y aceptación.
- Documentar operación y limitaciones conocidas.

Resultado verificable: recorrido completo sin datos de prueba ni errores visibles en los flujos principales.

## Plan de las ideas aprobadas (2026-12-07)

Estado a 2026-12-09: hechas las fases 6 a 26; todos los juegos previstos están hechos.

Orden acordado con el usuario para llevar a la aplicación las ideas de `TASKS.md`. Antes de implementar cada fase se pregunta al usuario por los detalles. Las marcadas con ⚠️ cambian una decisión confirmada y se reflejarán en `AGENTS.md` y `PROJECT_CONTEXT.md` antes de empezarlas.

- **Fase 6 — Base común:** entidades comunes de partida, ronda y turno; interfaz común de motor (refactorización sin cambios visibles); limpieza automática de las salas caducadas. **Hecha.**
- **Fase 7 — Variantes configurables:** opciones combinables al crear la partida, con las reglas actuales por defecto, en todos los modos donde apliquen. Incluye variantes del póker (decisión del 2026-12-07). Detalle y subfases en `TASKS.md`. **Hecha.**
- **Fase 8 — Cada juego en los tres modos:** revisar qué combinaciones de juego y modo faltan y completarlas (Egyptian Ratscrew no va en Contadores). **Hecha:** ya estaban todas.
- **Fase 9 — Salas y social:** revancha en todos los juegos y modos, QR de invitación, reacciones predefinidas y compartir el resultado como imagen. **Hecha.**
- **Fase 10 — Experiencia en partida:** avisos de turno o vibración, pantalla siempre encendida, sonidos, dificultad de los bots, sorteo del repartidor y ⚠️ temporizador de turno. **Hecha.**
- **Fase 11 — Accesibilidad, idiomas y Contadores:** cartas grandes, alto contraste, modo para daltonismo, italiano, euskera y contador genérico de puntos. **Hecha** (italiano y euskera pendientes de revisión nativa).
- **Fase 12 — ⚠️ Modo «Aprender»:** tutorial interactivo, práctica con pistas y galería de cartas. **Hecha** (decisiones del 2026-12-08: los tres juegos, lecciones guiadas en mesa y luego partida de prueba, pista a petición y progreso solo en el dispositivo).
- **Fase 13 — Verificación manual:** móvil, tablet, teclado, lector de pantalla, contraste, aceptación del MVP, recuperación y limitaciones conocidas. **Hecha** (informe y limitaciones en `docs/VERIFICACION.md`; quedan pendientes las salas con varias personas, un lector de pantalla real y dispositivos reales).
- **Fases 14 y siguientes — Juegos nuevos, uno por fase:** Brisca (**hecha**, Fase 14), Escoba del 15 (**hecha**, Fase 15), Tute (**hecha**, Fase 16), Cinquillo (**hecha**, Fase 17), Siete y medio (**hecha**, Fase 18), Mus (contador de piedras **hecho**, Fase 19; Mus digital **hecho**, Fase 26), Blackjack (**hecha**, Fase 20), Ocho loco (**hecha**, Fase 21), Corazones (**hecha**, Fase 22), Picas (**hecha**, Fase 23), Gin Rummy (**hecha**, Fase 24), Solitario Klondike (**hecha**, Fase 25).
- **Fase final — Cuentas y técnica ⚠️:** amigos, tests de extremo a extremo con monitorización de errores y nombre Naipza; cada punto se decide por separado. **Hecha.** Verificado el 2026-12-10: amigos (código, peticiones, lista e invitar a sala) completo y enlazado desde `AccountPage`/`ShareRoomLink`; nombre Naipza aplicado en título, manifest y documentación, con los identificadores técnicos en `card-games` como estaba decidido; Sentry con versión y source maps listos en el despliegue (`VITE_SENTRY_DSN` queda sin configurar en Vercel hasta que se cree el proyecto en sentry.io — documentado en `docs/DEPLOYMENT.md`); pruebas E2E con Playwright cubren Klondike y el flujo de salas.

## Fuera del alcance inicial

- Estadísticas.
- Historial de partidas.
- Clasificaciones.
- Comercio o moneda virtual.
- Perfiles públicos.
- Motor de chat avanzado.
- Compatibilidad avanzada con todos los juegos o barajas.
- Torneos y recompensas de Texas Hold'em.
