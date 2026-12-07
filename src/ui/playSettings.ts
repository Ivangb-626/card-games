import { DEFAULT_PLAY_SETTINGS, type PlaySettings } from '../domain/appSettings'

// Ajustes de juego vigentes (avisos, sonidos, pantalla encendida). Los pone `useAppSettings` y los leen las mesas en
// el momento de avisar o sonar, sin tener que pasarlos por todas las pantallas.
let current: PlaySettings = DEFAULT_PLAY_SETTINGS

export function setPlaySettings(settings: PlaySettings): void {
  current = settings
}

export function playSettings(): PlaySettings {
  return current
}
