# Verificación manual

## Fase 13 (2026-12-08)

Recorrido hecho por el agente con Chrome sobre el servidor de desarrollo (`npm run dev`) y sobre la build de producción (`vite preview`) para el uso sin conexión. Alcance acordado con el usuario: todo menos las partidas en sala con varias personas; de las salas con código solo se prueba crear sala, añadir bots, jugar unos turnos y salir.

### Método

- **Anchos:** la ventana del navegador no se podía redimensionar, así que cada pantalla se cargó en marcos de ancho fijo. Se sumaron 15 px a cada marco para descontar la barra de desplazamiento de escritorio, que en un móvil no ocupa sitio: el área visible es de 320 y 390 px (móvil) y 768 px (tablet). Las reglas `@media` se aplican igual que en un dispositivo.
- **Lector de pantalla:** no se usó un lector real (NVDA, VoiceOver o TalkBack). Se revisó el árbol de accesibilidad de Chrome: nombres, roles, encabezados, regiones de estado e imágenes de cartas.
- **Sin conexión:** se cargó la build de producción, se apagó el servidor y se recargaron pantallas ya visitadas y nuevas.

### Resultado

| Área | Qué se comprobó | Resultado |
|---|---|---|
| Inicio | Cuatro modos a 320, 390 y 768 px y en escritorio | Bien |
| Barra superior | Subpáginas a 320 y 390 px | **Corregido**: no cabía (el botón de cuenta se cortaba a 320 px y quedaba sin margen a 390 px) |
| Contadores | Configurar y empezar el marcador del Chinchón solo con teclado a 320 px; la partida se recupera al recargar | Bien, tras corregir la barra |
| Póker con cartas reales | Preparar la mesa y jugar una mano en tablet y a 320 px; abrirla sin conexión | Bien |
| Todo en uno | Mesa de póker con bots a 320 px | Bien |
| Aprender | Lecciones con ratón y solo con teclado, fallo y acierto, progreso, partida de prueba y pistas de los tres juegos, galería | Bien, tras corregir la redacción de las pistas y añadir el encabezado de la lección |
| Salas con código | Crear sala de Chinchón, añadir un bot, jugar un turno (reparte el servidor y el bot juega) y salir | Bien |
| Ajustes y cuenta | A 320, 390 y 768 px, como invitado | Bien |
| Contraste | Alto contraste y modo para daltonismo en una lección: baraja a cuatro colores, acierto en azul y fallo en naranja | Bien |
| Teclado | Foco visible, orden de tabulación y Enter en formularios, lecciones y mesa | Bien |
| Árbol de accesibilidad | Cartas con nombre («Rey de espadas»), estado del turno en `role="status"`, grupos e interruptores con etiqueta | Bien, salvo la lección, que no tenía encabezado (corregido) |
| Sin conexión | Con el servidor apagado: abrir pantallas ya visitadas y nuevas, y empezar una partida local | Bien |

### Correcciones hechas en la fase

- La barra de las subpáginas cabe en móvil. Por debajo de 520 px, «Volver» se queda en la flecha (el texto lo sigue leyendo el lector de pantalla) y, si aun así no cabe, las herramientas pasan a otra línea. El marcador, cuya barra flota sobre la mesa, no cambia de línea. Por debajo de 380 px, idiomas, ajustes y cuenta se compactan.
- Las lecciones del modo «Aprender» tienen un encabezado (`h1`) con su título.
- Las pistas nombran la carta con su artículo y en minúscula («la sota de espadas»). Se corrigió además una clave repetida de React en el aviso de robo de la mesa del Chinchón.

### Limitaciones conocidas

- **Salas con varias personas sin verificar:** quedan sin probar la reconexión, la pausa por ausencia, la expulsión y la pérdida de conexión. Hacen falta dos dispositivos o dos perfiles del navegador, porque dos pestañas comparten la identidad de invitado.
- **Sin lector de pantalla real:** las pruebas con NVDA, VoiceOver o TalkBack siguen pendientes.
- **Sin dispositivos reales:** no se ha probado en un móvil o tablet de verdad: gestos táctiles, vibración, pantalla encendida y notificaciones.
- **Personalización sin probar:** no se probó con la sesión iniciada (tema claro, tapete, cartas, orden y favoritos), porque no hay cuenta de prueba.
- **Sin conexión:** la app solo funciona sin red después de una primera visita con conexión, y las salas con código siempre necesitan red.
- **Datos por navegador:** las partidas guardadas y el progreso de «Aprender» se quedan en el navegador y no pasan a otro dispositivo.
- **Idiomas:** el italiano y el euskera siguen pendientes de revisión nativa.
- **Pistas del póker:** la probabilidad de ganar es una estimación por simulación y puede variar unos puntos entre una pulsación y otra.
- **Tamaño de la build:** Vite avisa de que el paquete de JavaScript pasa de 500 kB.
