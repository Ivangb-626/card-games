import { readCounter, type CounterGame } from '../../domain/genericCounter'

// Partida del contador genérico guardada en el dispositivo, para seguirla tras cerrar el navegador.
const STORAGE_KEY = 'card-games:generic-counter'
const STORAGE_VERSION = 1

export function loadCounter(): CounterGame | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return null
    const parsed = JSON.parse(saved) as { version?: unknown; game?: unknown }
    return parsed.version === STORAGE_VERSION ? readCounter(parsed.game) : null
  } catch {
    return null
  }
}

export function saveCounter(game: CounterGame | null): void {
  try {
    if (game) window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, game }))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Sin almacenamiento, la partida dura lo que dure la pestaña.
  }
}
