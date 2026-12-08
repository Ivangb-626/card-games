import { readBriscaScore, type BriscaScoreGame } from '../../domain/briscaScore'

// Marcador de la Brisca guardado en el dispositivo, para seguir la partida tras cerrar el navegador.
const STORAGE_KEY = 'card-games:brisca-score'
const STORAGE_VERSION = 1

export function loadBriscaScore(): BriscaScoreGame | null {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return null
    const parsed = JSON.parse(saved) as { version?: unknown; game?: unknown }
    return parsed.version === STORAGE_VERSION ? readBriscaScore(parsed.game) : null
  } catch {
    return null
  }
}

export function saveBriscaScore(game: BriscaScoreGame | null): void {
  try {
    if (game) window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, game }))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Sin almacenamiento, la partida dura lo que dure la pestaña.
  }
}
