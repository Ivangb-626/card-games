import { readTuteScore, type TuteScoreGame } from '../../domain/tuteScore'

// Marcador de la Tute guardado en el dispositivo, para seguir la partida tras cerrar el navegador.
const STORAGE_KEY = 'card-games:tute-score'
const STORAGE_VERSION = 1

export function loadTuteScore(): TuteScoreGame | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return null
    const parsed = JSON.parse(saved) as { version?: unknown; game?: unknown }
    return parsed.version === STORAGE_VERSION ? readTuteScore(parsed.game) : null
  } catch {
    return null
  }
}

export function saveTuteScore(game: TuteScoreGame | null): void {
  try {
    if (game) window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, game }))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Sin almacenamiento, la partida dura lo que dure la pestaña.
  }
}
