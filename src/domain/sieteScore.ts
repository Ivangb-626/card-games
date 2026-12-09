// Marcador del Siete y medio con cartas reales (Contadores, Fase 18). La banca la lleva alguien de la mesa y no puntúa;
// al acabar cada mano se apunta cómo le fue a cada jugador contra ella (pierde 0, gana 1, siete y medio 2). Tras las
// manos acordadas, gana quien más puntos suma (con empate, comparten la victoria).
import { outcomePoints, sieteWinners, SIETE_MAX_PLAYERS, SIETE_MIN_PLAYERS, type SieteOutcome } from './sieteYMedio.ts'
import { CLASSIC_SIETE_Y_MEDIO, SIETE_HANDS, type SieteHands } from './variants.ts'

export const SIETE_SCORE_MAX_NAME = 24
export const SIETE_OUTCOMES: SieteOutcome[] = ['lost', 'won', 'seven-and-half']

export type SieteScoreGame = { players: string[]; hands: SieteHands; results: SieteOutcome[][] }

export type SieteScoreError = 'player-count' | 'empty-name' | 'invalid-result' | 'game-finished' | 'nothing-to-undo'

export type SieteScoreResult = { ok: true; game: SieteScoreGame } | { ok: false; error: SieteScoreError }

export function createSieteScore(names: string[], hands: SieteHands = CLASSIC_SIETE_Y_MEDIO.hands): SieteScoreResult {
  const players = names.map((name) => name.trim().slice(0, SIETE_SCORE_MAX_NAME))
  if (players.length < SIETE_MIN_PLAYERS || players.length > SIETE_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  if (players.some((name) => !name)) return { ok: false, error: 'empty-name' }
  return { ok: true, game: { players, hands, results: [] } }
}

export function sieteScoreTotals(game: Pick<SieteScoreGame, 'players' | 'results'>): number[] {
  return game.players.map((_, index) => game.results.reduce((sum, hand) => sum + outcomePoints[hand[index]], 0))
}

/** Índices de los ganadores al acabar las manos; vacío mientras se juega. */
export function sieteScoreWinners(game: SieteScoreGame): number[] {
  if (game.results.length < game.hands) return []
  const totals = sieteScoreTotals(game)
  return sieteWinners(Object.fromEntries(totals.map((total, index) => [String(index), total]))).map(Number)
}

export function recordSieteHand(game: SieteScoreGame, outcomes: SieteOutcome[]): SieteScoreResult {
  if (game.results.length >= game.hands) return { ok: false, error: 'game-finished' }
  if (outcomes.length !== game.players.length || outcomes.some((outcome) => !SIETE_OUTCOMES.includes(outcome))) return { ok: false, error: 'invalid-result' }
  return { ok: true, game: { ...game, results: [...game.results, outcomes] } }
}

export function undoSieteHand(game: SieteScoreGame): SieteScoreResult {
  if (game.results.length === 0) return { ok: false, error: 'nothing-to-undo' }
  return { ok: true, game: { ...game, results: game.results.slice(0, -1) } }
}

export function readSieteScore(value: unknown): SieteScoreGame | null {
  if (!value || typeof value !== 'object') return null
  const saved = value as Partial<Record<keyof SieteScoreGame, unknown>>
  const players = Array.isArray(saved.players) && saved.players.every((name) => typeof name === 'string') ? saved.players as string[] : null
  if (!players || players.length < SIETE_MIN_PLAYERS || players.length > SIETE_MAX_PLAYERS) return null
  const hands = SIETE_HANDS.find((count) => count === saved.hands)
  if (!hands || !Array.isArray(saved.results)) return null
  const results = saved.results.filter((hand): hand is SieteOutcome[] => Array.isArray(hand) && hand.length === players.length && hand.every((outcome) => SIETE_OUTCOMES.includes(outcome)))
  return { players, hands, results: results.slice(0, hands) }
}
