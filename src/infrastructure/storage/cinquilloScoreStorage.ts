import { readCinquilloScore, type CinquilloScoreGame } from '../../domain/cinquilloScore'

// Marcador de la Cinquillo guardado en el dispositivo, para seguir la partida tras cerrar el navegador.
const STORAGE_KEY = 'card-games:cinquillo-score'
const STORAGE_VERSION = 1

export function loadCinquilloScore(): CinquilloScoreGame | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return null
    const parsed = JSON.parse(saved) as { version?: unknown; game?: unknown }
    return parsed.version === STORAGE_VERSION ? readCinquilloScore(parsed.game) : null
  } catch {
    return null
  }
}

export function saveCinquilloScore(game: CinquilloScoreGame | null): void {
  try {
    if (game) window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, game }))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Sin almacenamiento, la partida dura lo que dure la pestaña.
  }
}
