// Marcador de la Brisca con cartas reales (Contadores, Fase 14). Al acabar cada mano se apuntan los puntos de cada
// bando (suman 120); gana la mano quien más suma y la partida, quien gana antes la mitad más una de las manos. Con 4
// jugadores se juega por parejas (1 y 3, 2 y 4).
import { BRISCA_MAX_PLAYERS, BRISCA_MIN_PLAYERS, BRISCA_TOTAL_POINTS, handWinner } from './brisca.ts'
import { BRISCA_BEST_OF, CLASSIC_BRISCA, type BriscaBestOf } from './variants.ts'

export const BRISCA_SCORE_MAX_NAME = 24

export type BriscaScoreHand = { points: number[]; winner: number | null }

export type BriscaScoreGame = {
  /** Nombre de cada bando: un jugador o la pareja. */
  sides: string[][]
  bestOf: BriscaBestOf
  hands: BriscaScoreHand[]
}

export type BriscaScoreError = 'player-count' | 'empty-name' | 'invalid-points' | 'wrong-total' | 'game-finished' | 'nothing-to-undo'

export type BriscaScoreResult = { ok: true; game: BriscaScoreGame } | { ok: false; error: BriscaScoreError }

export function createBriscaScore(names: string[], bestOf: BriscaBestOf = CLASSIC_BRISCA.bestOf): BriscaScoreResult {
  const clean = names.map((name) => name.trim().slice(0, BRISCA_SCORE_MAX_NAME))
  if (clean.length < BRISCA_MIN_PLAYERS || clean.length > BRISCA_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  if (clean.some((name) => !name)) return { ok: false, error: 'empty-name' }
  const sides = clean.length === 4 ? [[clean[0], clean[2]], [clean[1], clean[3]]] : clean.map((name) => [name])
  return { ok: true, game: { sides, bestOf, hands: [] } }
}

export function briscaHandsWon(game: Pick<BriscaScoreGame, 'sides' | 'hands'>): number[] {
  return game.sides.map((_, index) => game.hands.filter((hand) => hand.winner === index).length)
}

/** Bando que ha ganado la partida, o `null` si sigue. */
export function briscaScoreWinner(game: BriscaScoreGame): number | null {
  const needed = Math.floor(game.bestOf / 2) + 1
  const index = briscaHandsWon(game).findIndex((count) => count >= needed)
  return index >= 0 ? index : null
}

/** Apunta una mano: los puntos de cada bando, enteros de 0 a 120 que suman 120. */
export function recordBriscaHand(game: BriscaScoreGame, points: number[]): BriscaScoreResult {
  if (briscaScoreWinner(game) !== null) return { ok: false, error: 'game-finished' }
  if (points.length !== game.sides.length || points.some((value) => !Number.isInteger(value) || value < 0 || value > BRISCA_TOTAL_POINTS)) {
    return { ok: false, error: 'invalid-points' }
  }
  if (points.reduce((sum, value) => sum + value, 0) !== BRISCA_TOTAL_POINTS) return { ok: false, error: 'wrong-total' }
  return { ok: true, game: { ...game, hands: [...game.hands, { points, winner: handWinner(points) }] } }
}

export function undoBriscaHand(game: BriscaScoreGame): BriscaScoreResult {
  if (game.hands.length === 0) return { ok: false, error: 'nothing-to-undo' }
  return { ok: true, game: { ...game, hands: game.hands.slice(0, -1) } }
}

/** Partida guardada; `null` si no se puede leer. */
export function readBriscaScore(value: unknown): BriscaScoreGame | null {
  if (!value || typeof value !== 'object') return null
  const saved = value as Partial<Record<keyof BriscaScoreGame, unknown>>
  const sides = Array.isArray(saved.sides) && saved.sides.every((side) => Array.isArray(side) && side.every((name) => typeof name === 'string'))
    ? saved.sides as string[][] : null
  if (!sides || sides.length < 2 || sides.length > 3) return null
  const bestOf = BRISCA_BEST_OF.find((count) => count === saved.bestOf)
  if (!bestOf || !Array.isArray(saved.hands)) return null
  const hands = saved.hands.filter((hand): hand is BriscaScoreHand => {
    const points = (hand as BriscaScoreHand | null)?.points
    return Array.isArray(points) && points.length === sides.length && points.every((point) => Number.isInteger(point))
  }).map((hand) => ({ points: hand.points, winner: handWinner(hand.points) }))
  return { sides, bestOf, hands }
}
