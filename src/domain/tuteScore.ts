// Marcador del Tute con cartas reales (Contadores, Fase 16). Al acabar cada mano se apuntan los puntos de cada bando
// (cartas, cantes y últimas) o qué bando cantó tute, que gana la mano sin contar. La partida, quien gana antes la
// mitad más una de las manos. Con 4 jugadores se juega por parejas (1 y 3, 2 y 4).
import { handWinner } from './brisca.ts'
import { TUTE_MAX_PLAYERS, TUTE_MIN_PLAYERS } from './tute.ts'
import { BRISCA_BEST_OF, CLASSIC_TUTE, type BriscaBestOf } from './variants.ts'

export const TUTE_SCORE_MAX_NAME = 24
/** Puntos de un bando en una mano como mucho: 130 de cartas y últimas y 40 + 3 × 20 de cantes. */
export const TUTE_SCORE_MAX_HAND = 230

/** `tute`: bando que cantó tute (entonces no hay puntos). */
export type TuteScoreHand = { points: number[]; winner: number | null; tute?: number }

export type TuteScoreGame = { sides: string[][]; bestOf: BriscaBestOf; hands: TuteScoreHand[] }

export type TuteScoreError = 'player-count' | 'empty-name' | 'invalid-points' | 'game-finished' | 'nothing-to-undo'

export type TuteScoreResult = { ok: true; game: TuteScoreGame } | { ok: false; error: TuteScoreError }

export function createTuteScore(names: string[], bestOf: BriscaBestOf = CLASSIC_TUTE.bestOf): TuteScoreResult {
  const clean = names.map((name) => name.trim().slice(0, TUTE_SCORE_MAX_NAME))
  if (clean.length < TUTE_MIN_PLAYERS || clean.length > TUTE_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  if (clean.some((name) => !name)) return { ok: false, error: 'empty-name' }
  const sides = clean.length === 4 ? [[clean[0], clean[2]], [clean[1], clean[3]]] : clean.map((name) => [name])
  return { ok: true, game: { sides, bestOf, hands: [] } }
}

export function tuteHandsWon(game: Pick<TuteScoreGame, 'sides' | 'hands'>): number[] {
  return game.sides.map((_, index) => game.hands.filter((hand) => hand.winner === index).length)
}

export function tuteScoreWinner(game: TuteScoreGame): number | null {
  const needed = Math.floor(game.bestOf / 2) + 1
  const index = tuteHandsWon(game).findIndex((count) => count >= needed)
  return index >= 0 ? index : null
}

/** Apunta una mano por puntos: gana el bando que más suma; con empate, nadie. */
export function recordTuteHand(game: TuteScoreGame, points: number[]): TuteScoreResult {
  if (tuteScoreWinner(game) !== null) return { ok: false, error: 'game-finished' }
  if (points.length !== game.sides.length || points.some((value) => !Number.isInteger(value) || value < 0 || value > TUTE_SCORE_MAX_HAND)) {
    return { ok: false, error: 'invalid-points' }
  }
  return { ok: true, game: { ...game, hands: [...game.hands, { points, winner: handWinner(points) }] } }
}

/** Apunta una mano ganada con tute por el bando `side`. */
export function recordTuteSong(game: TuteScoreGame, side: number): TuteScoreResult {
  if (tuteScoreWinner(game) !== null) return { ok: false, error: 'game-finished' }
  if (!Number.isInteger(side) || side < 0 || side >= game.sides.length) return { ok: false, error: 'invalid-points' }
  return { ok: true, game: { ...game, hands: [...game.hands, { points: game.sides.map(() => 0), winner: side, tute: side }] } }
}

export function undoTuteHand(game: TuteScoreGame): TuteScoreResult {
  if (game.hands.length === 0) return { ok: false, error: 'nothing-to-undo' }
  return { ok: true, game: { ...game, hands: game.hands.slice(0, -1) } }
}

/** Partida guardada; `null` si no se puede leer. */
export function readTuteScore(value: unknown): TuteScoreGame | null {
  if (!value || typeof value !== 'object') return null
  const saved = value as Partial<Record<keyof TuteScoreGame, unknown>>
  const sides = Array.isArray(saved.sides) && saved.sides.every((side) => Array.isArray(side) && side.every((name) => typeof name === 'string'))
    ? saved.sides as string[][] : null
  if (!sides || sides.length < 2 || sides.length > 3) return null
  const bestOf = BRISCA_BEST_OF.find((count) => count === saved.bestOf)
  if (!bestOf || !Array.isArray(saved.hands)) return null
  const hands = saved.hands.flatMap((value): TuteScoreHand[] => {
    const hand = value as Partial<TuteScoreHand> | null
    if (!hand || !Array.isArray(hand.points) || hand.points.length !== sides.length || !hand.points.every((point) => Number.isInteger(point))) return []
    const tute = typeof hand.tute === 'number' && hand.tute >= 0 && hand.tute < sides.length ? hand.tute : undefined
    return [tute === undefined ? { points: hand.points, winner: handWinner(hand.points) } : { points: hand.points, winner: tute, tute }]
  })
  return { sides, bestOf, hands }
}
