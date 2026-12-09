// Marcador del Cinquillo con cartas reales (Contadores, Fase 17). Al acabar cada mano se apuntan las cartas que le
// quedan a cada jugador (quien se quedó sin cartas, 0); al llegar alguien al objetivo, gana quien menos puntos tiene.
import { CINQUILLO_MAX_PLAYERS, CINQUILLO_MIN_PLAYERS } from './cinquillo.ts'
import { CINQUILLO_TARGETS, CLASSIC_CINQUILLO, type CinquilloTarget } from './variants.ts'

export const CINQUILLO_SCORE_MAX_NAME = 24
/** Cartas que le pueden quedar a alguien como mucho: con 3 jugadores se reparten 14 y se puede pasar toda la mano. */
export const CINQUILLO_SCORE_MAX_HAND = 14

export type CinquilloScoreGame = { players: string[]; target: CinquilloTarget; hands: number[][] }

export type CinquilloScoreError = 'player-count' | 'empty-name' | 'invalid-points' | 'game-finished' | 'nothing-to-undo'

export type CinquilloScoreResult = { ok: true; game: CinquilloScoreGame } | { ok: false; error: CinquilloScoreError }

export function createCinquilloScore(names: string[], target: CinquilloTarget = CLASSIC_CINQUILLO.target): CinquilloScoreResult {
  const players = names.map((name) => name.trim().slice(0, CINQUILLO_SCORE_MAX_NAME))
  if (players.length < CINQUILLO_MIN_PLAYERS || players.length > CINQUILLO_MAX_PLAYERS) return { ok: false, error: 'player-count' }
  if (players.some((name) => !name)) return { ok: false, error: 'empty-name' }
  return { ok: true, game: { players, target, hands: [] } }
}

export function cinquilloScoreTotals(game: Pick<CinquilloScoreGame, 'players' | 'hands'>): number[] {
  return game.players.map((_, index) => game.hands.reduce((sum, hand) => sum + hand[index], 0))
}

/** Jugador que gana la partida: con alguien en el objetivo, el único con menos puntos; si no, `null`. */
export function cinquilloScoreWinner(game: CinquilloScoreGame): number | null {
  const totals = cinquilloScoreTotals(game)
  if (Math.max(...totals) < game.target) return null
  const best = Math.min(...totals)
  return totals.filter((total) => total === best).length === 1 ? totals.indexOf(best) : null
}

/** Apunta una mano: las cartas que le quedan a cada uno, y al menos uno con 0 (quien acabó). */
export function recordCinquilloHand(game: CinquilloScoreGame, cards: number[]): CinquilloScoreResult {
  if (cinquilloScoreWinner(game) !== null) return { ok: false, error: 'game-finished' }
  if (cards.length !== game.players.length || cards.some((value) => !Number.isInteger(value) || value < 0 || value > CINQUILLO_SCORE_MAX_HAND) || !cards.includes(0)) {
    return { ok: false, error: 'invalid-points' }
  }
  return { ok: true, game: { ...game, hands: [...game.hands, cards] } }
}

export function undoCinquilloHand(game: CinquilloScoreGame): CinquilloScoreResult {
  if (game.hands.length === 0) return { ok: false, error: 'nothing-to-undo' }
  return { ok: true, game: { ...game, hands: game.hands.slice(0, -1) } }
}

export function readCinquilloScore(value: unknown): CinquilloScoreGame | null {
  if (!value || typeof value !== 'object') return null
  const saved = value as Partial<Record<keyof CinquilloScoreGame, unknown>>
  const players = Array.isArray(saved.players) && saved.players.every((name) => typeof name === 'string') ? saved.players as string[] : null
  if (!players || players.length < CINQUILLO_MIN_PLAYERS || players.length > CINQUILLO_MAX_PLAYERS) return null
  const target = CINQUILLO_TARGETS.find((points) => points === saved.target)
  if (!target || !Array.isArray(saved.hands)) return null
  const hands = saved.hands.filter((hand): hand is number[] => Array.isArray(hand) && hand.length === players.length && hand.every((point) => Number.isInteger(point)))
  return { players, target, hands }
}
