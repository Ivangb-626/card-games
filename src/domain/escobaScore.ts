// Marcador de la Escoba con cartas reales (Contadores, Fase 15). Al acabar cada mano se apuntan los puntos de cada
// bando (escobas, cartas, oros, el 7 de oros y los sietes); gana quien llega antes al objetivo sin empate. Con 4
// jugadores se juega por parejas (1 y 3, 2 y 4).
import { ESCOBA_MAX_PLAYERS, ESCOBA_MIN_PLAYERS, escobaMatchWinner } from './escoba.ts'
import { CLASSIC_ESCOBA, ESCOBA_TARGETS, type EscobaTarget } from './variants.ts'

export const ESCOBA_SCORE_MAX_NAME = 24
/** Puntos de una mano como mucho: 4 conceptos y, con mucha suerte, una veintena de escobas. */
export const ESCOBA_SCORE_MAX_HAND = 30

export type EscobaScoreGame = {
  /** Nombre de cada bando: un jugador o la pareja. */
  sides: string[][]
  target: EscobaTarget
  /** Puntos de cada bando en cada mano. */
  hands: number[][]
}

export type EscobaScoreError = 'player-count' | 'empty-name' | 'invalid-points' | 'game-finished' | 'nothing-to-undo'

export type EscobaScoreResult = { ok: true; game: EscobaScoreGame } | { ok: false; error: EscobaScoreError }

export function createEscobaScore(names: string[], target: EscobaTarget = CLASSIC_ESCOBA.target): EscobaScoreResult {
  const clean = names.map((name) => name.trim().slice(0, ESCOBA_SCORE_MAX_NAME))
  if (clean.length < ESCOBA_MIN_PLAYERS || clean.length > ESCOBA_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  if (clean.some((name) => !name)) return { ok: false, error: 'empty-name' }
  const sides = clean.length === 4 ? [[clean[0], clean[2]], [clean[1], clean[3]]] : clean.map((name) => [name])
  return { ok: true, game: { sides, target, hands: [] } }
}

export function escobaScoreTotals(game: Pick<EscobaScoreGame, 'sides' | 'hands'>): number[] {
  return game.sides.map((_, index) => game.hands.reduce((sum, hand) => sum + hand[index], 0))
}

/** Bando que ha ganado la partida, o `null` si sigue. */
export function escobaScoreWinner(game: EscobaScoreGame): number | null {
  return escobaMatchWinner(escobaScoreTotals(game), game.target)
}

/** Apunta una mano: los puntos de cada bando, enteros de 0 a 30. */
export function recordEscobaHand(game: EscobaScoreGame, points: number[]): EscobaScoreResult {
  if (escobaScoreWinner(game) !== null) return { ok: false, error: 'game-finished' }
  if (points.length !== game.sides.length || points.some((value) => !Number.isInteger(value) || value < 0 || value > ESCOBA_SCORE_MAX_HAND)) {
    return { ok: false, error: 'invalid-points' }
  }
  return { ok: true, game: { ...game, hands: [...game.hands, points] } }
}

export function undoEscobaHand(game: EscobaScoreGame): EscobaScoreResult {
  if (game.hands.length === 0) return { ok: false, error: 'nothing-to-undo' }
  return { ok: true, game: { ...game, hands: game.hands.slice(0, -1) } }
}

/** Partida guardada; `null` si no se puede leer. */
export function readEscobaScore(value: unknown): EscobaScoreGame | null {
  if (!value || typeof value !== 'object') return null
  const saved = value as Partial<Record<keyof EscobaScoreGame, unknown>>
  const sides = Array.isArray(saved.sides) && saved.sides.every((side) => Array.isArray(side) && side.every((name) => typeof name === 'string'))
    ? saved.sides as string[][] : null
  if (!sides || sides.length < 2 || sides.length > 3) return null
  const target = ESCOBA_TARGETS.find((points) => points === saved.target)
  if (!target || !Array.isArray(saved.hands)) return null
  const hands = saved.hands.filter((hand): hand is number[] => Array.isArray(hand) && hand.length === sides.length && hand.every((point) => Number.isInteger(point)))
  return { sides, target, hands }
}
