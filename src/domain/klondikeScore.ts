// Registro de partidas de Solitario Klondike para Contadores: se apunta si cada partida se ganó o se perdió.

export type KlondikeScoreResult = 'won' | 'lost'
export type KlondikeScoreGame = { results: KlondikeScoreResult[] }
export const KLONDIKE_SCORE_LIMIT = 200

export const emptyKlondikeScore = (): KlondikeScoreGame => ({ results: [] })

export function recordKlondike(game: KlondikeScoreGame, result: KlondikeScoreResult): KlondikeScoreGame {
  return { results: [...game.results, result].slice(-KLONDIKE_SCORE_LIMIT) }
}

export const undoKlondike = (game: KlondikeScoreGame): KlondikeScoreGame => ({ results: game.results.slice(0, -1) })

/** Partidas ganadas y perdidas, racha actual de victorias, mejor racha y porcentaje de victorias. */
export function klondikeScoreTotals(game: KlondikeScoreGame) {
  const won = game.results.filter((result) => result === 'won').length
  let streak = 0
  for (let index = game.results.length - 1; index >= 0 && game.results[index] === 'won'; index -= 1) streak += 1
  let best = 0
  let run = 0
  for (const result of game.results) { run = result === 'won' ? run + 1 : 0; best = Math.max(best, run) }
  return { played: game.results.length, won, lost: game.results.length - won, streak, best, percent: game.results.length === 0 ? 0 : Math.round((won / game.results.length) * 100) }
}

export function readKlondikeScore(value: unknown): KlondikeScoreGame | null {
  if (!value || typeof value !== 'object') return null
  const results = (value as Partial<KlondikeScoreGame>).results
  if (!Array.isArray(results)) return null
  return { results: results.filter((result): result is KlondikeScoreResult => result === 'won' || result === 'lost').slice(-KLONDIKE_SCORE_LIMIT) }
}
